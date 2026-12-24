/* ============================================================
   视觉层 B：角色 / 菜品 / 动态同步（田、灶台、货架、顾客、浣熊、特效）/ 天气 / 镜头
   ============================================================ */
const _look=new THREE.Vector3(),C_A=new THREE.Color(),C_B=new THREE.Color(),C_C=new THREE.Color();
const hemi=world.children.find(o=>o.isHemisphereLight);

/* ---------- 菜品 3D 小模型 ---------- */
function makeDish(id){
  const g=new THREE.Group();
  if(id==='soup'){
    CY(0.2,0.13,0.14,18,MAT.white,0,0.07,0,{parent:g});
    CY(0.165,0.165,0.03,18,soupMat,0,0.15,0,{parent:g,cast:false});
    SP(0.035,MAT.orange,0.05,0.17,0.03,{parent:g});SP(0.03,MAT.leaf,-0.05,0.17,-0.02,{parent:g});
  }else if(id==='salad'){
    CY(0.2,0.13,0.14,18,MAT.white,0,0.07,0,{parent:g});
    [[0,0.17,0],[0.09,0.19,0.05],[-0.09,0.19,0.03],[0.03,0.21,-0.08],[-0.04,0.2,0.09]].forEach(([x,y,z],i)=>SP(0.065,i%2?MAT.leafLight:MAT.leaf,x,y,z,{parent:g,sy:0.8}));
    SP(0.035,MAT.berry,0.06,0.25,0.02,{parent:g});SP(0.035,MAT.berry,-0.07,0.24,-0.05,{parent:g});SP(0.03,MAT.red,0,0.26,0.06,{parent:g});
  }else if(id==='pie'){
    CY(0.25,0.25,0.03,20,MAT.white,0,0.02,0,{parent:g});
    CY(0.19,0.2,0.1,18,pieMat,0,0.09,0,{parent:g});
    SP(0.175,pieMat,0,0.14,0,{parent:g,sy:0.42});
    SP(0.04,MAT.berry,0,0.21,0,{parent:g});SP(0.032,MAT.berry,0.08,0.195,0.04,{parent:g});SP(0.032,MAT.berry,-0.08,0.195,-0.03,{parent:g});
  }else{
    CY(0.2,0.19,0.17,18,MAT.dark,0,0.09,0,{parent:g});
    CY(0.17,0.17,0.025,18,soupMat,0,0.185,0,{parent:g,cast:false});
    CONE(0.05,0.14,6,MAT.orange,0.12,0.24,0.05,{parent:g,rz:-0.7});SP(0.03,MAT.leaf,-0.08,0.22,0.06,{parent:g});
  }
  return g;
}

