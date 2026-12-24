// 验证“已发布在线链接”在真实手机视口下可打开、主视觉加载、能进入单人营业且无控制台错误。
// 用法：node tests/live-check.mjs https://xxx.doubao.link/app/xxx
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const outDir = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../artifacts');
const url = process.argv[2];
if (!url) { console.error('usage: node tests/live-check.mjs <url>'); process.exit(2); }
const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  const t = m.text();
  // 宿主平台（doubao.link）注入的 SSR 外壳、评论 SDK 与统计脚本，与本游戏代码无关，单独记录不判失败
  const loc = (m.location()?.url || '');
  if (/Permissions policy violation: unload/.test(t) || /internal-api-lark-api|feishu\.cn|bytescm\.com/.test(loc + t)) { hostNoise.push(t); return; }
  errs.push('console: ' + t);
});
const hostNoise = [];
const res = { url, checks: [], errors: errs };
const check = (name, ok, extra = '') => { res.checks.push({ name, ok: !!ok, extra }); console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (extra ? ' — ' + extra : '')); };
try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  check('页面 HTTP 可达', resp && resp.status() === 200, 'status=' + (resp && resp.status()));
  await page.waitForSelector('#soloBtn', { state: 'visible', timeout: 25000 });
  check('手机视口显示主菜单', true);
  await page.waitForFunction(() => { const i = document.querySelector('.cover img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => {});
  const cover = await page.evaluate(() => { const i = document.querySelector('.cover img'); return i ? { w: i.naturalWidth, complete: i.complete } : null; });
  check('主视觉 assets/cover.jpg 已加载', cover && cover.complete && cover.w > 0, JSON.stringify(cover));
  await page.touchscreen.tap(195, 780).catch(() => {});
  await page.locator('#soloBtn').tap({ force: true });
  await page.waitForTimeout(1800);
  const game = await page.evaluate(() => ({ menuHidden: document.getElementById('menu').classList.contains('hidden'), joystick: !!document.getElementById('joystick') && getComputedStyle(document.getElementById('joystick')).display !== 'none', interact: (document.getElementById('interactBtn')?.textContent || '').trim(), day: document.getElementById('dayVal')?.textContent }));
  res.hostNoise = hostNoise.length;
  check('进入营业场景（菜单关闭且摇杆可见）', game.menuHidden && game.joystick, JSON.stringify(game));
  check('游戏内无控制台错误', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.mkdirSync(outDir, { recursive: true });
  await page.screenshot({ path: path.join(outDir, '10-live-mobile.png') });
} catch (e) {
  check('脚本执行未抛异常', false, e.message);
}
res.ok = res.checks.every((c) => c.ok);
console.log(JSON.stringify({ ok: res.ok, failed: res.checks.filter((c) => !c.ok).map((c) => c.name) }));
await browser.close();
process.exit(res.ok ? 0 : 1);
