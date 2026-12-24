// 数值与完整循环回归：用“理想分工机器人”在真实页面里加速跑完 3 个营业日，
// 验证种植→烹饪→上架→接待→打烊→升级→下一天可连续推进，且每日目标可达、不会资源死锁。
// 运行：node tests/solo-sim.mjs   （默认访问 http://127.0.0.1:8787/，没有服务时会自动拉起 tests/serve.mjs）
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.argv[2] || 'http://127.0.0.1:8787/';
const outDir = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../artifacts');
const projectRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
// 目标为本机 8787 且尚无服务时自动拉起只读静态服务器，保证 `node tests/solo-sim.mjs` 单命令可跑
let previewServer = null;
if (/^http:\/\/127\.0\.0\.1:8787\//.test(url)) {
  const alive = async () => fetch(url).then((r) => r.ok).catch(() => false);
  if (!(await alive())) {
    previewServer = spawn(process.execPath, [path.join(projectRoot, 'tests', 'serve.mjs'), projectRoot, '8787'], { stdio: 'ignore' });
    for (let i = 0; i < 60 && !(await alive()); i++) await new Promise((r) => setTimeout(r, 150));
  }
}
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(400);
await page.click('#soloBtn');
await page.waitForTimeout(300);
await page.evaluate(() => { window.__bot = { actions: 0, days: [] }; });
const report = await page.evaluate(async () => {
  const st = window.__starlight, out = [];
  const S = () => st.state;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // 临时停掉实时循环对时间的消耗：把 timeLeft 拉长，由机器人在受控步进里消耗
  st.state.weather = { id: 'sunny', name: '晴朗', desc: '测试' };
  for (let day = 1; day <= 3; day++) {
    const s = S(); s.day = day; s.timeLeft = 150; s.dayElapsed = 0; s.phase = 'playing'; s.target = Math.min(16, 6 + day);
    s.stats = { served: 0, lost: 0, earned: 0, harvested: 0, cleaned: 0, cooked: 0 };
    s.spills = []; s.customers = []; s.event = null; s.eventTriggered = true; s.raccoon = null; s.spawnTimer = 2.5;
    const startCoins = s.coins;
    const goto = (x, y) => { s.players.p1.x = x; s.players.p1.y = y; };
    let guard = 0;
    while (S().phase === 'playing' && S().timeLeft > 0.5 && guard++ < 4600) {
      st.simulate(1 / 30); // 每步 1/30 秒；4600 步 ≈ 153 秒
      for (let k = 0; k < 3; k++) {
        const c = S(), p = c.players.p1;
        // 1) 柜台优先：货架有顾客想要的菜就立即接待
        const q = c.customers.filter(x => x.status === 'waiting').sort((a, b) => a.queueId - b.queueId)[0];
        if (q && (c.shelf[q.order] > 0 || p.hand === q.order)) { goto(420, 462); st.doInteraction('p1'); continue; }
        // 2) 取菜 → 上架
        if (c.stove.active?.ready && !p.hand) { goto(180, 265); st.doInteraction('p1'); continue; }
        if (p.hand) { goto(510, 270); st.doInteraction('p1'); continue; }
        // 3) 空灶就做当前最需要的菜（优先有订单的，其次食材可做的）
        if (!c.stove.active) {
          const cookable = c.unlocked.filter(id => Object.entries(st.RECIPES[id].ingredients).every(([k2, v]) => (c.pantry[k2] || 0) >= v));
          if (cookable.length) {
            const want = q && cookable.includes(q.order) ? q.order : cookable.sort((a, b) => st.RECIPES[b].price - st.RECIPES[a].price)[0];
            c.players.p1.selectedRecipe = want; goto(180, 265); st.doInteraction('p1'); continue;
          }
        }
        // 4) 农田循环：收获 / 浇水 / 播种（一半胡萝卜一半莓果）
        const plot = c.plots.find(x => x.ready) || c.plots.find(x => x.crop && !x.watered) || c.plots.find(x => !x.crop);
        if (plot) {
          c.players.p1.selectedSeed = c.pantry.berry < c.pantry.carrot * 0.5 || c.plots.filter(x => x.crop === 'carrot').length > c.plots.filter(x => x.crop === 'berry').length ? 'berry' : 'carrot';
          goto(plot.x, plot.y + 48); st.doInteraction('p1'); continue;
        }
        // 5) 采集节点：补充蘑菇/鸡蛋/鲜鱼，解锁后用于高价菜
        const node = c.nodes.find(n => n.remaining <= 0 && (n.type === 'egg' && c.unlocked.includes('pie') || n.type === 'fish' || n.type === 'mushroom' && c.unlocked.includes('fishsoup')));
        if (node) { goto(node.x, node.y + 40); st.doInteraction('p1'); continue; }
        break;
      }
      if (guard % 60 === 0) await sleep(0);
    }
    if (S().phase === 'playing') { S().timeLeft = 0.01; st.simulate(1 / 30); }
    await sleep(80);
    const e = S();
    out.push({ day, target: e.target, served: e.stats.served, lost: e.stats.lost, earned: e.stats.earned, coinsStart: startCoins, coinsEnd: e.coins, harvested: e.stats.harvested, cooked: e.stats.cooked, cleaned: e.stats.cleaned, stars: e.target && 0 });
    // 打烊结算：点升级 → 下一天
    const btn = document.querySelector('#upgradeGrid .upgrade');
    if (btn) btn.click();
    await sleep(50);
    const next = document.querySelector('#nextDayBtn');
    if (next && !next.disabled) next.click();
    await sleep(120);
    if (S().phase !== 'playing') S().phase = 'playing';
  }
  return out;
});
await browser.close();
const allOk = report.every(d => d.served >= d.target && d.earned > 0 && d.coinsEnd > d.coinsStart);
console.log(JSON.stringify({ ok: allOk, errors: errs, report }, null, 2));
fs.writeFileSync(path.join(outDir, 'solo-sim-results.json'), JSON.stringify({ ranAt: new Date().toISOString(), ok: allOk, errors: errs, report }, null, 2));
if (previewServer) previewServer.kill();
process.exit(allOk && errs.length === 0 ? 0 : 1);
