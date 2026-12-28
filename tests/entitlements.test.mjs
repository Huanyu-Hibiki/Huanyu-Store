import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { migrate } from '../scripts/migrate.mjs';
import { loadLocalEnv, resetDatabase, startDevServer } from './helpers.mjs';

loadLocalEnv();
const testUrl = process.env.TEST_DATABASE_URL;
const skip = testUrl ? false : 'TEST_DATABASE_URL 未设置，跳过权益与兑换码集成测试';
process.env.PUBLISHER_EMAILS = 'publisher@example.com';

const outboxDir = mkdtempSync(path.join(tmpdir(), 'huanyu-store-ent-mail-'));
const outbox = path.join(outboxDir, 'outbox.jsonl');
const blobDir = mkdtempSync(path.join(tmpdir(), 'huanyu-store-ent-blob-'));
delete process.env.BLOB_READ_WRITE_TOKEN;
process.env.FAKE_BLOB_DIR = blobDir;
let server;

if (testUrl) {
  test.before(async () => {
    delete process.env.RESEND_API_KEY;
    process.env.FAKE_MAIL_OUTBOX = outbox;
    await migrate(testUrl);
    server = await startDevServer(testUrl);
  });
  test.after(async () => {
    if (server) await server.stop();
    rmSync(outboxDir, { recursive: true, force: true });
    rmSync(blobDir, { recursive: true, force: true });
  });
  test.beforeEach(async () => {
    await resetDatabase(testUrl);
    writeFileSync(outbox, '');
  });
}

async function post(pathname, body, { cookie, token } = {}) {
  const res = await fetch(`${server.base}${pathname}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: server.base,
      ...(cookie ? { cookie } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { res, data: await res.json().catch(() => null) };
}

function readOutbox() {
  return readFileSync(outbox, 'utf8').split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

async function webSessionOf(email) {
  await post('/api/auth/code', { email });
  const code = readOutbox().filter((m) => m.to === email).at(-1)?.text.match(/\b(\d{6})\b/)?.[1];
  const verified = await post('/api/auth/verify', { email, code });
  assert.equal(verified.res.status, 200);
  return verified.res.headers.getSetCookie().find((c) => c.startsWith('__Host-huanyu_session=')).split(';')[0];
}

async function cliTokenOf(email) {
  const device = await post('/api/cli/device', { client_name: 'hy-test', platform: process.platform });
  const cookie = await webSessionOf(email);
  await post('/api/cli/approve', { user_code: device.data.user_code, approve: true }, { cookie });
  const polled = await post('/api/cli/token', { device_code: device.data.device_code });
  return { token: polled.data.token, cookie };
}

test('完整闭源 Pro 交付闭环：402 → 批量制码 → 并发双兑防竞态 → /auth/me 与 200 下载 → 吊销回 402', { skip }, async () => {
  const pub = await cliTokenOf('publisher@example.com');
  const buyer = await cliTokenOf('buyer@example.com');

  // 1. 注册双版本商品并发布闭源 Pro 包
  const prodRes = await fetch(`${server.base}/api/store/products/huanyu-sigil`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${pub.token}` },
    body: JSON.stringify({ name: 'huanyu-sigil', free: 'huanyu-sigil', paid: 'huanyu-sigil-pro', listed: true }),
  });
  assert.equal(prodRes.status, 200);
  const proBytes = gzipSync(Buffer.from('pro closed-source payload'));
  const pubRes = await fetch(`${server.base}/api/store/publish`, {
    method: 'POST',
    headers: {
      'content-type': 'application/gzip',
      'x-skill-name': 'huanyu-sigil-pro',
      'x-skill-version': '1.0.0',
      'x-content-sha256': createHash('sha256').update(proBytes).digest('hex'),
      authorization: `Bearer ${pub.token}`,
    },
    body: proBytes,
  });
  assert.equal(pubRes.status, 200);

  // 2. 买家未兑换前下载 402
  const before = await fetch(`${server.base}/api/store/download/huanyu-sigil-pro?format=tar.gz`, {
    headers: { authorization: `Bearer ${buyer.token}` },
    redirect: 'error',
  });
  assert.equal(before.status, 402);

  // 3. 发布者批量生成 2 个兑换码；并发双兑第一个码恰一个 200 一个 409
  const minted = await post('/api/store/codes', { skill: 'huanyu-sigil-pro', count: 2, grant_status: 'lifetime' }, { token: pub.token });
  assert.equal(minted.res.status, 200);
  assert.equal(minted.data.codes.length, 2);

  const [r1, r2] = await Promise.all([
    post('/api/account/redeem', { code: minted.data.codes[0].code }, { cookie: buyer.cookie }),
    post('/api/account/redeem', { code: minted.data.codes[0].code }, { cookie: buyer.cookie }),
  ]);
  assert.deepEqual([r1.res.status, r2.res.status].sort(), [200, 409]);

  // 4. 已有 lifetime 再兑第二个码：返回 409 already_entitled 且不消耗第二个码
  const noWaste = await post('/api/account/redeem', { code: minted.data.codes[1].code }, { cookie: buyer.cookie });
  assert.equal(noWaste.res.status, 409);
  assert.equal(noWaste.data.error, 'already_entitled');

  // 5. /api/auth/me 与 200 闭源下载立刻生效
  const me = await (await fetch(`${server.base}/api/auth/me`, { headers: { authorization: `Bearer ${buyer.token}` } })).json();
  assert.equal(me.subscriptions.some((s) => s.skill === 'huanyu-sigil-pro' && s.status === 'lifetime'), true);
  const dl = await fetch(`${server.base}/api/store/download/huanyu-sigil-pro?format=tar.gz`, {
    headers: { authorization: `Bearer ${buyer.token}` },
    redirect: 'error',
  });
  assert.equal(dl.status, 200);
  assert.deepEqual(Buffer.from(await dl.arrayBuffer()), proBytes);

  // 6. 吊销后立回 402，且非合法 UUID/email 查询参数严格返回 400
  const badFilter = await fetch(`${server.base}/api/store/entitlements?email=not-an-email`, {
    headers: { authorization: `Bearer ${pub.token}` },
  });
  assert.equal(badFilter.status, 400);
  const badBatch = await fetch(`${server.base}/api/store/codes?batch_id=bad-uuid`, {
    headers: { authorization: `Bearer ${pub.token}` },
  });
  assert.equal(badBatch.status, 400);

  const revoked = await fetch(`${server.base}/api/store/entitlements`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${pub.token}` },
    body: JSON.stringify({ email: 'buyer@example.com', skill: 'huanyu-sigil-pro', reason: '退款撤权' }),
  });
  assert.equal(revoked.status, 200);
  const after = await fetch(`${server.base}/api/store/download/huanyu-sigil-pro?format=tar.gz`, {
    headers: { authorization: `Bearer ${buyer.token}` },
    redirect: 'error',
  });
  assert.equal(after.status, 402);
});
