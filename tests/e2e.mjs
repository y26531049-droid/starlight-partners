import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const projectRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
// 目标为本机 8787 且尚无服务时，自动拉起只读静态服务器，保证 `node tests/e2e.mjs` 单命令可跑
let previewServer = null;
if (/^http:\/\/127\.0\.0\.1:8787\//.test(url)) {
  const alive = async () => fetch(url).then((r) => r.ok).catch(() => false);
  if (!(await alive())) {
    previewServer = spawn(process.execPath, [path.join(projectRoot, 'tests', 'serve.mjs'), projectRoot, '8787'], { stdio: 'ignore' });
    for (let i = 0; i < 60 && !(await alive()); i++) await new Promise((r) => setTimeout(r, 150));
  }
}
const outDir = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../artifacts');
fs.mkdirSync(outDir, { recursive: true });
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--use-fake-ui-for-media-stream'] });

// ============ A. 手机视口单人完整循环 ============
const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const a = await ctxA.newPage();
const errsA = [];
a.on('pageerror', e => errsA.push(e.message));
a.on('console', m => { if (m.type() === 'error') errsA.push(m.text()); });
await a.goto(url, { waitUntil: 'load' });
await a.waitForTimeout(700);
await a.screenshot({ path: path.join(outDir, '01-mobile-menu.png') });
ok('首页加载 + 主视觉', await a.locator('.cover img').evaluate(el => el.complete && el.naturalWidth > 800));
await a.tap('#soloBtn');
await a.waitForTimeout(500);
ok('单人开局进入游戏', await a.evaluate(() => window.__starlight.scene === 'game' && window.__starlight.state.phase === 'playing'));
const x0 = await a.evaluate(() => window.__starlight.state.players.p1.x);
await a.keyboard.down('d'); await a.waitForTimeout(450); await a.keyboard.up('d');
const x1 = await a.evaluate(() => window.__starlight.state.players.p1.x);
ok('键盘移动改变角色位置', x1 > x0 + 20, `${x0.toFixed(0)} → ${x1.toFixed(0)}`);
// 摇杆真实触控拖动
const jb = await a.locator('#joystick').boundingBox();
const y0 = await a.evaluate(() => window.__starlight.state.players.p1.y);
await a.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await a.mouse.down(); await a.mouse.move(jb.x + jb.width / 2, jb.y + 8, { steps: 4 }); await a.waitForTimeout(420); await a.mouse.up();
const y1 = await a.evaluate(() => window.__starlight.state.players.p1.y);
ok('触屏摇杆推动角色移动', y1 < y0 - 20, `${y0.toFixed(0)} → ${y1.toFixed(0)}`);

// 农田：播种 → 浇水 → 等待成熟 → 收获（真实按 E / 点情境按钮）
await a.evaluate(() => { const s = window.__starlight.state; s.players.p1.x = 840; s.players.p1.y = 228; });
await a.waitForTimeout(250);
const seedLabel1 = await a.locator('#interactLabel').textContent();
ok('靠近空田出现播种情境按钮', seedLabel1.includes('播种'), seedLabel1);
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
let s = await a.evaluate(() => window.__starlight.state);
const rain = s.weather.id === 'rain' || s.upgrades.includes('irrigation');
ok('播种写入农田状态', s.plots[0].crop === 'carrot' && (s.plots[0].watered === rain), JSON.stringify(s.plots[0]));
if (!s.plots[0].watered) { await a.locator('#interactBtn').click(); await a.waitForTimeout(150); s = await a.evaluate(() => window.__starlight.state); ok('浇水激活生长', s.plots[0].watered === true); }
const carrotBefore = s.pantry.carrot;
await a.waitForFunction(() => window.__starlight.state.plots[0].ready, null, { timeout: 22000 });
await a.waitForTimeout(200);
const lbl = await a.locator('#interactLabel').textContent();
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
s = await a.evaluate(() => window.__starlight.state);
ok('作物成熟并收获进入共享储藏', lbl.includes('收获') && s.pantry.carrot === carrotBefore + 2 && s.stats.harvested === 2, `${lbl}; carrot ${carrotBefore}→${s.pantry.carrot}`);

// 采集莓果丛
const berryBefore = s.pantry.berry;
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 790; p.y = 548; });
await a.waitForTimeout(250);
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
s = await a.evaluate(() => window.__starlight.state);
ok('采集莓果丛', s.pantry.berry === berryBefore + 2 && s.nodes[0].remaining > 0, `berry ${berryBefore}→${s.pantry.berry}`);

