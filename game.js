'use strict';

const view = $('view');
const gl = view.getContext('webgl',{antialias:true,alpha:false});
const sound = createGameSound();
const walk = {x:0,y:1.10,z:23,yaw:0,pitch:-.27};
const keys = new Set();
const visited = new Set();
const inventory = new Set();
const touch = matchMedia('(pointer:coarse)').matches;
const portraitTouch=matchMedia('(pointer:coarse) and (orientation:portrait)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const now = () => performance.now()/1000;
const wakeDuration = reducedMotion ? 0 : 2.65;
let playing=false, ended=false, powered=false, selected=null, currentRoom='', stickX=0,stickY=0;
let awakeAt=Infinity, impactAt=Infinity, poweredAt=Infinity, nextHint=Infinity, splashTimer, pickupTimer;
let subtitleUntil=0, lastLookAt=-Infinity;
const gateHeights=[0,0];
const evidence=new Set();
const route={phase:'power',hasFuse:false,powerChecked:false,relayChecked:false,gateOpen:false};
const inspected=new Set();
const finishedScares=new Set();
const radioLines = {
  hub:'中庭的玻璃全裂在同一側。有東西是從裡面撞出去的。',
  cells:'監視燈亮著，收容室裡卻沒人。……賽勒斯，你現在也在看這個角度嗎？',
  zero:'床邊沒有留下鞋印。地上這兩條拖痕倒是新的。',
  utility:'面板接觸不良。先別亂拔線，剛才才好不容易讓這層樓亮起來。',
  service:'這裡的線標被重貼過。要是光憑顏色接，我八成會接到警報。',
  exam:'檢查台的扣帶有兩條斷在同一個地方。病歷上應該有東西沒寫清楚。',
  growth:'又是培養液的味道。難怪以前他每次回來，都要求把窗打開。',
  archive:'先看原始紀錄。有人寫過一份漂亮的報告，不代表事情就那樣發生。',
  access:'每往前一步，廣播就清楚一點。賽勒斯，我快到了。'
};
let brighterLamp=false, lockerOpen=false, stepDistance=0, lastCreatureSound=0;
let sighting=null, pendingDrag=null, haul=null, hoverPoint=null;
const terminal=$('terminal');
function gateIsClosed(index){return index===0 ? !route.gateOpen : !powered;}
const subtitleQueue=[];
let prioritySubtitle=null;

const encounters = [
  {delay:.25, who:'暻夏', text:'……那是什麼？別過來。'},
  {delay:3.6, who:'賽勒斯｜廣播', text:'暻夏，牠不會傷害你。你得馬上離開這裡。現在。'},
  {delay:7.9, who:'暻夏', text:'賽勒斯？你看得到我？'},
  {delay:11.3, who:'賽勒斯｜廣播', text:'你剛才差點踩到玻璃。回入口，別再往裡走了。'},
  {delay:15.6, who:'暻夏', text:'我不會走。你可以不告訴我你在哪，我會找到你。'}
];

function lineDuration(text){return Math.max(2.1,Math.min(5.4,text.length*.106+1.1));}
function say(who,text,at=now()){
  subtitleQueue.push({who,text,at});
  subtitleQueue.sort((a,b)=>a.at-b.at);
}
function updateSubtitles(time){
  if(prioritySubtitle&&time>=prioritySubtitle.at){
    const {who,text}=prioritySubtitle;
    prioritySubtitle=null;
    subtitleQueue.unshift({who,text,at:time});
    playEncounterSurprise(time);
    return;
  }
  const next=subtitleQueue[0];
  if(time<subtitleUntil)return;
  if(next&&time>=next.at){
    subtitleQueue.shift();
    const visible=Math.max(lineDuration(next.text),next.hold||0);
    paceVoice(next.who,next.text,visible,end=>{subtitleUntil=end;});
  } else $('subtitle').hidden=true;
}
let voiceCue=0;
function stopDialogueAudio(){
  voiceCue++;
  sound.stopVoice();
}
function paceVoice(who,text,seconds,setEnd){
  showSubtitle(who,text);
  const cue=++voiceCue;
  const began=now();
  const completion=sound.speak(dialogueAudio[text]);
  if(!completion){setEnd(began+seconds);return;}
  setEnd(Infinity);
  completion.then(played=>{
    if(cue!==voiceCue)return;
    setEnd(played?Math.max(now()+.45,began+1.25):Math.max(now(),began+seconds));
  });
}
function interruptDialogue(who,text){
  paceVoice(who,text,lineDuration(text),end=>{subtitleUntil=end;});
}
let lastEncounterSurprise=-Infinity;
function playEncounterSurprise(time=now()){
  if(time-lastEncounterSurprise<1.25)return false;
  lastEncounterSurprise=time;
  interruptDialogue('暻夏','……！');
  return true;
}
function reactToInjury(time){
  if(time<subtitleUntil&&$('message').textContent==='呃！')return;
  interruptDialogue('暻夏','呃！');
}
function showSubtitle(who,text){
  $('speaker').textContent=who==='暻夏'?'余暻夏':who;
  $('message').textContent=text;
  $('subtitle').hidden=false;
  if(who.includes('廣播'))sound.play('radio',.37);
}
function updateMission(text,splash=false){
  $('mission').textContent=text;
  if(!splash)return;
  clearTimeout(splashTimer);
  const objective=$('objective');
  objective.hidden=true;
  $('objectiveText').textContent=text;
  // Restart the entrance animation when objectives change.
  void objective.offsetWidth;
  objective.hidden=false;
  splashTimer=setTimeout(()=>{objective.hidden=true;},3250);
}
function nextStep(time){nextHint=time+48;}
function routeTarget(){
  if(route.phase==='power'){
    if(!route.powerChecked)return 'power';
    return route.hasFuse?'power':'fuse';
  }
  if(route.phase==='relay'){
    if(!route.relayChecked)return 'relay';
    if(!evidence.has('cellSignal'))return 'cellSignal';
    if(!evidence.has('servicePlan'))return 'servicePlan';
    return 'relay';
  }
  if(route.phase==='trace'){
    if(!evidence.has('capture'))return 'capture';
    if(!evidence.has('baseline'))return 'baseline';
    if(!evidence.has('record'))return 'record';
    return 'analyze';
  }
  return route.gateOpen?'exit':'gate';
}
const hints = {
  power:'東邊工作台有備援電源面板。先看看需要什麼。',
  fuse:'去實驗室南邊的舊檢查室。架上有測試夾，找一顆穩定導通的 24V 電匣。',
  relay:'西翼備援電力室有轉接終端。接收標記要跟線路圖對上。',
  cellSignal:'回第零號收容室，讀一下床邊的通話器，把接收標記記下來。',
  servicePlan:'備援電力室東邊接著維修轉接站。裡面有線路圖。',
  capture:'回破損實驗室，查工作台上的波形緩衝器。它保留了他剛剛那段廣播。',
  baseline:'培養區的感測終端可以確認哪些是設備自己的雜訊。',
  record:'培養區北面有事故紀錄室。找出每條線經過哪個位置。',
  analyze:'回中庭的訊號分析台，把廣播特徵和事故路由放在一起比對。',
  gate:'中庭北側有一道門。門邊有手動平壓裝置。',
  exit:'玻璃前有通話器。走近再按互動。'
};
function hint(time){
  if(time<nextHint||subtitleQueue.length||time<subtitleUntil||terminal.open)return;
  nextStep(time);
  const id=routeTarget();
  say('暻夏',id==='power'&&route.hasFuse?'電匣找到了。回實驗室的備援面板把它裝上。':hints[id],time);
}
function setRoom(room,time){
  if(!room||currentRoom===room.id)return;
  currentRoom=room.id;
  const firstVisit=!visited.has(room.id);
  visited.add(room.id);
  if(firstVisit&&radioLines[room.id])say('暻夏',radioLines[room.id],time+.43);
  if(powered&&room.id==='cells')scheduleSighting('barred-cells',time);
  if(route.phase==='trace'&&room.id==='growth')scheduleSighting('cultivation',time);
  if(route.phase==='access'&&room.id==='access')scheduleSighting('north-lights',time);
  $('location').textContent=room.name;
  if(room.id==='lab'&&!Number.isFinite(impactAt)){
    impactAt=time;
    const [reaction,...conversation]=encounters;
    prioritySubtitle={...reaction,at:time+reaction.delay};
    for(const cue of conversation)say(cue.who,cue.text,time+cue.delay);
    nextStep(time);
  }
}
function notify(text){
  clearTimeout(pickupTimer);
  $('pickupToast').textContent=text;
  $('pickupToast').hidden=false;
  pickupTimer=setTimeout(()=>{$('pickupToast').hidden=true;},3300);
}
const finale={stage:'idle',rescued:false,started:0, savedAt:0};
const finalDialog=$('finalDialog');
const finalChoices=[
  ['help','「我是來幫你的。」'],
  ['arrest','「賽勒斯，我要逮捕你。」'],
  ['wait','把手放下，讓賽勒斯決定。']
];
function ending(){
  if(finale.stage==='idle')startAmbush();
}
function startAmbush(){
  finale.stage='ambush';finale.started=now();
  for(const enemy of enemies.filter(e=>e.finale)){
    enemy.active=true;enemy.attackAt=now()+1.25;
  }
  playEncounterSurprise();
  updateMission('隔音門正在鎖死。撐住，清掉通道裡的怪物。',true);
  say('暻夏','通風口裡還有。牠們把退路堵住了。');
  sound.play('shutter',.8);sound.play('rasp',.79,.4,.75);
}
function saveJingxia(){
  if(finale.stage!=='ambush')return;
  finale.stage='rescue';finale.rescued=true;finale.savedAt=now();
  health=Math.max(health,15);updateVitals();stopInputs();
  const attacker=enemies.filter(e=>e.finale&&e.active&&e.hp>0)
    .sort((a,b)=>Math.hypot(a.x-walk.x,a.z-walk.z)-Math.hypot(b.x-walk.x,b.z-walk.z))[0];
  finale.bearing=attacker?Math.atan2(attacker.x-walk.x,walk.z-attacker.z):walk.yaw;
  walk.yaw=finale.bearing;walk.pitch=-.25;
  sound.play('scuttle',.96,0,.62);sound.play('strain',.76,-.2,1);
  stopDialogueAudio();subtitleQueue.length=0;subtitleUntil=0;
  interruptDialogue('賽勒斯｜廣播','暻夏，低頭。');
}
function updateFinale(time){
  if(finale.stage==='idle'&&route.gateOpen&&currentRoom==='control'&&walk.z< -23.3)startAmbush();
  if(finale.stage==='ambush'&&enemies.filter(e=>e.finale).every(e=>e.hp<=0))settleFinale(time);
  if(finale.stage==='settling'){
    if(finale.rescued)aimAtIsolationRoom(time);
    if(time>=finale.readyAt)startFinalScene();
  }
  if(finale.stage==='rescue'&&time-finale.savedAt>1.1){
    for(const enemy of enemies.filter(e=>e.finale)){
      if(enemy.hp<=0)continue;
      enemy.hitAt=time;
      if(time-finale.savedAt>=1.7)enemy.hp=0;
    }
  }
  if(finale.stage==='rescue'&&time-finale.savedAt>=2.9){
    for(const enemy of enemies.filter(e=>e.finale))enemy.hp=0;
    settleFinale(time);
  }
}
function settleFinale(time){
  finale.stage='settling';
  finale.lookStart=time;
  finale.lookFrom={yaw:walk.yaw,pitch:walk.pitch};
  finale.readyAt=time+(finale.rescued?3.15:3.6);
  stopInputs();
  releasePointerFor('finale');
  stopDialogueAudio();subtitleQueue.length=0;subtitleUntil=0;
  $('game').classList.add('finaleView');
  $('skipFinale').hidden=false;
  $('subtitle').hidden=true;
  sound.play('shutter',.32,0,.72);
}
function aimAtIsolationRoom(time){
  // The intercom is below the observation glass at the far end of the control hall.
  const dx=-walk.x,dz=-29.95-walk.z;
  const distance=Math.hypot(dx,dz);
  const targetYaw=distance<.12?0:Math.atan2(dx,-dz);
  const targetPitch=Math.atan2(1.92-walk.y,Math.max(1,distance));
  const difference=targetYaw-finale.lookFrom.yaw;
  const shortest=Math.atan2(Math.sin(difference),Math.cos(difference));
  const progress=reducedMotion?1:Math.max(0,Math.min(1,(time-finale.lookStart-.4)/2.2));
  const ease=progress*progress*(3-2*progress);
  walk.yaw=finale.lookFrom.yaw+shortest*ease;
  walk.pitch=finale.lookFrom.pitch+(targetPitch-finale.lookFrom.pitch)*ease;
}
let finalLines=[], finalAfter, finalNextAt=Infinity;
function spokenSeconds(text){
  const words=Array.from(text.replace(/[、，。……？！：；「」——]/g,'')).length;
  const pauses=(text.match(/……|[，。？！]/g)||[]).length;
  return Math.max(3.2,words*.205+pauses*.34+1.05);
}
function playFinalLines(lines,then){
  finalLines=[...lines];finalAfter=then;
  $('subtitle').hidden=true;
  finalNextAt=now()+.65;
}
function updateFinalDialogue(time){
  if(time<finalNextAt)return;
  if(!finalLines.length){
    finalNextAt=Infinity;
    const after=finalAfter;finalAfter=null;
    after?.();return;
  }
  const [speaker,text]=finalLines.shift();
  paceVoice(speaker,text,spokenSeconds(text),end=>{finalNextAt=end;});
}
function startFinalScene(){
  finale.stage='scene';stopInputs();
  playFinalLines([
    ['賽勒斯｜廣播',finale.rescued?'牠聽我的。……別爬起來，你的手還在抖。':'暻夏。門關上了。你可以把槍放下了。'],
    ['暻夏',finale.rescued?'我剛才以為你會讓我死在那裡。':'我找到了隔音線。一路上我都在想，你會不會把麥克風關掉。'],
    ['賽勒斯｜廣播',finale.rescued?'我也以為我做得到。等我反應過來，我已經叫牠去接你了。':'有一次。他們把我送回去的那天，我也一直等你開口。'],
    ['暻夏','我去過你的收容室。紙杯還在床邊。我一直以為你沒留意過我放的東西。'],
    ['賽勒斯｜廣播','我留著那個杯子。晚上有人巡房的時候，我就把它推到床底。'],
    ['暻夏','你可以丟掉。下次我再拿一個給你。'],
    ['賽勒斯｜廣播','你每次都把下次講得那麼容易。……我看見你帶了什麼。這次我想聽你親口說，你為什麼還要過來？']
  ],showFinalChoices);
}
function showFinalChoices(){
  $('subtitle').hidden=true;
  $('finalOptions').replaceChildren();
  const {care,threat}=gearStatus();
  for(const [choice,label] of finalChoices){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>answerFinal(choice,care.length,threat.length);
    $('finalOptions').append(button);
  }
  finalDialog.showModal();
}
function answerFinal(choice,care,threat,skip=false){
  if(finalDialog.open)finalDialog.close();
  const cargo=care&&threat?'mixed':care?'care':threat?'threat':'empty';
  const response={
    help:{
      care:['好結局','你連衣服都記得帶。上次我說冷，你記到現在？','記得。你說了兩次。第二次是對著已經關掉的廣播說的。'],
      threat:['普通結局','你說要幫我。那就告訴我，那些東西是給誰用的？','出發的時候，我以為得先制服你，才能把你帶回來。……現在我知道你為什麼不肯開門了。'],
      mixed:['普通結局','你準備了兩種做法。要是我不配合，你是不是就換另一種？','我本來是這麼想的。收容裝備留在這側，我不會帶過去。'],
      empty:['普通結局','那你打算怎麼幫？你連站都站不穩。','我可以先聽你說。你想讓我留下，還是離開？']
    },
    arrest:{
      care:['普通結局','你嘴上說要抓我，手上拿的卻是我用得上的東西。主任，你逮捕人之前都先問他餓不餓嗎？','沒有。只是我不知道該用什麼身分，才能讓你聽完我說的話。'],
      threat:['壞結局','我救你，是因為我不想聽你死在廣播裡。你活下來以後，第一句還是要把我送回那張床。','……如果再給我一次機會，我希望我會說別的。'],
      mixed:['壞結局','原來我得先同意被你抓回去，才有資格拿那些東西。','賽勒斯，等一下。至少先讓我把話……'],
      empty:['壞結局','你空著手也敢說這句。是覺得我還會像上次那樣，自己把手伸出去嗎？','我記得。我知道你那時候相信我。']
    },
    wait:{
      care:['好結局','你真的要把這個決定留給我？……那就先把東西放在滑槽裡。還有，別把麥克風關掉。','好。我會在這裡。你想說話的時候，我就在。'],
      threat:['普通結局','你願意讓我選。那我的選擇是，你先把那些東西留在地上，然後從側門走。','好。這個決定我聽你的。'],
      mixed:['普通結局','我不想替你決定你是來做什麼的。但我可以決定，今天先讓你回去。','那我就先回去。下次我會想清楚要帶什麼。'],
      empty:['普通結局','你可以走了。等一下……你到出口之後，敲一下門框。我想知道你有走出去。','我會敲兩下。一次你可能聽不清楚。']
    }
  };
  let [rank,reply,answer]=response[choice][cargo];
  finale.rank=rank;
  if(skip){resolveEnding(rank);return;}
  if(choice==='arrest'&&cargo==='threat'&&!finale.rescued)
    reply='你走到這裡，連槍都能放下。偏偏一開口，還是要把我送回那張床。';
  if(choice==='help'&&cargo==='care'&&!inventory.has('coat'))
    reply='你帶的那些東西……你還記得我上次需要什麼？';
  const epilogue={
    '好結局':[
      ['暻夏','我走到這裡的時候，還以為一定要把你帶出去，才算有幫到你。'],
      ['賽勒斯｜廣播','現在呢？'],
      ['暻夏','現在我想先坐一下。你要是願意，我就在這裡陪你。'],
      ['賽勒斯｜廣播','……我聽得到。你慢慢說。']
    ],
    '普通結局':[
      ['暻夏','我走之後，你會把廣播關掉嗎？'],
      ['賽勒斯｜廣播','我會等到出口的感應燈亮。以前你每次值完夜班，我都會等那盞燈。'],
      ['暻夏','好。等我走到門口，我會讓你知道。'],
      ['賽勒斯｜廣播','側門開了。到外面再回我一聲。']
    ],
    '壞結局':[
      ['暻夏','剛剛你叫我低頭的時候，我連想都沒想，就照做了。'],
      ['賽勒斯｜廣播','我知道。以前你叫我把手伸出來，我也是這樣。'],
      ['暻夏','……賽勒斯。'],
      ['賽勒斯｜廣播','我剛才已經讓你選過了。現在輪到我。']
    ]
  };
  if(!finale.rescued&&rank==='壞結局')epilogue[rank][0][1]='剛剛你叫我離開的時候，我以為我還來得及把事情做好。';
  const opening=choice==='wait'?[]:[['暻夏',finalChoices.find(([key])=>key===choice)[1].slice(1,-1)]];
  playFinalLines([...opening,['賽勒斯｜廣播',reply],['暻夏',answer],...epilogue[rank]],()=>{
    finale.endingTimer=setTimeout(()=>resolveEnding(rank),2100);
  });
}
function skipFinale(){
  if(!finaleLocked())return;
  if(finale.rank){resolveEnding(finale.rank);return;}
  const {care,threat}=gearStatus();
  answerFinal('wait',care.length,threat.length,true);
}
$('skipFinale').onclick=skipFinale;
$('skipFinalChoices').onclick=skipFinale;
function resolveEnding(rank){
  if(ended)return;
  clearTimeout(finale.endingTimer);
  stopDialogueAudio();
  finalLines=[];finalAfter=null;finalNextAt=Infinity;
  $('skipFinale').hidden=true;
  if(finalDialog.open)finalDialog.close();
  ended=true;finale.stage='done';
  const endings={
    '壞結局':['最後一次封鎖','賽勒斯切斷了通話，撤回疏散許可。隔音門外，暻夏聽見剛才救過自己的蜈蚣折返回來。這一次，牠沒有從他身邊經過。'],
    '普通結局':['側門','暻夏沿著賽勒斯留給他的路離開。到出口時，他敲了兩次門框。隔了很久，廣播才傳來很輕的一聲：「收到了。」'],
    '好結局':['保持通話','隔音門始終關著。暻夏靠在門外，把那袋東西推進滑槽。賽勒斯問他能不能講點別的。於是暻夏說起他今天原本打算帶來的晚餐。']
  };
  const [title,story]=endings[rank];
  $('endingRank').textContent=rank;$('endingTitle').textContent=title;
  $('endingStory').textContent=story;$('hud').hidden=true;$('ending').hidden=false;
  $('restart').hidden=true;
  setTimeout(showCredits,Math.max(8000,spokenSeconds(story)*1000));
}
function showCredits(){
  $('ending').hidden=true;
  $('creditText').textContent='To be continued';
  $('credits').hidden=false;
  setTimeout(()=>{$('creditText').textContent='感謝遊玩';},3400);
  setTimeout(()=>location.reload(),6800);
}
finalDialog.addEventListener('cancel',e=>e.preventDefault());
function puzzlePanel(title,instructions,complete){
  detail(title,instructions);
  const board=document.createElement('div');
  board.className='puzzleBoard';
  const status=document.createElement('output');
  status.setAttribute('aria-live','polite');
  $('terminalBody').append(board,status);
  return {board,status,finish(){
    if(!board.isConnected||!terminal.open)return;
    terminal.close();
    complete();
    view.focus({preventScroll:true});
    ensurePointer();
  }};
}
function puzzleButton(parent,label,action){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  if(action)button.onclick=action;
  parent.append(button);
  return button;
}
function holdControl(button,meter,progress,release){
  let start=null,frame;
  function update(time){
    if(start===null||!button.isConnected||!terminal.open){start=null;return;}
    const elapsed=time-start;
    meter.value=progress(elapsed);
    frame=requestAnimationFrame(update);
  }
  function begin(){
    if(start!==null||button.disabled)return;
    start=performance.now();meter.value=0;
    button.classList.add('held');
    frame=requestAnimationFrame(update);
  }
  function end(cancelled){
    if(start===null)return;
    const elapsed=performance.now()-start;
    start=null;
    cancelAnimationFrame(frame);
    button.classList.remove('held');
    if(!cancelled&&terminal.open&&button.isConnected)release(elapsed);
    meter.value=0;
  }
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    button.setPointerCapture(event.pointerId);begin();
  });
  button.addEventListener('pointerup',()=>end(false));
  button.addEventListener('pointercancel',()=>end(true));
  button.addEventListener('lostpointercapture',()=>end(true));
  button.addEventListener('keydown',event=>{
    if(!['Space','Enter'].includes(event.code))return;
    event.preventDefault();
    if(!event.repeat)begin();
  });
  button.addEventListener('keyup',event=>{
    if(!['Space','Enter'].includes(event.code))return;
    event.preventDefault();end(false);
  });
  button.addEventListener('blur',()=>end(true));
}
function puzzleMeter(parent,label){
  const meter=document.createElement('progress');
  meter.max=1;meter.value=0;
  meter.setAttribute('aria-label',label);
  parent.append(meter);
  return meter;
}
function fuseBench(complete){
  const {board,status,finish}=puzzlePanel('舊檢查室測試台',[
    '先選一顆電匣，按住測試夾直到測試完成。備援面板需要穩定導通的 24V 電匣。'
  ],complete);
  const banks=[
    [[24,false],[12,true],[24,true]],
    [[24,true],[24,false],[12,true]],
    [[12,true],[24,true],[24,false]]
  ][relayIndex];
  const rack=document.createElement('div');
  rack.className='puzzleGrid';
  board.append(rack);
  let selected=-1,certified=false;
  const results=new Map();
  const cards=banks.map((_,i)=>puzzleButton(rack,'電匣 '+(i+1),()=>{
    selected=i;certified=false;take.disabled=true;test.disabled=false;
    cards.forEach((card,index)=>card.setAttribute('aria-pressed',String(index===i)));
    status.textContent=results.get(i)||'測試夾已接妥。';
  }));
  const test=puzzleButton(board,'按住測試夾');
  test.disabled=true;
  const meter=puzzleMeter(board,'量測進度');
  const take=puzzleButton(board,'取下已驗證的電匣',()=>{if(certified)finish();});
  take.disabled=true;
  holdControl(test,meter,elapsed=>elapsed/1000,elapsed=>{
    if(elapsed<1000){status.textContent='接觸時間太短，再握穩一點。';return;}
    const [volts,continuity]=banks[selected];
    certified=volts===24&&continuity;
    const result=volts+'V ・ '+(continuity?'導通穩定':'導通中斷');
    results.set(selected,result);cards[selected].textContent='電匣 '+(selected+1)+'｜'+result;
    status.textContent=certified?result+'。可以取下。':result+'。換一顆測試。';
    take.disabled=!certified;sound.play(certified?'pickup':'empty',.5);
  });
}
function wireBoard(complete){
  const {board,status,finish}=puzzlePanel('西翼轉接板',[
    '把線拉到對應的插孔。也可以先點線頭，再點插孔。三條線接好後，用測試脈衝確認。',
    '插孔：廣播＝黑環，呼叫＝白環，警報＝紅環。線頭對照在維修圖上。'
  ],complete);
  const strip=document.createElement('div');
  strip.className='wireStrip';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const left=document.createElement('div'),right=document.createElement('div');
  strip.append(svg,left,right);board.append(strip);
  const ports=['呼叫','警報','廣播'];
  const rings=['白環','紅環','黑環'];
  const links=new Map();
  let selected=null,drag=null;
  const leads=relayWiring.map(([lead])=>{
    const button=puzzleButton(left,'線頭 '+lead,()=>choose(lead));
    button.addEventListener('pointerdown',()=>{drag=lead;});
    return button;
  });
  const sockets=ports.map((port,i)=>puzzleButton(right,port,()=>connect(i)));
  strip.addEventListener('pointercancel',()=>{drag=null;});
  strip.addEventListener('pointerup',event=>{
    if(drag===null)return;
    const target=document.elementFromPoint(event.clientX,event.clientY);
    const port=sockets.indexOf(target?.closest('button'));
    const lead=drag;drag=null;
    if(port<0)return;
    choose(lead);connect(port);
  });
  const test=puzzleButton(board,'測試線路',()=>{
    const wrong=[...links].filter(([lead,port])=>relayWiring.find(([id])=>id===lead)[1]!==rings[port]);
    if(!wrong.length){sound.play('radio',.5);finish();return;}
    status.textContent='訊號回流：'+wrong.map(([,port])=>ports[port]).join('、')+'。這些線已彈開，其他接線保留。';
    for(const [lead] of wrong)links.delete(lead);
    sound.play('empty',.55);paint();
  });
  test.disabled=true;
  function choose(lead){
    selected=lead;
    leads.forEach((button,i)=>button.setAttribute('aria-pressed',String(relayWiring[i][0]===lead)));
  }
  function connect(port){
    if(selected===null)return;
    for(const [lead,other] of links)if(other===port)links.delete(lead);
    links.set(selected,port);choose(null);
    status.textContent='已接上 '+links.size+'／3 條線。';
    sound.play('click',.45);paint();
  }
  function paint(){
    svg.replaceChildren();
    const bounds=strip.getBoundingClientRect();
    const point=button=>{
      const rect=button.getBoundingClientRect();
      return [(rect.left+rect.width/2-bounds.left)/Math.max(1,bounds.width)*100,
        (rect.top+rect.height/2-bounds.top)/Math.max(1,bounds.height)*100];
    };
    for(const [lead,port] of links){
      const i=relayWiring.findIndex(([id])=>id===lead);
      const [x,y]=point(leads[i]),[endX,endY]=point(sockets[port]);
      const line=document.createElementNS(svg.namespaceURI,'path');
      line.setAttribute('d','M '+x+' '+y+' C 45 '+y+', 55 '+endY+', '+endX+' '+endY);
      line.setAttribute('stroke',['#ead077','#93c7b2','#e7a584'][i]);
      svg.append(line);
    }
    test.disabled=links.size!==3;
  }
  window.addEventListener('resize',paint);
  terminal.addEventListener('close',()=>window.removeEventListener('resize',paint),{once:true});
}
function radioRhythm(complete){
  const {board,status,finish}=puzzlePanel('中庭訊號分析台',[
    '調整接收聲道，再按出紀錄中的節奏。點一下是短聲，按住到進度條過半再放開是長聲。',
    '聽不清楚時，可以重播片段並看指示燈。'
  ],complete);
  const target=[false,false,true];
  const pads=document.createElement('div');
  pads.className='puzzleGrid';
  board.append(pads);
  let channel=null,pattern=[],playingDemo=false;
  const channels=['左','雙','右'];
  const toggles=channels.map((name,i)=>puzzleButton(pads,name+'聲道',()=>{
    if(channel!==name){pattern=[];display.textContent='○　○　○';}
    channel=name;
    toggles.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===i)));
  }));
  const display=document.createElement('p');display.className='pulseDisplay';
  display.textContent='○　○　○';display.setAttribute('aria-label','目前節奏');board.append(display);
  const preview=puzzleButton(board,'重播廣播片段',()=>{
    if(playingDemo)return;
    playingDemo=true;preview.disabled=true;key.disabled=true;pattern=[];
    const offsets=[0,390,780];
    target.forEach((long,i)=>setTimeout(()=>{
      if(!board.isConnected||!terminal.open)return;
      display.textContent=long?'━━　長':'●　短';
      sound.play(long?'radio':'click',.7,long?-.8:0,long?.55:1.2);
    },offsets[i]));
    setTimeout(()=>{
      if(!board.isConnected||!terminal.open)return;
      playingDemo=false;preview.disabled=false;key.disabled=false;display.textContent='○　○　○';
    },1550);
  });
  const key=puzzleButton(board,'電訊鍵　點一下／按住');
  const meter=puzzleMeter(board,'按壓時間');
  holdControl(key,meter,elapsed=>elapsed/1000,elapsed=>{
    if(!channel){status.textContent='先設定接收聲道。';return;}
    const long=elapsed>=500;pattern.push(long);
    display.textContent=pattern.map(value=>value?'━━':'●').join('　')+'　○'.repeat(3-pattern.length);
    sound.play(long?'radio':'click',.58,channel==='左'?-.8:channel==='右'?.8:0,long?.58:1.15);
    if(pattern.length<3){status.textContent='收到 '+pattern.length+'／3 拍。';return;}
    if(pattern.every((value,i)=>value===target[i])&&channel==='左'){finish();return;}
    status.textContent=channel!=='左'?'聲道仍有雜訊。重新選聲道後再送三拍。':'節奏沒有對上。可以重播後重試。';
    pattern=[];
  });
}
function pressureLock(complete){
  const {board,status,finish}=puzzlePanel('北側氣密門｜手動平壓',[
    '拖動兩座閥門的滑桿，把讀值移入各自的綠色區間，等壓力穩定後，再按住解鎖桿。'
  ],complete);
  const values=[19,83],targets=[northNumber*10,100-northNumber*10];
  const readouts=[];
  let alignedAt=null;
  function aligned(){return values.every((value,i)=>Math.abs(value-targets[i])<=5);}
  for(const [i,label] of ['內閥','外閥'].entries()){
    const row=document.createElement('label');
    row.className='valveRow';
    const title=document.createElement('span'),range=document.createElement('input'),readout=document.createElement('span');
    title.textContent=label;
    range.type='range';range.min=0;range.max=100;range.value=values[i];
    range.setAttribute('aria-label',label+'壓力');
    range.style.setProperty('--zone-start',(targets[i]-5)+'%');
    range.style.setProperty('--zone-end',(targets[i]+5)+'%');
    readout.className='valveReadout';readouts.push(readout);
    range.oninput=()=>{
      values[i]=Number(range.value);
      alignedAt=aligned()?performance.now():null;
      update();
    };
    row.append(title,range,readout);board.append(row);
  }
  const lever=puzzleButton(board,'按住解鎖桿');
  const meter=puzzleMeter(board,'解鎖進度');
  function update(){
    readouts.forEach((label,i)=>{
      label.textContent=values[i]+' kPa';
      label.classList.toggle('inRange',Math.abs(values[i]-targets[i])<=5);
    });
    status.textContent=aligned()?'兩側都在安全範圍。握住解鎖桿，等綠燈亮滿。':'把兩個讀值移進綠色區間。';
  }
  let holdAlignedAt=null;
  holdControl(lever,meter,time=>{
    if(!aligned()){holdAlignedAt=null;return 0;}
    holdAlignedAt=Math.max((alignedAt||0),holdAlignedAt??performance.now());
    return Math.max(0,performance.now()-holdAlignedAt)/1200;
  },()=>{
    if(aligned()&&holdAlignedAt!==null&&performance.now()-holdAlignedAt>=1200){finish();return;}
    holdAlignedAt=null;status.textContent='氣密門仍鎖著。確認壓力後，再穩穩拉住解鎖桿。';
  });
  update();
}
const relayIndex=Math.floor(Math.random()*3);
const northNumber=[3,5,7][relayIndex];
const relayWiring=['A','B','C'].map((key,index)=>[key,['白環','黑環','紅環'][(index+relayIndex)%3]]);
function detail(title,text,choices=[]){
  keys.clear();
  hoverPoint=null;
  releasePointerFor('terminal');
  releaseStick();
  $('terminalTitle').textContent=title;
  const body=$('terminalBody');
  body.replaceChildren();
  for(const entry of Array.isArray(text)?text:[text]){
    const p=document.createElement('p');
    p.textContent=entry;
    body.append(p);
  }
  const response=document.createElement('output');
  response.setAttribute('aria-live','polite');
  for(const choice of choices){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=choice.label;
    button.onclick=()=>choice.action(response);
    body.append(button);
  }
  if(choices.length)body.append(response);
  if(!terminal.open)terminal.showModal();
}
function progress(text,full=false){
  nextStep(now());
  updateMission(text,full);
}
function recordClue(id,title,text){
  evidence.add(id);
  nextStep(now());
  detail(title,text);
}
const storyActions = {
  power(){
    if(now()<impactAt+3.65){notify('先退開一步，等牠離開工作台。');return;}
    if(!route.hasFuse){
      route.powerChecked=true;
      progress('去舊檢查室找備用電匣');
      detail('備援電源面板',[
        '插槽空了。只接受 24V 電匣。',
        '最近的備品在南側舊檢查室。備品架有測試夾，取用前先量電壓和導通。'
      ]);
      return;
    }
    const {board,status,finish}=puzzlePanel('備援電源面板',[
      '電匣已對準，按住壓桿，把它推進插槽。指示燈亮滿後再放手。'
    ],()=>{
      powered=true;poweredAt=now();route.phase='relay';
      sound.play('shutter',.68);
      progress('去西翼接回廣播線路',true);
      say('暻夏','照明恢復了，但廣播只剩雜音。我得把西翼的接收線接回來。',Math.max(now(),impactAt+19));
    });
    const handle=puzzleButton(board,'按住壓桿　安裝電匣');
    const meter=puzzleMeter(board,'插槽鎖定進度');
    holdControl(handle,meter,elapsed=>elapsed/1050,elapsed=>{
      if(elapsed>=1050)finish();
      else status.textContent='扣具還沒鎖住。再次按住壓桿，直到指示燈亮滿。';
    });
  },
  fuse(){
    if(!route.powerChecked){
      detail('備品架','三顆備品規格不同。先去破損實驗室確認電源面板的規格。');
      return;
    }
    fuseBench(()=>{
      route.hasFuse=true;
      notify('已拾取　24V 備援電匣');
      progress('回破損實驗室重啟電力');
    });
  },
  relay(){
    const optionsReady=evidence.has('cellSignal')&&evidence.has('servicePlan');
    if(!optionsReady){
      route.relayChecked=true;
      progress('調查西翼兩處線索，接回廣播線路');
      detail('西翼轉接終端',[
        '三條接收線在事故後重新貼過標籤。轉接需要原通話器的標記、以及維修線路圖。',
        '通話器在第零號收容室。紅色維修線通往電力室東邊的轉接站。'
      ]);
      return;
    }
    wireBoard(()=>{
      route.phase='trace';
      progress('比對波形、背景雜訊和事故紀錄',true);
      say('賽勒斯｜廣播','……聲音回來了。暻夏，出口還是開著。你現在走，我不會攔你。');
      say('暻夏','你沒說位置。沒關係，這段廣播留下了波形，我可以自己查。',now()+5.4);
    });
  },
  cellSignal:()=>recordClue('cellSignal','第零號通話器',
    ['接收線原始標記：黑環。外殼其他兩條是警示和照護呼叫，不是廣播。','壓扁的紙杯還留在房內。']),
  servicePlan:()=>recordClue('servicePlan','維修線路圖',
    ['事故後重貼的標籤',relayWiring.map(([lead,ring])=>lead+' 線　'+ring).join('　｜　')]),
  capture:()=>recordClue('capture','廣播波形緩衝器',
    '最新錄到的片段尾端有兩短聲、一長聲。暻夏停了一下，長聲每次都從左聲道進來。'),
  baseline:()=>recordClue('baseline','培養架感測終端',
    '設備測試：培養架的排氣閥會發出兩短一長，兩邊喇叭同時播放。只有單邊出現的長聲不是培養架發出的。'),
  record:()=>recordClue('record','事故路由紀錄',
    ['東 E-2：兩短一長，雙聲道。', '南 S-1：一短兩長，左聲道。', '北 N-'+northNumber+'：兩短一長，長聲只走左聲道。氣密門需重新平壓，先將內、外閥調到儀表綠區。']),
  analyze(){
    radioRhythm(()=>{
      route.phase='access';
      progress('前往北側門禁，手動平衡氣密門壓力',true);
      say('暻夏','是北側的隔音線。聲音從那裡出來，我去看看。');
    });
  },
  gate(){
    pressureLock(()=>{
      route.gateOpen=true;
      sound.play('shutter',.61);
      progress('穿過北側氣密門，前往隔音室',true);
      say('賽勒斯｜廣播','暻夏，等等。你開的那道門會解除隔離。別站在門口。');
    });
  },
  lamp(){
    brighterLamp=!brighterLamp;
    notify(brighterLamp?'隨身照明已調亮':'隨身照明已調暗');
    if(!inspected.has('lamp'))say('暻夏','還有一點電。照地上就好，別照進玻璃裡。');
    inspected.add('lamp');
  },
  locker(){
    lockerOpen=!lockerOpen;
    notify(lockerOpen?'置物櫃已打開':'置物櫃已關上');
    if(lockerOpen&&!inspected.has('locker')){
      inspected.add('locker');
      say('暻夏','「搬運時請勿直視容器。」下面有人補了一句：牠會認得腳步。');
    }
  },
  monitor:()=>inspect('monitor','畫面晚半拍。有人把攝影機切成只出不進，難怪我看不見他。'),
  spill:()=>inspect('spill','玻璃從裡往外翻。紀錄上的名字被刮掉了……還留著一個零。'),
  straps:()=>inspect('straps','不是被解開的。這個扣子是連螺絲一起被扯下來的。'),
  bunk:()=>inspect('bunk','床很整齊。要是他今天有回來過，應該會把枕頭轉個方向。'),
  prints:()=>inspect('prints','痕跡在這裡轉了彎。牠剛剛也是這樣，明明能撲過來，卻避開我。'),
  exit:ending
};
function inspect(id,text){
  if(!inspected.has(id))say('暻夏',text);
  else notify(fixtures.find(item=>item.id===id).name);
  inspected.add(id);
}
function fixtureAvailable(id){
  if(fixtures.find(f=>f.id===id)?.ambient)return true;
  if(fixtures.find(f=>f.id===id)?.kind)return !inventory.has(id)&&!spentItems.has(id);
  if(id==='power')return route.phase==='power';
  if(id==='fuse')return route.phase==='power'&&!route.hasFuse;
  if(id==='relay')return route.phase==='relay';
  if(id==='cellSignal'||id==='servicePlan')return route.phase==='relay'&&route.relayChecked;
  if(['capture','baseline','record'].includes(id))return route.phase==='trace';
  if(id==='analyze')return route.phase==='trace'&&['capture','baseline','record'].every(key=>evidence.has(key));
  if(id==='gate')return route.phase==='access'&&!route.gateOpen;
  return id==='exit'&&route.gateOpen&&finale.stage==='idle';
}
function interact(){
  if(!playing||ended||haul||overlayOpen()||!selected||!fixtureAvailable(selected.id))return;
  if(storyActions[selected.id]){
    const id=selected.id;
    sound.play('click',.52);
    if(id==='relay'&&evidence.has('cellSignal')&&evidence.has('servicePlan'))queueDrag('relay-drag');
    if(id==='analyze')queueDrag('analyze-drag');
    storyActions[id]();
  }else if(selected.detail){
    sound.play('pickup',.68);
    inventory.add(selected.id);
    droppedItems.delete(selected.id);
    updateVitals();
    notify('已拾取　'+selected.name+'｜'+selected.detail);
    selected=null;
    $('target').hidden=true;
  }
}
$('closeTerminal').onclick=()=>resumeFrom(terminal);
terminal.addEventListener('close',()=>{keys.clear();view.focus({preventScroll:true});});

