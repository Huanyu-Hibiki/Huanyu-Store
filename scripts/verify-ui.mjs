import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const url = process.env.STORE_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const checks = [];

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. 首页：品牌名 Skillhub、无网址、无环宇、无中点、双主题 + 中英文切换
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.brand-name')).toHaveText('Skillhub');
  await expect(page).toHaveTitle('SkillHub · 焕羽 AI Agent Skills 商店');
  await expect(page.locator('#flagship-title')).toHaveText('huanyu-sigil');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  await expect(page.locator('html')).toHaveAttribute('data-locale', 'zh');

  const textZh = await page.evaluate(() => document.body.innerText);
  expect(textZh.includes('环宇')).toBe(false);
  expect(textZh.includes('·')).toBe(false);
  expect(textZh.includes('skills.huanyu.dev')).toBe(false);

  // 语言切换 zh -> en -> zh
  await page.locator('.lang-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-locale', 'en');
  await expect(page).toHaveTitle('SkillHub · Huanyu AI Agent Skills Store');
  await expect(page.locator('#hero-title')).toContainText('Pro');
  await page.locator('.lang-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-locale', 'zh');
  await expect(page).toHaveTitle('SkillHub · 焕羽 AI Agent Skills 商店');

  // 主题切换 paper -> ink -> paper
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ink');
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');

  // 2. 无密码邮箱登录抽屉与键盘关闭
  await page.locator('.nav-btn-account').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#auth-email')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // 3. CLI 命令复制
  await page.getByRole('button', { name: '复制登录命令' }).click();
  await expect(page.getByRole('button', { name: '已复制登录命令' })).toBeVisible();

  // 4. 独立商品页 /store/huanyu-sigil 双栏对比 + 案例切换 + 英文切换
  await page.goto(`${url}/store/huanyu-sigil`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('h1')).toHaveText('huanyu-sigil');
  await expect(page.locator('.edition-card.oss')).toBeVisible();
  await expect(page.locator('.edition-card.pro')).toBeVisible();
  await page.getByRole('button', { name: /案例 02：继承子体产品/ }).click();
  await expect(page.getByText('examples/02-personal-product-pulsepad/dist/')).toBeVisible();
  await page.locator('.lang-toggle').click();
  await expect(page.getByText('Verified Delivery Examples')).toBeVisible();
  await page.locator('.lang-toggle').click();

  expect(errors).toEqual([]);
  checks.push({ viewport: 'desktop', status: 'passed' });
  await context.close();

  // 5. 移动端无横向溢出
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const mPage = await mobile.newPage();
  await mPage.goto(url, { waitUntil: 'domcontentloaded' });
  expect(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mPage.goto(`${url}/store/huanyu-sigil`, { waitUntil: 'domcontentloaded' });
  expect(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  checks.push({ viewport: 'mobile', status: 'passed' });
  await mobile.close();

  await mkdir('evidence/next', { recursive: true });
  await writeFile('evidence/next/interaction-report.json', JSON.stringify({ checks }, null, 2));
  console.log('huanyu-skillhub desktop + mobile + i18n UI verification passed.');
} finally {
  await browser.close();
}
