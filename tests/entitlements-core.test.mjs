import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRedemptionCode,
  normalizeRedemptionCode,
  hashRedemptionCode,
  codeHintOf,
  reduceEffectiveEntitlements,
  isCoveredByLifetime,
  validateGrantInput,
  validateMintCodesInput,
} from '../lib/entitlements-core.mjs';

const NOW = new Date('2026-12-28T12:00:00Z');
const FUTURE = new Date('2027-06-01T00:00:00Z');
const PAST = new Date('2026-01-01T00:00:00Z');

test('兑换码生成、归一化、哈希与末位 hint：去易混字符、大小写/空格/横杠容错', () => {
  const code = generateRedemptionCode();
  assert.match(code, /^HY-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  assert.equal(normalizeRedemptionCode(`  ${code.toLowerCase().replace(/-/g, ' ')}  `), code);
  assert.equal(normalizeRedemptionCode('not-a-code'), null);
  const hash1 = hashRedemptionCode(code);
  const hash2 = hashRedemptionCode(code.toLowerCase());
  assert.match(hash1, /^[0-9a-f]{64}$/);
  assert.equal(hash1, hash2);
  assert.equal(codeHintOf(code), `HY-…-${code.slice(-4)}`);
});

test('reduceEffectiveEntitlements：多源并存按优先级归约，退款/吊销单源不误伤有效买断，过期惰性降级', () => {
  const grants = [
    { target_skill: 'huanyu-sigil-pro', status: 'revoked', plan: 'monthly', expires_at: FUTURE, renews_at: null, ends_at: null, revoked_at: NOW, source_type: 'checkout' },
    { target_skill: 'huanyu-sigil-pro', status: 'lifetime', plan: 'lifetime', expires_at: null, renews_at: null, ends_at: null, revoked_at: null, source_type: 'redemption' },
    { target_skill: 'expired-pro', status: 'active', plan: 'monthly', expires_at: PAST, renews_at: null, ends_at: PAST, revoked_at: null, source_type: 'redemption' },
    { target_skill: 'active-pro', status: 'active', plan: 'yearly', expires_at: FUTURE, renews_at: FUTURE, ends_at: null, revoked_at: null, source_type: 'checkout' },
  ];
  const result = reduceEffectiveEntitlements(grants, ['huanyu-sigil-pro', 'expired-pro', 'active-pro'], NOW);
  assert.equal(result.activeSkills.has('huanyu-sigil-pro'), true, 'lifetime 胜过同 skill 已吊销来源');
  assert.equal(result.activeSkills.has('expired-pro'), false, '已过 expires_at 惰性失效');
  assert.equal(result.activeSkills.has('active-pro'), true);
  assert.deepEqual(
    result.subscriptions.map((s) => [s.skill, s.status]),
    [['active-pro', 'active'], ['huanyu-sigil-pro', 'lifetime']],
  );
  const activeEntry = result.subscriptions.find((s) => s.skill === 'active-pro');
  assert.equal(activeEntry.renews, Math.floor(FUTURE.getTime() / 1000));
  const lifetimeEntry = result.subscriptions.find((s) => s.skill === 'huanyu-sigil-pro');
  assert.equal(lifetimeEntry.renews, undefined);
  assert.equal(lifetimeEntry.ends, undefined);
});

test('reduceEffectiveEntitlements：全站通票 * 自动按目录 paidSkills 展开，不把字面 * 漏给 CLI', () => {
  const grants = [
    { target_skill: '*', status: 'lifetime', plan: 'all-access', expires_at: null, renews_at: null, ends_at: null, revoked_at: null, source_type: 'manual' },
  ];
  const result = reduceEffectiveEntitlements(grants, ['huanyu-sigil-pro', 'other-pro'], NOW);
  assert.equal(result.hasAllAccess, true);
  assert.equal(result.activeSkills.has('huanyu-sigil-pro'), true);
  assert.equal(result.activeSkills.has('other-pro'), true);
  assert.deepEqual(
    result.subscriptions.map((s) => s.skill).sort(),
    ['huanyu-sigil-pro', 'other-pro'],
    'CLI 只认精确 skill 名，必须展开且不得出现 *',
  );
});

test('isCoveredByLifetime：单品 lifetime 或全站 * lifetime 均视为已覆盖（防浪费兑换码）', () => {
  const single = [{ target_skill: 'huanyu-sigil-pro', status: 'lifetime', revoked_at: null, expires_at: null }];
  assert.equal(isCoveredByLifetime(single, 'huanyu-sigil-pro'), true);
  assert.equal(isCoveredByLifetime(single, 'other-pro'), false);
  const wildcard = [{ target_skill: '*', status: 'lifetime', revoked_at: null, expires_at: null }];
  assert.equal(isCoveredByLifetime(wildcard, 'huanyu-sigil-pro'), true);
  assert.equal(isCoveredByLifetime(wildcard, '*'), true);
  const revoked = [{ target_skill: 'huanyu-sigil-pro', status: 'revoked', revoked_at: NOW, expires_at: null }];
  assert.equal(isCoveredByLifetime(revoked, 'huanyu-sigil-pro'), false);
});

test('validateGrantInput 与 validateMintCodesInput 边界校验', () => {
  const goodGrant = validateGrantInput({ email: ' Buyer@Example.COM ', skill: 'huanyu-sigil-pro', status: 'lifetime', note: '闲鱼#1024' });
  assert.equal(goodGrant.ok, true);
  assert.equal(goodGrant.value.email, 'buyer@example.com');
  assert.equal(goodGrant.value.targetSkill, 'huanyu-sigil-pro');

  assert.equal(validateGrantInput({ email: 'bad', skill: 'huanyu-sigil-pro', status: 'lifetime' }).ok, false);
  assert.equal(validateGrantInput({ email: 'a@b.co', skill: 'BadName', status: 'lifetime' }).ok, false);
  assert.equal(validateGrantInput({ email: 'a@b.co', skill: '*', status: 'lifetime' }).ok, true);
  assert.equal(validateGrantInput({ email: 'a@b.co', skill: 'huanyu-sigil-pro', status: 'lifetime', expires_at: FUTURE.toISOString() }).ok, false, 'lifetime 不得带 expires_at');
  assert.equal(validateGrantInput({ email: 'a@b.co', skill: 'huanyu-sigil-pro', status: 'canceling' }).ok, false, 'canceling 必须带 expires_at');

  const goodMint = validateMintCodesInput({ skill: 'huanyu-sigil-pro', count: 5, grant_status: 'lifetime', note: '首批早鸟' });
  assert.equal(goodMint.ok, true);
  assert.equal(goodMint.value.count, 5);
  assert.equal(validateMintCodesInput({ skill: 'huanyu-sigil-pro', count: 101 }).ok, false, '单批上限 100');
  assert.equal(validateMintCodesInput({ skill: 'huanyu-sigil-pro', count: 1, grant_status: 'active' }).ok, false, 'active 兑换码须提供 duration_days');
  assert.equal(validateMintCodesInput({ skill: 'huanyu-sigil-pro', count: 1, grant_status: 'active', duration_days: 365 }).ok, true);
});