function blockedAt(x,z,r=.25){
  return (finale.stage==='ambush'&&z> -22.1&&z< -21.2)
    || !roomAt(x,z)
    || solids.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
    || gates.some(({collision:[a,b,c,d]},index)=>gateIsClosed(index)&&x>a-r&&x<b+r&&z>c-r&&z<d+r);
}
function vector(){
  const sy=Math.sin(walk.yaw),cy=Math.cos(walk.yaw),sp=Math.sin(walk.pitch),cp=Math.cos(walk.pitch);
  return {forward:[sy*cp,sp,-cy*cp],right:[cy,0,sy],up:[-sy*sp,cp,cy*sp]};
}
function aimedAt(forward){
  let best=null,priority=0;
  for(const fixture of fixtures){
    if(!fixtureAvailable(fixture.id))continue;
    const f=itemPosition(fixture);
    const dx=f.x-walk.x,dy=f.y-walk.y,dz=f.z-walk.z;
    const distance=Math.hypot(dx,dy,dz);
    if(distance>2.85)continue;
    const aim=(dx*forward[0]+dy*forward[1]+dz*forward[2])/distance;
    if(aim<.70&&distance>1.14)continue;
    let clear=true;
    for(let p=.14;p<.93;p+=.13){
      const x=walk.x+dx*p,z=walk.z+dz*p;
      if(partitions.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
        || gates.some(({collision:[a,b,c,d]},index)=>gateIsClosed(index)&&x>a&&x<b&&z>c&&z<d)){clear=false;break;}
    }
    const score=aim*1.35-distance*.17;
    if(clear&&score>priority){best=f;priority=score;}
  }
  return best;
}

