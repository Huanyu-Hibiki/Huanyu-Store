import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';

const url = process.env.STORE_URL || 'http://127.0.0.1:3000';

function resolveBrowserLaunchOptions() {
  const envPath = process.env.CHROME_PATH || process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  if (envPath && existsSync(envPath)) {
    return { executablePath: envPath, headless: true };
  }
  const candidates =
    process.platform === 'darwin'
      ? [
          '/Applications/ego lite.app/Contents/MacOS/ego lite',
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
        ]
      : process.platform === 'win32'
        ? [
            'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
            'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          ]
        : ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/microsoft-edge'];
  const found = candidates.find((p) => existsSync(p));
  if (found) return { executablePath: found, headless: true };
  return { channel: 'msedge', headless: true };
}

const browser = await chromium.launch(resolveBrowserLaunchOptions());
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
  const consoleErrors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  // 1. 首页：品牌名 Skillhub、无网址、无环宇、旗舰「朱白 · huanyu-sigil」、双主题 + 中英文切换
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.brand-name')).toHaveText('Skillhub');
  await expect(page).toHaveTitle('SkillHub · 焕羽 AI Agent Skills 商店');
  await expect(page.locator('#flagship-title')).toHaveText('朱白 · huanyu-sigil');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  await expect(page.locator('html')).toHaveAttribute('data-locale', 'zh');

  const textZh = await page.evaluate(() => document.body.innerText);
  expect(textZh.includes('环宇')).toBe(false);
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

  // 4. 独立商品页 /store/huanyu-sigil 双栏对比 + 7 组 Logo 案例展柜 + 画卷检视台 + 英文切换
  await page.goto(`${url}/store/huanyu-sigil`, { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle('朱白 · huanyu-sigil');
  await expect(page.locator('h1')).toHaveText('朱白 · huanyu-sigil');
  await expect(page.locator('.edition-card.oss')).toBeVisible();
  await expect(page.locator('.edition-card.pro')).toBeVisible();
  await expect(page.locator('.edition-card.oss .cmd-copy').first()).toBeVisible();
  await expect(page.locator('.showcase-card')).toHaveCount(7);

  // 点击第一个案例打开全屏宣纸画卷检视台，验证 Markdown 提示词复制、案例切换与视图切换
  await page.locator('.showcase-card').first().click();
  const inspector = page.locator('.sigil-inspector');
  await expect(inspector).toBeVisible();
  await expect(inspector.locator('#sigil-inspector-title')).toHaveText('焕羽');
  const mdCopyBtn = inspector.locator('.md-prompt-box .md-copy-btn');
  await mdCopyBtn.click();
  await expect(mdCopyBtn).toContainText('已复制');
  const railInstallCopy = inspector.locator('.cmd-block-card .md-copy-btn');
  await expect(railInstallCopy).toBeVisible();
  // 依次遍历全部 5 个案例。案例 03 山脊线的 ink 与 darkSurface 同为 #141414：
  // 复制 ink 后恰有一个色块显示 ✓——这是与 dev/prod 运行模式无关的重复 key 守卫
  //（下方 consoleErrors 断言里的 React 重复 key 告警只在 next dev 下输出）。
  // 再切到案例 04：其 ink 必须显示自身色值，而非上一案例遗留的 ✓（同步快照，不自动重试）。
  // 验证 Portal + 底层 inert + Toast 层级高于检视台
  const layerCheck = await page.evaluate(() => {
    const insp = document.querySelector('.sigil-inspector');
    const frame = document.querySelector('.page-frame');
    const toast = document.querySelector('.toast');
    return {
      parentTag: insp?.parentElement?.tagName,
      frameInert: frame?.hasAttribute('inert') ?? false,
      toastZ: toast ? Number(getComputedStyle(toast).zIndex) : 0,
      inspZ: insp ? Number(getComputedStyle(insp).zIndex) : 0,
    };
  });
  expect(layerCheck.parentTag).toBe('BODY');
  expect(layerCheck.frameInert).toBe(true);
  expect(layerCheck.toastZ).toBeGreaterThan(layerCheck.inspZ);

  // 键盘 Enter 连续切换案例不得强夺焦点回外层容器
  const nextBtn = inspector.getByRole('button', { name: '下一个案例' });
  const expectedNames = ['Huanyu Editor', '巷口面包', '野径', '山脊线', '张记五金修配', '李姐早餐铺'];
  const inkSwatch = inspector.locator('.rail-swatch-btn[title^="ink:"]');
  let copiedAt = 0;
  for (const name of expectedNames) {
    await nextBtn.focus();
    await page.keyboard.press('Enter');
    await expect(inspector.locator('#sigil-inspector-title')).toHaveText(name);
    const activeLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    expect(activeLabel).toBe('下一个案例');
    if (name === '山脊线') {
      await expect(inspector.locator('.rail-swatch-btn')).toHaveCount(4);
      copiedAt = Date.now();
      await inkSwatch.click();
      await expect(inspector.locator('.rail-swatch-btn span', { hasText: '✓' })).toHaveCount(1);
    }
    if (name === '张记五金修配') {
      const span = await inkSwatch.locator('span').textContent();
      expect(Date.now() - copiedAt, '须在 2200ms 复制窗口内快照，否则断言空洞').toBeLessThan(2000);
      expect(span, '切换案例后不得显示上一案例遗留的 ✓').toBe('#2B3A4A');
    }
  }
  await inspector.getByRole('tab', { name: '亮暗与触点' }).click();
  await expect(inspector.getByText('App Icon / 浅底')).toBeVisible();
  await expect(inspector.locator('[role="tabpanel"]')).toBeVisible();
  await expect(inspector.getByRole('button', { name: '放大画幅' })).toBeDisabled();

  await inspector.getByRole('tab', { name: '16px & 裸奔' }).click();
  const microBg = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.lod-micro-strip')).backgroundColor,
  );
  expect(microBg).toBe('rgb(252, 249, 242)');

  await page.keyboard.press('Escape');
  await expect(inspector).toHaveCount(0);

  // 玄墨模式下打开案例 05 山脊线 → 切宣纸浅底，必须保持显式浅宣纸色而非深炭黑
  await page.locator('.theme-toggle').click();
  await page.locator('.showcase-card').nth(4).click();
  await expect(inspector).toBeVisible();
  await inspector.getByRole('button', { name: '宣纸浅底' }).click();
  const inkPaperBg = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.inspector-artboard')).backgroundColor,
  );
  expect(inkPaperBg).toBe('rgb(252, 249, 242)');
  await page.keyboard.press('Escape');
  await expect(inspector).toHaveCount(0);
  await page.locator('.theme-toggle').click();

  await page.locator('.lang-toggle').click();
  await expect(page).toHaveTitle('Zhubai · huanyu-sigil');
  await expect(page.getByText('Verified Logo Showcase')).toBeVisible();
  await page.locator('.lang-toggle').click();
  await expect(page).toHaveTitle('朱白 · huanyu-sigil');

  expect(errors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  checks.push({ viewport: 'desktop', status: 'passed' });
  await context.close();

  // 5. 移动端 390px：首页 + 商品页 + 打开画卷检视台 + /cli 步骤条竖排无横向溢出
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const mPage = await mobile.newPage();
  await mPage.goto(url, { waitUntil: 'domcontentloaded' });
  expect(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mPage.goto(`${url}/store/huanyu-sigil`, { waitUntil: 'domcontentloaded' });
  expect(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mPage.locator('.showcase-card').first().click();
  await expect(mPage.locator('.sigil-inspector')).toBeVisible();
  expect(
    await mPage.evaluate(() => {
      const el = document.querySelector('.sigil-inspector');
      return el ? el.scrollWidth <= el.clientWidth + 1 : false;
    }),
  ).toBe(true);
  await mPage.keyboard.press('Escape');

  await mPage.goto(`${url}/cli`, { waitUntil: 'domcontentloaded' });
  expect(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const cliMobileDir = await mPage.evaluate(() =>
    getComputedStyle(document.querySelector('.cli-steps-ruler')).flexDirection,
  );
  expect(cliMobileDir).toBe('column');
  checks.push({ viewport: 'mobile', status: 'passed' });
  await mobile.close();

  await mkdir('evidence/next', { recursive: true });
  await writeFile('evidence/next/interaction-report.json', JSON.stringify({ checks }, null, 2));
  console.log('huanyu-skillhub desktop + mobile + i18n UI verification passed.');
} finally {
  await browser.close();
}
