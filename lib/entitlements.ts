import { randomUUID } from "node:crypto";
import { getSql } from "./db";
import {
  codeHintOf,
  generateRedemptionCode,
  hashRedemptionCode,
  isCoveredByLifetime,
  normalizeEmail,
  normalizeRedemptionCode,
  reduceEffectiveEntitlements,
} from "./entitlements-core.mjs";

export type EntitlementGrantRow = {
  id: string;
  grantee_email: string;
  user_id: string | null;
  target_skill: string;
  status: "lifetime" | "active" | "canceling" | "past_due" | "revoked";
  plan: string | null;
  renews_at: Date | null;
  ends_at: Date | null;
  expires_at: Date | null;
  revoked_at: Date | null;
  source_type: "redemption" | "manual" | "checkout";
  source_provider: string;
  source_ref: string;
  note: string | null;
  granted_by: string | null;
  created_at: Date;
  updated_at: Date;
};

export type CliSubscription = {
  skill: string;
  status: string;
  plan?: string;
  renews?: number;
  ends?: number;
};

export type UserEntitlementSummary = {
  activeSkills: Set<string>;
  hasAllAccess: boolean;
  subscriptions: CliSubscription[];
  activeGrants: Array<{
    id: string;
    skill: string;
    status: string;
    plan: string | null;
    source_type: string;
    expires_at: string | null;
    created_at: string;
  }>;
};

/** 入口 1：按规范化邮箱归约用户的有效权益，并将 '*' 通票按当前目录 paid_skill 展开输出给 CLI。 */
export async function resolveUserEntitlements(email: string, now: Date = new Date()): Promise<UserEntitlementSummary> {
  const norm = normalizeEmail(email);
  if (!norm) {
    return { activeSkills: new Set(), hasAllAccess: false, subscriptions: [], activeGrants: [] };
  }
  const sql = getSql();
  const [grants, paidRows] = await Promise.all([
    sql<EntitlementGrantRow[]>`select id, grantee_email, user_id, target_skill, status, plan,
      renews_at, ends_at, expires_at, revoked_at, source_type, source_provider, source_ref,
      note, granted_by, created_at, updated_at
      from entitlement_grants where grantee_email = ${norm} order by created_at desc`,
    sql<{ paid_skill: string }[]>`select paid_skill from products where paid_skill is not null and listed = true`,
  ]);
  const paidSkills = paidRows.map((row) => row.paid_skill);
  const reduced = reduceEffectiveEntitlements(grants, paidSkills, now);
  const activeGrants = [...reduced.effectiveByTarget.values()].map((grant) => ({
    id: grant.id,
    skill: grant.target_skill,
    status: grant.effectiveStatus,
    plan: grant.plan,
    source_type: grant.source_type,
    expires_at: grant.expires_at ? new Date(grant.expires_at).toISOString() : null,
    created_at: new Date(grant.created_at).toISOString(),
  }));
  return {
    activeSkills: reduced.activeSkills,
    hasAllAccess: reduced.hasAllAccess,
    subscriptions: reduced.subscriptions,
    activeGrants,
  };
}

/** 快捷实时判定：下载网关核验某邮箱在当前时刻是否有权下载指定 paid_skill。 */
export async function hasSkillEntitlement(email: string, skill: string, now: Date = new Date()): Promise<boolean> {
  const resolved = await resolveUserEntitlements(email, now);
  return resolved.hasAllAccess || resolved.activeSkills.has(skill);
}

export type RedeemOutcome =
  | { ok: true; grant: { id: string; skill: string; status: string; plan: string | null; expires_at: string | null } }
  | { ok: false; status: 400 | 404 | 409 | 410; error: string; message: string };

/** 入口 2：原子单次兑换码激活。
 *  固定锁序：pg_advisory_xact_lock('entitlement:' || email) → redemption_codes FOR UPDATE，
 *  杜绝双兑竞态与死锁；若用户已有覆盖该目标的 lifetime 权益，返回 409 不浪费兑换码。 */