const plan=$('minimap');
const floorPlan=document.createElement('canvas');
const mapUnits=5.2;
const turnPath=[
  [0,22.1,-5.8],[.60,19.5,-3.55],[1.25,16.4,-1.9],[2.2,13.1,-.65],
  [2.8,12.1,-.10],[3.25,12.55,1.68],[4.10,14.4,3.25],[5.0,17.5,5.5],
  [6.0,20.0,5.85],[7.0,23,5.85],[8.2,26.0,7.25]
];
function crawlerPosition(t){
  if(t<0)return [22.1-t*2.41,-5.8-t*1.35];
  const i=turnPath.findIndex(p=>p[0]>=t);
  if(i<0)return [26+(t-8.2)*2.5,7.25+(t-8.2)*1.15];
  if(i===0)return turnPath[0].slice(1);
  const a=turnPath[i-1],b=turnPath[i],previous=turnPath[i-2]??a,next=turnPath[i+1]??b;
  const f=(t-a[0])/(b[0]-a[0]), f2=f*f, f3=f2*f;
  return [1,2].map(k=>.5*((2*a[k])+(-previous[k]+b[k])*f
    +(2*previous[k]-5*a[k]+4*b[k]-next[k])*f2+(-previous[k]+3*a[k]-3*b[k]+next[k])*f3));
}
function travelSpace(distance,forwardBias=0){
  let best=null;
  for(let i=0;i<16;i++){
    const yaw=walk.yaw+Math.PI+forwardBias+i*Math.PI/8;
    const dx=Math.sin(yaw),dz=-Math.cos(yaw);
    let span=0;
    for(let n=.20;n<=distance+.01;n+=.20){
      if(blockedAt(walk.x+dx*n,walk.z+dz*n,.30))break;
      span=n;
    }
    const score=span+.1*Math.cos(i*Math.PI/8);
    if(!best||score>best.score)best={x:walk.x+dx*span,z:walk.z+dz*span,dx,dz,span,score};
  }
  return best;
}
function scheduleSighting(id,time){
  if(finishedScares.has(id)||haul||pendingDrag||time-impactAt<13)return;
  const lane=travelSpace(4.2,Math.PI*.55);
  if(lane.span<1.2)return;
  finishedScares.add(id);
  sighting={time,x:walk.x-lane.dx*.6,z:walk.z-lane.dz*.6,dx:lane.dx,dz:lane.dz,length:lane.span};
  playEncounterSurprise(time);
  sound.play('scuttle',.93,.52,.83);
  if(id==='barred-cells')say('暻夏','這次是從欄杆後面過去的。牠在繞著我走。',time+1.5);
  if(id==='cultivation')say('暻夏','……聽見了。這裡的地板會震。',time+1.5);
  if(id==='north-lights')say('暻夏','又是牠。門就在前面，我不會原路退回去。',time+1.5);
}
function queueDrag(id){
  if(finishedScares.has(id)||pendingDrag||haul)return;
  pendingDrag={id,time:now()+1.55,x:walk.x,z:walk.z};
  sound.play('scuttle',.88,-.66,.70);
}
function updateScares(time){
  if(pendingDrag&&time>=pendingDrag.time){
    const event=pendingDrag;
    pendingDrag=null;
    const lane=travelSpace(event.id==='relay-drag'?3.2:3.6);
    if(lane.span>=1.2&&Math.hypot(walk.x-event.x,walk.z-event.z)<4.2){
      finishedScares.add(event.id);
      haul={time,x:walk.x,z:walk.z,...lane,toX:lane.x,toZ:lane.z,fromX:walk.x,fromZ:walk.z};
      if(terminal.open)terminal.close();
      keys.clear();
      releaseStick();
      selected=null;
      $('target').hidden=true;
      view.focus({preventScroll:true});
      $('game').classList.add('game-dragging');
      $('danger').hidden=false;
      sound.play('drag',1.0,0,.83);
      sound.play('scuttle',.92,-.25,.70);
      if(playEncounterSurprise(time))subtitleQueue.unshift({who:'暻夏',text:'呃——放開！',at:time});
      else interruptDialogue('暻夏','呃——放開！');
    }
  }
  if(!haul)return;
  const elapsed=time-haul.time;
  const t=Math.min(1,elapsed/1.38);
  const ease=t*t*(3-2*t);
  walk.x=haul.fromX+(haul.toX-haul.fromX)*ease;
  walk.z=haul.fromZ+(haul.toZ-haul.fromZ)*ease;
  const sway=reducedMotion?0:Math.sin(elapsed*24)*.055*(1-t);
  walk.y=1.63+floorHeight(walk.x,walk.z)-Math.sin(t*Math.PI)*.72+sway;
  walk.pitch=Math.min(.84,walk.pitch+.065*Math.sin(t*Math.PI));
  if(t<1)return;
  sighting={time:time+.05,x:walk.x,z:walk.z,dx:haul.dx,dz:haul.dz,length:1.85};
  haul=null;
  $('game').classList.remove('game-dragging');
  $('danger').hidden=true;
  notify('站起來了。調查進度已保留。');
  subtitleQueue.unshift({who:'賽勒斯｜廣播',text:'我叫你離開。',at:time});
  say('暻夏','……我聽見了。我還能走。',time+2.5);
}
function crawlerAt(seconds){
  if(finale.stage==='rescue'){
    const t=seconds-finale.savedAt;
    return Array.from({length:18},(_,i)=>{
      const d=.5+Math.min(2.9,t)*3.1-i*.40;
      const x=walk.x+Math.sin(finale.bearing)*d+Math.sin(t*6-i*.4)*.46;
      const z=walk.z-Math.cos(finale.bearing)*d;
      return {x,z,yaw:-finale.bearing,lift:.06+Math.sin(t*14-i*.4)*.09,head:i===0};
    }).filter(segment=>roomAt(segment.x,segment.z));
  }
  if(haul){
    return Array.from({length:18},(_,i)=>({
      x:walk.x+haul.dx*(.65+i*.48),z:walk.z+haul.dz*(.65+i*.48),
      yaw:Math.atan2(haul.dx,haul.dz)+Math.sin(seconds*20-i*.5)*.09,
      lift:Math.sin(seconds*20-i*.65)*.035,head:i===0
    })).filter(section=>roomAt(section.x,section.z));
  }
  if(sighting&&seconds>=sighting.time&&seconds<sighting.time+3.10){
    const t=seconds-sighting.time;
    return Array.from({length:18},(_,i)=>{
      const distance=t*3.75-i*.40-.7;
      return {x:sighting.x+sighting.dx*distance,z:sighting.z+sighting.dz*distance,
        yaw:Math.atan2(-sighting.dx,sighting.dz),lift:Math.sin(t*19-i*.55)*.035,head:i===0,distance};
    }).filter(p=>p.distance>-1&&p.distance<sighting.length+1.05&&roomAt(p.x,p.z));
  }
  if(!Number.isFinite(impactAt)||seconds<impactAt||seconds>impactAt+10.9)return [];
  const t=seconds-impactAt;
  return Array.from({length:18},(_,index)=>{
    const section=t-index*.132;
    const [x,z]=crawlerPosition(section);
    const [nextX,nextZ]=crawlerPosition(section+.03);
    const yaw=Math.atan2(x-nextX,z-nextZ);
    const lift=Math.sin(t*17-index*.70)*.029;
    return {x,z,yaw,lift,head:index===0};
  });
}
function creatureSounds(time){
  if(time-lastCreatureSound<.32)return;
  const head=crawlerAt(time).find(section=>section.head);
  if(!head)return;
  const dx=head.x-walk.x,dz=head.z-walk.z,range=Math.hypot(dx,dz);
  if(range>13)return;
  lastCreatureSound=time;
  const {right}=vector();
  sound.play('scuttle',Math.max(.22,.8-range*.043),(dx*right[0]+dz*right[2])/Math.max(1,range),.77+(Math.sin(time*1.7)+1)*.17);
}
floorPlan.width=plan.width;
floorPlan.height=plan.height;
const mapX=x=>(x+48)*mapUnits;
const mapZ=z=>(z+37)*mapUnits;
function paintMap(){
  const base=floorPlan.getContext('2d');
  base.fillStyle='#191824';base.fillRect(0,0,plan.width,plan.height);
  base.lineWidth=1;
  for(let x=8;x<plan.width;x+=16){
    base.strokeStyle='#292736';base.beginPath();base.moveTo(x,0);base.lineTo(x,plan.height);base.stroke();
  }
  for(let z=8;z<plan.height;z+=16){
    base.strokeStyle='#292736';base.beginPath();base.moveTo(0,z);base.lineTo(plan.width,z);base.stroke();
  }
  for(const room of rooms){
    const [a,b,c,d]=room.bounds;
    base.fillStyle=visited.has(room.id)?'#625059':'#34303f';
    base.strokeStyle=visited.has(room.id)?'#b18472':'#655467';
    base.fillRect(mapX(a),mapZ(c),(b-a)*mapUnits,(d-c)*mapUnits);
    base.strokeRect(mapX(a)+.5,mapZ(c)+.5,(b-a)*mapUnits-1,(d-c)*mapUnits-1);
  }
}
let seenCount=-1,lastMap=0;
function drawMiniMap(time){
  if(time-lastMap<.065)return;
  lastMap=time;
  if(visited.size!==seenCount){paintMap();seenCount=visited.size;}
  const ctx=plan.getContext('2d');
  ctx.drawImage(floorPlan,0,0);
  const objective=fixtures.find(f=>f.id===routeTarget());
  ctx.fillStyle='#ffc881';
  ctx.beginPath();ctx.arc(mapX(objective.x),mapZ(objective.z),4.5+Math.sin(time*4),0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f6f8f6';
  ctx.save();ctx.translate(mapX(walk.x),mapZ(walk.z));ctx.rotate(walk.yaw);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5.3,4.5);ctx.lineTo(0,2.1);ctx.lineTo(-5.3,4.5);ctx.closePath();ctx.fill();ctx.restore();
}
let last=now();
function loop(){
  const time=now(),dt=Math.min(.06,time-last);last=time;
  if(playing&&!ended&&!portraitTouch.matches){
    if(!overlayOpen()&&finale.stage==='idle')updateScares(time);
    creatureSounds(time);
    if(!overlayOpen()&&!haul&&finale.stage!=='rescue'){
      const lr=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stickX;
      const fb=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-stickY;
      const distance=Math.hypot(lr,fb);
      if(distance>.025){
        const stride=dt*(keys.has('ShiftLeft')?4.65:3.1)/Math.max(1,distance);
        const dx=(Math.sin(walk.yaw)*fb+Math.cos(walk.yaw)*lr)*stride;
        const dz=(-Math.cos(walk.yaw)*fb+Math.sin(walk.yaw)*lr)*stride;
        const prevX=walk.x,prevZ=walk.z;
        if(!blockedAt(walk.x+dx,walk.z))walk.x+=dx;
        if(!blockedAt(walk.x,walk.z+dz))walk.z+=dz;
        stepDistance+=Math.hypot(walk.x-prevX,walk.z-prevZ);
        if(stepDistance>=.63){
          stepDistance=0;
          sound.play('step',.58,Math.sin(time*8)*.16,.88+(time%1)*.22);
        }
      }
      const wakeProgress=wakeDuration ? Math.min(1,(time-awakeAt)/wakeDuration) : 1;
      walk.y+=(1.10+wakeProgress*.53+floorHeight(walk.x,walk.z)-walk.y)*Math.min(1,dt*13);
      if(wakeProgress<1 && lastLookAt<awakeAt)walk.pitch=-.26*(1-wakeProgress);
      setRoom(roomAt(walk.x,walk.z),time);
      updateCombat(dt,time);
      if(Number.isFinite(impactAt)&&time>=impactAt&&time-impactAt<1.28&&time-lastLookAt>.32){
        const [x,z]=crawlerPosition(time-impactAt+.65);
        const bearing=Math.atan2(x-walk.x,walk.z-z);
        const difference=Math.atan2(Math.sin(bearing-walk.yaw),Math.cos(bearing-walk.yaw));
        const ease=Math.min(1,dt*5.0);
        walk.yaw+=difference*ease;
        walk.pitch+=(Math.atan2(.38-walk.y,Math.hypot(x-walk.x,z-walk.z))-walk.pitch)*ease;
      }
      selected=aimedAt(vector().forward);
      $('target').hidden=!selected;
      $('target').textContent=selected?(touch?'':'F　')+selected.name:'';
      $('interactButton').disabled=!selected;
      $('interactButton').textContent=selected?.detail?'拾取':selected?'互動':'拾取／互動';
      $('game').classList.toggle('interaction-ready',Boolean(selected));
      hint(time);
    }
    if(!overlayOpen()||finale.stage==='settling')updateFinale(time);
    if(finale.stage==='scene')updateFinalDialogue(time);
    else if(finale.stage!=='settling')updateSubtitles(time);
    if(!finaleLocked())drawMiniMap(time);
  }
  gateHeights.forEach((height,i)=>{gateHeights[i]+=((gateIsClosed(i)?0:3.72)-height)*Math.min(1,dt*3.5);});
  draw(time);
  requestAnimationFrame(loop);
}
function turn(dx,dy){
  if(haul||finale.stage==='rescue')return;
  lastLookAt=now();
  walk.yaw+=Math.max(-105,Math.min(105,dx))*.0038*sensitivity;
  walk.pitch=Math.max(-1.16,Math.min(1.04,walk.pitch-Math.max(-100,Math.min(100,dy))*.0038*sensitivity));
}

