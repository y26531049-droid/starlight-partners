// 3D 版云端构建：把 3d/ 复制为 dist3d/ 并注入 SUPABASE_URL / SUPABASE_ANON_KEY，得到可启用「6 位房间码」联机的发布目录。
// 用法（PowerShell）：
//   $env:SUPABASE_URL='https://<project-ref>.supabase.co'
//   $env:SUPABASE_ANON_KEY='sb_publishable_xxx'   # 只能填 anon / publishable key，禁止 service_role / sb_secret_*
//   node scripts/build3d.mjs
//   lark-cli apps +deploy --dir ./dist3d --app-id app_17mmagnsnht
// 不设置环境变量时，dist3d/ 仍是「WebRTC 手动握手直连」完整可用版本。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, '3d');
const out = path.join(root, 'dist3d');
const url = (process.env.SUPABASE_URL || '').trim();
const key = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
if (/sb_secret_|service_role|eyJ.*service_role/.test(key)) { console.error('拒绝构建：SUPABASE_ANON_KEY 检测到 secret / service_role 密钥，前端只能使用 anon 或 sb_publishable_ 公钥。'); process.exit(1); }
if ((url && !/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(url)) || (url && !key) || (!url && key)) { console.error('参数不完整：SUPABASE_URL 需形如 https://xxx.supabase.co，且必须同时提供 SUPABASE_ANON_KEY。'); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const gamePath = path.join(out, 'game.js');
let js = fs.readFileSync(gamePath, 'utf8');
const esc = (s) => JSON.stringify(s).slice(1, -1);
if (url) {
  if (!js.includes("const SUPABASE_URL='%%SUPABASE_URL%%'")) { console.error('未在 3d/game.js 中找到占位符，请先执行 node 3d/build.mjs'); process.exit(1); }
  js = js.replace('%%SUPABASE_URL%%', esc(url)).replace('%%SUPABASE_ANON_KEY%%', esc(key));
}
fs.writeFileSync(gamePath, js);
console.log(`dist3d/ 构建完成：${url ? '已注入 Supabase 配置（6 位房间码通道启用）' : '未设置环境变量 → WebRTC 手动握手直连模式（功能完整）'}`);
console.log('发布：lark-cli apps +deploy --dir ./dist3d --app-id app_17mmagnsnht');
