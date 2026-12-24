/* ============================================================
   视觉层 C：窗口尺寸 / 输入（摇杆 + 键盘 + 点地面寻路）/ 主循环 / 启动
   ============================================================ */
function resize3d(){
  const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h,false);
  view.aspect=w/Math.max(1,h);view.updateProjectionMatrix();
}
addEventListener('resize',resize3d);

/* 点击 / 触摸地面 → 反投影到 y=0 平面 → 换回 2D 逻辑坐标 */
const raycaster=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),ndc=new THREE.Vector2(),hitPoint=new THREE.Vector3();
function tapToWorld(e){
  const r=canvas.getBoundingClientRect();
  ndc.x=((e.clientX-r.left)/r.width)*2-1;ndc.y=-((e.clientY-r.top)/r.height)*2+1;
  raycaster.setFromCamera(ndc,view);
  if(raycaster.ray.intersectPlane(groundPlane,hitPoint)){
    tapTarget={x:clamp(hitPoint.x/W2+OCX,25,WORLD.w-25),y:clamp(hitPoint.z/W2+OCY,45,WORLD.h-25)};
    showTapRing(hitPoint.x,hitPoint.z);
  }
}

function setupInputs(){
  addEventListener('keydown',e=>{
    if(e.target.matches('input,textarea'))return;
    const k=e.key.toLowerCase();keys[k]=true;
    if(k==='e')interact();
    if(k==='q'){renderRecipes();$('recipeModal').classList.remove('hidden')}
    if(k==='b'){renderBag();$('bagModal').classList.remove('hidden')}
    if(k==='h')sendAction('emote');
    if(e.key==='Escape')closeModals();
  });
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
  addEventListener('blur',()=>{keys={};joy.x=joy.y=0;joy.active=false;resetStick()});
  document.addEventListener('visibilitychange',()=>{lastTime=performance.now();keys={}});
  canvas.addEventListener('pointerdown',e=>{
    if(scene!=='game')return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    tapToWorld(e);
  });
  const js=$('joystick');
  function joyMove(e){
    if(!joy.active||e.pointerId!==joy.id)return;
    const r=js.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy),max=r.width*.29,k=d>max?max/d:1;
    joy.x=dx/max*k;joy.y=dy/max*k;$('stick').style.transform=`translate(${dx*k}px,${dy*k}px)`;tapTarget=null;e.preventDefault();
  }
  js.addEventListener('pointerdown',e=>{joy.active=true;joy.id=e.pointerId;try{js.setPointerCapture(e.pointerId)}catch(_){};joyMove(e)});
  js.addEventListener('pointermove',joyMove);
  const end=e=>{if(e.pointerId!==joy.id)return;joy.active=false;joy.x=joy.y=0;resetStick()};
  js.addEventListener('pointerup',end);js.addEventListener('pointercancel',end);
}
function resetStick(){$('stick').style.transform='translate(0,0)'}

function bind(){
  $('soloBtn').onclick=startSolo;
  $('continueBtn').onclick=loadLocal;
  $('createBtn').onclick=createRoom;
  $('joinBtn').onclick=()=>{$('quickJoinModal').classList.remove('hidden');$('manualJoinIntro').classList.toggle('hidden',HAS_CLOUD);$('cloudJoinIntro').classList.toggle('hidden',!HAS_CLOUD)};
  $('openGuestRtc').onclick=()=>{closeModals();isHost=false;openManual(false)};
  $('useManualInstead').onclick=()=>{closeModals();isHost=false;openManual(false)};
  $('manualSetupBtn').onclick=()=>openManual(true);
  $('makeAnswer').onclick=makeGuestAnswer;
  $('finishHost').onclick=finishHost;
  $('copyOffer').onclick=()=>copyText('hostOffer');
  $('copyAnswer').onclick=()=>copyText('guestAnswer');
  $('startMatchBtn').onclick=beginMatch;
  $('leaveLobby').onclick=()=>{cleanupNet();state=null;showOnly('menu')};
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).classList.add('hidden'));
  $('interactBtn').onclick=interact;
  $('recipeBtn').onclick=()=>{renderRecipes();$('recipeModal').classList.remove('hidden')};
  $('seedBtn').onclick=cycleSeed;
  $('bagBtn').onclick=()=>{renderBag();$('bagModal').classList.remove('hidden')};
  $('emoteBtn').onclick=()=>{sendAction('emote');toast('💛 给搭档送去鼓励！')};
  $('helpBtn').onclick=$('howBtn').onclick=()=>$('helpModal').classList.remove('hidden');
  $('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent=soundOn?'🔊':'🔇';sound('tap')};
  $('nextDayBtn').onclick=()=>nextDay(localId);
  $('resetSaveBtn').onclick=()=>{localStorage.removeItem('starlight-save-v1');$('continueBtn').classList.add('hidden');toast('本地存档已清除')};
  if(HAS_CLOUD){
    $('netExplain').textContent='已配置 Supabase：使用六位房间码实时联机，并在每天打烊时保存经营成绩。仍保留 WebRTC 免服务器直连作为备用。';
    $('cloudJoinBtn').onclick=async()=>{try{await setupSupabaseGuest($('joinCode').value);closeModals()}catch(e){toast(e.message||'加入失败')}};
  }
}

/* ---------- 主循环 ---------- */
function frame(now){
  const rawDt=Math.min(.6,(now-lastTime)/1000||0);lastTime=now;
  const dt=Math.min(.05,rawDt);
  if(scene==='game'&&state){
    if(isHost){
      accum+=rawDt;let steps=0;while(accum>=1/30&&steps<18){simulate(1/30);accum-=1/30;steps++}
      if(accum>0.4)accum=0;
      snapshotClock+=rawDt;if(snapshotClock>.12){broadcastSnapshot();snapshotClock=0}
      saveClock+=rawDt;if(saveClock>8){saveLocal();saveClock=0}
    }else{guestPredict(dt);sendInput(now)}
    hudClock+=rawDt;if(hudClock>.15){updateHUD();hudClock=0}
  }
  try{syncWorld(Math.min(.066,dt||.016),now);renderer.render(world,view)}catch(err){if(!frame._err){frame._err=1;console.error('render error',err)}}
  requestAnimationFrame(frame);
}

window.__starlight={get state(){return state},get scene(){return scene},get isHost(){return isHost},get transport(){return transport},RULES,RECIPES,ITEMS,startSolo,doInteraction,simulate,applyUpgrade,nextDay,beginMatch,makeHostOffer,makeGuestAnswer,finishHost,get net(){return net},setLocalId(id){localId=id},forceState(s){state=s},renderer,world,view,THREE};

resize3d();setupInputs();bind();showOnly('menu');
try{if(localStorage.getItem('starlight-save-v1'))$('continueBtn').classList.remove('hidden')}catch(e){}
syncWorld(0.016,performance.now());renderer.render(world,view);
{const lt=$('loadingTag');if(lt)lt.classList.add('done')}
lastTime=performance.now();
requestAnimationFrame(frame);