$('startButton').onclick=()=>{
  if(!gl)return;
  playing=true;awakeAt=now();
  sound.unlock();
  sound.startMusic();
  $('start').hidden=true;$('hud').hidden=false;$('blink').hidden=false;
  $('game').classList.add('waking');view.focus({preventScroll:true});
  setRoom(rooms[0],awakeAt);
  nextStep(awakeAt+wakeDuration);
  updateVitals();
  ensurePointer();
  say('暻夏','沒電了。不知道賽勒斯跑哪去了……先找找怎麼重新啟動電源吧。',awakeAt+wakeDuration);
  say('暻夏','警衛倒在那裡……桌上還留著一把配槍。',awakeAt+wakeDuration+4.6);
  setTimeout(()=>{$('blink').hidden=true;$('game').classList.remove('waking');},wakeDuration*1000);
  setTimeout(()=>{if(!powered)updateMission('尋找備援電源',true);},wakeDuration*1000+2250);
};
$('interactButton').onclick=interact;
$('soundToggle').onclick=()=>{
  sound.unlock();
  const on=sound.toggle();
  $('soundToggle').textContent=on?'音效開':'音效關';
  $('soundToggle').setAttribute('aria-pressed',String(on));
};
document.addEventListener('pointerlockchange',()=>{
  hoverPoint=null;
  if(document.pointerLockElement===view){intendedMenu='';return;}
  if(intendedMenu){intendedMenu='';return;}
  if(playing&&!ended&&!overlayOpen())openPause();
});
document.addEventListener('mousemove',event=>{
  if(playing&&!ended&&!overlayOpen()&&document.pointerLockElement===view)turn(event.movementX,event.movementY);
});
document.addEventListener('keydown',event=>{
  if(!playing||ended||finale.stage==='rescue'||finale.stage==='scene'||event.target.closest('input[type="text"],textarea,[contenteditable]'))return;
  const code=event.code;
  if(code==='Escape'&&!event.repeat){
    if(!overlayOpen())openPause();
    return;
  }
  if(code==='KeyE'&&!event.repeat){
    if(!pauseMenu.open&&!terminal.open){event.preventDefault();openBag();}
    return;
  }
  if(haul||overlayOpen())return;
  if(code==='KeyF'&&!event.repeat){event.preventDefault();interact();return;}
  if(code==='KeyR'&&!event.repeat){event.preventDefault();reloadWeapon();return;}
  if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code))return;
  keys.add(code);
  event.preventDefault();
});
document.addEventListener('keyup',event=>keys.delete(event.code||({w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD'}[event.key?.toLowerCase()]??event.key)));
window.addEventListener('blur',()=>keys.clear());
let drag=null;
view.addEventListener('pointerdown',event=>{
  if(!playing||ended||haul||overlayOpen()||drag||event.button!==0)return;
  if(!touch){
    sound.unlock();
    if(document.pointerLockElement===view||inventory.has('pistol'))shoot();
    else ensurePointer();
    return;
  }
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  view.focus({preventScroll:true});
  try {view.setPointerCapture(event.pointerId);}catch{}
});
view.addEventListener('pointermove',event=>{
  if(!playing||ended||haul||overlayOpen()||finale.stage==='rescue')return;
  if(event.pointerType==='mouse'&&!touch){
    if(document.pointerLockElement===view)return;
    if(hoverPoint)turn(event.clientX-hoverPoint.x,event.clientY-hoverPoint.y);
    hoverPoint={x:event.clientX,y:event.clientY};
    return;
  }
  if(drag?.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>2)drag.moved=true;
  turn(dx,dy);drag.x=event.clientX;drag.y=event.clientY;
});
view.addEventListener('pointerup',event=>{
  if(drag?.id!==event.pointerId)return;
  const clicked=!drag.moved;
  drag=null;
  if(clicked)interact();
});
view.addEventListener('pointercancel',()=>{drag=null;hoverPoint=null;});
view.addEventListener('pointerleave',()=>{hoverPoint=null;});
view.addEventListener('lostpointercapture',()=>{drag=null;});
let stickId=null;
function updateStick(event){
  if(event.pointerId!==stickId)return;
  const rect=$('stick').getBoundingClientRect();
  const x=event.clientX-(rect.left+rect.width/2),y=event.clientY-(rect.top+rect.height/2);
  const reach=rect.width*.32;
  const distance=Math.hypot(x,y);
  const strength=Math.min(1,Math.max(0,(distance-5)/Math.max(1,reach-5)));
  stickX=distance?x/distance*strength:0;
  stickY=distance?y/distance*strength:0;
  $('stick').firstElementChild.style.transform='translate('+stickX*reach+'px,'+stickY*reach+'px)';
}
$('stick').addEventListener('pointerdown',event=>{
  if(stickId!==null||!playing||ended||overlayOpen()||haul)return;
  stickId=event.pointerId;$('stick').setPointerCapture(stickId);updateStick(event);
});
$('stick').addEventListener('pointermove',updateStick);
function releaseStick(){stickId=null;stickX=0;stickY=0;$('stick').firstElementChild.style.transform='';}
for(const eventName of ['pointerup','pointercancel','lostpointercapture']){
  $('stick').addEventListener(eventName,event=>{if(event.pointerId===stickId)releaseStick();});
}
window.addEventListener('blur',releaseStick);
portraitTouch.addEventListener?.('change',()=>{
  stopInputs();
  drag=null;
});

const world=buildWorld();
const {solids,partitions}=world;
let draw=()=>{};
if(!gl){$('startButton').disabled=true;document.querySelector('.intro').textContent='此瀏覽器目前無法開啟 WebGL。';}
else {
  try {
    draw=createRenderer(gl,world);
    requestAnimationFrame(loop);
  }catch(error){
    console.error(error);
    $('startButton').disabled=true;
    document.querySelector('.intro').textContent='3D 場景未能載入，請重新整理或改用另一個支援 WebGL 的瀏覽器。';
  }
}

function createRenderer(gl,world){
  const projection=`
    uniform vec3 uEye,uRight,uUp,uForward;
    uniform vec2 uScale;
    vec4 project(vec3 world) {
      vec3 d=world-uEye;
      float z=dot(d,uForward);
      return vec4(dot(d,uRight)*uScale.x,dot(d,uUp)*uScale.y,1.0017*z-.122,z);
    }`;
  const vertex=`
    precision mediump float;
    attribute vec3 aPosition,aNormal,aColor;
    attribute float aGlow;
    uniform vec3 uOffset;
    uniform vec2 uRotation;
    uniform float uSize;
    varying vec3 vPosition,vNormal,vColor;
    varying float vGlow;
    ${projection}
    void main(){
      vec3 p=aPosition*uSize;
      vPosition=vec3(p.x*uRotation.x+p.z*uRotation.y,p.y,p.z*uRotation.x-p.x*uRotation.y)+uOffset;
      vNormal=vec3(aNormal.x*uRotation.x+aNormal.z*uRotation.y,aNormal.y,aNormal.z*uRotation.x-aNormal.x*uRotation.y);
      vColor=aColor;
      vGlow=aGlow;
      gl_Position=project(vPosition);
    }`;
  const fragment=`
    precision mediump float;
    uniform vec3 uEye,uForward;
    uniform float uTime,uPower,uMarker;
    varying vec3 vPosition,vNormal,vColor;
    varying float vGlow;
    void main(){
      vec3 offset=vPosition-uEye;
      float d=length(offset);
      float cone=smoothstep(.69,.99,dot(offset/max(.01,d),uForward));
      float falloff=1./(1.+.026*d*d);
      vec3 normal=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
      float ambient=.095+.12*max(0.,dot(normal,normalize(vec3(.3,.95,.25))))+uPower*.105;
      float beam=cone*falloff*.62*(.3+.7*max(0.,dot(normal,-offset/max(.01,d))));
      float redTube=step(vColor.g*1.22,vColor.r);
      float blink=.82+.18*sin(uTime*2.8+vPosition.z*.73);
      float brokenLight=step(.48,fract(floor(vPosition.x*.35+vPosition.z*.27)*.137));
      float flicker=.23+.77*step(.16,fract(uTime*7.9+vPosition.z*.091));
      float emergency=pow(.5+.5*cos(vPosition.z*1.875+2.8),6.)*.19*blink;
      float sideTone=max(0.,normal.y)*.045*cos(vPosition.z*1.88);
      float oxide=smoothstep(.45,.81,.49+.23*sin(vPosition.x*2.7+sin(vPosition.z*4.1))+.18*sin(vPosition.z*5.3+vPosition.y*13.));
      float scratches=.022*sin(vPosition.x*333.+vPosition.z*211.+vPosition.y*121.);
      float lamp=pow(.5+.5*cos(vPosition.z*1.39+1.),9.)*(.28+uPower*.35);
      float consoleZone=smoothstep(21.,28.,-vPosition.z)*(1.-smoothstep(7.,9.,abs(vPosition.x)));
      vec3 metal=mix(vColor*vec3(1.04,.91,.72),vColor*vec3(.71,.42,.24),oxide*.62*(1.-min(vGlow,1.)));
      vec3 lit=metal*(ambient+beam+sideTone+scratches+lamp);
      lit+=mix(vec3(.167,.105,.037),vec3(.027,.153,.048),consoleZone)*lamp;
      lit+=vColor*(redTube*vGlow*(.70+blink*.25)+(1.-redTube)*vGlow*(.17+uPower*.30));
      if(vPosition.y>3.36 && vGlow>.85 && redTube<.5)lit*=(.24+uPower*.76)*mix(1.,flicker,brokenLight);
      lit+=vec3(.42,.071,.040)*emergency;
      float rim=pow(1.-abs(dot(normal,normalize(offset))),3.)*max(0.,beam)*.13;
      lit+=vec3(.15,.18,.23)*rim;
      float fog=1.-exp(-.009*d-.0012*d*d);
      vec3 color=mix(lit,mix(vec3(.033,.024,.012),vec3(.051,.046,.027),uPower),min(.95,fog));
      color=mix(color,mix(vColor,vec3(.055,.03,.05),fog*.55),uMarker*.85);
      gl_FragColor=vec4(color,1.);
    }`;
  const signVertex=`
    precision mediump float;
    attribute vec3 aPosition;
    attribute vec2 aUv;
    varying vec2 vUv;
    ${projection}
    void main(){vUv=aUv;gl_Position=project(aPosition);}
  `;
  const signFragment=`
    precision mediump float;
    uniform sampler2D uTexture;
    varying vec2 vUv;
    void main(){vec4 t=texture2D(uTexture,vUv);if(t.a<.5)discard;gl_FragColor=t;}
  `;
  function program(v,f){
    const result=gl.createProgram();
    for(const [source,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result,shader);
    }
    gl.linkProgram(result);
    if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(result));
    return result;
  }
  function buffer(data){
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;
  }
  const solid=program(vertex,fragment), signage=program(signVertex,signFragment);
  const makeMesh=data=>({buffer:buffer(data),count:data.length/10});
  const staticBuffer=makeMesh(world.mesh);
  const shutterBuffers=world.shutters.map(makeMesh);
  const pickupBuffers=world.pickups.map(p=>({id:p.id,...makeMesh(p.vertices)}));
  const bodyBuffer=makeMesh(world.crawlerBody),headBuffer=makeMesh(world.crawlerHead);
  const lockerBuffer=makeMesh(world.lockerFace);
  const markerBuffers={interact:makeMesh(world.markers.interact),pickup:makeMesh(world.markers.pickup)};
  const mutantBuffer=makeMesh(world.mutant),fallenBuffer=makeMesh(world.fallenMutant);
  const signBuffers=world.signs.map(label=>{
    const {x,y,z,w,h,angle,text,color}=label;
    const p=(a,b,u,v)=>[x+Math.cos(angle)*a,y+b,z-Math.sin(angle)*a,u,v];
    const a=p(-w/2,h/2,0,0),b=p(w/2,h/2,1,0),c=p(w/2,-h/2,1,1),d=p(-w/2,-h/2,0,1);
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
    const pen=canvas.getContext('2d');
    pen.scale(2,2);
    pen.fillStyle='#20161e';pen.fillRect(0,0,512,96);
    pen.strokeStyle='#705465';pen.lineWidth=4;pen.strokeRect(4,4,504,88);
    pen.fillStyle=color;pen.font='bold 47px system-ui';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(text,256,49,482);
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    return {buffer:buffer(new Float32Array([...a,...b,...c,...a,...c,...d])),texture};
  });
  function attribute(program,name,n,stride,offset){
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,n,gl.FLOAT,false,stride,offset);
    return location;
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.075,.11,.16,1);
  const scene=view;
  let counts=[];
  function use(p,cam){
    counts.forEach(n=>gl.disableVertexAttribArray(n));counts=[];
    gl.useProgram(p);
    for(const [name,value] of Object.entries({uEye:[walk.x,walk.y,walk.z],uRight:cam.right,uUp:cam.up,uForward:cam.forward})){
      gl.uniform3fv(gl.getUniformLocation(p,name),value);
    }
    const vertical=scene.clientWidth<scene.clientHeight?1.19:1.45;
    gl.uniform2f(gl.getUniformLocation(p,'uScale'),vertical*scene.height/scene.width,vertical);
  }
  const solidUniforms=Object.fromEntries(['uOffset','uRotation','uSize','uTime','uPower','uMarker']
    .map(name=>[name,gl.getUniformLocation(solid,name)]));
  function solidDraw(mesh,offset=[0,0,0],yaw=0,size=1,marker=0){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    counts.push(attribute(solid,'aPosition',3,40,0),attribute(solid,'aNormal',3,40,12),
      attribute(solid,'aColor',3,40,24),attribute(solid,'aGlow',1,40,36));
    gl.uniform3fv(solidUniforms.uOffset,offset);
    gl.uniform2f(solidUniforms.uRotation,Math.cos(yaw),Math.sin(yaw));
    gl.uniform1f(solidUniforms.uSize,size);
    gl.uniform1f(solidUniforms.uMarker,marker);
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }
  return time=>{
    const area=scene.clientWidth*scene.clientHeight||1;
    const ratio=Math.min(devicePixelRatio||1,2.3,Math.sqrt(3700000/area));
    const width=Math.max(1,Math.round(scene.clientWidth*ratio)),height=Math.max(1,Math.round(scene.clientHeight*ratio));
    if(scene.width!==width||scene.height!==height){scene.width=width;scene.height=height;gl.viewport(0,0,width,height);}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cam=vector();
    use(solid,cam);
    gl.uniform1f(solidUniforms.uTime,time%60);
    gl.uniform1f(solidUniforms.uPower,Math.min(1,(powered?Math.min(1,(time-poweredAt)*.8):0)+(brighterLamp?.35:0)));
    solidDraw(staticBuffer);
    if(finale.stage==='ambush'||finale.stage==='rescue')solidDraw(shutterBuffers[0],[0,0,-10.35]);
    shutterBuffers.forEach((shutter,i)=>solidDraw(shutter,[0,gateHeights[i],0]));
    for(const item of pickupBuffers){
      if(inventory.has(item.id)||spentItems.has(item.id))continue;
      const source=fixtures.find(f=>f.id===item.id);
      const at=itemPosition(source);
      solidDraw(item,[at.x-source.x,at.y-source.y,at.z-source.z]);
    }
    for(const enemy of enemies){
      if(Math.hypot(enemy.x-walk.x,enemy.z-walk.z)>24)continue;
      const y=floorHeight(enemy.x,enemy.z);
      if(enemy.hp<=0)solidDraw(fallenBuffer,[enemy.x,y,enemy.z],enemy.yaw);
      else if(enemy.active)solidDraw(mutantBuffer,[enemy.x,y+Math.sin(time*13+enemy.index)*.045,enemy.z],
        enemy.yaw+Math.sin(time*12+enemy.index)*.095,1,time-enemy.hitAt<.09?.33:0);
    }
    if(!lockerOpen)solidDraw(lockerBuffer);
    if(playing&&!ended&&!haul){
      for(const fixture of fixtures){
        const f=itemPosition(fixture);
        if(!fixtureAvailable(f.id)||Math.hypot(f.x-walk.x,f.z-walk.z)>12)continue;
        const y=f.y+(f.detail?.52:.39)+Math.sin(time*3.5+f.x)*.065;
        solidDraw(markerBuffers[f.detail?'pickup':'interact'],[f.x,y,f.z+.16],time*1.45,selected?.id===f.id?1.27:1,1);
      }
    }
    crawlerAt(time).forEach((section,i)=>{
      if(finale.stage!=='rescue'&&!sighting&&!haul&&section.x>24.1&&section.z>6.75)return;
      solidDraw(section.head?headBuffer:bodyBuffer,[section.x,section.lift,section.z],section.yaw,
        section.head?1:Math.max(.62,1-i*.017));
    });
    use(signage,cam);
    for(const {buffer,texture} of signBuffers){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      counts.push(attribute(signage,'aPosition',3,20,0),attribute(signage,'aUv',2,20,12));
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.drawArrays(gl.TRIANGLES,0,6);
    }
  };
}