/* ---------- 人物：圆润的低多边形小人（躯干/头/四肢/围裙/帽子/眼睛） ---------- */
function buildPerson({shirt=0xef8068,pants=0x3c4658,hair=0x3a2a24,hat=null}={}){
  const g=new THREE.Group();
  const mShirt=std({color:shirt,roughness:.82}),mPants=std({color:pants,roughness:.86}),mSkin=MAT.skin,mHair=std({color:hair,roughness:.86}),mShoe=std({color:0x3a3430,roughness:.8});
  const legGeo=new THREE.CapsuleGeometry(0.088,0.28,4,10),shoeGeo=new THREE.BoxGeometry(0.175,0.09,0.29);
  const mkLeg=x=>{const p=new THREE.Group();p.position.set(x,0.56,0);const l=new THREE.Mesh(legGeo,mPants);l.position.y=-0.27;l.castShadow=true;p.add(l);const s=new THREE.Mesh(shoeGeo,mShoe);s.position.set(0,-0.52,0.045);s.castShadow=true;p.add(s);g.add(p);return p};
  const legL=mkLeg(-0.13),legR=mkLeg(0.13);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.215,0.34,5,14),mShirt);torso.position.y=0.94;torso.castShadow=true;g.add(torso);
  const apron=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.42,0.05),std({color:0xfff1d8,roughness:.9}));apron.position.set(0,0.84,0.19);g.add(apron);
  const armGeo=new THREE.CapsuleGeometry(0.062,0.3,4,10);
  const mkArm=x=>{const p=new THREE.Group();p.position.set(x,1.15,0);const a=new THREE.Mesh(armGeo,mShirt);a.position.y=-0.23;a.castShadow=true;p.add(a);const h=new THREE.Mesh(new THREE.SphereGeometry(0.072,10,8),mSkin);h.position.y=-0.42;p.add(h);p.rotation.z=x<0?-0.16:0.16;g.add(p);return p};
  const armL=mkArm(-0.285),armR=mkArm(0.285);
  const head=new THREE.Group();head.position.y=1.5;g.add(head);
  const face=new THREE.Mesh(new THREE.SphereGeometry(0.215,20,14),mSkin);face.castShadow=true;head.add(face);
  const hairM=new THREE.Mesh(new THREE.SphereGeometry(0.238,18,10,0,Math.PI*2,0,Math.PI*0.56),mHair);hairM.position.set(0,0.015,-0.03);head.add(hairM);
  const eyeGeo=new THREE.SphereGeometry(0.03,8,8),eyeMat=std({color:0x2a2320,roughness:.35});
  const e1=new THREE.Mesh(eyeGeo,eyeMat);e1.position.set(-0.075,0.015,0.198);head.add(e1);
  const e2=new THREE.Mesh(eyeGeo,eyeMat);e2.position.set(0.075,0.015,0.198);head.add(e2);
  const blushMat=std({color:0xf0a08e,roughness:.8,transparent:true,opacity:.55});
  const b1=new THREE.Mesh(new THREE.SphereGeometry(0.036,8,6),blushMat);b1.position.set(-0.13,-0.05,0.176);b1.scale.z=0.3;head.add(b1);
  const b2=b1.clone();b2.position.x=0.13;head.add(b2);
  if(hat==='chef'){
    const wm=std({color:0xffffff,roughness:.92});
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.175,0.24,16),wm);c.position.y=0.27;c.castShadow=true;head.add(c);
    const puff=new THREE.Mesh(new THREE.SphereGeometry(0.225,16,10),wm);puff.position.y=0.42;puff.scale.y=0.72;puff.castShadow=true;head.add(puff);
  }else if(hat==='straw'){
    const sm=std({color:0xe9c983,roughness:.88});
    const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.37,0.37,0.035,22),sm);brim.position.y=0.165;brim.castShadow=true;head.add(brim);
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.225,0.2,18),sm);crown.position.y=0.26;crown.castShadow=true;head.add(crown);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.228,0.232,0.06,18),std({color:0xd9574b,roughness:.8}));band.position.y=0.19;head.add(band);
  }else if(hat==='cap'){
    const cm=std({color:0x4c7dff,roughness:.85});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(0.228,16,10,0,Math.PI*2,0,Math.PI*0.5),cm);dome.position.y=0.045;dome.castShadow=true;head.add(dome);
    const brim=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.035,0.2),cm);brim.position.set(0,0.09,0.24);head.add(brim);
  }
  return {g,legL,legR,armL,armR,head};
}
function animatePerson(a,amt,dt){
  const m=clamp(amt,0,1.3);
  a.phase+=dt*(2.2+9*m);
  const sw=Math.sin(a.phase)*0.62*Math.min(1,m);
  a.legL.rotation.x=sw;a.legR.rotation.x=-sw;
  a.armL.rotation.x=-sw*0.8;a.armR.rotation.x=sw*0.8;
  a.g.position.y=Math.abs(Math.sin(a.phase))*0.05*Math.min(1,m);
  a.head.rotation.z=Math.sin(a.phase*0.5)*0.035;
  a.head.position.y=1.5+Math.sin(a.phase*0.5)*0.008;
}

