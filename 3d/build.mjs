import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const header = `/* 星光合伙铺 3D · 由 src/ 拼装（logic_core + vis_world + vis_actors + main3d），请勿直接手改 */
let THREE;
try{
  const rd=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.text()});
  const [ta,tb]=await Promise.all([rd('./vendor/three.p1.js'),rd('./vendor/three.p2.js')]);
  THREE=await import(URL.createObjectURL(new Blob([ta+tb],{type:'text/javascript'})));
}catch(e){
  console.warn('本地 three.js 加载失败，回退国内镜像',e);
  THREE=await import('https://registry.npmmirror.com/three/0.160.0/files/build/three.module.min.js');
}`;
const parts = ['logic_core.js','vis_world.js','vis_actors.js','main3d.js'].map(f => fs.readFileSync(path.join(dir,'src',f),'utf8'));
const out = [header, ...parts].join('\n\n');
fs.writeFileSync(path.join(dir,'game.js'), out);
fs.writeFileSync(path.join(process.env.TEMP||'.','starlight3d-check.mjs'), out);
console.log('game.js bytes', out.length, 'lines', out.split('\n').length);