// 烹饪：打开食谱 → 选汤 → 去厨房 → 开始 → 等待 → 取菜 → 上架
await a.tap('#recipeBtn'); await a.waitForTimeout(200);
await a.locator('#recipeGrid .recipe').first().click(); await a.waitForTimeout(200);
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 180; p.y = 265; });
await a.waitForTimeout(250);
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
s = await a.evaluate(() => window.__starlight.state);
ok('厨房开始烹饪并扣除食材', !!s.stove.active && s.stove.active.recipe === 'soup', JSON.stringify(s.stove.active));
await a.waitForFunction(() => window.__starlight.state.stove.active?.ready === true, null, { timeout: 9000 });
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
s = await a.evaluate(() => window.__starlight.state);
ok('出锅取菜到手上', s.players.p1.hand === 'soup' && s.stove.active === null, String(s.players.p1.hand));
await a.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 510; p.y = 270; });
await a.waitForTimeout(250);
const shelfBefore = s.shelf.soup;
await a.locator('#interactBtn').click(); await a.waitForTimeout(150);
s = await a.evaluate(() => window.__starlight.state);
ok('成品上架且手上清空', s.shelf.soup === shelfBefore + 1 && s.players.p1.hand === null, `shelf ${shelfBefore}→${s.shelf.soup}`);

// 接待：等到有顾客到柜台（若订单不是浓汤补一份对应库存作为测试夹具）
await a.waitForFunction(() => window.__starlight.state.customers.some(c => c.status === 'waiting'), null, { timeout: 18000 });
await a.evaluate(() => { const s = window.__starlight.state; const c = s.customers.filter(c => c.status === 'waiting').sort((x, y) => x.queueId - y.queueId)[0]; s.shelf[c.order] = Math.max(1, s.shelf[c.order] || 0); const p = s.players.p1; p.x = 420; p.y = 462; });
await a.waitForTimeout(300);
const coinsBefore = await a.evaluate(() => window.__starlight.state.coins);
const servedBefore = await a.evaluate(() => window.__starlight.state.stats.served);
const counterLbl = await a.locator('#interactLabel').textContent();
await a.locator('#interactBtn').click(); await a.waitForTimeout(200);
s = await a.evaluate(() => window.__starlight.state);
ok('柜台接待顾客并结算收入', s.stats.served === servedBefore + 1 && s.coins > coinsBefore, `${counterLbl}; coins ${coinsBefore}→${s.coins}`);

// 双人连单小费（模拟搭档 p2 交替接待，仅逻辑验证）
const comboResult = await a.evaluate(() => {
  const st = window.__starlight, s = st.state;
  s.combo = 0; s.comboTimer = 5; s.lastServer = 'p1';
  s.players.p1.x = 360; s.players.p1.y = 480; s.players.p2 = { id: 'p2', name: '搭档', x: 420, y: 472, color: '#68a9a0', input: { x: 0, y: 0 }, hand: 'soup', emote: '', emoteTime: 0, boost: 0, selectedRecipe: 'soup', selectedSeed: 'carrot', connected: true };
  s.customers = s.customers.filter(c => c.status !== 'waiting'); s.customers.push({ id: 'testc', queueId: 1, x: 420, y: 490, targetX: 420, targetY: 490, status: 'waiting', order: 'soup', patience: 30, maxPatience: 30, critic: false, color: '#888', name: '测试邻居' });
  const before = s.coins; st.doInteraction('p2');
  return { tip: s.coins - before, combo: s.combo, served: s.stats.served };
});
ok('双人交替接待触发连单小费', comboResult.combo === 1 && comboResult.tip >= 21 && comboResult.tip <= 23, JSON.stringify(comboResult));

// 污渍清理 + 事件 + 浣熊
s = await a.evaluate(() => { const s = window.__starlight.state; s.spills.push({ id: 'sp1', x: 360, y: 560 }); s.players.p1.x = 360; s.players.p1.y = 560; return { spills: s.spills.length, coins: s.coins }; });
await a.waitForTimeout(250);
await a.locator('#interactBtn').click(); await a.waitForTimeout(200);
const spillAfter = await a.evaluate(() => ({ spills: window.__starlight.state.spills.length, clean: window.__starlight.state.stats.cleaned, coins: window.__starlight.state.coins }));
ok('清理污渍', spillAfter.spills === s.spills - 1 && spillAfter.clean === 1 && spillAfter.coins === s.coins + 2, JSON.stringify(spillAfter));
s = await a.evaluate(() => { const s = window.__starlight.state; s.raccoon = { x: 1050, y: 395, active: true, timer: 20 }; s.players.p1.x = 1050; s.players.p1.y = 405; return { coins: s.coins, berry: s.pantry.berry }; });
await a.waitForTimeout(300);
await a.locator('#interactBtn').click(); await a.waitForTimeout(200);
const racAfter = await a.evaluate(() => ({ active: window.__starlight.state.raccoon.active, coins: window.__starlight.state.coins, berry: window.__starlight.state.pantry.berry }));
ok('赶走浣熊获得奖励', racAfter.active === false && racAfter.coins === s.coins + 8 && racAfter.berry === s.berry + 2, JSON.stringify(racAfter));

