// 局域网 / 本机预览服务器：同时服务仓库根目录与 dist/，方便手机在同一 Wi-Fi 下打开。
// 用法：node server.mjs [port]
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 8787);
const distIndex = path.join(root, 'dist', 'index.html');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/healthz') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true, cloud: fs.existsSync(distIndex), app: 'starlight-partners' })); }
    let rel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    if (!rel || rel === 'index.html') {
      res.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(fs.existsSync(distIndex) ? distIndex : path.join(root, 'index.html')));
    }
    let base = root;
    if (rel.startsWith('assets/') && fs.existsSync(distIndex)) {
      const inDist = path.join(root, 'dist', rel);
      if (fs.existsSync(inDist)) base = path.join(root, 'dist');
    }
    const file = path.join(base, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(404); res.end('not found'); }
});
server.listen(port, '0.0.0.0', () => {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
  console.log(`星光合伙铺已启动（${fs.existsSync(distIndex) ? '已注入 Supabase 配置' : 'WebRTC 免服务器模式'}）`);
  console.log(`  本机：http://127.0.0.1:${port}`);
  for (const ip of ips) console.log(`  同一 Wi-Fi 手机：http://${ip}:${port}`);
});