/* ---------- 顾客点单气泡 ---------- */
function roundRectPath(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function makeBubble(){const s=makeSpriteCanvas(232,176);s.scale.set(1.12,0.85,1);s.renderOrder=13;return s}
function drawBubble(s,c){
  const {c:cv,g,t}=s.userData,W=cv.width,H=cv.height;g.clearRect(0,0,W,H);
  const bg=c.critic?'#fff3cf':'#fffdf6',bd=c.critic?'#e4a11b':'#3b4a55';
  g.fillStyle=bd;roundRectPath(g,8,6,W-16,118,28);g.fill();
  g.beginPath();g.moveTo(W/2-20,118);g.lineTo(W/2,152);g.lineTo(W/2+20,118);g.closePath();g.fill();
  g.fillStyle=bg;roundRectPath(g,14,12,W-28,106,23);g.fill();
  g.beginPath();g.moveTo(W/2-13,116);g.lineTo(W/2,140);g.lineTo(W/2+13,116);g.closePath();g.fill();
  g.textAlign='center';g.textBaseline='middle';
  g.font='64px serif';g.fillStyle='#283b3b';g.fillText(RECIPES[c.order].icon,64,66);
  if(c.critic){g.font='30px serif';g.fillText('🌟',30,30)}
  const pc=clamp(c.patience/c.maxPatience,0,1);
  g.fillStyle='#d9dee6';roundRectPath(g,122,76,86,14,7);g.fill();
  g.fillStyle=pc<.3?'#e9695e':'#5cc584';roundRectPath(g,122,76,Math.max(10,86*pc),14,7);g.fill();
  g.fillStyle=pc<.3?'#c9463c':'#2f5a4a';g.font='bold 30px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText(`${Math.ceil(c.patience)}s`,166,46);
  t.needsUpdate=true;
}

/* ---------- 动态对象容器 ---------- */
const actors={players:{},customers:new Map()};
const fxEvents=new Map(),spills3d=new Map();
let raccoon3d=null,tapRing=null,tapRingT=0;
const RAIN_N=IS_LOW?200:340,FLY_N=26;
const rainGeo=new THREE.BufferGeometry(),rainArr=new Float32Array(RAIN_N*6);
for(let i=0;i<RAIN_N;i++){const x=(Math.random()*2-1)*16,y=Math.random()*12,z=(Math.random()*2-1)*13;rainArr[i*6]=x;rainArr[i*6+1]=y;rainArr[i*6+2]=z;rainArr[i*6+3]=x-0.08;rainArr[i*6+4]=y-0.46;rainArr[i*6+5]=z}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArr,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xd6ecff,transparent:true,opacity:.42}));rain.visible=false;rain.frustumCulled=false;world.add(rain);
const flyGeo=new THREE.BufferGeometry(),flyArr=new Float32Array(FLY_N*3);
for(let i=0;i<FLY_N;i++){flyArr[i*3]=(Math.random()*2-1)*11;flyArr[i*3+1]=0.4+Math.random()*5;flyArr[i*3+2]=(Math.random()*2-1)*7}
flyGeo.setAttribute('position',new THREE.BufferAttribute(flyArr,3));
const fireflies=new THREE.Points(flyGeo,new THREE.PointsMaterial({map:TEX.glow,color:0xffe27a,size:0.42,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));fireflies.visible=false;fireflies.frustumCulled=false;world.add(fireflies);

const ringMat=()=>new THREE.MeshBasicMaterial({color:0xffdf7a,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false});
const focusRing=new THREE.Mesh(new THREE.RingGeometry(0.52,0.63,40),ringMat());focusRing.rotation.x=-Math.PI/2;focusRing.visible=false;world.add(focusRing);
tapRing=new THREE.Mesh(new THREE.RingGeometry(0.28,0.4,28),ringMat());tapRing.rotation.x=-Math.PI/2;tapRing.visible=false;world.add(tapRing);
function showTapRing(x,z){tapRing.position.set(x,0.15,z);tapRing.visible=true;tapRingT=0.5;tapRing.material.opacity=0.8;tapRing.scale.setScalar(1)}

/* ---------- 浣熊模型 ---------- */
function buildRaccoon(){
  const g=new THREE.Group();
  const grey=std({color:0x8c9299,roughness:.82}),dk=std({color:0x3a3f46,roughness:.82}),lt=std({color:0xece6d8,roughness:.82}),wh=new THREE.MeshBasicMaterial({color:0xffffff});
  SP(0.34,grey,0,0.36,0,{parent:g,sx:1.15,sy:0.9});
  SP(0.2,lt,0,0.3,0.22,{parent:g,sy:0.95,sz:0.5});
  SP(0.23,grey,0,0.62,0.3,{parent:g});
  SP(0.1,lt,0,0.56,0.48,{parent:g,sy:0.7,sz:0.7});
  SP(0.032,dk,0,0.585,0.57,{parent:g});
  CONE(0.075,0.15,6,grey,-0.14,0.83,0.26,{parent:g});CONE(0.075,0.15,6,dk,0.14,0.83,0.26,{parent:g});
  SP(0.068,dk,-0.09,0.665,0.47,{parent:g,sx:1.3,sy:0.8,sz:0.5});SP(0.068,dk,0.09,0.665,0.47,{parent:g,sx:1.3,sy:0.8,sz:0.5});
  SP(0.028,wh,-0.09,0.675,0.51,{parent:g,cast:false});SP(0.028,wh,0.09,0.675,0.51,{parent:g,cast:false});
  [-0.2,0.2].forEach(dx=>[-0.14,0.16].forEach(dz=>CY(0.07,0.085,0.2,8,dk,dx,0.1,dz,{parent:g})));
  for(let k=0;k<4;k++)SP(0.13-k*0.014,k%2?dk:grey,0,0.3-k*0.05,-0.34-k*0.17,{parent:g});
  return g;
}

/* ---------- 同步：光照 / 天气 ---------- */
function syncLights(){
  let prog=0.18,rainK=0,aurK=0;
  if(state&&scene==='game'){prog=1-clamp(state.timeLeft/(RULES.dayLength+30),0,1);rainK=state.weather.id==='rain'?1:0;aurK=state.weather.id==='aurora'?1:0}
  sun.intensity=lerp(2.35,1.5,prog)*(1-rainK*.42);
  sun.color.copy(C_A.set('#fff0d8')).lerp(C_B.set('#ffab7c'),prog).lerp(C_C.set('#b9c6e8'),rainK*.7);
  sun.position.set(lerp(9,13,prog),lerp(16,10,prog),lerp(11,6,prog));
  hemi.intensity=lerp(1.02,.76,prog)*(1-rainK*.28)+aurK*.06;
  hemi.color.copy(C_A.set('#fff4e4')).lerp(C_B.set('#ffd0a8'),prog);
  world.fog.color.copy(C_A.set('#f7c496')).lerp(C_B.set('#ef9a78'),prog).lerp(C_C.set('#9fb0c8'),rainK*.65);
  world.background.copy(world.fog.color);
  fillLight.intensity=lerp(0.5,0.34,prog)+aurK*.1;
  renderer.toneMappingExposure=1.06+aurK*.03;
}
function syncWeather(dt,t){
  const w=state&&scene==='game'?state.weather.id:'sunny';
  rain.visible=w==='rain';
  if(rain.visible){const p=rain.geometry.attributes.position.array,sp=IS_LOW?11:13;
    for(let i=0;i<RAIN_N;i++){let y=p[i*6+1]-dt*sp,x=p[i*6]-dt*2.0;
      if(y<-0.3){y=11+Math.random()*2;x=(Math.random()*2-1)*15}
      p[i*6]=x;p[i*6+1]=y;p[i*6+3]=x-0.08;p[i*6+4]=y-0.46}
    rain.geometry.attributes.position.needsUpdate=true}
  fireflies.visible=w==='aurora';
  if(fireflies.visible){const p=fireflies.geometry.attributes.position.array;
    for(let i=0;i<FLY_N;i++){p[i*3+1]+=dt*(0.3+(i%5)*0.06);if(p[i*3+1]>6)p[i*3+1]=0.3;p[i*3]+=Math.sin(t*1.3+i)*dt*0.4;p[i*3+2]+=Math.cos(t*1.1+i*1.7)*dt*0.34}
    fireflies.geometry.attributes.position.needsUpdate=true}
}

/* ---------- 同步：玩家 ---------- */
function syncPlayers(dt,t){
  for(const id of ['p1','p2']){
    const p=state.players[id];
    let a=actors.players[id];
    if(!p){if(a)a.g.visible=false;continue}
    if(!a){
      const g=buildPerson({shirt:id==='p1'?0xef8068:0x4fa39b, pants:id==='p1'?0x3c4658:0x5a4636, hair:id==='p1'?0x3a2a24:0x6b4630, hat:id==='p1'?'chef':'straw'});
      const A=Object.assign(g,{phase:Math.random()*5,prev:{x:p.x,y:p.y},yaw:0,name:'',handKey:'',hold:new THREE.Group(),emoteS:makeIconSprite('💛',0.62)});
      A.label=makeLabel(p.name,'#fff8e6',1.55,46);A.label.position.y=2.22;A.g.add(A.label);A.name=p.name;
      A.hold.position.set(0.4,1.12,0.2);A.g.add(A.hold);
      A.emoteS.position.y=2.5;A.emoteS.visible=false;A.g.add(A.emoteS);
      A.marker=new THREE.Mesh(new THREE.RingGeometry(0.38,0.5,30),new THREE.MeshBasicMaterial({color:id==='p1'?0xffd27a:0x8fe6d8,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
      A.marker.rotation.x=-Math.PI/2;A.marker.position.y=0.04;A.g.add(A.marker);
      A.g.position.set(tx(p.x),0,tz(p.y));world.add(A.g);actors.players[id]=A;a=A;
    }
    a.g.visible=true;a.marker.visible=(id===localId);
    if(a.name!==p.name){a.name=p.name;drawLabel(a.label,p.name,'#fff8e6',46)}
    const X=tx(p.x),Z=tz(p.y),dx=X-a.g.position.x,dz=Z-a.g.position.z,mv=Math.hypot(dx,dz);
    if(mv>2.6){a.g.position.x=X;a.g.position.z=Z}
    else{a.g.position.x+=dx*Math.min(1,dt*16);a.g.position.z+=dz*Math.min(1,dt*16)}
    if(mv>0.004)a.yaw=Math.atan2(dx,dz);
    a.g.rotation.y=lerpAngle(a.g.rotation.y,a.yaw,0.2);
    const sp=Math.hypot(p.x-(a.prev.x??p.x),p.y-(a.prev.y??p.y))/Math.max(dt,0.001);
    a.prev.x=p.x;a.prev.y=p.y;
    animatePerson(a,clamp((sp/120)*(p.boost>0?1.25:1),0,1.35),dt);
    const hk=p.hand||'';
    if(a.handKey!==hk){a.handKey=hk;a.hold.clear();if(hk){const d=makeDish(hk);d.scale.setScalar(0.92);d.position.y=0.13;a.hold.add(d)}}
    a.hold.position.y=1.12+Math.sin(t*3.2)*0.025;
    const em=!!(p.emote&&p.emoteTime>0);
    a.emoteS.visible=em;
    if(em){a.emoteS.position.y=2.5+Math.sin(t*5)*0.07;a.emoteS.scale.setScalar(0.62+Math.sin(t*7)*0.05)}
    a.marker.material.opacity=0.6+Math.sin(t*3)*0.25;
  }
}

/* ---------- 同步：顾客 ---------- */
function syncCustomers(dt,t){
  const alive=new Set();
  for(const c of state.customers){
    alive.add(c.id);
    let m=actors.customers.get(c.id);
    if(!m){
      const h=Math.floor(Math.random()*5),sh=Math.floor(Math.random()*6);
      m=buildPerson({shirt:pick([0xce7180,0x699bb4,0xb48b60,0x8a77b7,0x5fa17b,0xd98c4e,0x5b8fb0]),pants:pick([0x3c4658,0x4a4038,0x524a5c,0x36505a]),hair:pick([0x3a2a24,0x5a3a28,0x2f2a2a,0x7a4a2e]),hat:Math.random()<.3?'cap':(Math.random()<.18?'straw':null)});
      Object.assign(m,{phase:Math.random()*6,prev:{x:c.x,y:c.y},yaw:Math.PI,clock:0});
      m.g.scale.setScalar(0.95);
      m.bubble=makeBubble();m.bubble.position.y=1.95;m.g.add(m.bubble);
      m.g.position.set(tx(c.x),0,tz(c.y));drawBubble(m.bubble,c);
      world.add(m.g);actors.customers.set(c.id,m);
    }
    const X=tx(c.x),Z=tz(c.y),dx=X-m.g.position.x,dz=Z-m.g.position.z,mv=Math.hypot(dx,dz);
    if(mv>2.6){m.g.position.x=X;m.g.position.z=Z}
    else{m.g.position.x+=dx*Math.min(1,dt*15);m.g.position.z+=dz*Math.min(1,dt*15)}
    if(mv>0.004){m.yaw=Math.atan2(dx,dz);m.g.rotation.y=lerpAngle(m.g.rotation.y,m.yaw,0.22)}
    else if(c.status==='waiting'){m.g.rotation.y=lerpAngle(m.g.rotation.y,Math.PI,0.12)}
    const sp=Math.hypot(c.x-(m.prev.x??c.x),c.y-(m.prev.y??c.y))/Math.max(dt,0.001);
    m.prev.x=c.x;m.prev.y=c.y;
    animatePerson(m,clamp(sp/72,0,1.2),dt);
    m.clock+=dt;if(m.clock>0.12){m.clock=0;drawBubble(m.bubble,c)}
    m.bubble.position.y=1.93+Math.sin(t*2.4+m.phase*0.3)*0.035;
  }
  for(const [id,m] of actors.customers){if(!alive.has(id)){world.remove(m.g);disposeGroup(m.g);actors.customers.delete(id)}}
}

/* ---------- 同步：灶台 ---------- */
function syncStove(dt,t){
  const a=state.stove.active;
  if(a){
    stove.lid.visible=false;
    const boil=a.ready?0.022:0.012;
    stove.soup.position.y=1.48+Math.sin(t*(a.ready?7:9))*boil;
    stove.soup.scale.set(1+Math.sin(t*8)*0.02,1,1+Math.cos(t*8)*0.02);
    stove.glow.material.opacity=0.28+0.12*Math.sin(t*9);
    stove.fire.intensity=(a.ready?2.5:7)+Math.sin(t*11)*2;
    stove.steam.forEach((s,i)=>{
      const k=(t*0.5+i*0.2)%1;
      s.position.set(stove.potBody.position.x+Math.sin(t*1.3+i)*0.14,1.56+k*1.0,stove.potBody.position.z+Math.cos(t*1.1+i)*0.1);
      s.material.opacity=(1-k)*(a.ready?0.42:0.3);
      s.scale.setScalar(0.5+k*0.95);
    });
    stove.readySpark.visible=!!a.ready;
    if(a.ready)stove.readySpark.position.y=2.02+Math.sin(t*3.6)*0.12;
    stove.light.intensity=10+Math.sin(t*9)*1.2;
  }else{
    stove.lid.visible=true;
    stove.soup.position.y=1.48;stove.soup.scale.set(1,1,1);
    stove.glow.material.opacity=0;stove.fire.intensity=0;stove.light.intensity=10;
    stove.steam.forEach(s=>{s.material.opacity=0});
    stove.readySpark.visible=false;
  }
}

/* ---------- 同步：成品货架 ---------- */
let shelfKey='';
function syncShelf(){
  const key=Object.keys(RECIPES).map(r=>r+':'+(state.shelf[r]||0)).join(',');
  if(key===shelfKey)return;shelfKey=key;
  shelf.items.traverse(o=>{if(o.geometry&&o!==shelf.items)o.geometry.dispose()});
  shelf.items.clear();
  Object.keys(DISH_SLOTS).forEach(r=>{
    const n=Math.min(2,state.shelf[r]||0);
    for(let i=0;i<n;i++){
      const [lv,xo]=DISH_SLOTS[r][i];
      const d=makeDish(r);d.position.set(xo,SHELF_LV[lv]+0.005,0.06);d.scale.setScalar(0.76);d.rotation.y=(xo>0?0.45:-0.35);
      shelf.items.add(d);
    }
  });
}

/* ---------- 同步：农田 ---------- */
function syncPlots(t){
  state.plots.forEach((p,i)=>{
    const P=plots3d[i];if(!P)return;
    if(!p.crop){P.crop.visible=false;P.water.visible=false;P.ready.visible=false;P.badge.visible=true;return}
    P.badge.visible=false;P.crop.visible=true;
    const g=clamp(p.growth/SEEDS[p.crop].grow,0,1);
    P.crop.scale.setScalar(0.3+0.7*g);
    P.crop.rotation.z=Math.sin(t*2+i*1.3)*0.035;
    P.carrot.visible=p.crop==='carrot';P.berry.visible=p.crop==='berry';
    if(p.crop==='berry')P.berryDots.forEach(d=>d.visible=g>0.55);
    P.water.visible=!p.watered&&!p.ready;P.water.position.y=1.28+Math.sin(t*3+i)*0.08;
    P.ready.visible=!!p.ready;P.ready.position.y=1.42+Math.sin(t*3.4+i)*0.1;
  });
}

/* ---------- 同步：采集点 ---------- */
function syncNodes(dt,t){
  const get=id=>state.nodes.find(x=>x.id===id);
  const b=get('bush');if(b&&node3d.bush){node3d.bush.dots.forEach(d=>d.visible=b.remaining<=0);node3d.bush.label.material.opacity=b.remaining>0?0.5:1}
  const m=get('mushroom');if(m&&node3d.mushroom){node3d.mushroom.shrooms.forEach(s=>s.visible=m.remaining<=0)}
  const c=get('coop');if(c&&node3d.coop){
    node3d.coop.chicken.position.y=0.1+Math.abs(Math.sin(t*2.3))*0.07;
    node3d.coop.chicken.rotation.y=Math.sin(t*0.7)*0.55;
    node3d.coop.egg.visible=c.remaining<=0;
  }
  const p=get('pond');if(p&&node3d.pond){
    const ph=(t*0.36)%1;
    node3d.pond.fish.visible=p.remaining<=0&&ph<0.36;
    if(node3d.pond.fish.visible){const k=ph/0.36;node3d.pond.fish.position.set(-0.9+k*1.7,0.08+Math.sin(k*Math.PI)*0.9,0.1+Math.sin(k*3)*0.2);node3d.pond.fish.rotation.z=-Math.cos(k*Math.PI)*1.1;node3d.pond.fish.rotation.y=0.5}
    node3d.pond.spark.material.opacity=0.3+Math.sin(t*2.6)*0.2;
  }
}

/* ---------- 同步：污渍 / 浣熊 / 飘字 / 高亮圈 ---------- */
function syncSpills(){
  const alive=new Set();
  for(const s of state.spills){
    alive.add(s.id);
    let m=spills3d.get(s.id);
    if(!m){
      m=new THREE.Group();
      const p=addMesh(new THREE.CircleGeometry(0.6,18),std({color:0x4b3a2a,roughness:.22,transparent:true,opacity:.55}),0,0.14,0,{rx:-Math.PI/2,parent:m,cast:false});
      p.scale.set(1.25,0.8,1);
      SP(0.07,MAT.orange,0.2,0.16,0.1,{parent:m,cast:false});SP(0.05,MAT.leaf,-0.24,0.16,-0.06,{parent:m,cast:false});
      const br=makeIconSprite('🧹',0.62);br.position.y=0.8;m.add(br);
      m.position.set(tx(s.x),0,tz(s.y));world.add(m);spills3d.set(s.id,m);
    }
  }
  for(const [id,m] of spills3d){if(!alive.has(id)){world.remove(m);disposeGroup(m);spills3d.delete(id)}}
}
function syncRaccoon(dt,t){
  const r=state.raccoon;
  if(r&&r.active){
    if(!raccoon3d){
      raccoon3d=buildRaccoon();
      const lb=makeLabel('快赶走我！','#ffe0d6',1.7,46);lb.position.y=1.3;raccoon3d.add(lb);
      const ex=makeIconSprite('❗',0.5);ex.position.y=1.05;raccoon3d.add(ex);
      world.add(raccoon3d);
    }
    raccoon3d.visible=true;
    raccoon3d.position.set(tx(r.x),Math.abs(Math.sin(t*7))*0.07,tz(r.y));
    raccoon3d.rotation.y=Math.sin(t*1.6)*0.45;raccoon3d.rotation.z=Math.sin(t*7)*0.07;
  }else if(raccoon3d)raccoon3d.visible=false;
}
function syncEventsFx(dt){
  const alive=new Set();
  for(const e of state.events){
    alive.add(e.id);
    let f=fxEvents.get(e.id);
    if(!f){f=makeLabel(`${e.icon} ${e.text}`,'#fff8d8',3.4,52);f.position.set(tx(e.x),1.85,tz(e.y));f.userData.ttl=2;f.userData.vy=0.8;world.add(f);fxEvents.set(e.id,f)}
  }
  for(const [id,f] of fxEvents){
    f.userData.ttl-=dt;f.position.y+=f.userData.vy*dt;f.userData.vy*=0.985;
    f.material.opacity=clamp(f.userData.ttl/1.1,0,1);
    if(f.userData.ttl<=0){world.remove(f);fxEvents.delete(id)}
  }
}
function syncFocus(t){
  const me=state.players[localId]||Object.values(state.players)[0];
  const it=me&&state.phase==='playing'?nearestInteraction(me):null;
  if(it){
    const o=it.obj;focusRing.visible=true;focusRing.position.set(tx(o.x),0.14,tz(o.y));
    focusRing.scale.setScalar(1+Math.sin(t*4.2)*0.06);
    focusRing.material.color.set(it.disabled?0xaab4c0:0xffdf7a);
    focusRing.material.opacity=it.disabled?0.4:0.85;
  }else focusRing.visible=false;
}

/* ---------- 镜头 ---------- */
const camTarget=new THREE.Vector3(-3.4,0.55,0.6);
function syncCamera(dt,t){
  const aspect=view.aspect||1;
  const inGame=scene==='game'&&!!state;
  const me=inGame?(state.players[localId]||state.players.p1):null;
  const gx=inGame?tx(me.x):-3.2,gz=inGame?tz(me.y)-0.55:0.7;
  const k=Math.min(1,dt*(inGame?5.5:1.4));
  camTarget.x=lerp(camTarget.x,gx,k);camTarget.z=lerp(camTarget.z,gz,k);camTarget.y=0.55;
  const needH=clamp(15/Math.max(aspect,.3)*.62,14,23);
  const dist=needH/0.9;
  const phi=0.9,hd=dist*Math.cos(phi);
  const yaw=inGame?0.16:0.2+Math.sin(t*0.13)*0.36;
  view.position.set(camTarget.x+hd*Math.sin(yaw),dist*Math.sin(phi),camTarget.z+hd*Math.cos(yaw));
  _look.set(camTarget.x,camTarget.y+0.3,camTarget.z-1.05);
  view.lookAt(_look);
}

/* ---------- 每帧总同步 ---------- */
function syncWorld(dt,now){
  const t=now/1000;
  syncLights();syncWeather(dt,t);syncCamera(dt,t);
  if(state&&scene==='game'){
    syncPlayers(dt,t);syncCustomers(dt,t);syncStove(dt,t);syncShelf();syncPlots(t);syncNodes(dt,t);syncSpills();syncRaccoon(dt,t);syncEventsFx(dt);syncFocus(t);
  }else{
    for(const id in actors.players){const a=actors.players[id];if(a){world.remove(a.g);disposeGroup(a.g);delete actors.players[id]}}
    for(const [id,m] of actors.customers){world.remove(m.g);disposeGroup(m.g)}actors.customers.clear();
    for(const [id,f] of fxEvents){world.remove(f)}fxEvents.clear();
    for(const [id,m] of spills3d){world.remove(m);disposeGroup(m)}spills3d.clear();
    if(raccoon3d)raccoon3d.visible=false;
    focusRing.visible=false;shelfKey='';shelf.items.clear();
  }
  if(tapRing.visible){tapRingT-=dt;const k=Math.max(0,tapRingT/0.5);tapRing.material.opacity=k*0.8;tapRing.scale.setScalar(1.6-k*0.6);if(tapRingT<=0)tapRing.visible=false}
}