// 打烊 → 选升级 → 下一天
await a.screenshot({ path: path.join(outDir, '02-mobile-gameplay.png') });
await a.evaluate(() => { const s = window.__starlight.state; s.target = 1; s.timeLeft = 0.2; });
await a.waitForSelector('#summaryModal:not(.hidden)', { timeout: 5000 });
ok('倒计时结束进入打烊结算', await a.evaluate(() => window.__starlight.state.phase === 'summary'));
await a.screenshot({ path: path.join(outDir, '03-mobile-summary.png') });
const upName = await a.locator('#upgradeGrid .upgrade').first().locator('b').textContent();
await a.locator('#upgradeGrid .upgrade').first().click(); await a.waitForTimeout(250);
ok('选择永久升级', await a.evaluate(() => !!window.__starlight.state.selectedUpgrade), upName);
await a.locator('#nextDayBtn').click(); await a.waitForTimeout(500);
s = await a.evaluate(() => window.__starlight.state);
ok('进入第 2 天并重置日状态', s.day === 2 && s.phase === 'playing' && s.timeLeft > 100 && s.stats.served === 0, `day=${s.day} time=${s.timeLeft.toFixed(0)}`);
await a.reload({ waitUntil: 'load' }); await a.waitForTimeout(500);
const contVisible = await a.locator('#continueBtn').isVisible();
await a.locator('#continueBtn').click(); await a.waitForTimeout(500);
s = await a.evaluate(() => window.__starlight.state);
ok('刷新后继续本地存档', contVisible && s.day === 2 && s.upgrades.length >= 1, `day=${s.day} upgrades=${s.upgrades.join(',')}`);
ok('手机单人流程无控制台错误', errsA.length === 0, errsA.slice(0, 3).join(' | '));
await ctxA.close();