export async function redeemCode(input: { email: string; rawCode: string }): Promise<RedeemOutcome> {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, status: 400, error: "invalid_email", message: "邮箱无效。" };
  const normalized = normalizeRedemptionCode(input.rawCode);
  if (!normalized) return { ok: false, status: 400, error: "invalid_code", message: "兑换码格式无效（示例：HY-XXXX-XXXX-XXXX-XXXX）。" };
  const codeHash = hashRedemptionCode(normalized);
  const sql = getSql();

  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('entitlement:' || ${email}))`;
    const codeRows = await tx<{
      id: string;
      target_skill: string;
      grant_status: "lifetime" | "active";
      plan: string | null;
      duration_days: number | null;
      expires_at: Date | null;
      note: string | null;
      redeemed_at: Date | null;
      revoked_at: Date | null;
    }[]>`select id, target_skill, grant_status, plan, duration_days, expires_at, note, redeemed_at, revoked_at
      from redemption_codes where code_hash = ${codeHash} for update`;
    const code = codeRows[0];
    if (!code) return { ok: false as const, status: 404 as const, error: "code_not_found", message: "兑换码不存在或输入有误。" };
    if (code.revoked_at) return { ok: false as const, status: 410 as const, error: "code_revoked", message: "该兑换码已作废。" };
    if (code.redeemed_at) return { ok: false as const, status: 409 as const, error: "code_used", message: "该兑换码已被使用。" };
    const now = new Date();
    if (code.expires_at && code.expires_at.getTime() <= now.getTime()) {
      return { ok: false as const, status: 410 as const, error: "code_expired", message: "该兑换码已过期。" };
    }

    const existingGrants = await tx<EntitlementGrantRow[]>`select id, grantee_email, user_id, target_skill, status,
      plan, renews_at, ends_at, expires_at, revoked_at, source_type, source_provider, source_ref, note, granted_by,
      created_at, updated_at
      from entitlement_grants where grantee_email = ${email}`;
    if (isCoveredByLifetime(existingGrants, code.target_skill)) {
      return {
        ok: false as const,
        status: 409 as const,
        error: "already_entitled",
        message: "你的账户已拥有该技能的终身授权，本次未消耗兑换码。",
      };
    }

    const userRows = await tx<{ id: string }[]>`select id from users where email = ${email} limit 1`;
    const userId = userRows[0]?.id ?? null;
    const grantId = randomUUID();
    const expiresAt =
      code.grant_status === "active" && code.duration_days
        ? new Date(now.getTime() + code.duration_days * 86_400_000)
        : null;
    const sourceRef = `code:${code.id}`;
    const plan = code.plan ?? (code.grant_status === "lifetime" ? "lifetime" : "pass");

    await tx`insert into entitlement_grants (
      id, grantee_email, user_id, target_skill, status, plan, ends_at, expires_at,
      source_type, source_provider, source_ref, note, granted_by
    ) values (
      ${grantId}, ${email}, ${userId}, ${code.target_skill}, ${code.grant_status}, ${plan},
      ${expiresAt}, ${expiresAt}, 'redemption', 'internal', ${sourceRef}, ${code.note}, ${email}
    )`;

    await tx`insert into entitlement_events (
      id, grant_id, event_type, prev_status, next_status, expires_at,
      actor_type, actor_id, idempotency_key, reason, metadata
    ) values (
      ${randomUUID()}, ${grantId}, 'granted', null, ${code.grant_status}, ${expiresAt},
      'user', ${email}, ${`redeem:${code.id}`}, ${code.note}, ${tx.json({ code_id: code.id })}
    )`;

    await tx`update redemption_codes
      set redeemed_by = ${email}, redeemed_at = ${now}, grant_id = ${grantId}
      where id = ${code.id}`;

    return {
      ok: true as const,
      grant: {
        id: grantId,
        skill: code.target_skill,
        status: code.grant_status,
        plan,
        expires_at: expiresAt ? expiresAt.toISOString() : null,
      },
    };
  });
}

/** 入口 3a：管理员直接向邮箱授予权益（天然支持未注册买家预授权，写入不可变账本）。 */
export async function grantEntitlement(input: {
  email: string;
  targetSkill: string;
  status: "lifetime" | "active" | "canceling" | "past_due";
  plan: string | null;
  expiresAt: Date | null;
  note: string | null;
  actorEmail: string;
}): Promise<{ id: string; email: string; skill: string; status: string; plan: string | null; expires_at: string | null }> {
  const email = normalizeEmail(input.email);
  const actor = normalizeEmail(input.actorEmail);
  if (!email || !actor) throw new Error("无效邮箱参数");
  const sql = getSql();
  const grantId = randomUUID();
  const sourceRef = `manual:${grantId}`;

  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('entitlement:' || ${email}))`;
    const userRows = await tx<{ id: string }[]>`select id from users where email = ${email} limit 1`;
    const userId = userRows[0]?.id ?? null;
    await tx`insert into entitlement_grants (
      id, grantee_email, user_id, target_skill, status, plan, ends_at, expires_at,
      source_type, source_provider, source_ref, note, granted_by
    ) values (
      ${grantId}, ${email}, ${userId}, ${input.targetSkill}, ${input.status}, ${input.plan},
      ${input.expiresAt}, ${input.expiresAt}, 'manual', 'internal', ${sourceRef}, ${input.note}, ${actor}
    )`;
    await tx`insert into entitlement_events (
      id, grant_id, event_type, prev_status, next_status, expires_at,
      actor_type, actor_id, idempotency_key, reason
    ) values (
      ${randomUUID()}, ${grantId}, 'granted', null, ${input.status}, ${input.expiresAt},
      'publisher', ${actor}, ${`manual-grant:${grantId}`}, ${input.note}
    )`;
    return {
      id: grantId,
      email,
      skill: input.targetSkill,
      status: input.status,
      plan: input.plan,
      expires_at: input.expiresAt ? input.expiresAt.toISOString() : null,
    };
  });
}

