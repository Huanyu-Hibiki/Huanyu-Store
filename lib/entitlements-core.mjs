/** 多源权益归约、兑换码生成/归一化与入参校验的纯逻辑（无 DB 依赖），
 *  供 node:test 直测与 lib/entitlements.ts 复用。 */
import { createHash, randomBytes } from 'node:crypto';
import { CONTROL, isCanonicalSkillName } from './store-core.mjs';

// 去易混字符 32 字符表（排除 0/1/I/O，恰 32 字符 = 5 bit/字符无取模偏差，16 字符 = 80 bit 熵）
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_BODY_RE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{16}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLAN_RE = /^[a-z][a-z0-9_-]{0,31}$/;

export const ENTITLEMENT_STATUSES = new Set(['lifetime', 'active', 'canceling', 'past_due', 'revoked']);
export const ACCESS_GRANTING_STATUSES = new Set(['lifetime', 'active', 'canceling']);
export const CLI_ACTIVE_STATUSES = new Set(['lifetime', 'active', 'canceling', 'past_due']);
export const MINT_CODES_MAX = 100;

const STATUS_RANK = {
  lifetime: 5,
  active: 4,
  canceling: 3,
  past_due: 2,
  revoked: 1,
};

/** 规范化邮箱（trim + 小写），不合法返回 null。 @param {unknown} value */
export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 254 || !EMAIL_RE.test(normalized) || CONTROL.test(normalized)) return null;
  return normalized;
}

/** 校验目标 skill（规范 skill 名或全站通票 '*'）。 @param {unknown} value */
export function isTargetSkill(value) {
  return value === '*' || isCanonicalSkillName(value);
}

/** 生成 80-bit 随机兑换码：HY-XXXX-XXXX-XXXX-XXXX。 */
export function generateRedemptionCode() {
  const bytes = randomBytes(16);
  let chars = '';
  for (let i = 0; i < 16; i++) chars += CODE_ALPHABET[bytes[i] & 31];
  return `HY-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`;
}

/** 规范化用户输入的兑换码（容忍大小写、空格、横杠），格式非法返回 null。 @param {unknown} raw */
export function normalizeRedemptionCode(raw) {
  if (typeof raw !== 'string') return null;
  const stripped = raw.toUpperCase().replace(/[\s-]+/g, '');
  const body = stripped.startsWith('HY') ? stripped.slice(2) : stripped;
  if (!CODE_BODY_RE.test(body)) return null;
  return `HY-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}-${body.slice(12, 16)}`;
}

/** 兑换码 SHA-256 哈希（先规范化，保证大小写/横杠无关）。 @param {string} code */
export function hashRedemptionCode(code) {
  const normalized = normalizeRedemptionCode(code) ?? code;
  return createHash('sha256').update(normalized).digest('hex');
}

/** 非敏感末 4 位提示，用于管理列表辨识。 @param {string} code */
export function codeHintOf(code) {
  const normalized = normalizeRedemptionCode(code) ?? code;
  return `HY-…-${normalized.slice(-4)}`;
}

