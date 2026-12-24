// 构建：把公开环境变量注入 index.html → dist/index.html，并复制 assets。
// 用法（PowerShell）：$env:SUPABASE_URL='https://xxx.supabase.co'; $env:SUPABASE_ANON_KEY='sb_publishable_xxx'; node scripts/build.mjs
// 未提供变量时原样保留占位符，游戏自动使用 WebRTC 免服务器直连。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
const esc = (v) => v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/</g, '\\u003c');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const url = (process.env.SUPABASE_URL || '').trim();
const key = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
if (key.startsWith('sb_secret') || key.includes('service_role')) {
  throw new Error('拒绝构建：检测到 service_role / secret key，只能注入 anon 或 publishable key。');
}
html = html.replace('%%SUPABASE_URL%%', esc(url)).replace('%%SUPABASE_ANON_KEY%%', esc(key));
fs.writeFileSync(path.join(dist, 'index.html'), html);
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });
console.log(JSON.stringify({ built: 'dist/index.html', cloudEnabled: url.startsWith('http') && key.length > 20, bytes: Buffer.byteLength(html) }));
