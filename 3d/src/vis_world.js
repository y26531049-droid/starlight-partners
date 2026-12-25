/* ============================================================
   星光合伙铺 3D · 视觉层 A：渲染器 / 程序化贴图 / 静态 3D 世界
   （与 logic_core.js 同处一个模块；2D 逻辑坐标 → 3D 坐标换算 W2=1/50）
   ============================================================ */
const IS_LOW=(matchMedia('(pointer:coarse)').matches||innerWidth<760);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.1;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;

const world=new THREE.Scene();
world.background=new THREE.Color('#f2a66e');
world.fog=new THREE.Fog('#f6b884',28,72);
const view=new THREE.PerspectiveCamera(44,1,0.3,180);
view.position.set(6,14,12);
const W2=1/50,OCX=600,OCY=400;
const tx=x=>(x-OCX)*W2, tz=y=>(y-OCY)*W2, tl=v=>v*W2;
const lerp=(a,b,t)=>a+(b-a)*t;
const lerpAngle=(a,b,t)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t};
const std=o=>new THREE.MeshStandardMaterial(o);

/* ---------- 程序化贴图（全部本地 canvas 生成，不依赖任何外网素材） ---------- */
function tex(w,h,draw,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function rep(t,rx,ry){const c=t.clone();c.needsUpdate=true;c.repeat.set(rx,ry);return c}
function speckle(g,w,h,n,a,light=true){for(let i=0;i<n;i++){g.fillStyle=light?`rgba(255,255,255,${Math.random()*a})`:`rgba(0,0,0,${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}}
const TEX={};
TEX.grass=tex(512,512,(g,w,h)=>{
  g.fillStyle='#7dac68';g.fillRect(0,0,w,h);
  for(let i=0;i<220;i++){const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*30;g.fillStyle=Math.random()<.5?'rgba(98,146,82,.34)':'rgba(152,192,116,.28)';g.beginPath();g.ellipse(x,y,r,r*.62,Math.random()*3,0,7);g.fill()}
  for(let i=0;i<950;i++){g.strokeStyle=`rgba(${56+Math.random()*40|0},${108+Math.random()*48|0},${58+Math.random()*30|0},.5)`;g.lineWidth=1;const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*4-2,y-3-Math.random()*4);g.stroke()}
  for(let i=0;i<60;i++){g.fillStyle=Math.random()<.5?'#fff2c4':'#ffdbe2';g.beginPath();g.arc(Math.random()*w,Math.random()*h,1.7,0,7);g.fill()}
},24,24);
TEX.floor=tex(512,512,(g,w,h)=>{
  const n=4,s=w/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i+j)%2?'#f7ecd7':'#e6b792';g.fillRect(i*s,j*s,s,s);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(i*s+5,j*s+5,s-10,12);g.fillStyle='rgba(90,50,25,.08)';g.fillRect(i*s+5,j*s+s-16,s-10,11)}
  g.strokeStyle='rgba(140,108,82,.5)';g.lineWidth=4;
  for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,h);g.stroke();g.beginPath();g.moveTo(0,i*s);g.lineTo(w,i*s);g.stroke()}
  speckle(g,w,h,1500,.05,false);speckle(g,w,h,900,.05,true);
});
TEX.wood=tex(256,256,(g,w,h)=>{
  g.fillStyle='#b8825a';g.fillRect(0,0,w,h);const planks=6,pw=w/planks;
  for(let i=0;i<planks;i++){g.fillStyle=['#b8825a','#ad7850','#c08b62','#a8734d'][i%4];g.fillRect(i*pw,0,pw,h);g.fillStyle='rgba(78,44,20,.55)';g.fillRect(i*pw,0,2,h);
    for(let k=0;k<14;k++){g.strokeStyle=`rgba(90,55,30,${.08+Math.random()*.12})`;g.lineWidth=1;g.beginPath();const x=i*pw+4+Math.random()*(pw-8);g.moveTo(x,0);g.lineTo(x+Math.random()*6-3,h);g.stroke()}}
  speckle(g,w,h,500,.05,false);
});
TEX.wall=tex(256,256,(g,w,h)=>{
  g.fillStyle='#f8ead2';g.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){g.fillStyle=`rgba(${228+Math.random()*22|0},${208+Math.random()*22|0},${176+Math.random()*22|0},.35)`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,20+Math.random()*32,10+Math.random()*22,Math.random()*3,0,7);g.fill()}
  speckle(g,w,h,700,.05,false);
},4,2);
TEX.soil=tex(256,256,(g,w,h)=>{
  g.fillStyle='#7a563c';g.fillRect(0,0,w,h);
  for(let y=14;y<h;y+=42){g.fillStyle='rgba(52,32,16,.32)';g.fillRect(0,y,w,9);g.fillStyle='rgba(170,124,86,.32)';g.fillRect(0,y+9,w,7)}
  speckle(g,w,h,1400,.10,true);speckle(g,w,h,600,.06,false);
});
TEX.rug=tex(512,256,(g,w,h)=>{
  g.fillStyle='#8e3d3e';g.fillRect(0,0,w,h);g.fillStyle='#b8544f';g.fillRect(18,16,w-36,h-32);
  g.strokeStyle='#f0c07a';g.lineWidth=6;g.strokeRect(30,26,w-60,h-52);g.strokeStyle='rgba(240,192,122,.55)';g.lineWidth=3;g.strokeRect(46,40,w-92,h-80);
  for(let i=0;i<7;i++){g.save();g.translate(90+i*55,h/2);g.rotate(Math.PI/4);g.strokeStyle='rgba(255,226,172,.55)';g.lineWidth=3;g.strokeRect(-14,-14,28,28);g.restore()}
  speckle(g,w,h,1200,.05,false);
});
TEX.awning=tex(256,64,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff1dc':'#d9574b';g.fillRect(i*32,0,32,h)}},1,1);
TEX.check=tex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e85a4f';g.fillRect(0,0,32,32);g.fillRect(32,32,32,32)},4,4);
TEX.sky=tex(32,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2c4f80');gr.addColorStop(.4,'#e8846b');gr.addColorStop(.62,'#ffc98a');gr.addColorStop(1,'#ffe4b4');g.fillStyle=gr;g.fillRect(0,0,w,h)},1,1);
TEX.glow=tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.32,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)},1,1);
TEX.board=tex(512,384,(g,w,h)=>{
  g.fillStyle='#8a6545';g.fillRect(0,0,w,h);g.fillStyle='#27453f';g.fillRect(18,18,w-36,h-36);
  g.fillStyle='#ffe9b5';g.textAlign='center';g.font='bold 54px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText('今日菜单',w/2,92);
  g.font='72px serif';g.fillText('🥣 🥗',w/2,196);g.fillText('🥧 🍲',w/2,286);
  g.font='bold 30px "PingFang SC",sans-serif';g.fillStyle='#ffd27a';g.fillText('欢迎光临 ✦',w/2,346);
},1,1);
TEX.sign=tex(512,144,(g,w,h)=>{
  g.fillStyle='#8a5a36';g.fillRect(0,0,w,h);g.strokeStyle='#ffe1a4';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle='#ffeec4';g.textAlign='center';g.font='bold 62px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText('✦ 星光合伙铺 ✦',w/2,92);
},1,1);
TEX.farmSign=tex(384,128,(g,w,h)=>{
  g.fillStyle='#8a5a36';g.fillRect(0,0,w,h);g.strokeStyle='#ffe1a4';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
  g.fillStyle='#ffeec4';g.textAlign='center';g.font='bold 52px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText('🌱 星光农场',w/2,84);
},1,1);
TEX.paint=tex(256,192,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffd9a0');gr.addColorStop(.55,'#ffb27a');gr.addColorStop(1,'#7dac68');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='#fff3d6';g.beginPath();g.arc(w*.72,h*.34,22,0,7);g.fill();
  g.fillStyle='#5d8a53';g.beginPath();g.moveTo(0,h);g.lineTo(70,h*.55);g.lineTo(140,h);g.closePath();g.fill();
  g.fillStyle='#4a7a4c';g.beginPath();g.moveTo(90,h);g.lineTo(175,h*.5);g.lineTo(256,h);g.closePath();g.fill();
  g.fillStyle='#fff1d8';g.fillRect(30,h*.62,90,42);
  g.fillStyle='#c9715a';g.beginPath();g.moveTo(18,h*.62);g.lineTo(75,h*.42);g.lineTo(132,h*.62);g.closePath();g.fill();
},1,1);

/* 脚底 / 家具接触阴影（柔和圆形暗斑，压住“飘”的感觉） */
TEX.blob=tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);gr.addColorStop(0,'rgba(18,10,6,.6)');gr.addColorStop(.5,'rgba(18,10,6,.3)');gr.addColorStop(1,'rgba(18,10,6,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
/* 环境反射：把天空+地面烘焙成 PMREM，供金属/玻璃/水面/地砖反射 */
const envTex=(()=>{const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.SphereGeometry(10,24,16),new THREE.MeshBasicMaterial({map:TEX.sky,side:THREE.BackSide})));
 const gnd=new THREE.Mesh(new THREE.CircleGeometry(9,24),new THREE.MeshBasicMaterial({color:0x9a8464}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-2;es.add(gnd);
 const t=pm.fromScene(es,0.02).texture;pm.dispose();return t})();

/* ---------- 材质 ---------- */
const soupMat=std({color:0xff9a3d,emissive:0xff6a1a,emissiveIntensity:.45,roughness:.3});
const pieMat=std({color:0xd99a4e,roughness:.7});
const MAT={
  floor:std({map:rep(TEX.floor,4.4,4.6),roughness:.5,metalness:.02}),
  wood:std({map:rep(TEX.wood,1.6,1),roughness:.78}),
  woodH:std({map:rep(TEX.wood,2.4,.5),roughness:.78}),
  woodV:std({map:rep(TEX.wood,.4,1.2),roughness:.8}),
  woodDark:std({color:0x7d5437,roughness:.82}),
  woodLight:std({color:0xdca66e,roughness:.72}),
  cream:std({color:0xfff3dd,roughness:.9}),
  wall:std({map:rep(TEX.wall,5,2),roughness:.95}),
  sage:std({color:0x8fae90,roughness:.86}),
  sageDark:std({color:0x6f9075,roughness:.86}),
  terracotta:std({color:0xc9715a,roughness:.82}),
  white:std({color:0xfbf6ec,roughness:.72}),
  metal:std({color:0xcfd6da,roughness:.3,metalness:.8}),
  dark:std({color:0x353c44,roughness:.55,metalness:.35}),
  iron:std({color:0x4b4f56,roughness:.6,metalness:.5}),
  glass:std({color:0xcfe9f0,roughness:.08,metalness:.1,transparent:true,opacity:.34}),
  leaf:std({color:0x4d8b55,roughness:.88,flatShading:true}),
  leafDark:std({color:0x3a7048,roughness:.9,flatShading:true}),
  leafLight:std({color:0x77b064,roughness:.88,flatShading:true}),
  soil:std({map:rep(TEX.soil,1,1),roughness:.98}),
  gold:std({color:0xf2b33d,roughness:.32,metalness:.7}),
  skin:std({color:0xf3c7a1,roughness:.72}),
  hairDark:std({color:0x3a2a24,roughness:.85}),
  water:std({color:0x4fa3c4,roughness:.12,metalness:.35,transparent:true,opacity:.9}),
  stone:std({color:0xbfb6a4,roughness:.92}),
  sand:std({color:0xd9c690,roughness:.95}),
  orange:std({color:0xf08a2e,roughness:.7}),
  berry:std({color:0x5b53c9,roughness:.45}),
  red:std({color:0xd9483f,roughness:.6}),
  lamp:new THREE.MeshBasicMaterial({color:0xffe3a6}),
  bulb:std({color:0xfff1c8,emissive:0xffc768,emissiveIntensity:2.2,roughness:.4}),
  screen:std({color:0x1d3a3c,emissive:0x35d6b0,emissiveIntensity:.55,roughness:.35}),
};

[[MAT.metal,1.0],[MAT.gold,1.1],[MAT.glass,1.3],[MAT.water,1.5],[MAT.dark,.8],[MAT.iron,.9],[MAT.screen,.8],[MAT.floor,.34]].forEach(([m,k])=>{m.envMap=envTex;m.envMapIntensity=k});
MAT.floor.roughness=.42;
const softAO=(w,d,op,x,z)=>addMesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:TEX.blob,transparent:true,depthWrite:false,opacity:op}),x,0.056,z,{rx:-Math.PI/2,cast:false});

/* ---------- 几何体快捷函数 ---------- */
function addMesh(geo,mat,x,y,z,o={}){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
  if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;
  m.castShadow=o.cast!==false;m.receiveShadow=!!o.recv;
  if(o.sx!==undefined||o.sy!==undefined||o.sz!==undefined)m.scale.set(o.sx??1,o.sy??1,o.sz??1);
  (o.parent||world).add(m);return m;
}
const BX=(w,h,d,mat,x,y,z,o)=>addMesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,o);
const CY=(rt,rb,h,seg,mat,x,y,z,o)=>addMesh(new THREE.CylinderGeometry(rt,rb,h,seg||18),mat,x,y,z,o);
const SP=(r,mat,x,y,z,o)=>addMesh(new THREE.SphereGeometry(r,o?.ws||18,o?.hs||12),mat,x,y,z,o);
const CP=(r,len,mat,x,y,z,o)=>addMesh(new THREE.CapsuleGeometry(r,len,4,12),mat,x,y,z,o);
const CONE=(r,h,seg,mat,x,y,z,o)=>addMesh(new THREE.ConeGeometry(r,h,seg||10),mat,x,y,z,o);
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isSprite&&o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})}

/* ---------- 文字精灵（姓名牌 / 提示 / 飘字） ---------- */
function makeSpriteCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.userData={c,g:c.getContext('2d'),t};return s}
function drawLabel(s,text,color='#fff8e6',px=46){
  const {c,g,t}=s.userData,w=c.width,h=c.height;g.clearRect(0,0,w,h);
  g.font=`bold ${px}px "PingFang SC","Microsoft YaHei",sans-serif`;g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=10;g.strokeStyle='rgba(38,28,30,.85)';g.strokeText(text,w/2,h/2+2);g.fillStyle=color;g.fillText(text,w/2,h/2+2);t.needsUpdate=true;
}
function makeLabel(text,color='#fff8e6',w=2.2,px=48){
  const est=Math.max(192,Math.min(1100,Math.ceil(text.length*px*1.08+56)));
  const s=makeSpriteCanvas(est,112);drawLabel(s,text,color,px);s.scale.set(w,w*112/est,1);s.renderOrder=12;return s;
}
function makeIconSprite(icon,w=0.7){ // 单个 emoji 图标精灵（💧 ✨ 🧹 等）
  const s=makeSpriteCanvas(128,128),{c,g,t}=s.userData;g.font='96px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,64,70);t.needsUpdate=true;
  s.scale.set(w,w,1);s.renderOrder=11;return s;
}
function glowSprite(color=0xffd28a,scale=2,opacity=.55,parent=world){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  s.scale.set(scale,scale,1);parent.add(s);return s;
}

/* ---------- 光照与天空 ---------- */
world.add(new THREE.HemisphereLight(0xfff4e4,0x6d8a63,1.0));
const sun=new THREE.DirectionalLight(0xfff0d8,2.25);
sun.position.set(9,16,11);sun.castShadow=true;
sun.shadow.mapSize.set(IS_LOW?1024:2048,IS_LOW?1024:2048);
Object.assign(sun.shadow.camera,{left:-17,right:17,top:14,bottom:-14,near:1,far:56});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.035;
world.add(sun,sun.target);
const fillLight=new THREE.DirectionalLight(0xa9c8ff,0.5);fillLight.position.set(-9,7,-9);world.add(fillLight);
addMesh(new THREE.SphereGeometry(95,24,14),new THREE.MeshBasicMaterial({map:TEX.sky,side:THREE.BackSide,fog:false,depthWrite:false}),0,0,0,{cast:false});
{const sg=glowSprite(0xffdcae,24,.42);sg.position.set(-30,24,-56);sg.material.fog=false}
addMesh(new THREE.PlaneGeometry(90,90),std({map:TEX.grass,roughness:1}),0,-0.012,0,{rx:-Math.PI/2,cast:false,recv:true});

/* ---------- 小店：地板 / 墙体 / 家具 ---------- */
const SH={x0:tx(28),x1:tx(733),z0:tz(35),z1:tz(773)};      // -11.44..2.66, -7.3..7.46
const SHW=SH.x1-SH.x0,SHD=SH.z1-SH.z0,SCX=(SH.x0+SH.x1)/2,SCZ=(SH.z0+SH.z1)/2;
BX(SHW,0.1,SHD,MAT.floor,SCX,-0.03,SCZ,{recv:true,cast:false});   // 地面顶面 y≈0.02，和人物脚底齐平
// 地毯
BX(7.3,0.03,3.0,std({map:TEX.rug,roughness:.95}),-3.54,0.036,2.54,{recv:true,cast:false});

// 墙体分段：下墙裙（灰绿）+ 上墙面（奶油）+ 腰线
function wallSeg(cx,cz,len,alongX,y0=0,y1=3.0){
  const w=alongX?len:0.26,d=alongX?0.26:len;
  if(y0<1.05){const a=Math.min(1.05,y1)-y0;if(a>0)BX(w,a,d,MAT.sage,cx,y0+a/2,cz,{recv:true})}
  if(y1>1.05){const b=y1-Math.max(1.05,y0);if(b>0)BX(w,b,d,MAT.wall,cx,Math.max(1.05,y0)+b/2,cz,{recv:true})}
}
function trimRail(cx,cz,len,alongX){const w=alongX?len:0.3,d=alongX?0.3:len;BX(w,0.07,d,MAT.woodLight,cx,1.055,cz,{recv:false})}
// 北墙（后墙）
wallSeg(SCX,SH.z0-0.13,SHW,true);trimRail(SCX,SH.z0-0.13,SHW,true);
// 西墙
wallSeg(SH.x0-0.13,SCZ,SHD,false);trimRail(SH.x0-0.13,SCZ,SHD,false);
// 东墙（带门 2D y365..445→z-0.7..0.9；窗 A 2D y150..300→z -5..-2；窗 B 2D y480..600→z 1.6..4.0）
const EX=SH.x1+0.13;
const EWIN=[[-5.0,-2.6],[1.7,3.9]];                 // 两扇窗 z 区间
function eastWall(){
  const segs=[[SH.z0,-0.7],[0.9,SH.z1]];            // 先整段墙，再把窗位置挖掉（用重叠贴片代替打洞：窗玻璃+窗框在墙外表面，下方窗台在墙内侧）
  segs.forEach(([a,b])=>wallSeg(EX,(a+b)/2,b-a,false));
  trimRail(EX,-4.0,6.6,false);trimRail(EX,4.2,6.6,false);
  // 门洞：把门区用夜色玻璃门+门框替代（低墙裙段在门处断开不必真挖洞，外侧加门框与雨棚遮住）
  // 门框
  BX(0.14,2.3,0.16,MAT.woodDark,SH.x1+0.02,1.15,-0.72);
  BX(0.14,2.3,0.16,MAT.woodDark,SH.x1+0.02,1.15,0.92);
  BX(0.14,0.16,1.8,MAT.woodDark,SH.x1+0.02,2.3,0.1);
  // 门（向外半开）
  const door=new THREE.Group();door.position.set(SH.x1+0.1,0,0.9);door.rotation.y=-1.05;world.add(door);
  BX(0.08,2.2,0.76,MAT.wood,0.38,1.1,0,{parent:door});
  BX(0.1,0.9,0.5,MAT.glass,0.38,1.55,0,{parent:door,cast:false});
  SP(0.05,MAT.gold,0.44,1.02,0.25,{parent:door});
  // 窗（玻璃 + 木框 + 花箱）
  EWIN.forEach(([a,b])=>{
    const zc=(a+b)/2,len=b-a;
    BX(0.05,1.25,len,MAT.glass,SH.x1+0.02,1.68,zc,{cast:false});
    BX(0.16,0.1,len+0.16,MAT.woodLight,SH.x1+0.03,1.02,zc);     // 窗台
    BX(0.16,0.1,len+0.16,MAT.woodLight,SH.x1+0.03,2.33,zc);     // 上框
    BX(0.16,1.4,0.1,MAT.woodLight,SH.x1+0.03,1.68,a);BX(0.16,1.4,0.1,MAT.woodLight,SH.x1+0.03,1.68,b);
    BX(0.12,1.3,0.07,MAT.woodLight,SH.x1+0.03,1.68,zc);
    // 窗外花箱
    BX(0.3,0.22,len*0.85,MAT.wood,SH.x1+0.28,0.92,zc);
    for(let i=0;i<4;i++){SP(0.11,MAT.leafLight,SH.x1+0.28,1.08,zc-len*0.34+i*len*0.22);SP(0.055,i%2?MAT.red:MAT.gold,SH.x1+0.34,1.2,zc-len*0.34+i*len*0.22)}
  });
}
eastWall();
// 南墙：矮墙（剖面镜头不遮挡）
BX(SHW,0.62,0.22,MAT.sage,SCX,0.31,SH.z1+0.11,{recv:true});
BX(SHW+0.2,0.09,0.3,MAT.woodLight,SCX,0.66,SH.z1+0.11);
// 屋顶：只在北墙上方留一根梁（镜头从南俯视，不能遮挡营业区）
BX(SHW+0.1,0.16,0.2,MAT.woodDark,SCX,2.95,SH.z0+0.02);

// 后墙置物吧台 + 罐子
BX(12.9,1.62,0.5,MAT.woodDark,-4.36,0.81,SH.z0+0.27,{recv:true});
BX(13.05,0.09,0.64,MAT.woodLight,-4.36,1.67,SH.z0+0.27);
const JARCOL=[0xe8b06f,0xf2d183,0xd98e6c,0x98c7a0];
[92,118,144,286,312,338,364,390,560,586,612,638].forEach((x,i)=>{
  const X=tx(x),col=JARCOL[i%4];
  CY(0.1,0.11,0.26,12,std({color:col,roughness:.35}),X,1.86,SH.z0+0.27);
  CY(0.085,0.085,0.05,12,MAT.woodLight,X,2.01,SH.z0+0.27);
});
// 后墙菜单黑板 + 挂钟
BX(1.9,1.42,0.08,MAT.woodDark,-4.2,2.28,SH.z0+0.05);
addMesh(new THREE.PlaneGeometry(1.7,1.26),std({map:TEX.board,roughness:.9}),-4.2,2.28,SH.z0+0.1,{cast:false});
CY(0.3,0.3,0.06,22,MAT.white,-8.2,2.42,SH.z0+0.06,{rx:Math.PI/2,cast:false});
addMesh(new THREE.TorusGeometry(0.3,0.035,8,24),MAT.woodDark,-8.2,2.42,SH.z0+0.09,{cast:false});
BX(0.04,0.2,0.02,MAT.dark,-8.2,2.5,SH.z0+0.12);BX(0.14,0.04,0.02,MAT.dark,-8.13,2.42,SH.z0+0.12);
// 门头招牌（朝东/朝外）+ 条纹雨棚 + 门垫
addMesh(new THREE.PlaneGeometry(2.3,0.66),std({map:TEX.sign,roughness:.7}),SH.x1+0.06,2.86,0.1,{ry:Math.PI/2,cast:false});
addMesh(new THREE.BoxGeometry(1.5,0.06,2.2),std({map:TEX.awning,roughness:.75}),SH.x1+0.85,2.5,0.1,{rz:-0.2});
BX(0.08,0.5,0.08,MAT.woodDark,SH.x1+0.12,2.32,-0.72);BX(0.08,0.5,0.08,MAT.woodDark,SH.x1+0.12,2.32,0.92);
BX(1.7,0.03,1.5,std({color:0xb8544f,roughness:.95}),SH.x1+0.95,0.03,0.1,{recv:true,cast:false});

// 室内盆栽
function pottedPlant(x,z,s=1){
  CY(0.3*s,0.22*s,0.44*s,14,MAT.terracotta,x,0.22*s,z,{recv:true});
  CY(0.32*s,0.32*s,0.06*s,14,MAT.woodLight,x,0.46*s,z);
  SP(0.26*s,MAT.leaf,x-0.14*s,0.74*s,z,{sy:1.3});SP(0.26*s,MAT.leafLight,x+0.15*s,0.78*s,z,{sy:1.25});
  SP(0.28*s,MAT.leaf,x,0.96*s,z,{sy:1.35});SP(0.2*s,MAT.leafLight,x+0.02*s,1.2*s,z,{sy:1.3});
}
pottedPlant(tx(83),tz(688),1.1);pottedPlant(tx(658),tz(700),1.0);pottedPlant(tx(640),tz(100),0.95);
// 木桶
CY(0.42,0.46,0.86,16,MAT.wood,tx(90),0.43,tz(272),{recv:true});
addMesh(new THREE.TorusGeometry(0.435,0.035,8,20),MAT.iron,tx(90),0.68,tz(272),{rx:Math.PI/2,cast:false});
addMesh(new THREE.TorusGeometry(0.45,0.035,8,20),MAT.iron,tx(90),0.2,tz(272),{rx:Math.PI/2,cast:false});

// 串灯（暖色小灯泡）
(function fairyLights(){
  const cols=[0xffd88a,0xffb3a0,0xfff2c2];
  for(let i=0;i<=15;i++){const t=i/15,x=lerp(SH.x0+0.5,SH.x1-0.3,t),y=2.78-Math.sin(t*Math.PI)*0.42;
    SP(0.055,new THREE.MeshBasicMaterial({color:cols[i%3]}),x,y,3.35,{cast:false});
    if(i%2===0){const gl=glowSprite(cols[i%3],0.6,.5);gl.position.set(x,y,3.35)}}
  // 吊线
  const pts=[];for(let i=0;i<=24;i++){const t=i/24;pts.push(new THREE.Vector3(lerp(SH.x0+0.5,SH.x1-0.3,t),2.8-Math.sin(t*Math.PI)*0.42,3.35))}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x3b2b24}));world.add(line);
})();

/* ---------- 三个工作台 ---------- */
const STOVE_POS={x:tx(180),z:tz(205)}, SHELF_POS={x:tx(510),z:tz(220)}, COUNTER_POS={x:tx(420),z:tz(410)};

// ① 星光厨房
const stove={};
(function buildStove(){
  const x=STOVE_POS.x,z=STOVE_POS.z;
  softAO(4.0,2.1,.62,x,z);
  BX(2.7,0.92,1.1,MAT.wood,x,0.46,z,{recv:true});
  BX(2.86,0.1,1.26,MAT.woodLight,x,0.97,z);
  BX(0.9,0.5,0.05,MAT.woodDark,x-0.62,0.44,z+0.56);BX(0.9,0.5,0.05,MAT.woodDark,x+0.62,0.44,z+0.56);
  SP(0.045,MAT.gold,x-0.32,0.46,z+0.6);SP(0.045,MAT.gold,x+0.92,0.46,z+0.6);
  BX(1.36,0.1,0.84,MAT.iron,x-0.36,1.07,z-0.12);
  CY(0.2,0.2,0.03,20,MAT.dark,x-0.72,1.13,z-0.12);CY(0.2,0.2,0.03,20,MAT.dark,x+0.02,1.13,z-0.12);
  // 大汤锅（左灶）
  const px=x-0.72,pz=z-0.12;
  stove.potBody=CY(0.35,0.3,0.34,24,MAT.metal,px,1.31,pz);
  stove.soup=CY(0.3,0.3,0.03,22,soupMat,px,1.48,pz);
  BX(0.34,0.05,0.07,MAT.dark,px-0.4,1.4,pz);BX(0.34,0.05,0.07,MAT.dark,px+0.4,1.4,pz);
  stove.lid=new THREE.Group();stove.lid.position.set(px,1.52,pz);world.add(stove.lid);
  CY(0.36,0.36,0.05,22,MAT.metal,0,0,0,{parent:stove.lid});SP(0.06,MAT.gold,0,0.06,0,{parent:stove.lid});
  stove.glow=glowSprite(0xff8a3c,1.5,0);stove.glow.position.set(px,1.3,pz);
  stove.fire=new THREE.PointLight(0xff7a2a,0,4.5,2);stove.fire.position.set(px,1.25,pz);world.add(stove.fire);
  // 水壶（右灶）
  SP(0.2,MAT.metal,x+0.02,1.32,z-0.12,{sy:0.85});CY(0.05,0.07,0.1,10,MAT.dark,x+0.02,1.5,z-0.12);
  CONE(0.05,0.2,8,MAT.metal,x+0.2,1.36,z-0.12,{rz:-1.0});
  // 案板 + 胡萝卜 + 刀
  BX(0.95,0.05,0.58,MAT.woodLight,x+1.0,1.06,z+0.05);
  CONE(0.05,0.3,8,MAT.orange,x+0.8,1.12,z+0.05,{rz:Math.PI/2});CONE(0.05,0.3,8,MAT.orange,x+0.86,1.12,z+0.16,{rz:Math.PI/2});
  CONE(0.05,0.12,6,MAT.leaf,x+0.63,1.14,z+0.05,{rz:Math.PI/2});
  stove.knifeG=new THREE.Group();stove.knifeG.position.set(x+1.22,1.115,z-0.1);world.add(stove.knifeG);
  BX(0.42,0.022,0.085,MAT.metal,0,0,0,{parent:stove.knifeG});BX(0.17,0.04,0.075,MAT.woodDark,0.27,0,0,{parent:stove.knifeG});
  stove.boardX=x+0.86;stove.boardZ=z+0.05;
  // 盘子堆 & 罐子 & 墙上挂架
  for(let i=0;i<4;i++)CY(0.16,0.13,0.035,16,MAT.white,x+0.68,1.04+i*0.045,z-0.36);
  CY(0.09,0.09,0.24,12,MAT.terracotta,x+1.36,1.14,z-0.42);CY(0.07,0.07,0.18,12,MAT.cream,x+1.54,1.11,z-0.4);
  BX(2.3,0.07,0.34,MAT.wood,x,2.12,z-0.48);
  CY(0.15,0.13,0.26,14,MAT.metal,x-0.8,2.29,z-0.48);CY(0.12,0.1,0.2,14,MAT.terracotta,x-0.45,2.26,z-0.48);
  CY(0.1,0.14,0.3,14,MAT.iron,x+0.75,2.31,z-0.48);
  // 吊灯 + 暖光
  CY(0.015,0.015,0.5,6,MAT.dark,x,2.66,z);CONE(0.36,0.3,20,MAT.terracotta,x,2.36,z,{cast:false}).material=MAT.terracotta;
  SP(0.09,MAT.bulb,x,2.28,z,{cast:false});
  glowSprite(0xffd28a,2.1,.28).position.set(x,2.25,z);
  const pl=new THREE.PointLight(0xffc98a,8.5,10,2);pl.position.set(x,2.34,z+0.1);world.add(pl);stove.light=pl;
  // 蒸汽
  stove.steam=[];for(let i=0;i<5;i++){const s=glowSprite(0xffffff,0.7,0);s.position.set(px,1.55,pz);stove.steam.push(s)}
  stove.readySpark=makeIconSprite('✨',0.8);stove.readySpark.position.set(px,2.02,pz);stove.readySpark.visible=false;
  // 烹饪动画部件：环形火焰、汤面气泡、灶圈光、入锅食材、进度条
  stove.flames=[0xff8a2a,0xffc24a,0xff6a1c].map(c=>addMesh(new THREE.ConeGeometry(0.095,0.36,8),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}),px,1.42,pz,{cast:false}));
  stove.flames.forEach(f=>{f.visible=false});
  stove.ring=addMesh(new THREE.TorusGeometry(0.47,0.03,8,30),new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}),px,1.16,pz,{rx:Math.PI/2,cast:false});stove.ring.visible=false;
  stove.bubbles=[0,1,2,3].map(()=>{const b=SP(0.055,std({color:0xffd9a0,roughness:.3,transparent:true,opacity:1}),px,1.49,pz,{cast:false});b.visible=false;return b});
  stove.flySprites=[];stove.ingKey='';stove.dish=null;stove.dishKey='';stove.progKey='';
  stove.prog=makeSpriteCanvas(256,72);stove.prog.scale.set(2.2,0.62,1);stove.prog.position.set(px,2.42,pz);stove.prog.renderOrder=12;stove.prog.visible=false;world.add(stove.prog);
  // 牌子
  const lb=makeLabel('🍳 星光厨房','#fff4d8',1.9,46);lb.position.set(x,2.95,z-0.3);world.add(lb);
})();

// ② 成品货架
const shelf={};
const SHELF_LV=[1.02,1.48,1.9];
const DISH_SLOTS={soup:[[1,-0.82],[1,-0.32]],salad:[[1,0.32],[1,0.82]],pie:[[2,-0.82],[2,-0.32]],fishsoup:[[2,0.32],[2,0.82]]};
(function buildShelf(){
  const x=SHELF_POS.x,z=tz(240);          // 货架中心略靠后（2D y=240）
  softAO(3.7,1.9,.55,x,z);
  BX(0.1,2.16,0.98,MAT.wood,x-1.33,1.08,z);BX(0.1,2.16,0.98,MAT.wood,x+1.33,1.08,z);
  BX(2.76,2.16,0.07,MAT.cream,x,1.08,z-0.47);
  BX(2.9,0.1,1.08,MAT.wood,x,2.2,z);
  BX(2.6,0.5,0.92,MAT.wood,x,0.25,z,{recv:true});
  BX(0.82,0.4,0.04,MAT.woodDark,x-0.62,0.26,z+0.47);BX(0.82,0.4,0.04,MAT.woodDark,x+0.62,0.26,z+0.47);
  SHELF_LV.forEach(y=>BX(2.62,0.06,0.88,MAT.woodLight,x,y-0.03,z));
  // 底层装饰：篮子 + 罐子 + 小南瓜
  CY(0.26,0.2,0.3,12,MAT.woodLight,x-0.9,0.68,z);CY(0.26,0.2,0.3,12,MAT.woodLight,x-0.34,0.68,z);
  CY(0.1,0.1,0.24,12,MAT.terracotta,x+0.4,0.65,z);CY(0.09,0.09,0.2,12,MAT.cream,x+0.62,0.63,z);CY(0.1,0.1,0.24,12,MAT.sage,x+0.84,0.65,z);
  SP(0.17,MAT.orange,x+1.06,0.68,z,{sy:0.8});CY(0.03,0.03,0.1,8,MAT.leaf,x+1.06,0.84,z);
  // 层板灯带（自发光条）
  [1.44,1.86].forEach(y=>BX(2.5,0.025,0.03,new THREE.MeshBasicMaterial({color:0xffe7b4}),x,y,z+0.4,{cast:false}));
  shelf.items=new THREE.Group();shelf.items.position.set(x,0,z);world.add(shelf.items);
  glowSprite(0xffe1ad,2.0,.17).position.set(x,2.05,z+0.25);
  shelf.light=new THREE.PointLight(0xffe0b0,3.0,7,2);shelf.light.position.set(x,2.5,z+0.95);world.add(shelf.light);
  const lb=makeLabel('🗄️ 成品货架','#fff4d8',1.9,46);lb.position.set(x,2.72,z);world.add(lb);
})();

// ③ 接待柜台
const counter={};
(function buildCounter(){
  const x=COUNTER_POS.x,z=COUNTER_POS.z;
  softAO(4.1,1.9,.58,x,z);
  BX(3.2,0.96,0.9,MAT.wood,x,0.48,z,{recv:true});
  BX(3.36,0.1,1.06,MAT.woodLight,x,1.01,z);
  [-0.95,0,0.95].forEach(dx=>BX(0.84,0.6,0.05,MAT.woodDark,x+dx,0.44,z+0.46));
  // 收银机
  const reg=new THREE.Group();reg.position.set(x-0.95,1.06,z-0.12);reg.rotation.y=0.1;world.add(reg);
  BX(0.66,0.3,0.5,MAT.dark,0,0.15,0,{parent:reg});BX(0.4,0.12,0.3,MAT.iron,0.02,0.37,0.02,{parent:reg});
  BX(0.5,0.32,0.04,MAT.screen,0,0.52,0.1,{parent:reg,rx:-0.28});
  // 按铃
  CY(0.16,0.18,0.05,18,MAT.dark,x+0.2,1.09,z+0.1);SP(0.14,MAT.gold,x+0.2,1.17,z+0.1,{sy:0.82});SP(0.04,MAT.gold,x+0.2,1.3,z+0.1);
  // 小花瓶 + 小费罐
  CY(0.07,0.1,0.26,12,MAT.sage,x+1.05,1.19,z-0.1);
  SP(0.08,MAT.red,x+1.05,1.4,z-0.1);SP(0.07,MAT.gold,x+0.96,1.36,z-0.06);SP(0.07,MAT.red,x+1.13,1.37,z-0.02);
  CY(0.12,0.13,0.24,14,MAT.glass,x+0.6,1.18,z+0.18,{cast:false});SP(0.05,MAT.gold,x+0.6,1.09,z+0.18);
  // 吊灯 + 暖光（同时照亮货架）
  CY(0.015,0.015,0.55,6,MAT.dark,x,2.62,z-0.3);CONE(0.38,0.32,20,MAT.sageDark,x,2.3,z-0.3,{cast:false});
  SP(0.09,MAT.bulb,x,2.22,z-0.3,{cast:false});glowSprite(0xffd28a,2.1,.28).position.set(x,2.2,z-0.3);
  const pl=new THREE.PointLight(0xffd08a,7.0,11,2);pl.position.set(x+0.4,2.6,z+0.15);world.add(pl);counter.light=pl;
  const lb=makeLabel('🔔 接待柜台','#fff4d8',1.7,46);lb.position.set(x,2.56,z+0.25);world.add(lb);
})();

/* ---------- 户外：农田 / 采集点 / 池塘 / 树 / 小路 ---------- */
// 石板小路（2D 石块坐标）
[[835,412],[875,405],[910,425],[928,462],[900,520],[860,575],[895,640],[940,700],[1005,730],[790,440],[815,452]].forEach(([sx,sy],i)=>{
  CY(0.42,0.42,0.05,12,MAT.stone,tx(sx),0.03,tz(sy),{sy:1,sx:1.25,sz:.72,ry:i*0.7,cast:false,recv:true});
});
// 门口到第一块石板的过渡
[[755,420],[788,410]].forEach(([sx,sy])=>CY(0.44,0.44,0.05,12,MAT.stone,tx(sx),0.03,tz(sy),{sx:1.2,sz:.8}));

// 农田围栏（2D 775..1130, y120..368）
(function fence(){
  const x0=tx(775),x1=tx(1130),z0=tz(120),z1=tz(368);
  const post=(x,z)=>BX(0.15,1.05,0.15,MAT.woodV,x,0.52,z);
  for(let x=x0;x<=x1+0.01;x+=0.62)post(x,z0);
  for(let z=z0;z<=z1+0.01;z+=0.62)post(x1,z);
  for(let z=z0;z<=tz(195);z+=0.62)post(x0,z);
  [0.42,0.82].forEach(y=>{BX(x1-x0+0.15,0.09,0.07,MAT.wood,(x0+x1)/2,y,z0-0.06);BX(x1-x0+0.15,0.09,0.07,MAT.wood,(x0+x1)/2,y,z0+0.06);BX(0.07,0.09,z1-z0+0.1,MAT.wood,x1-0.06,y,(z0+z1)/2);BX(0.07,0.09,z1-z0+0.1,MAT.wood,x1+0.06,y,(z0+z1)/2);BX(0.07,0.09,tz(195)-z0+0.1,MAT.wood,x0,y,(z0+tz(195))/2)});
  // 农场木牌
  CY(0.07,0.08,1.5,8,MAT.woodV,x0-0.35,0.75,z0-0.15);
  const board=addMesh(new THREE.PlaneGeometry(1.7,0.56),std({map:TEX.farmSign,roughness:.8}),x0-0.35,1.45,z0-0.1);board.rotation.y=0.12;
})();

// 六块田 + 作物（每块田一个动态组）
const plots3d=[];
(function buildPlots(){
  PLOT_POS.forEach((p,i)=>{
    const x=tx(p.x),z=tz(p.y);
    BX(2.16,0.14,1.46,MAT.woodDark,x,0.07,z,{recv:true});
    BX(1.96,0.17,1.26,MAT.soil,x,0.115,z,{recv:true});
    const crop=new THREE.Group();crop.position.set(x,0.2,z);world.add(crop);
    const carrot=new THREE.Group(),berry=new THREE.Group();crop.add(carrot,berry);
    // 胡萝卜：3 棵
    [-0.6,0,0.6].forEach((dx,k)=>{
      const cz=(k%2?0.16:-0.14);
      CY(0.085,0.035,0.3,10,MAT.orange,dx,0.12,cz,{parent:carrot});
      CONE(0.055,0.34,6,MAT.leaf,dx,0.44,cz,{parent:carrot,rx:0.18,rz:-0.2});
      CONE(0.05,0.3,6,MAT.leafLight,dx+0.1,0.42,cz,{parent:carrot,rx:-0.1,rz:0.35});
      CONE(0.05,0.3,6,MAT.leaf,dx-0.1,0.42,cz,{parent:carrot,rx:0.1,rz:-0.5});
    });
    // 莓果丛：3 丛 + 5 颗莓果
    [-0.6,0.05,0.66].forEach((dx,k)=>{
      SP(0.24,MAT.leaf,dx,0.28,k%2?0.15:-0.12,{parent:berry,sy:0.85});
      SP(0.19,MAT.leafLight,dx+0.14,0.4,k%2?-0.1:0.14,{parent:berry});
    });
    const berryDots=[];
    [[-0.66,0.44,-0.1],[-0.48,0.5,0.12],[0.1,0.46,-0.16],[0.24,0.52,0.08],[0.7,0.44,0.02]].forEach(([dx,dy,dz])=>berryDots.push(SP(0.07,MAT.berry,dx,dy,dz,{parent:berry})));
    const water=makeIconSprite('💧',0.62);water.position.set(x,1.35,z);world.add(water);
    const ready=makeIconSprite('✨',0.7);ready.position.set(x,1.4,z);world.add(ready);
    const badge=makeLabel(p.crop?'':'＋','rgba(255,240,210,.75)',0.5,74);badge.position.set(x,0.75,z);world.add(badge);
    plots3d.push({x,z,crop,carrot,berry,berryDots,water,ready,badge});
  });
})();

// 采集点 / 池塘 / 树（动态部分在 vis_actors.js 里驱动）
const node3d={};
(function buildNodes(){
  // 莓果丛
  {
    const x=tx(790),z=tz(505);
    SP(0.5,MAT.leaf,x,0.42,z,{sy:0.85});SP(0.4,MAT.leaf,x-0.42,0.36,z+0.12);SP(0.42,MAT.leafLight,x+0.4,0.38,z-0.06);SP(0.34,MAT.leaf,x+0.05,0.72,z,{sy:0.85});
    const dots=[];
    [[-0.4,0.6,0.3],[0.1,0.86,0.28],[0.5,0.56,0.2],[-0.1,0.52,0.48],[-0.62,0.42,0.1],[0.36,0.34,0.42],[-0.2,0.8,-0.2]].forEach(([dx,dy,dz])=>dots.push(SP(0.075,MAT.berry,x+dx,dy+0.1,z+dz)));
    node3d.bush={x,z,dots,label:makeLabel('莓果丛','#fff4d8',1.2,44)};
    node3d.bush.label.position.set(x,1.5,z);world.add(node3d.bush.label);
  }
  // 蘑菇木桩
  {
    const x=tx(955),z=tz(505);
    CY(0.27,0.3,1.5,14,std({map:rep(TEX.wood,.8,1),roughness:.9}),x,0.3,z,{rx:0,rz:Math.PI/2});
    CY(0.275,0.275,0.03,14,std({color:0xd9b27c,roughness:.9}),x-0.76,0.3,z,{rz:Math.PI/2});CY(0.275,0.275,0.03,14,std({color:0xd9b27c,roughness:.9}),x+0.76,0.3,z,{rz:Math.PI/2});
    const shrooms=[];
    [[-0.4,0.56,-0.05,0.9],[0.05,0.58,0.12,1.05],[0.46,0.56,-0.08,0.8]].forEach(([dx,dy,dz,s])=>{
      const g=new THREE.Group();g.position.set(x+dx,dy,z+dz);world.add(g);
      CY(0.06*s,0.075*s,0.22*s,10,MAT.white,0,0.05,0,{parent:g});
      SP(0.17*s,MAT.red,0,0.2*s,0,{parent:g,sy:0.62});
      SP(0.035*s,MAT.white,0.08*s,0.26*s,0.1*s,{parent:g});SP(0.03*s,MAT.white,-0.09*s,0.27*s,0.06*s,{parent:g});SP(0.03*s,MAT.white,0.02*s,0.25*s,-0.13*s,{parent:g});
      shrooms.push(g);
    });
    node3d.mushroom={x,z,shrooms,label:makeLabel('蘑菇木桩','#fff4d8',1.3,44)};
    node3d.mushroom.label.position.set(x,1.5,z);world.add(node3d.mushroom.label);
  }
  // 鸡舍
  {
    const x=tx(1095),z=tz(475);
    const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
    BX(1.36,0.92,1.14,std({color:0xc98a5c,roughness:.85}),0,0.62,0,{parent:g,recv:true});
    BX(0.42,0.46,0.05,MAT.dark,0,0.48,0.58,{parent:g});
    BX(0.26,0.1,0.5,MAT.woodLight,0,0.1,0.8,{parent:g});
    // 屋顶两坡
    BX(1.6,0.09,0.82,MAT.terracotta,0,1.28,0.31,{parent:g,rx:0.62});
    BX(1.6,0.09,0.82,MAT.terracotta,0,1.28,-0.31,{parent:g,rx:-0.62});
    BX(1.62,0.1,0.14,MAT.woodDark,0,1.53,0,{parent:g});
    CY(0.09,0.11,0.5,10,MAT.wood,0.5,1.55,-0.3,{parent:g}); // 烟囱
    const chicken=new THREE.Group();chicken.position.set(-0.15,0.1,1.05);g.add(chicken);
    SP(0.2,MAT.white,0,0.26,0,{parent:chicken,sx:1.25,sy:0.95});
    SP(0.12,MAT.white,0.2,0.48,0,{parent:chicken});
    SP(0.045,MAT.red,0.2,0.59,0.02,{parent:chicken});SP(0.04,MAT.red,0.26,0.55,0,{parent:chicken});
    CONE(0.045,0.11,6,MAT.gold,0.33,0.47,0,{parent:chicken,rz:-Math.PI/2});
    SP(0.022,MAT.dark,0.26,0.52,0.085,{parent:chicken});
    CONE(0.09,0.26,6,MAT.white,-0.2,0.36,0,{parent:chicken,rz:1.1});
    CY(0.025,0.025,0.12,6,MAT.gold,0.06,0.07,0.05,{parent:chicken});CY(0.025,0.025,0.12,6,MAT.gold,-0.06,0.07,-0.03,{parent:chicken});
    const egg=SP(0.1,std({color:0xfff4e0,roughness:.5}),0.1,0.12,0.98,{parent:g,sy:1.25});
    node3d.coop={x,z,chicken,egg,label:makeLabel('鸡舍','#fff4d8',1.05,44)};
    node3d.coop.label.position.set(x,2.0,z);world.add(node3d.coop.label);
  }
  // 小池塘
  {
    const x=tx(1020),z=tz(665);
    addMesh(new THREE.CircleGeometry(1,40),MAT.sand,x,0.02,z,{rx:-Math.PI/2,sx:2.25,sy:1.34,cast:false,recv:true});
    const pond=new THREE.Group();pond.position.set(x,0,z);world.add(pond);
    addMesh(new THREE.CircleGeometry(1,40),MAT.water,0,0.035,0,{rx:-Math.PI/2,sx:2.0,sy:1.15,cast:false,parent:pond});
    addMesh(new THREE.TorusGeometry(1,0.075,8,44),MAT.stone,0,0.05,0,{rx:-Math.PI/2,sx:2.02,sy:1.17,cast:false,parent:pond});
    [[-0.7,0.3],[0.5,-0.32],[1.05,0.18],[-0.2,-0.5]].forEach(([dx,dz])=>CY(0.2,0.2,0.03,12,MAT.leafLight,dx,0.065,dz,{parent:pond,sx:1.2}));
    SP(0.07,std({color:0xffb0c4,emissive:0xff6f95,emissiveIntensity:.5,roughness:.5}),-0.7,0.14,0.3,{parent:pond,cast:false});
    // 小鱼（定时跃出水面）
    const fish=new THREE.Group();SP(0.14,MAT.orange,0,0,0,{parent:fish,sx:1.7,sy:0.8});CONE(0.1,0.16,6,MAT.orange,-0.24,0,0,{rz:Math.PI/2,parent:fish});
    SP(0.03,MAT.dark,0.16,0.03,0.06,{parent:fish});fish.visible=false;pond.add(fish);
    const spark=glowSprite(0xd8f4ff,1.4,.5);spark.position.set(x-0.4,0.15,z+0.2);
    node3d.pond={x,z,pond,fish,spark,label:makeLabel('小池塘','#fff4d8',1.2,44)};
    node3d.pond.label.position.set(x,1.2,z+1.6);world.add(node3d.pond.label);
  }
})();

// 松树 ×4 + 花丛
function pine(x,z,s=1){
  CY(0.14*s,0.2*s,1.1*s,10,std({color:0x6d4c33,roughness:.9}),x,0.55*s,z);
  CONE(1.1*s,1.3*s,9,MAT.leafDark,x,1.55*s,z);
  CONE(0.86*s,1.1*s,9,MAT.leaf,x,2.25*s,z);
  CONE(0.6*s,0.95*s,9,MAT.leafLight,x,2.85*s,z);
}
pine(tx(1180),tz(155),1.05);pine(tx(1176),tz(400),.9);pine(tx(1165),tz(760),1.0);pine(tx(790),tz(105),.72);
[[775,470,'#ffd6de'],[1140,520,'#ffe08a'],[800,700,'#ffd6de'],[1138,640,'#f7b4a0'],[960,752,'#fff0a8'],[1085,740,'#ffd6de'],[790,620,'#ffe08a'],[1135,710,'#fff0a8'],[500,110,'#ffd6de'],[700,720,'#ffe08a']].forEach(([fx,fy,col])=>{
  const x=tx(fx),z=tz(fy);SP(0.34,MAT.leaf,x,0.26,z,{sy:0.82});SP(0.26,MAT.leafLight,x+0.3,0.22,z+0.1,{sy:0.82});
  for(let i=0;i<4;i++)SP(0.075,std({color:col,roughness:.6}),x-0.2+i*0.14,0.5+(i%2)*0.07,z+(i%2?0.12:-0.08));
});
// 农场灯柱 ×2（暖光，照亮采集区与小路）
function lampPost(x,z){
  CY(0.055,0.08,2.5,8,MAT.iron,x,1.25,z);
  CY(0.2,0.26,0.14,10,MAT.iron,x,0.07,z);
  SP(0.15,MAT.bulb,x,2.62,z,{cast:false});
  const gl=glowSprite(0xffc27a,1.05,.26);gl.position.set(x,2.62,z);
  const pl=new THREE.PointLight(0xffc27a,5.5,10,2);pl.position.set(x,2.5,z);world.add(pl);
}
lampPost(tx(812),tz(458));lampPost(tx(935),tz(600));

/* ---------- 第 4 轮软装：果蔬木箱 / 装饰画 / 圆地毯 / 北侧树丛 / 稻草人 / 草垛 / 花簇 ---------- */
(function extraDecor(){
  // 西墙边果蔬木箱 ×2（位置与 logic_core COLLIDERS 对应）
  const crate=(x,z,topColor)=>{
    BX(0.96,0.5,0.66,MAT.wood,x,0.25,z,{recv:true});
    BX(0.84,0.06,0.54,std({color:0x6a4a30,roughness:.95}),x,0.5,z,{cast:false});
    BX(1.0,0.08,0.7,MAT.woodLight,x,0.04,z,{cast:false});
    [[-0.26,-0.12],[0.24,-0.14],[-0.2,0.14],[0.28,0.12],[0.02,0.0],[0.0,-0.18]].forEach(([dx,dz],i)=>{
      SP(0.095,topColor,x+dx,0.57+(i%2)*0.03,z+dz,{cast:false});
      if(i%3===0)CONE(0.03,0.1,5,MAT.leaf,x+dx,0.67,z+dz,{cast:false});
    });
  };
  crate(tx(78),tz(470),MAT.orange);
  crate(tx(78),tz(562),MAT.berry);
  // 南墙边立式小黑板菜单架
  {const x=tx(300),z=tz(716);const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=-0.28;world.add(g);
   BX(0.9,0.78,0.07,MAT.woodDark,0,0.94,0,{parent:g,rx:-0.16});
   addMesh(new THREE.PlaneGeometry(0.74,0.6),std({map:TEX.board,roughness:.9}),0,0.94,0.045,{parent:g,rx:-0.16,cast:false});
   BX(0.08,0.6,0.08,MAT.woodDark,-0.3,0.3,0.12,{parent:g,rx:0.2});BX(0.08,0.6,0.08,MAT.woodDark,0.3,0.3,0.12,{parent:g,rx:0.2});
  }
  // 北墙装饰画 ×2（挂钟与黑板之间留白处）
  [[250,1.05],[690,0.9]].forEach(([px,w])=>{
    const X=tx(px);BX(w+0.16,0.98,0.06,MAT.woodDark,X,2.2,SH.z0+0.02,{cast:false});
    addMesh(new THREE.PlaneGeometry(w,0.84),std({map:TEX.paint,roughness:.85}),X,2.2,SH.z0+0.06,{cast:false});
  });
  // 店中间暖黄圆地毯（无碰撞）
  CY(0.84,0.84,0.02,36,std({color:0xe2b25e,roughness:.95}),tx(660),0.03,tz(568),{cast:false,recv:true});
  addMesh(new THREE.TorusGeometry(0.64,0.035,8,36),std({color:0xc9715a,roughness:.9}),tx(660),0.045,tz(568),{rx:Math.PI/2,cast:false});
  addMesh(new THREE.TorusGeometry(0.32,0.03,8,28),std({color:0xfff1d8,roughness:.9}),tx(660),0.045,tz(568),{rx:Math.PI/2,cast:false});
  // 房子北侧草地：灌木、花与远树（镜头俯视越过北墙可见，垫满北侧草场）
  pine(tx(180),tz(-150),1.15);pine(tx(560),tz(-170),1.3);pine(tx(870),tz(-150),1.0);
  [[120,-75],[290,-100],[470,-65],[640,-95],[780,-50],[-30,-55],[410,-135],[880,-110]].forEach(([px,py],i)=>{
    const x=tx(px),z=tz(py),s=0.8+((i*37)%3)*0.12;
    SP(0.5*s,MAT.leaf,x,0.42*s,z,{sy:0.85,cast:false});SP(0.36*s,MAT.leafLight,x-0.4*s,0.34*s,z+0.1,{cast:false});SP(0.34*s,MAT.leaf,x+0.38*s,0.36*s,z-0.06,{cast:false});
    SP(0.07,MAT.red,x+0.1,0.62*s,z+0.3,{cast:false});SP(0.06,MAT.gold,x-0.24,0.56*s,z+0.34,{cast:false});
  });
  // 农场稻草人（田东南角外）
  {const x=tx(1100),z=tz(348);CY(0.05,0.06,1.62,8,MAT.woodV,x,0.81,z);
   BX(1.06,0.06,0.06,MAT.woodV,x,1.12,z);
   CY(0.2,0.3,0.5,12,std({color:0x6b8fc7,roughness:.9}),x,1.08,z);
   SP(0.17,std({color:0xe9cf9c,roughness:.95}),x,1.46,z);
   CY(0.26,0.26,0.03,14,MAT.sand,x,1.6,z);CONE(0.17,0.2,12,MAT.sand,x,1.72,z);
   SP(0.03,MAT.dark,x-0.06,1.48,z+0.155,{cast:false});SP(0.03,MAT.dark,x+0.06,1.48,z+0.155,{cast:false});
   CONE(0.06,0.26,6,MAT.orange,x-0.5,1.08,z,{rz:0.3,cast:false});CONE(0.06,0.26,6,MAT.orange,x+0.5,1.08,z,{rz:-0.3,cast:false});
  }
  // 路边草垛 ×2（毛茸茸捆草卷）+ 木水桶
  const bale=(x,z)=>{CY(0.44,0.44,0.78,18,std({color:0xe2bd5e,roughness:.96}),x,0.44,z,{rx:Math.PI/2,recv:true});
   addMesh(new THREE.TorusGeometry(0.42,0.03,6,20),std({color:0xb98f3d,roughness:.95}),x,0.44,z-0.2,{cast:false});
   addMesh(new THREE.TorusGeometry(0.42,0.03,6,20),std({color:0xb98f3d,roughness:.95}),x,0.44,z+0.2,{cast:false});};
  bale(tx(1190),tz(618));bale(tx(1186),tz(686));
  {const x=tx(1148),z=tz(350);CY(0.2,0.17,0.36,14,MAT.wood,x,0.18,z,{recv:true});
   addMesh(new THREE.TorusGeometry(0.195,0.025,6,16),MAT.iron,x,0.28,z,{rx:Math.PI/2,cast:false});
   addMesh(new THREE.TorusGeometry(0.18,0.025,6,16),MAT.iron,x,0.1,z,{rx:Math.PI/2,cast:false});
   SP(0.18,MAT.water,x,0.315,z,{sy:0.12,cast:false});
  }
  // 高草花簇（草地边角，无碰撞）
  [[768,90,'#ffd6de'],[905,92,'#fff0a8'],[1060,88,'#ffd6de'],[1120,86,'#ffe08a'],[760,770,'#ffd6de'],[890,775,'#fff0a8'],[1130,772,'#ffd6de']].forEach(([px,py,col])=>{
    const x=tx(px),z=tz(py);
    SP(0.3,MAT.leaf,x,0.24,z,{sy:0.85,cast:false});SP(0.24,MAT.leafLight,x+0.26,0.2,z+0.1,{sy:0.85,cast:false});
    for(let i=0;i<3;i++)SP(0.07,std({color:col,roughness:.6}),x-0.16+i*0.16,0.46+(i%2)*0.08,z+(i%2?0.1:-0.06),{cast:false});
  });
})();