// ============ B. 双人免服务器 WebRTC 联机 ============
const ctxH = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const ctxG = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const host = await ctxH.newPage(), guest = await ctxG.newPage();
const errsB = [];
for (const [pg, tag] of [[host, 'H'], [guest, 'G']]) { pg.on('pageerror', e => errsB.push(tag + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !m.text().includes('favicon')) errsB.push(tag + ': ' + m.text()); }); }
await host.goto(url, { waitUntil: 'load' }); await guest.goto(url, { waitUntil: 'load' });
await host.waitForTimeout(400); await guest.waitForTimeout(400);
await host.fill('#playerName', '阿星');
await host.tap('#createBtn');
await host.waitForSelector('#manualModal:not(.hidden)');
await host.waitForFunction(() => document.getElementById('hostOffer').value.length > 40, null, { timeout: 12000 });
const offer = await host.inputValue('#hostOffer');
ok('房主生成 WebRTC 邀请码', offer.length > 100, `${offer.length} 字符`);
await guest.fill('#playerName', '小月');
await guest.tap('#joinBtn'); await guest.waitForTimeout(200);
await guest.tap('#openGuestRtc'); await guest.waitForTimeout(200);
await guest.fill('#guestOffer', offer);
await guest.tap('#makeAnswer');
await guest.waitForFunction(() => document.getElementById('guestAnswer').value.length > 40, null, { timeout: 12000 });
const answer = await guest.inputValue('#guestAnswer');
ok('搭档生成回应码', answer.length > 100, `${answer.length} 字符`);
await host.fill('#hostAnswer', answer);
await host.tap('#finishHost');
await host.waitForFunction(() => !!window.__starlight.state?.players?.p2, null, { timeout: 15000 });
ok('P2P 直连并加入房间', await host.evaluate(() => !!window.__starlight.net?.connected && window.__starlight.state.players.p2.name === '小月'));
await guest.waitForFunction(() => window.__starlight.scene === 'lobby', null, { timeout: 8000 });
ok('搭档端进入等待大厅', await guest.evaluate(() => window.__starlight.scene === 'lobby' && window.__starlight.state.players.p2?.name === '小月'));
await host.screenshot({ path: path.join(outDir, '04-host-lobby.png') });
await host.tap('#startMatchBtn');
await host.waitForFunction(() => window.__starlight.state?.phase === 'playing', null, { timeout: 5000 });
await guest.waitForFunction(() => window.__starlight.scene === 'game' && window.__starlight.state?.phase === 'playing', null, { timeout: 5000 });
ok('两人同步进入营业', true);
// 搭档移动 → 房主看到 p2 坐标变化
const gx0 = await host.evaluate(() => window.__starlight.state.players.p2.x);
await guest.keyboard.down('d'); await guest.waitForTimeout(500); await guest.keyboard.up('d');
await host.waitForFunction(x => window.__starlight.state.players.p2.x > x + 25, gx0, { timeout: 3000 });
const gx1 = await host.evaluate(() => window.__starlight.state.players.p2.x);
ok('搭档移动实时同步到房主', gx1 > gx0 + 25, `${gx0.toFixed(0)} → ${gx1.toFixed(0)}`);
// 房主种田 → 搭档看到共享状态
await host.evaluate(() => { const p = window.__starlight.state.players.p1; p.x = 960; p.y = 228; });
await host.waitForTimeout(300);
await host.keyboard.press('e'); await host.waitForTimeout(400);
await guest.waitForFunction(() => !!window.__starlight.state.plots[1].crop, null, { timeout: 3000 });
ok('房主操作同步到搭档（种植）', true);
// 搭档走到柜台接待：先等顾客，房主准备匹配库存
await host.waitForFunction(() => window.__starlight.state.customers.some(c => c.status === 'waiting'), null, { timeout: 18000 });
await host.evaluate(() => { const s = window.__starlight.state; const c = s.customers.filter(c => c.status === 'waiting').sort((x, y) => x.queueId - y.queueId)[0]; s.shelf[c.order] = Math.max(1, s.shelf[c.order] || 0); });
// 搭档用方向键自然走过去（从 500,560 → 420,460）
await guest.keyboard.down('w'); await guest.waitForTimeout(590); await guest.keyboard.up('w');
await guest.keyboard.down('a'); await guest.waitForTimeout(950); await guest.keyboard.up('a');
await guest.waitForTimeout(500);
const guestLbl = await guest.locator('#interactLabel').textContent();
const coinsH0 = await host.evaluate(() => window.__starlight.state.coins);
const servedH0 = await host.evaluate(() => window.__starlight.state.stats.served);
await guest.tap('#interactBtn'); await host.waitForTimeout(600);
const afterServe = await host.evaluate(() => ({ coins: window.__starlight.state.coins, served: window.__starlight.state.stats.served, last: window.__starlight.state.lastServer }));
ok('搭档接待顾客由房主权威结算并同步', afterServe.served === servedH0 + 1 && afterServe.coins > coinsH0 && afterServe.last === 'p2', `${guestLbl}; ${JSON.stringify(afterServe)}`);
await host.screenshot({ path: path.join(outDir, '05-host-playing.png') });
await guest.screenshot({ path: path.join(outDir, '06-guest-playing.png') });
// 鼓励搭档
await guest.evaluate(() => { const s = window.__starlight.net; });
await guest.tap('#emoteBtn'); await guest.waitForTimeout(500);
ok('鼓励互动同步（boost）', await host.evaluate(() => window.__starlight.state.players.p2.boost > 0));
await host.evaluate(() => { const s = window.__starlight.state; s.target = 1; s.timeLeft = 0.2; });
await guest.waitForSelector('#summaryModal:not(.hidden)', { timeout: 5000 });
ok('两人同步进入打烊结算', await guest.evaluate(() => window.__starlight.state.phase === 'summary'));
await host.locator('#upgradeGrid .upgrade').first().click(); await host.waitForTimeout(500);
await guest.waitForSelector('#nextDayBtn:not([disabled])', { timeout: 3000 });
await host.locator('#nextDayBtn').click();
await guest.waitForFunction(() => window.__starlight.state.day === 2 && window.__starlight.state.phase === 'playing', null, { timeout: 4000 });
ok('双人同步进入第 2 天', true);
await host.screenshot({ path: path.join(outDir, '07-host-day2.png') });
ok('双人联机流程无控制台错误', errsB.length === 0, errsB.slice(0, 4).join(' | '));
await ctxH.close(); await ctxG.close();

// ============ C. 桌面端视觉检查 ============
const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const d = await ctxD.newPage(); await d.goto(url, { waitUntil: 'load' }); await d.waitForTimeout(600);
await d.screenshot({ path: path.join(outDir, '08-desktop-menu.png') });
await d.click('#soloBtn'); await d.waitForTimeout(800);
await d.screenshot({ path: path.join(outDir, '09-desktop-game.png') });
await ctxD.close();

await browser.close();
const failed = results.filter(r => !r.pass);
fs.writeFileSync(path.join(outDir, 'e2e-results.json'), JSON.stringify({ ranAt: new Date().toISOString(), url, total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\nSUMMARY ${results.length - failed.length}/${results.length} passed`);
if (previewServer) previewServer.kill();
process.exit(failed.length ? 1 : 0);
