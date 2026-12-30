'use strict';

const $ = id => document.getElementById(id);

const droppedItems = new Map();
const spentItems = new Set();
const bag = $('bag');
const pauseMenu = $('pause');
const enemies = [
  {room:'exam',x:19.1,z:11.1,hp:2},
  {room:'cells',x:-18.5,z:1.60,hp:2},
  {room:'utility',x:-32.3,z:-14.5,hp:3},
  {room:'growth',x:32.4,z:1.1,hp:2},
  {room:'archive',x:30.5,z:-13.2,hp:2},
  {room:'control',x:-4.4,z:-24.8,hp:3,finale:true},
  {room:'control',x:4.2,z:-25.8,hp:2,finale:true}
].map((enemy,index)=>({...enemy,index,yaw:Math.PI,attackAt:0,hitAt:-1,active:false}));
let health=100, magazine=6, sensitivity=.85, shotAt=-Infinity, hitAt=-Infinity;
let reloadingUntil=0, combatFlashTimer;
let intendedMenu='';

function itemPosition(fixture){
  const where=droppedItems.get(fixture.id);
  return where ? {...fixture,...where} : fixture;
}
function spendItem(id){
  inventory.delete(id);
  droppedItems.delete(id);
  spentItems.add(id);
}
function ensurePointer(){
  if(touch||!playing||ended||overlayOpen()||finale.stage==='rescue'||document.pointerLockElement===view)return;
  try {view.requestPointerLock?.()?.catch(()=>{});}catch{}
}
function releasePointerFor(menu){
  if(document.pointerLockElement!==view)return;
  intendedMenu=menu;
  document.exitPointerLock();
}
function finaleLocked(){return finale.stage==='settling'||finale.stage==='scene';}
function overlayOpen(){return bag.open||pauseMenu.open||terminal.open||finaleLocked();}
function stopInputs(){
  keys.clear();
  hoverPoint=null;
  releaseStick();
}
function locateDrop(){
  const occupied=[...droppedItems.values()];
  for(const length of [1.02,.74,.47,.14]){
    for(const angle of [0,.72,-.72,1.39,-1.39,2.38,-2.38,Math.PI]){
      const yaw=walk.yaw+angle;
      const x=walk.x+Math.sin(yaw)*length,z=walk.z-Math.cos(yaw)*length;
      if(!blockedAt(x,z,.08)&&!occupied.some(p=>Math.hypot(p.x-x,p.z-z)<.24)){
        return {x,y:floorHeight(x,z)+.035,z};
      }
    }
  }
  return {x:walk.x,y:floorHeight(walk.x,walk.z)+.035,z:walk.z};
}
function dropItem(id){
  if(!inventory.delete(id))return;
  droppedItems.set(id,locateDrop());
  if(id==='pistol')reloadingUntil=0;
  sound.play('click',.45);
  notify('已丟在腳邊　'+fixtures.find(item=>item.id===id).name);
  updateVitals();
  renderBag();
}
function gearStatus(){
  let care=[],threat=[];
  for(const id of inventory){
    const f=fixtures.find(item=>item.id===id);
    if(f.kind==='care')care.push(f.name);
    if(f.kind==='threat')threat.push(f.name);
  }
  return {care,threat};
}
function renderBag(){
  const body=$('bagBody');
  body.replaceChildren();
  if(!inventory.size){
    const empty=document.createElement('p');
    empty.textContent='背包目前沒有物品。丟下的物品會留在原地，可再撿回。';
    body.append(empty);
  }
  for(const id of inventory){
    const f=fixtures.find(item=>item.id===id);
    if(!f)continue;
    const row=document.createElement('section');
    row.className='bagItem';
    const heading=document.createElement('h3');
    heading.textContent=f.name;
    const badge=document.createElement('small');
    badge.textContent={care:'照護用品',threat:'收容裝備',gear:'戰鬥裝備',ammo:'彈藥',heal:'自用'}[f.kind];
    heading.append(badge);
    const description=document.createElement('p');
    description.textContent=f.detail;
    const drop=document.createElement('button');
    drop.textContent='丟在地上';
    drop.setAttribute('aria-label','丟下'+f.name);
    drop.onclick=()=>dropItem(id);
    row.append(heading,description,drop);
    if(f.kind==='heal'){
      const use=document.createElement('button');
      use.textContent='使用急救包';
      use.disabled=health===100;
      use.onclick=()=>{
        health=Math.min(100,health+45);
        spendItem(id);sound.play('pickup',.5);
        renderBag();updateVitals();
      };
      row.append(use);
    }
    body.append(row);
  }
}
function openBag(){
  if(ended||pauseMenu.open||terminal.open||finaleLocked()||haul||finale.stage==='rescue')return;
  if(bag.open){resumeFrom(bag);return;}
  stopInputs();
  releasePointerFor('bag');
  renderBag();
  bag.showModal();
}
function openPause(){
  if(!playing||ended||overlayOpen()||finale.stage==='rescue')return;
  stopInputs();
  releasePointerFor('pause');
  pauseMenu.showModal();
}
function resumeFrom(menu){
  menu.close();
  view.focus({preventScroll:true});
  ensurePointer();
}
function reservedAmmo(){
  return fixtures.filter(f=>f.kind==='ammo'&&inventory.has(f.id)).length;
}
function updateVitals(){
  $('healthLabel').textContent='生命 '+health+'／100';
  const armed=inventory.has('pistol');
  const reserve=reservedAmmo();
  $('game').classList.toggle('armed',armed);
  $('ammoLabel').textContent=armed?'配槍 '+magazine+'／8　備用彈匣 '+reserve:'尚未裝備配槍';
  $('shootButton').hidden=!armed;
  $('shootButton').disabled=!magazine||Boolean(reloadingUntil);
  $('reloadButton').hidden=!armed||magazine>0;
  $('reloadButton').disabled=Boolean(reloadingUntil);
  $('reloadButton').textContent=reloadingUntil?'換彈中':reserve?'換彈':'換彈（無備彈）';
}
function reloadWeapon(){
  if(!inventory.has('pistol')||!playing||ended||overlayOpen()||haul||reloadingUntil||magazine>=8)return;
  if(!reservedAmmo()){
    sound.play('empty',.55);notify('沒有備用彈匣');return;
  }
  reloadingUntil=now()+1.05;
  updateVitals();
  sound.play('reload',.72);
  notify('正在裝填');
}
function completeReload(time){
  if(!reloadingUntil||time<reloadingUntil)return;
  reloadingUntil=0;
  const ammo=fixtures.find(f=>f.kind==='ammo'&&inventory.has(f.id));
  if(inventory.has('pistol')&&ammo){
    spendItem(ammo.id);
    magazine=8;
  }
  updateVitals();
}
function betweenWalls(x1,z1,x2,z2){
  const length=Math.hypot(x2-x1,z2-z1);
  for(let d=.3;d<length;d+=.25){
    const x=x1+(x2-x1)*d/length,z=z1+(z2-z1)*d/length;
    if(!roomAt(x,z)||partitions.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
       ||gates.some(({collision:[a,b,c,d]},i)=>gateIsClosed(i)&&x>a&&x<b&&z>c&&z<d))return true;
  }
  return false;
}
function shoot(){
  if(!playing||ended||overlayOpen()||haul||finale.stage==='rescue')return;
  const time=now();
  if(time-shotAt<.24||reloadingUntil)return;
  if(!inventory.has('pistol'))return;
  if(!magazine){sound.play('empty',.62);notify('彈匣已空，按 R 裝填');shotAt=time;return;}
  magazine--;shotAt=time;updateVitals();
  sound.play('shot',.86);view.focus({preventScroll:true});
  const {forward}=vector();
  let target=null,nearest=22;
  for(const enemy of enemies){
    if(!enemy.active||enemy.hp<=0)continue;
    const dx=enemy.x-walk.x,dy=1.20-walk.y,dz=enemy.z-walk.z;
    const distance=Math.hypot(dx,dy,dz);
    if(distance<.05||distance>=nearest||betweenWalls(walk.x,walk.z,enemy.x,enemy.z))continue;
    const dot=(dx*forward[0]+dy*forward[1]+dz*forward[2])/distance;
    if(dot>0&&Math.sqrt(Math.max(0,1-dot*dot))*distance<.58){target=enemy;nearest=distance;}
  }
  if(target){
    target.hp--;target.hitAt=time;sound.play('hit',.57);
    if(target.hp===0)notify('變異實驗員已倒下');
  }
  $('heldWeapon').animate?.([{transform:'translateY(13px) rotate(-4deg)'},{transform:'none'}],{duration:180});
  walk.pitch=Math.min(1.04,walk.pitch+(reducedMotion?.012:.035));
}
function lose(){
  stopDialogueAudio();
  ended=true;
  stopInputs();releasePointerFor('ending');
  $('hud').hidden=true;
  $('endingRank').textContent='探索中斷';
  $('endingTitle').textContent='失去意識';
  $('endingStory').textContent='暻夏沒能從變異實驗員手下逃開。即將回到消毒通道，從頭開始。';
  $('ending').hidden=false;
  $('restart').textContent='從頭重來';
  setTimeout(()=>location.reload(),4000);
}
function updateCombat(dt,time){
  completeReload(time);
  if(haul||overlayOpen()||finale.stage==='rescue')return;
  for(const enemy of enemies){
    const dist=Math.hypot(walk.x-enemy.x,walk.z-enemy.z);
    if(enemy.hp<=0||(enemy.finale&&finale.stage!=='ambush'))continue;
    if(!enemy.active && dist<10.2 && currentRoom===enemy.room){
      enemy.active=true;enemy.attackAt=time+1.15;
      playEncounterSurprise(time);
      sound.play('rasp',.67,enemy.index%2?.5:-.5,.89);
      if(!enemies.some(other=>other!==enemy&&other.active))
        say('暻夏','那制服是值班人員的……手臂裡有東西在動。牠停不下來。瞄準紅色裂口，左鍵開槍，R 換彈；沒拿槍就先退！',time);
    }
    if(!enemy.active||dist>14||time-enemy.hitAt<.30)continue;
    const dx=walk.x-enemy.x,dz=walk.z-enemy.z;
    if(dist<1.43 && time>=enemy.attackAt&&!betweenWalls(walk.x,walk.z,enemy.x,enemy.z)){
      enemy.attackAt=time+1.02;
      health=Math.max(0,health-(enemy.index%3===2?24:19));hitAt=time;updateVitals();
      sound.play('hit',.92);
      clearTimeout(combatFlashTimer);$('combatFlash').hidden=false;
      combatFlashTimer=setTimeout(()=>{$('combatFlash').hidden=true;},290);
      if(finale.stage==='ambush'&&(!health||(health<=27&&(!inventory.has('pistol')||(magazine===0&&reservedAmmo()===0))))){
        saveJingxia();return;
      }
      if(!health){lose();return;}
      reactToInjury(time);
    }
    if(dist<.93)continue;
    const direction=Math.atan2(dx,-dz);
    enemy.yaw=-direction;
    const speed=(enemy.finale?2.18:1.64+enemy.index*.13)*dt;
    for(const angle of [0,.52,-.52,1.0,-1.0]){
      const x=enemy.x+Math.sin(direction+angle)*speed,z=enemy.z-Math.cos(direction+angle)*speed;
      if(blockedAt(x,z,.30))continue;
      enemy.x=x;enemy.z=z;break;
    }
  }
}
bag.addEventListener('cancel',event=>{event.preventDefault();bag.close();openPause();});
$('closeBag').onclick=()=>resumeFrom(bag);
$('resumePlay').onclick=()=>resumeFrom(pauseMenu);
$('restartFromPause').onclick=()=>location.reload();
$('restart').onclick=()=>location.reload();

$('pauseAudio').onclick=()=>$('soundToggle').click();
$('bagButton').onclick=openBag;
$('pauseButton').onclick=openPause;
$('shootButton').onclick=shoot;
$('reloadButton').onclick=reloadWeapon;
$('sensitivity').oninput=event=>{sensitivity=Number(event.target.value)/100;};

for(const [id,setVolume] of [['voiceVolume',value=>sound.setVoiceVolume(value)],['musicVolume',value=>sound.setMusicVolume(value)]]){
  $(id).oninput=event=>{
    const volume=Number(event.target.value);
    setVolume(volume/100);
    $(id+'Value').textContent=volume+'%';
  };
}
