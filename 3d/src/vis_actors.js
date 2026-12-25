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

/* ---------- 人物：圆润的低模小人（分段腿+膝盖屈伸、贴身围裙、帽子、高光眼睛、脚底接触阴影） ---------- */
function buildPerson({shirt=0xef8068,pants=0x3c4658,hair=0x3a2a24,hat=null}={}){
  const g=new THREE.Group();
  const mShirt=std({color:shirt,roughness:.85}),mPants=std({color:pants,roughness:.88}),mSkin=MAT.skin,mHair=std({color:hair,roughness:.9}),mShoe=std({color:0x3a3430,roughness:.8});
  const mkLeg=x=>{
    const hip=new THREE.Group();hip.position.set(x,0.56,0);g.add(hip);
    const th=new THREE.Mesh(new THREE.CapsuleGeometry(0.085,0.17,4,12),mPants);th.position.y=-0.13;th.castShadow=true;hip.add(th);
    const knee=new THREE.Group();knee.position.y=-0.26;hip.add(knee);
    const sh=new THREE.Mesh(new THREE.CapsuleGeometry(0.074,0.17,4,12),mPants);sh.position.y=-0.12;sh.castShadow=true;knee.add(sh);
    const shoe=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.085,0.275),mShoe);shoe.position.set(0,-0.252,0.05);shoe.castShadow=true;knee.add(shoe);
    return {hip,knee};
  };
  const legL=mkLeg(-0.115),legR=mkLeg(0.115);
  const body=new THREE.Group();g.add(body);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.215,0.34,5,16),mShirt);torso.position.y=0.94;torso.castShadow=true;body.add(torso);
  const apron=new THREE.Mesh(new THREE.CylinderGeometry(0.224,0.236,0.4,16,1,true,-0.78,1.56),std({color:0xfff1d8,roughness:.9,side:THREE.DoubleSide}));apron.position.y=0.86;body.add(apron);
  const pocket=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.1,0.02),std({color:0xf2ddb8,roughness:.9}));pocket.position.set(0,0.8,0.236);body.add(pocket);
  const armGeo=new THREE.CapsuleGeometry(0.06,0.3,4,12);
  const mkArm=(x,side)=>{const p=new THREE.Group();p.position.set(x,1.18,0);const a=new THREE.Mesh(armGeo,mShirt);a.position.y=-0.21;a.castShadow=true;p.add(a);const h=new THREE.Mesh(new THREE.SphereGeometry(0.07,12,10),mSkin);h.position.y=-0.42;h.castShadow=true;p.add(h);p.rotation.z=side*0.06;body.add(p);return p};
  const armL=mkArm(-0.272,-1),armR=mkArm(0.272,1);
  const head=new THREE.Group();head.position.y=1.5;body.add(head);
  const face=new THREE.Mesh(new THREE.SphereGeometry(0.215,24,18),mSkin);face.castShadow=true;head.add(face);
  const hairM=new THREE.Mesh(new THREE.SphereGeometry(0.238,20,12,0,Math.PI*2,0,Math.PI*0.56),mHair);hairM.position.set(0,0.015,-0.03);head.add(hairM);
  const eyeGeo=new THREE.SphereGeometry(0.03,10,8),eyeMat=std({color:0x2a2320,roughness:.3});
  const e1=new THREE.Mesh(eyeGeo,eyeMat);e1.position.set(-0.075,0.015,0.198);head.add(e1);
  const e2=new THREE.Mesh(eyeGeo,eyeMat);e2.position.set(0.075,0.015,0.198);head.add(e2);
  const eyeHi=new THREE.Mesh(new THREE.SphereGeometry(0.011,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));eyeHi.position.set(-0.066,0.027,0.223);head.add(eyeHi);
  const eyeHi2=eyeHi.clone();eyeHi2.position.x=0.084;head.add(eyeHi2);
  const blushMat=std({color:0xf0a08e,roughness:.8,transparent:true,opacity:.5});
  const b1=new THREE.Mesh(new THREE.SphereGeometry(0.036,10,8),blushMat);b1.position.set(-0.13,-0.05,0.176);b1.scale.z=0.3;head.add(b1);
  const b2=b1.clone();b2.position.x=0.13;head.add(b2);
  if(hat==='chef'){
    const wm=std({color:0xffffff,roughness:.94});
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.215,0.198,0.22,18),wm);c.position.y=0.3;c.castShadow=true;head.add(c);
    const puff=new THREE.Mesh(new THREE.SphereGeometry(0.24,18,12),wm);puff.position.y=0.45;puff.scale.y=0.72;puff.castShadow=true;head.add(puff);
  }else if(hat==='straw'){
    const sm=std({color:0xe9c983,roughness:.9});
    const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.375,0.375,0.035,24),sm);brim.position.y=0.17;brim.castShadow=true;head.add(brim);
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.226,0.2,20),sm);crown.position.y=0.275;crown.castShadow=true;head.add(crown);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.234,0.055,20),std({color:0xd9574b,roughness:.8}));band.position.y=0.2;head.add(band);
  }else if(hat==='cap'){
    const cm=std({color:0x4c7dff,roughness:.85});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(0.234,18,12,0,Math.PI*2,0,Math.PI*0.5),cm);dome.position.y=0.04;dome.castShadow=true;head.add(dome);
    const brim=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.035,0.2),cm);brim.position.set(0,0.085,0.245);head.add(brim);
  }
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(1.02,1.02),new THREE.MeshBasicMaterial({map:TEX.blob,transparent:true,depthWrite:false,opacity:.8}));
  blob.rotation.x=-Math.PI/2;blob.position.set(0,0.056,0.02);blob.renderOrder=2;g.add(blob);
  return {g,body,torso,head,armL,armR,legL,legR,blob};
}
/* 走路：大腿摆动 + 前摆屈膝抬脚 + 手臂反摆 + 身体前倾；重心只会随迈步下沉、脚不离地 → 不再“飘” */
function animatePerson(a,amt,dt,t,opts){
  opts=opts||{};t=t||0;
  if(a.speedSm===undefined)a.speedSm=0;
  a.speedSm+=(clamp(amt,0,1.3)-a.speedSm)*Math.min(1,dt*10);
  const mm=Math.min(1,a.speedSm);
  if(mm>0.02)a.phase+=dt*(3.0+8.8*mm);
  const A=0.62*mm,s1=Math.sin(a.phase),c1=Math.cos(a.phase);
  const kL=Math.max(0,-c1)*mm,kR=Math.max(0,c1)*mm;       // 腿向前摆的途中屈膝抬脚
  const sw=0.5*mm,off=a.idleOff||0;
  const tgt={
    lh:s1*A,rh:-s1*A,
    lk:(0.12+0.85*kL)*kL,rk:(0.12+0.85*kR)*kR,
    la:opts.stir?-0.95+Math.sin(t*10)*0.3:-s1*sw,
    ra:opts.hold?-1.05+Math.sin(t*2.4)*0.04:(opts.stir?-0.95+Math.sin(t*10+Math.PI)*0.3:s1*sw),
    lean:opts.stir?0.13:0.075*mm
  };
  const k=Math.min(1,dt*14);
  a.legL.hip.rotation.x+=(tgt.lh-a.legL.hip.rotation.x)*k;a.legR.hip.rotation.x+=(tgt.rh-a.legR.hip.rotation.x)*k;
  a.legL.knee.rotation.x+=(tgt.lk-a.legL.knee.rotation.x)*k;a.legR.knee.rotation.x+=(tgt.rk-a.legR.knee.rotation.x)*k;
  a.armL.rotation.x+=(tgt.la-a.armL.rotation.x)*k;a.armR.rotation.x+=(tgt.ra-a.armR.rotation.x)*k;
  a.body.rotation.x+=(tgt.lean-a.body.rotation.x)*k;
  a.head.rotation.x=-a.body.rotation.x*0.65+Math.sin(t*1.7+off)*0.016*(1-mm);
  a.head.rotation.z=Math.sin(a.phase*0.5)*0.028*mm;
  a.body.position.y=Math.sin(t*2.1+off)*0.006*(1-mm);      // 待机呼吸
  a.g.position.y=(a.baseY||0)-0.03*Math.abs(s1)*mm;         // 迈步时重心下沉，绝不向上漂
  if(a.blob)a.blob.position.y=0.056-a.g.position.y;         // 接触阴影始终贴地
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
  sun.intensity=lerp(2.5,1.72,prog)*(1-rainK*.4);
  sun.color.copy(C_A.set('#fff0d8')).lerp(C_B.set('#ffab7c'),prog).lerp(C_C.set('#b9c6e8'),rainK*.7);
  sun.position.set(lerp(9,13,prog),lerp(16,10,prog),lerp(11,6,prog));
  hemi.intensity=lerp(1.0,.82,prog)*(1-rainK*.26)+aurK*.06;
  hemi.color.copy(C_A.set('#fff4e4')).lerp(C_B.set('#ffd0a8'),prog);
  world.fog.color.copy(C_A.set('#f7c496')).lerp(C_B.set('#ef9a78'),prog).lerp(C_C.set('#9fb0c8'),rainK*.65);
  world.background.copy(world.fog.color);
  fillLight.intensity=lerp(0.5,0.36,prog)+aurK*.1;
  renderer.toneMappingExposure=1.1+aurK*.03;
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
      const A=buildPerson({shirt:id==='p1'?0xef8068:0x4fa39b, pants:id==='p1'?0x3c4658:0x5a4636, hair:id==='p1'?0x3a2a24:0x6b4630, hat:id==='p1'?'chef':'straw'});
      Object.assign(A,{phase:Math.random()*5,prev:{x:p.x,y:p.y},yaw:0,name:'',handKey:'',handPop:1,hold:new THREE.Group(),holdDish:null,emoteS:makeIconSprite('💛',0.62),idleOff:Math.random()*6,baseY:0});
      A.label=makeLabel(p.name,'#fff8e6',1.28,46);A.label.position.y=2.27;A.body.add(A.label);A.name=p.name;
      A.hold.position.set(0.286,0.975,0.37);A.body.add(A.hold);
      A.emoteS.position.y=2.52;A.emoteS.visible=false;A.body.add(A.emoteS);
      A.marker=new THREE.Mesh(new THREE.RingGeometry(0.38,0.5,30),new THREE.MeshBasicMaterial({color:id==='p1'?0xffd27a:0x8fe6d8,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
      A.marker.rotation.x=-Math.PI/2;A.marker.position.y=0.062;A.g.add(A.marker);
      A.g.position.set(tx(p.x),0,tz(p.y));world.add(A.g);actors.players[id]=A;a=A;
    }
    a.g.visible=true;a.marker.visible=(id===localId);
    if(a.name!==p.name){a.name=p.name;drawLabel(a.label,p.name,'#fff8e6',46)}
    const X=tx(p.x),Z=tz(p.y),dx=X-a.g.position.x,dz=Z-a.g.position.z,mv=Math.hypot(dx,dz);
    if(mv>2.6){a.g.position.x=X;a.g.position.z=Z}
    else{a.g.position.x+=dx*Math.min(1,dt*18);a.g.position.z+=dz*Math.min(1,dt*18)}
    if(mv>0.004)a.yaw=Math.atan2(dx,dz);
    a.g.rotation.y=lerpAngle(a.g.rotation.y,a.yaw,0.22);
    const sp=Math.hypot(p.x-(a.prev.x??p.x),p.y-(a.prev.y??p.y))/Math.max(dt,0.001);
    a.prev.x=p.x;a.prev.y=p.y;
    const stA=state.stove.active;
    const stir=!!(stA&&!stA.ready&&dist(p,state.stove)<125);   // 站在锅边就自动颠勺掌厨
    if(stir){a.yaw=Math.atan2(tx(state.stove.x)-X,tz(state.stove.y)-Z);a.g.rotation.y=lerpAngle(a.g.rotation.y,a.yaw,0.18)}  // 掌厨时面朝灶台
    const hk=p.hand||'';
    if(a.handKey!==hk){a.handKey=hk;a.hold.clear();a.holdDish=null;a.handPop=0;if(hk){const d=makeDish(hk);d.position.y=0.03;a.hold.add(d);a.holdDish=d}}
    a.handPop=Math.min(1,a.handPop+dt*4.5);
    if(a.holdDish){const hp=a.handPop,pop=hp>=1?1:0.4+0.6*Math.min(1,hp*1.2)+Math.sin(hp*Math.PI)*0.22;a.holdDish.scale.setScalar(0.9*pop)}
    animatePerson(a,clamp((sp/120)*(p.boost>0?1.25:1),0,1.35),dt,t,{hold:!!hk,stir});
    const em=!!(p.emote&&p.emoteTime>0);
    a.emoteS.visible=em;
    if(em){a.emoteS.position.y=2.54+Math.sin(t*5)*0.07;a.emoteS.scale.setScalar(0.62+Math.sin(t*7)*0.05)}
    a.label.position.y=2.27+Math.sin(t*1.7+(a.idleOff||0))*0.015;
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
      Object.assign(m,{phase:Math.random()*6,prev:{x:c.x,y:c.y},yaw:Math.PI,clock:0,idleOff:Math.random()*6,baseY:0});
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
    animatePerson(m,clamp(sp/72,0,1.2),dt,t);
    m.clock+=dt;if(m.clock>0.12){m.clock=0;drawBubble(m.bubble,c)}
    m.bubble.position.y=1.93+Math.sin(t*2.4+m.phase*0.3)*0.035;
  }
  for(const [id,m] of actors.customers){if(!alive.has(id)){world.remove(m.g);disposeGroup(m.g);actors.customers.delete(id)}}
}

/* ---------- 同步：灶台（完整做饭动画） ---------- */
function setSpriteIcon(s,icon){const {c,g,t}=s.userData;g.clearRect(0,0,c.width,c.height);g.font='96px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,c.width/2,c.height/2+4);t.needsUpdate=true}
function drawStoveProg(s,a){
  const {c:cv,g,t}=s.userData,W=cv.width,H=cv.height;g.clearRect(0,0,W,H);
  g.fillStyle='rgba(34,26,24,.82)';roundRectPath(g,4,8,W-8,H-16,26);g.fill();
  const pad=16,bw=W-pad*2,bh=18,by=H-40;
  g.fillStyle='rgba(255,255,255,.2)';roundRectPath(g,pad,by,bw,bh,9);g.fill();
  g.textAlign='center';
  if(a.ready){g.fillStyle='#ffd05a';roundRectPath(g,pad,by,bw,bh,9);g.fill();g.fillStyle='#fff3d0';g.font='bold 30px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText('✨ 出锅啦！',W/2,by-8)}
  else{const k=clamp(1-a.remaining/a.total,0,1);g.fillStyle='#ff9a3d';roundRectPath(g,pad,by,Math.max(18,bw*k),bh,9);g.fill();g.fillStyle='#fff3d0';g.font='bold 27px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText(`🔥 ${RECIPES[a.recipe].name} ${Math.ceil(a.remaining)}s`,W/2,by-8)}
  t.needsUpdate=true;
}
function syncStove(dt,t){
  const a=state.stove.active;
  const px=stove.potBody.position.x,pz=stove.potBody.position.z;
  if(a){
    const elapsed=a.total-a.remaining;
    // 锅盖：烹饪时被蒸汽顶起、倾斜轻晃；出锅后靠在灶边
    stove.lid.visible=true;
    if(!a.ready){stove.lid.position.set(px,1.61+Math.sin(t*7)*0.03,pz-0.14);stove.lid.rotation.set(0.26,0,0.34+Math.sin(t*9)*0.08)}
    else{stove.lid.position.set(px-0.55,1.32,pz-0.32);stove.lid.rotation.set(0,-0.3,1.2)}
    // 汤面翻滚
    const boil=a.ready?0.022:0.014;
    stove.soup.position.y=1.48+Math.sin(t*(a.ready?7:10))*boil;
    stove.soup.scale.set(1+Math.sin(t*9)*0.025,1,1+Math.cos(t*9)*0.025);
    stove.glow.material.opacity=0.18+0.09*Math.sin(t*10);
    stove.fire.intensity=(a.ready?2.0:6.8)+Math.sin(t*13)*2.0;
    stove.light.intensity=(a.ready?8.5:8.9)+Math.sin(t*10)*1.1;
    // 锅底环形火焰（贴着锅壁旋转跳动）+ 灶圈光
    stove.flames.forEach((f,i)=>{const on=!a.ready;f.visible=on;if(on){const ang=t*1.8+i*2.1;f.position.set(px+Math.cos(ang)*0.47,1.34+Math.abs(Math.sin(t*11+i*1.7))*0.1,pz+Math.sin(ang)*0.47);f.scale.set(1,0.8+Math.abs(Math.sin(t*12+i))*0.6,1);f.material.opacity=0.55+0.3*Math.abs(Math.sin(t*15+i))}});
    stove.ring.visible=!a.ready;stove.ring.material.opacity=0.42+0.22*Math.sin(t*12);
    // 汤面气泡咕嘟咕嘟
    stove.bubbles.forEach((b,i)=>{b.visible=!a.ready;if(b.visible){const k=(t*1.3+i*0.27)%1;b.position.set(px+Math.cos(i*1.9)*0.17*(0.4+k*0.6),1.49+k*0.05,pz+Math.sin(i*2.3)*0.14*(0.4+k*0.6));b.scale.setScalar(0.4+k*1.1);b.material.opacity=1-k}});
    // 蒸汽
    stove.steam.forEach((s,i)=>{const k=(t*0.55+i*0.2)%1;s.position.set(px+Math.sin(t*1.3+i)*0.14,1.6+k*1.05,pz+Math.cos(t*1.1+i)*0.1);s.material.opacity=(1-k)*(a.ready?0.26:0.2);s.scale.setScalar(0.4+k*0.85)});
    // 备菜入锅：开始后 0.95 秒内，食材图标从案板沿抛物线飞进锅里
    const ings=Object.keys(RECIPES[a.recipe].ingredients);
    if(stove.ingKey!==a.recipe||stove.flySprites.length!==ings.length){stove.ingKey=a.recipe;stove.flySprites.forEach(s=>world.remove(s));stove.flySprites=ings.map(k=>{const s=makeIconSprite(ITEMS[k].icon,0.5);s.visible=false;setSpriteIcon(s,ITEMS[k].icon);world.add(s);return s})}
    stove.flySprites.forEach((s,i)=>{if(elapsed<0.95+i*0.14){const k=clamp((elapsed-i*0.14)/0.6,0,1);s.visible=k<1;s.position.set(lerp(stove.boardX,px,k),lerp(1.25,1.52,k)+Math.sin(k*Math.PI)*0.8,lerp(stove.boardZ,pz,k));s.scale.setScalar(0.56*(1-k*0.45))}else s.visible=false});
    // 案板切菜：菜刀一起一落
    stove.knifeG.position.y=1.115+Math.abs(Math.sin(t*13))*0.055;
    stove.knifeG.rotation.z=-0.12+Math.sin(t*13)*0.15;
    // 进度条（每秒 / 状态变化时重绘）
    stove.prog.visible=true;const pk=a.ready?'R':Math.ceil(a.remaining)+'|'+RECIPES[a.recipe].name;
    if(stove.progKey!==pk){stove.progKey=pk;drawStoveProg(stove.prog,a)}
    // 出锅：成品菜从锅里弹出来
    if(a.ready){
      if(stove.dishKey!==a.recipe){stove.dishKey=a.recipe;if(stove.dish)world.remove(stove.dish);stove.dish=makeDish(a.recipe);stove.dish.scale.setScalar(1.05);world.add(stove.dish)}
      const b=Math.abs(Math.sin(t*4.2));stove.dish.position.set(px,1.56+b*0.3,pz);stove.dish.rotation.y=t*1.6;stove.dish.rotation.z=Math.sin(t*4.2)*0.12;
    }else if(stove.dish){world.remove(stove.dish);stove.dish=null;stove.dishKey=''}
    stove.readySpark.visible=!!a.ready;if(a.ready)stove.readySpark.position.set(px,2.6+Math.sin(t*3.6)*0.08,pz);
  }else{
    stove.lid.visible=true;stove.lid.position.set(px,1.52,pz);stove.lid.rotation.set(0,0,0);
    stove.soup.position.y=1.48;stove.soup.scale.set(1,1,1);
    stove.glow.material.opacity=0;stove.fire.intensity=0;stove.light.intensity=8.5;
    stove.steam.forEach(s=>{s.material.opacity=0});
    stove.flames.forEach(f=>f.visible=false);stove.ring.visible=false;stove.bubbles.forEach(b=>b.visible=false);
    stove.flySprites.forEach(s=>s.visible=false);
    stove.knifeG.position.y=1.115;stove.knifeG.rotation.z=-0.12;
    stove.prog.visible=false;stove.progKey='';
    stove.readySpark.visible=false;
    if(stove.dish){world.remove(stove.dish);stove.dish=null;stove.dishKey=''}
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

/* ---------- 镜头：更低的俯角 + 更近的跟随 → 透视更立体 ---------- */
const camTarget=new THREE.Vector3(-3.4,0.55,0.6);
function syncCamera(dt,t){
  const aspect=view.aspect||1;
  const inGame=scene==='game'&&!!state;
  const me=inGame?(state.players[localId]||state.players.p1):null;
  const gx=inGame?tx(me.x):-3.2,gz=inGame?tz(me.y)-0.55:0.7;
  const k=Math.min(1,dt*(inGame?5.5:1.4));
  camTarget.x=lerp(camTarget.x,gx,k);camTarget.z=lerp(camTarget.z,gz,k);camTarget.y=0.55;
  const needH=clamp(15/Math.max(aspect,.3)*.62,13.5,22);
  const phi=inGame?0.79:0.88;                 // 竖屏 0.79 弧度≈45°：货架/人物有正面立体感，不再是高俯视沙盘
  const dist=needH/0.88;
  const hd=dist*Math.cos(phi);
  const yaw=inGame?0.16:0.2+Math.sin(t*0.13)*0.36;
  view.position.set(camTarget.x+hd*Math.sin(yaw),dist*Math.sin(phi),camTarget.z+hd*Math.cos(yaw));
  _look.set(camTarget.x,camTarget.y+0.35,camTarget.z-0.92);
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