/** 入口 3b：管理员吊销某邮箱+技能（或指定 grantId）的生效合约，逐条追加 revoked 审计事件。 */
export async function revokeEntitlement(input: {
  email: string;
  targetSkill?: string;
  grantId?: string;
  reason?: string | null;
  actorEmail: string;
}): Promise<{ revokedCount: number }> {
  const email = normalizeEmail(input.email);
  const actor = normalizeEmail(input.actorEmail);
  if (!email || !actor) return { revokedCount: 0 };
  const sql = getSql();

  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('entitlement:' || ${email}))`;
    const targets = input.grantId
      ? await tx<{ id: string; status: string }[]>`select id, status from entitlement_grants
          where id = ${input.grantId} and grantee_email = ${email} and status <> 'revoked' for update`
      : await tx<{ id: string; status: string }[]>`select id, status from entitlement_grants
          where grantee_email = ${email} and target_skill = ${input.targetSkill ?? ""} and status <> 'revoked' for update`;
    const now = new Date();
    for (const row of targets) {
      await tx`update entitlement_grants set status = 'revoked', revoked_at = ${now}, updated_at = ${now}
        where id = ${row.id}`;
      await tx`insert into entitlement_events (
        id, grant_id, event_type, prev_status, next_status, actor_type, actor_id, reason
      ) values (
        ${randomUUID()}, ${row.id}, 'revoked', ${row.status}, 'revoked', 'publisher', ${actor}, ${input.reason ?? null}
      )`;
    }
    return { revokedCount: targets.length };
  });
}

/** 管理员查询权益合约列表（支持按邮箱或 skill 过滤）。 */
export async function listEntitlementGrants(filter: { email?: string; skill?: string } = {}) {
  const sql = getSql();
  const norm = filter.email ? normalizeEmail(filter.email) : null;
  if (norm && filter.skill) {
    return sql<EntitlementGrantRow[]>`select * from entitlement_grants
      where grantee_email = ${norm} and target_skill = ${filter.skill} order by created_at desc limit 200`;
  }
  if (norm) {
    return sql<EntitlementGrantRow[]>`select * from entitlement_grants
      where grantee_email = ${norm} order by created_at desc limit 200`;
  }
  if (filter.skill) {
    return sql<EntitlementGrantRow[]>`select * from entitlement_grants
      where target_skill = ${filter.skill} order by created_at desc limit 200`;
  }
  return sql<EntitlementGrantRow[]>`select * from entitlement_grants order by created_at desc limit 200`;
}

/** 管理员批量生成兑换码：明文仅在此次返回值中出现一次，库内只存 SHA-256 哈希与末 4 位提示。 */
export async function mintRedemptionCodes(input: {
  targetSkill: string;
  count: number;
  grantStatus: "lifetime" | "active";
  plan: string;
  durationDays: number | null;
  expiresAt: Date | null;
  note: string | null;
  actorEmail: string;
}): Promise<{ batch_id: string; codes: Array<{ id: string; code: string; hint: string }> }> {
  const actor = normalizeEmail(input.actorEmail);
  if (!actor) throw new Error("无效发布者邮箱");
  const batchId = randomUUID();
  const sql = getSql();
  const minted: Array<{ id: string; code: string; hint: string }> = [];

  await sql.begin(async (tx) => {
    for (let i = 0; i < input.count; i++) {
      const id = randomUUID();
      const code = generateRedemptionCode();
      const codeHash = hashRedemptionCode(code);
      const hint = codeHintOf(code);
      await tx`insert into redemption_codes (
        id, batch_id, code_hash, code_hint, target_skill, grant_status, plan,
        duration_days, expires_at, note, created_by
      ) values (
        ${id}, ${batchId}, ${codeHash}, ${hint}, ${input.targetSkill}, ${input.grantStatus}, ${input.plan},
        ${input.durationDays}, ${input.expiresAt}, ${input.note}, ${actor}
      )`;
      minted.push({ id, code, hint });
    }
  });
  return { batch_id: batchId, codes: minted };
}

/** 管理员查询兑换码状态列表（不返回哈希与明文，支持 batchId 与 skill 联合过滤）。 */
export async function listRedemptionCodes(filter: { batchId?: string; skill?: string } = {}) {
  const sql = getSql();
  if (filter.batchId && filter.skill) {
    return sql`select id, batch_id, code_hint, target_skill, grant_status, plan, duration_days,
      expires_at, note, created_by, created_at, redeemed_by, redeemed_at, revoked_at
      from redemption_codes where batch_id = ${filter.batchId} and target_skill = ${filter.skill}
      order by created_at desc limit 200`;
  }
  if (filter.batchId) {
    return sql`select id, batch_id, code_hint, target_skill, grant_status, plan, duration_days,
      expires_at, note, created_by, created_at, redeemed_by, redeemed_at, revoked_at
      from redemption_codes where batch_id = ${filter.batchId} order by created_at desc limit 200`;
  }
  if (filter.skill) {
    return sql`select id, batch_id, code_hint, target_skill, grant_status, plan, duration_days,
      expires_at, note, created_by, created_at, redeemed_by, redeemed_at, revoked_at
      from redemption_codes where target_skill = ${filter.skill} order by created_at desc limit 200`;
  }
  return sql`select id, batch_id, code_hint, target_skill, grant_status, plan, duration_days,
    expires_at, note, created_by, created_at, redeemed_by, redeemed_at, revoked_at
    from redemption_codes order by created_at desc limit 200`;
}