/** 将 Date / ISO 字符串转毫秒时间戳，空值返回 null。 */
function toMs(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

/** 单条 grant 在 now 时刻的有效状态（惰性过期降级，不依赖定时任务）。 */
export function effectiveGrantStatus(grant, now = new Date()) {
  if (!grant || grant.revoked_at || grant.status === 'revoked') return 'revoked';
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (grant.status === 'lifetime') return 'lifetime';
  const expMs = toMs(grant.expires_at);
  if (expMs !== null && expMs <= nowMs) return 'revoked';
  return grant.status;
}

/** 比较两条同目标有效状态：优先级更高者胜；同级时无过期或更晚过期者胜。 */
function pickBetter(current, candidate) {
  if (!current) return candidate;
  const rA = STATUS_RANK[current.effectiveStatus] ?? 0;
  const rB = STATUS_RANK[candidate.effectiveStatus] ?? 0;
  if (rB !== rA) return rB > rA ? candidate : current;
  const expA = toMs(current.expires_at);
  const expB = toMs(candidate.expires_at);
  if (expA === null) return current;
  if (expB === null) return candidate;
  return expB > expA ? candidate : current;
}

/** 将内部 grant 映射为 Huanyu-CLI v0.2.0 /api/auth/me subscriptions[] 条目。 */
function toCliSubscription(skill, grant) {
  const entry = {
    skill,
    status: grant.effectiveStatus,
    ...(grant.plan ? { plan: grant.plan } : {}),
  };
  if (grant.effectiveStatus !== 'lifetime') {
    const renewsMs = toMs(grant.renews_at);
    const endsMs = toMs(grant.ends_at ?? grant.expires_at);
    if (grant.effectiveStatus === 'active' && grant.source_type === 'checkout' && renewsMs !== null) {
      entry.renews = Math.floor(renewsMs / 1000);
    } else if (endsMs !== null) {
      entry.ends = Math.floor(endsMs / 1000);
    }
  }
  return entry;
}

/** 多源权益确定性归约：
 *  1. 逐条计算惰性有效状态，按 target_skill 归约出最高优先级来源；
 *  2. 若存在有效 '*' 全站通票，按当前目录 paidSkills 展开合并（不向 CLI 泄漏字面 '*'）；
 *  3. 输出 { activeSkills, hasAllAccess, subscriptions, effectiveByTarget }。 */
export function reduceEffectiveEntitlements(grants, paidSkills = [], now = new Date()) {
  const byTarget = new Map();
  for (const grant of grants) {
    const eff = effectiveGrantStatus(grant, now);
    if (eff === 'revoked') continue;
    const enriched = { ...grant, effectiveStatus: eff };
    byTarget.set(grant.target_skill, pickBetter(byTarget.get(grant.target_skill), enriched));
  }

  const wildcard = byTarget.get('*') ?? null;
  const hasAllAccess = Boolean(wildcard && ACCESS_GRANTING_STATUSES.has(wildcard.effectiveStatus));

  const resolvedPerSkill = new Map();
  for (const [target, grant] of byTarget.entries()) {
    if (target === '*') continue;
    resolvedPerSkill.set(target, grant);
  }
  if (wildcard && CLI_ACTIVE_STATUSES.has(wildcard.effectiveStatus)) {
    for (const paidSkill of paidSkills) {
      resolvedPerSkill.set(paidSkill, pickBetter(resolvedPerSkill.get(paidSkill), wildcard));
    }
  }

  const activeSkills = new Set();
  const subscriptions = [];
  for (const skill of [...resolvedPerSkill.keys()].sort()) {
    const grant = resolvedPerSkill.get(skill);
    if (ACCESS_GRANTING_STATUSES.has(grant.effectiveStatus)) activeSkills.add(skill);
    if (CLI_ACTIVE_STATUSES.has(grant.effectiveStatus)) {
      subscriptions.push(toCliSubscription(skill, grant));
    }
  }

  return {
    activeSkills,
    hasAllAccess,
    subscriptions,
    effectiveByTarget: byTarget,
  };
}

/** 判定用户现有 grants 是否已通过单品或 '*' lifetime 覆盖 targetSkill（防止兑换码被浪费）。 */
export function isCoveredByLifetime(grants, targetSkill) {
  return grants.some(
    (grant) =>
      grant.status === 'lifetime' &&
      !grant.revoked_at &&
      (grant.target_skill === '*' || grant.target_skill === targetSkill),
  );
}

/** 校验管理员手动授/撤权入参。
 *  @param {unknown} body
 *  @returns {{ok:true,value:{email:string,targetSkill:string,status:'lifetime'|'active'|'canceling'|'past_due',plan:string,expiresAt:Date|null,note:string|null}}|{ok:false,error:'invalid_field',message:string}} */
export function validateGrantInput(body) {
  const reject = (message) => ({ ok: false, error: 'invalid_field', message });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reject('请求体须为 JSON 对象。');
  const email = normalizeEmail(body.email);
  if (!email) return reject('邮箱格式无效。');
  const targetSkill = body.skill ?? body.target_skill;
  if (!isTargetSkill(targetSkill)) return reject('skill 无效（须为规范名或 *）。');
  const status = body.status ?? 'lifetime';
  if (!ENTITLEMENT_STATUSES.has(status) || status === 'revoked') return reject('status 须为 lifetime/active/canceling/past_due。');
  const plan = body.plan === undefined || body.plan === null ? (status === 'lifetime' ? 'lifetime' : 'manual') : body.plan;
  if (typeof plan !== 'string' || !PLAN_RE.test(plan)) return reject('plan 无效。');
  let expiresAt = null;
  if (body.expires_at !== undefined && body.expires_at !== null) {
    const parsed = new Date(body.expires_at);
    if (Number.isNaN(parsed.getTime())) return reject('expires_at 无效。');
    expiresAt = parsed;
  }
  if (status === 'lifetime' && expiresAt !== null) return reject('lifetime 权益不得设置 expires_at。');
  if (status === 'canceling' && expiresAt === null) return reject('canceling 权益必须设置 expires_at。');
  let note = null;
  if (body.note !== undefined && body.note !== null) {
    if (typeof body.note !== 'string' || body.note.length > 500 || CONTROL.test(body.note)) return reject('note 无效。');
    note = body.note.trim() || null;
  }
  return { ok: true, value: { email, targetSkill, status, plan, expiresAt, note } };
}

/** 校验管理员批量制码入参。
 *  @param {unknown} body
 *  @returns {{ok:true,value:{targetSkill:string,count:number,grantStatus:'lifetime'|'active',plan:string,durationDays:number|null,expiresAt:Date|null,note:string|null}}|{ok:false,error:'invalid_field',message:string}} */
export function validateMintCodesInput(body) {
  const reject = (message) => ({ ok: false, error: 'invalid_field', message });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reject('请求体须为 JSON 对象。');
  const targetSkill = body.skill ?? body.target_skill;
  if (!isTargetSkill(targetSkill)) return reject('skill 无效（须为规范名或 *）。');
  const count = body.count === undefined ? 1 : body.count;
  if (!Number.isSafeInteger(count) || count < 1 || count > MINT_CODES_MAX) return reject(`count 须为 1–${MINT_CODES_MAX} 的整数。`);
  const grantStatus = body.grant_status ?? 'lifetime';
  if (grantStatus !== 'lifetime' && grantStatus !== 'active') return reject('grant_status 须为 lifetime 或 active。');
  let durationDays = null;
  if (grantStatus === 'active') {
    if (!Number.isSafeInteger(body.duration_days) || body.duration_days < 1 || body.duration_days > 3650) {
      return reject('active 兑换码须提供 1–3650 天的 duration_days。');
    }
    durationDays = body.duration_days;
  } else if (body.duration_days !== undefined && body.duration_days !== null) {
    return reject('lifetime 兑换码不得设置 duration_days。');
  }
  const plan = body.plan === undefined || body.plan === null ? (grantStatus === 'lifetime' ? 'lifetime' : 'pass') : body.plan;
  if (typeof plan !== 'string' || !PLAN_RE.test(plan)) return reject('plan 无效。');
  let expiresAt = null;
  if (body.expires_at !== undefined && body.expires_at !== null) {
    const parsed = new Date(body.expires_at);
    if (Number.isNaN(parsed.getTime())) return reject('expires_at 无效。');
    expiresAt = parsed;
  }
  let note = null;
  if (body.note !== undefined && body.note !== null) {
    if (typeof body.note !== 'string' || body.note.length > 500 || CONTROL.test(body.note)) return reject('note 无效。');
    note = body.note.trim() || null;
  }
  return { ok: true, value: { targetSkill, count, grantStatus, plan, durationDays, expiresAt, note } };
}
