import fs from 'node:fs';
const p = process.argv[2];
let html = fs.readFileSync(p + '/index.html', 'utf8');
html = html.replace(/<script>[\s\S]*?<\/script>/, '<script type="module" src="./game.js"></script>');
html = html.replace('<title>星光合伙铺 · 双人合作经营</title>', '<title>星光合伙铺 3D · 双人合作经营</title>');
html = html.replace('<meta name="theme-color" content="#182a32">', '<meta name="theme-color" content="#f2b077">');
html = html.replace('<canvas id="game" aria-label="星光合伙铺游戏地图"></canvas>', '<canvas id="game" aria-label="星光合伙铺 3D 小店"></canvas>\n<div id="vignette"></div>\n<div id="loadingTag" class="pill" style="position:fixed;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 10px);transform:translateX(-50%);z-index:70;font-size:12px;pointer-events:none">正在搭建 3D 小店…</div>');
html = html.replace('</style>', `#vignette{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at 50% 46%,rgba(255,255,255,0) 52%,rgba(26,18,44,.36) 100%)}
#game{background:#f2b077}
.screen{background:radial-gradient(circle at 50% -10%,#ffd9a8,#e9805a 72%)}
#lobby{background:radial-gradient(circle at 50% -10%,#ffe4bb,#e9805a 80%)}
#loadingTag.done{display:none}
#interactLabel{font-size:12px;line-height:1.18;display:block;max-width:82px}
.interact span{font-size:22px}
.order .patience i{background:#5cc584}
#toast{top:16%}
.cover .coverFallback{font-size:56px}
</style>`);
html = html.replace('<span class="badge">📱 手机触屏可玩</span>', '<span class="badge">🎮 真 3D 场景</span><span class="badge">📱 手机触屏可玩</span>');
html = html.replace('一起种菜、做菜、招呼客人，把街角小铺经营成小镇传说。<br>两个人的每一次分工，都会变成实实在在的收益。', '3D 小镇小店：一起种菜、掌勺、上架、收银，把街角小铺经营成小镇传说。<br>两个人实时联机，一个人的每一次分工都会变成看得见的 3D 收益。');
fs.writeFileSync(p + '/3d/index.html', html);
console.log('3d/index.html bytes', html.length, 'has module script:', html.includes('type="module" src="./game.js"'));
