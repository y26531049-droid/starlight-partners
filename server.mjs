// 局域网 / 本机预览服务器：默认服务 3d/（three.js 3D 版）；若 3d/ 不存在则回退服务仓库根（v1 2D 版）。
// 用法：node server.mjs [port]   —— 手机同一 Wi-Fi 打开控制台打印的 http://<局域网IP>:<port> 即可双人联机。
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root0 = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 8787);
const is3d = fs.existsSync(path.join(root0, '3d', 'index.html'));
const root = is3d ? path.join(root0, '3d') : root0;
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/healthz') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true, mode: is3d ? '3d' : '2d', app: 'starlight-partners' })); }
    const rel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    const file = path.join(root, !rel || rel === 'index.html' ? 'index.html' : rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    const cache = /\.(html|js)$/.test(file) ? 'no-store' : 'no-cache';
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': cache });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(404); res.end('not found'); }
});
server.listen(port, '0.0.0.0', () => {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
  console.log(`星光合伙铺已启动（${is3d ? '3D 版 · three.js WebGL' : 'v1 2D 版 · Canvas'}，WebRTC 手动握手 + 可选 Supabase 房间码）`);
  console.log(`  本机：http://127.0.0.1:${port}`);
  for (const ip of ips) console.log(`  同一 Wi-Fi 手机：http://${ip}:${port}`);
});
