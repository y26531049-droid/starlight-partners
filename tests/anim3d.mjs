// 3D 烹饪动画 / 碰撞 / 行走 专项验证脚本（node tests/anim3d.mjs）
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const projectRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const url = 'http://127.0.0.1:8787/';
let srv = null;
const alive = await fetch(url).then(r => r.ok).catch(() => false);
if (!alive) { srv = spawn(process.execPath, [path.join(projectRoot, 'tests', 'serve.mjs'), path.join(projectRoot, '3d'), '8787'], { stdio: 'ignore' }); for (let i = 0; i < 40 && !(await fetch(url).then(r => r.ok).catch(() => false)); i++) await new Promise(r => setTimeout(r, 150)); }
const outDir = path.join(projectRoot, 'artifacts3d'); fs.mkdirSync(outDir, { recursive: true });
const res = [];
const ok = (n, p, d = '') => { res.push({ n, p: !!p, d }); console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${d ? ' — ' + d : ''}`); };
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const a = await ctx.newPage();
const errs = [];
a.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
a.on('console', m => { if (m.type() === 'error' && !m.text().includes('favicon')) { errs.push(m.text()); console.log('CONSOLE', m.text().slice(0, 300)); } });
await a.goto(url, { waitUntil: 'load' });
await a.waitForFunction(() => !!window.__starlight, null, { timeout: 30000 });
await a.waitForTimeout(800);
await a.tap('#soloBtn'); await a.waitForTimeout(500);

// —— 碰撞：实体阻挡 / 门洞通行 / 卡进实体自动脱困 ——
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 700; p.y = 200; });
await a.waitForTimeout(150);
await a.keyboard.down('d'); await a.waitForTimeout(650); await a.keyboard.up('d');
let p1 = await a.evaluate(() => ({ x: window.__starlight.state.players.p1.x, y: window.__starlight.state.players.p1.y }));
ok('东墙挡住人物（不穿墙）', p1.x <= 718 && p1.x >= 700, `x=${p1.x.toFixed(1)}`);
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 690; p.y = 405; });
await a.waitForTimeout(150);
await a.keyboard.down('d'); await a.waitForTimeout(900); await a.keyboard.up('d');
p1 = await a.evaluate(() => window.__starlight.state.players.p1.x);
ok('从门洞走出店外', p1 > 760, `x=${p1.toFixed(1)}`);
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 420; p.y = 520; });
await a.waitForTimeout(150);
await a.keyboard.down('w'); await a.waitForTimeout(520); await a.keyboard.up('w');
p1 = await a.evaluate(() => window.__starlight.state.players.p1.y);
ok('柜台挡住人物（不穿柜）', p1 >= 450 && p1 <= 458, `y=${p1.toFixed(1)}`);
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 510; p.y = 240; });
await a.waitForTimeout(350);
const un = await a.evaluate(() => { const p = window.__starlight.state.players.p1; return { x: p.x, y: p.y }; });
ok('卡进实体自动脱困', un.y >= 284 || un.x <= 421 || un.x >= 599 || un.y <= 196, `(${un.x.toFixed(0)},${un.y.toFixed(0)})`);

// —— 做饭动画 ——
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 180; p.y = 268; });
await a.waitForTimeout(250);
await a.screenshot({ path: path.join(outDir, 'anim-0-stove-idle.png') });
await a.evaluate(() => window.__starlight.doInteraction('p1'));
await a.waitForTimeout(650);
await a.screenshot({ path: path.join(outDir, 'anim-1-cook-start.png') });
const st1 = await a.evaluate(() => !!window.__starlight.state.stove.active && !window.__starlight.state.stove.active.ready);
ok('烹饪开始', st1);
await a.waitForTimeout(2200);
await a.screenshot({ path: path.join(outDir, 'anim-2-cook-mid.png') });
await a.waitForFunction(() => window.__starlight.state.stove.active?.ready === true, null, { timeout: 12000 });
await a.waitForTimeout(350);
await a.screenshot({ path: path.join(outDir, 'anim-3-ready.png') });
await a.evaluate(() => window.__starlight.doInteraction('p1'));
await a.waitForTimeout(450);
const hd = await a.evaluate(() => window.__starlight.state.players.p1.hand);
ok('出锅取菜到手上', hd === 'soup', String(hd));
await a.screenshot({ path: path.join(outDir, 'anim-4-hold.png') });
// 端着菜走两步看持菜行走
await a.keyboard.down('s'); await a.waitForTimeout(420); await a.keyboard.up('s');
await a.screenshot({ path: path.join(outDir, 'anim-5-hold-walk.png') });
// 上架
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 510; p.y = 290; });
await a.waitForTimeout(400);
await a.evaluate(() => window.__starlight.doInteraction('p1'));
await a.waitForTimeout(300);
const afterShelf = await a.evaluate(() => ({ shelf: window.__starlight.state.shelf.soup, hand: window.__starlight.state.players.p1.hand }));
ok('货架旁上架成功', afterShelf.hand === null, JSON.stringify(afterShelf));

// 走路姿态连拍（桌面视口更清晰）
const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const d = await ctxD.newPage(); await d.goto(url, { waitUntil: 'load' }); await d.waitForFunction(() => !!window.__starlight, null, { timeout: 30000 }); await d.waitForTimeout(800);
await d.click('#soloBtn'); await d.waitForTimeout(900);
await d.keyboard.down('d'); await d.waitForTimeout(430);
await d.screenshot({ path: path.join(outDir, 'anim-6-desktop-walk.png') });
await d.keyboard.up('d');
await d.click('#recipeBtn'); await d.waitForTimeout(200); await d.locator('#recipeGrid .recipe').first().click(); await d.waitForTimeout(200);
await d.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 180; p.y = 268; });
await d.waitForTimeout(300);
await d.evaluate(() => window.__starlight.doInteraction('p1'));
await d.waitForTimeout(700);
await d.screenshot({ path: path.join(outDir, 'anim-7-desktop-cook.png') });
const info = await d.evaluate(() => ({ ...window.__starlight.renderer.info.render }));
console.log('render info', JSON.stringify(info));
ok('无控制台错误', errs.length === 0, errs.slice(0, 3).join(' | '));
await browser.close(); if (srv) srv.kill();
const failed = res.filter(r => !r.p);
console.log(`SUMMARY ${res.length - failed.length}/${res.length}`);
process.exit(failed.length ? 1 : 0);
