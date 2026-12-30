'use strict';

const rooms = [
  {id:'entry', name:'消毒通道', bounds:[-3,3,7,26], floor:'#475863', wall:'#647787', light:'#9dd9e5'},
  {id:'hub', name:'中央觀測中庭', bounds:[-9,9,-7,7], floor:'#354352', wall:'#465965', light:'#8ac7cb'},
  {id:'lab', name:'破損實驗室', bounds:[9,24,-7,7], floor:'#343f50', wall:'#485767', light:'#81bbd0'},
  {id:'growth', name:'培養區', bounds:[24,39,-7,7], floor:'#374b4a', wall:'#465f5e', light:'#92e0c0'},
  {id:'archive', name:'事故紀錄室', bounds:[24,39,-21,-7], floor:'#394552', wall:'#4e596d', light:'#e7b47c'},
  {id:'cells', name:'收容走廊', bounds:[-23,-9,-6.4,6.4], floor:'#485260', wall:'#5b6272', light:'#c1cae1'},
  {id:'zero', name:'第零號收容室', bounds:[-37,-23,-8,8], floor:'#424659', wall:'#56566d', light:'#b5a9dc'},
  {id:'utility', name:'備援電力室', bounds:[-37,-23,-22,-8], floor:'#42454e', wall:'#594e57', light:'#e4a680'},
  {id:'exam', name:'舊檢查室', bounds:[9,24,7,23], floor:'#4d4658', wall:'#655465', light:'#efad95'},
  {id:'service', name:'維修轉接站', bounds:[-23,-9,-22,-8], floor:'#4a4a53', wall:'#545a67', light:'#d1bf89'},
  {id:'access', name:'控制區門禁', bounds:[-3,3,-21,-7], floor:'#394652', wall:'#4c5964', light:'#d7aa86'},
  {id:'control', name:'北側隔音室外廊', bounds:[-9,9,-32,-21], floor:'#303c4c', wall:'#4c586c', light:'#97c6d5'}
];

const fixtures = [
  {id:'power', name:'備援電源面板', x:17,y:1.08,z:2.1,type:'screen'},
  {id:'fuse', name:'舊檢查室電匣架', x:21.0,y:1.23,z:18.7,type:'screen'},
  {id:'relay', name:'西翼轉接終端', x:-26.2,y:1.31,z:-17,type:'screen'},
  {id:'cellSignal', name:'收容室通話器', x:-26,y:1.42,z:-4.6,type:'screen'},
  {id:'servicePlan', name:'維修線路圖', x:-13.35,y:1.27,z:-18.2,type:'screen'},
  {id:'capture', name:'廣播波形緩衝器', x:21.5,y:1.25,z:4.7,type:'screen'},
  {id:'baseline', name:'培養架感測終端', x:34.6,y:1.37,z:3.9,type:'screen'},
  {id:'record', name:'事故路由紀錄', x:35.9,y:1.12,z:-15.3,type:'screen'},
  {id:'analyze', name:'中庭訊號分析台', x:4.5,y:1.38,z:-3.8,type:'screen'},
  {id:'gate', name:'北側門禁', x:1.85,y:1.27,z:-10.6,type:'screen'},
  {id:'restraint', name:'抑制環', x:13.4,y:.96,z:-4.9,type:'item',kind:'threat',detail:'內側刻著第零號。扣上後能強制限制賽勒斯的行動。'},
  {id:'baton', name:'收容電擊棒', x:-26.6,y:1.12,z:-17,type:'item',kind:'threat',detail:'收容組的警告標籤寫著「送回前制服」。'},
  {id:'sedative', name:'麻醉針', x:21.38,y:1.01,z:18.78,type:'item',kind:'threat',detail:'針盒上還貼著賽勒斯的編號和舊處置單。'},
  {id:'bowl', name:'密封布丁', x:28.8,y:.95,z:-3.6,type:'item',kind:'care',detail:'沒拆封。是賽勒斯以前會留下來最後才吃的口味。'},
  {id:'bandage', name:'無菌繃帶', x:-33.7,y:.88,z:4.7,type:'item',kind:'care',detail:'適合包紮被玻璃割到的傷口。'},
  {id:'coat', name:'乾淨的備用外套', x:28,y:1.02,z:-18.8,type:'paper',kind:'care',detail:'沒有識別章，也沒有收容編號。可以讓他換掉原本那件。'},
  {id:'pistol', name:'警衛配槍', x:-1.56,y:1.02,z:20.45,type:'item',kind:'gear',detail:'可用於阻止變異人員。'},
  {id:'ammo1', name:'備用彈匣', x:-1.05,y:1.02,z:20.54,type:'item',kind:'ammo',detail:'8 發。裝填前可以留在背包或丟回地上。'},
  {id:'ammo2', name:'備用彈匣', x:-34.7,y:.98,z:-18.25,type:'item',kind:'ammo',detail:'8 發。'},
  {id:'ammo3', name:'備用彈匣', x:37.2,y:1.00,z:-1.10,type:'item',kind:'ammo',detail:'8 發。'},
  {id:'medkit', name:'個人急救包', x:11.75,y:1.02,z:4.81,type:'item',kind:'heal',detail:'可以在背包裡使用，恢復 45 點生命。'},
  {id:'lamp', name:'隨身照明開關', x:1.75,y:1.03,z:12.4,type:'screen',ambient:true},
  {id:'monitor', name:'檢查監視器', x:4.5,y:1.39,z:-3.1,type:'screen',ambient:true},
  {id:'spill', name:'查看碎裂實驗艙', x:14,y:1.1,z:-2.35,type:'screen',ambient:true,concealed:true},
  {id:'locker', name:'打開置物櫃', x:23.1,y:1.26,z:13.77,type:'screen',ambient:true,concealed:true},
  {id:'straps', name:'查看檢查台', x:16.6,y:.91,z:15.6,type:'screen',ambient:true,concealed:true},
  {id:'bunk', name:'查看空床', x:-15.25,y:.66,z:-4.24,type:'screen',ambient:true,concealed:true},
  {id:'prints', name:'查看拖行痕跡', x:-30.2,y:.28,z:2.34,type:'screen',ambient:true,concealed:true},
  {id:'exit', name:'隔音室外的通話器', x:.15,y:1.4,z:-29.5,type:'screen'}
];
const gates = [
  {at:[0,-11.5], size:[5.7,3.55,.38], collision:[-2.95,2.95,-11.72,-11.28]},
  {at:[-9,0], size:[.37,3.55,4.0], collision:[-9.22,-8.78,-2,2]}
];

function buildWorld() {
  const mesh = [], signs = [], solids = [], partitions = [], pickups = [];
  const PI = Math.PI;
  const tint = (hex,f=1) => [1,3,5].map(i=>Math.min(1,parseInt(hex.slice(i,i+2),16)/255*f));
  let seed = 65291;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }
  function tri(a,b,c,color,glow=0) {
    const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length=Math.hypot(...normal)||1;
    for(const p of [a,b,c]) mesh.push(...p,...normal.map(n=>n/length),...color,glow);
  }
  function quad(a,b,c,d,col,glow) { tri(a,b,c,col,glow);tri(a,c,d,col,glow); }
  function box(x,y,z,w,h,d,col,angle=0,glow=0,pitch=0) {
    const cs=Math.cos(angle),sn=Math.sin(angle), cp=Math.cos(pitch),sp=Math.sin(pitch);
    const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>{
      a*=w/2; b*=h/2; c*=d/2;
      const py=b*cp-c*sp,pz=b*sp+c*cp;
      return [x+a*cs+pz*sn,y+py,z-a*sn+pz*cs];
    });
    const color=typeof col==='string'?tint(col):col;
    for(const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])
      quad(p[a],p[b],p[c],p[d],color,glow);
  }
  function post(x,z,w,d) { solids.push([x-w/2,x+w/2,z-d/2,z+d/2]); }
  function cylinder(x,y,z,r,h,col,glow=0,n=12) {
    const color=tint(col),lo=y-h/2,hi=y+h/2;
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,b=(i+1)*PI*2/n;
      const x1=x+r*Math.cos(a),z1=z+r*Math.sin(a),x2=x+r*Math.cos(b),z2=z+r*Math.sin(b);
      quad([x1,lo,z1],[x1,hi,z1],[x2,hi,z2],[x2,lo,z2],color,glow);
      tri([x,hi,z],[x2,hi,z2],[x1,hi,z1],color,glow);
    }
  }
  function line(a,b,width,col,glow=0) {
    const dx=b[0]-a[0], dz=b[2]-a[2], dy=b[1]-a[1];
    box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,width,
      Math.hypot(dx,dy,dz),col,Math.atan2(dx,dz),glow,-Math.atan2(dy,Math.hypot(dx,dz)));
  }
  function sign(text,x,y,z,w=2.6,h=.47,angle=0,color='#a9dfde') {
    signs.push({text,x,y,z,w,h,angle,color});
  }
  const openings = {
    entry:{n:[[ -3,3]]}, hub:{n:[[-3,3]],s:[[-3,3]],e:[[-2,2]],w:[[-2,2]]},
    lab:{w:[[-2,2]],e:[[-2,2]],s:[[14,19]]}, growth:{w:[[-2,2]],n:[[29,34]]},
    archive:{s:[[29,34]]}, cells:{e:[[-2,2]],w:[[-2,2]]},
    zero:{e:[[-2,2]],n:[[-33,-28]]}, utility:{s:[[-33,-28]],e:[[-19,-15]]}, exam:{n:[[14,19]]}, service:{w:[[-19,-15]]},
    access:{s:[[-3,3]],n:[[-3,3]]}, control:{s:[[-3,3]]}
  };
  function wall(room,side,start,end,fixed) {
    const alongX=side==='n'||side==='s';
    const range=(openings[room.id][side]||[]).slice().sort((a,b)=>a[0]-b[0]);
    let cursor=start;
    const wallPart=(a,b)=>{
      const length=b-a;
      if(length<.04)return;
      const center=(a+b)/2,x=alongX?center:fixed,z=alongX?fixed:center;
      box(x,1.8,z,alongX?length:.23,3.6,alongX?.23:length,room.wall);
      post(x,z,alongX?length:.23,alongX?.23:length);
      partitions.push(solids[solids.length-1]);
      const offset=side==='n'||side==='w'?.145:-.145;
      const px=alongX?x:x+offset,pz=alongX?z+offset:z;
      box(px,.24,pz,alongX?length:.045,.45,alongX?.045:length,'#293442');
      box(px,2.72,pz,alongX?length:.045,.09,alongX?.045:length,'#202d3a');
      for(let t=a+.55;t<b-.3;t+=2.35){
        const tx=alongX?t:px,tz=alongX?pz:t;
        box(tx,1.56,tz,alongX?.075:.035,2.18,alongX?.035:.075,'#303e4d');
        if(random()<.63){
          box(tx,2.47,tz,alongX?.27:.05,.105,alongX?.05:.27,'#df744e',0,.78);
          box(tx,2.23,tz,alongX?.045:.035,.14,alongX?.035:.045,'#9aaab1');
          box(tx,2.03,tz,alongX?.045:.035,.14,alongX?.035:.045,'#7a8b93');
        }
        for(const y of [.54,2.18]){
          box(tx+(alongX?.12:0),y,tz+(alongX?0:.12),.045,.048,.046,'#929ba0');
        }
      }
    };
    for(const [a,b] of range){
      wallPart(cursor,a);
      const x=alongX?(a+b)/2:fixed,z=alongX?fixed:(a+b)/2;
      box(x,3.32,z,alongX?b-a:.44,.53,alongX?.44:b-a,'#283744');
      box(x,3.04,z,alongX?b-a:.46,.08,alongX?.46:b-a,room.light,0,.75);
      for(const t of [a+.13,b-.13])box(alongX?t:fixed,1.48,alongX?fixed:t,.24,2.97,.24,'#76929b');
      cursor=b;
    }
    wallPart(cursor,end);
  }

  for(const room of rooms){
    const [x0,x1,z0,z1]=room.bounds;
    for(let x=x0;x<x1;x+=1.5)for(let z=z0;z<z1;z+=1.5){
      const w=Math.min(1.5,x1-x),d=Math.min(1.5,z1-z);
      box(x+w/2,-.075,z+d/2,w-.022,.12,d-.022,tint(room.floor,.86+random()*.26));
    }
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    box(cx,3.67,cz,x1-x0,.18,z1-z0,'#253340');
    wall(room,'n',x0,x1,z0);wall(room,'s',x0,x1,z1);
    wall(room,'w',z0,z1,x0);wall(room,'e',z0,z1,x1);
    for(let z=z0+1.4;z<z1-1;z+=3.35){
      for(const x of [x0+(x1-x0)*.27,x1-(x1-x0)*.27]){
        box(x,3.51,z,.74,.16,2.1,'#182633');
        if(random()>.17)box(x,3.42,z,.51,.04,1.85,room.light,0,.96);
      }
      box(cx,3.30,z,.44,.12,.27,'#4d252d');
      box(cx,3.22,z,.25,.044,.14,room.id==='entry'?'#ee6e48':'#d64c38',0,1);
      if(room.id==='entry'||room.id==='access')box(cx,3.62,z,x1-x0,.21,.36,'#344a5b');
    }
    for(let j=0;j<23;j++){
      const x=x0+.55+random()*(x1-x0-1.1),z=z0+.55+random()*(z1-z0-1.1);
      const type=random(), r=.10+random()*.24;
      box(x,.016+type*.009,z,r,.017+type*.02,r*.75,
        type<.28?'#99a5a6':type<.53?'#667984':'#2b3943',random()*PI);
    }
    for(let i=0;i<5;i++){
      const z=z0+.8+i*.39,x=x0+.35+i*.34;
      box(x,.008,z,.37,.012,.11,room.light,PI/4,.09);
    }
  }
  function table(x,z,w=2,d=.85,col='#62747f') {
    box(x,.91,z,w,.12,d,col);
    box(x,.83,z,w*.99,.12,d*.9,'#25343e');
    for(const s of [-1,1])for(const t of [-1,1])box(x+w*.42*s,.42,z+d*.39*t,.085,.83,.085,'#405361');
    post(x,z,w,d);
  }
  function console(x,z,w=1.25) {
    table(x,z,w,.92);
    box(x,1.28,z-.23,w*.86,.59,.20,'#1b2e3a');
    box(x,1.29,z-.115,w*.73,.45,.026,'#295f66',0,.45);
    for(let i=0;i<5;i++)box(x-w*.25+i*w*.12,1.25+(i%3)*.075,z-.096,.045,.11+(i%3)*.045,.014,'#a1e1ca',0,.77);
    box(x,.99,z+.14,w*.56,.045,.28,'#17232b');
    for(let i=0;i<7;i++)box(x-w*.23+i*w*.075,1.019,z+.14,.027,.013,.12,'#71848d');
  }
  function rack(x,z,w=2.1,h=2.4,col='#536571') {
    for(let i=0;i<4;i++){
      const y=.22+i*(h-.45)/3;
      box(x,y,z,w,.08,.71,col);
      for(let j=0;j<4;j++){
        if(random()<.25)continue;
        box(x-w*.34+j*w*.23,y+.14,z+.05,.28,.26,.42,random()>.4?'#647b86':'#334956',random()*.25);
      }
    }
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*w*.48,h/2,z+b*.32,.061,h,.061,'#7b9098');
    post(x,z,w,.72);
  }
  function tank(x,z,opt={}) {
    const {broken=false,green=false,radius=.78}=opt;
    cylinder(x,.2,z,radius+.10,.36,'#253a4a');
    cylinder(x,.49,z,radius,.16,'#78919a');
    cylinder(x,2.24,z,radius+.06,.30,'#283c50');
    cylinder(x,2.43,z,radius*.69,.09,'#627986');
    if(!broken){
      cylinder(x,1.41,z,radius*.84,1.67,green?'#387f71':'#3c7f95',.30);
      cylinder(x,1.15,z,radius*.857,1.12,green?'#61bd9f':'#689eae',.35);
    }else{
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        if(j%4<2)cylinder(x+Math.cos(a)*radius*.77,.69+random()*.21,z+Math.sin(a)*radius*.77,.091,.36,'#64a5b4',.39,4);
      }
      box(x+.8,.008,z+.5,1.7,.013,1.4,'#46828b',.64,.19);
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      if(!broken||i>2)box(x+Math.cos(a)*radius*.94,1.39,z+Math.sin(a)*radius*.94,.07,1.7,.07,'#9abac1');
    }
    line([x,2.42,z],[x+.3,3.25,z+.3],.12,'#465967');
    if(!broken)for(let i=0;i<10;i++){
      const yy=.65+random()*1.32;
      box(x+(random()-.5)*radius,yy,z+radius*.82,.04,.04,.025,'#bafcea',0,.80);
    }
    post(x,z,radius*2,radius*2);
  }
  function camera(x,z,a=0) {
    box(x,3.09,z,.22,.1,.44,'#283a49',a);
    box(x+Math.sin(a)*.24,3.1,z+Math.cos(a)*.24,.13,.09,.045,'#f27a61',a,.85);
    line([x,3.14,z],[x,3.48,z],.07,'#39505d');
  }
  function arch(x,z,w=4,h=2.92,col='#77a9b1') {
    const p=[[-w/2,.05],[-w/2,h-.59],[-w/2+.56,h],[w/2-.56,h],[w/2,h-.59],[w/2,.05]];
    for(let i=0;i<p.length-1;i++)line([x+p[i][0],p[i][1],z],[x+p[i+1][0],p[i+1][1],z],.20,col,.23);
  }

  // Entry corridor, between inactive decontamination cabinets.
  for(const z of [9.3,14.5,19.2,24])arch(0,z,5.55,3.05,'#658c9d');
  for(const z of [11.7,16.7,22.4]){
    for(const x of [-2.55,2.55]){
      box(x,1.15,z,.65,2.24,1.66,'#778c96');
      box(x>0?x-.345:x+.345,1.3,z,.035,.66,1.04,'#263c48');
      post(x,z,.60,1.59);
    }
  }
  sign('地下三樓　／　B3',0,2.7,8.8,3.3,.47);
  sign('洗消程序中斷',0,2.31,8.78,2.5,.25,0,'#efbd87');
  table(1.75,12.4,1.15,.76);
  table(-1.45,20.5,1.22,.72);
  camera(1.95,18.2,PI);

  // Central observation island, with four ramp-like stairs and rails.
  box(0,.20,0,7.0,.40,3.8,'#657c88');
  box(0,.41,0,6.7,.045,3.5,'#405c68');
  for(const direction of [-1,1]){
    for(let i=0;i<3;i++)box(0,.053*(3-i),direction*(2.02+i*.27),2.4,.105*(3-i),.27,'#66818d');
    for(const x of [-3.25,3.25]){
      line([x,.49,direction*1.78],[x,1.18,direction*1.78],.068,'#991f31');
      line([direction*1.18,1.13,x*.54],[direction*3.3,1.13,x*.54],.07,'#c88c57');
    }
  }
  cylinder(0,1.28,0,1.15,1.76,'#253d4d',0,8);
  cylinder(0,2.20,0,1.31,.15,'#809ca3',0,8);
  cylinder(0,2.29,0,1.06,.028,'#57a7ab',.65,8);
  post(0,0,2.25,2.25);
  console(4.5,-3.8,1.65); camera(6,-4,PI/2);camera(-6,4,-PI/2);
  sign('A　實驗室／備援電源',8.83,2.61,0,3.1,.43,PI/2,'#ffc398');
  sign('B　收容區／電力室',-8.83,2.61,0,3.1,.43,-PI/2);
  sign('C　控制區',0,2.62,-6.75,2.22,.43);

  // Shattered reaction vessels, overturned trays and damaged wiring.
  tank(14,-3.5,{broken:true,radius:.93});tank(17.3,-3.75,{radius:1.02});tank(20.7,-3.8,{broken:true});
  table(17,2.1,2.1,1.12);table(21.5,4.7,1.65,.92);table(13.4,-4.9,1.5,.76);
  rack(22.3,-5.5,2.25);console(11.4,4.8,1.6);
  box(15.8,.34,4.25,1.6,.15,.86,'#576370',.7,0,.46);
  for(let i=0;i<14;i++){
    const x=11+random()*11,z=-5+random()*10;
    line([x,.018,z],[x+.2+random(),.045,z+random()],.036,'#537d8a',.16);
  }
  for(let i=0;i<9;i++){
    const x=16.5+random()*4.8,z=-2.55+random()*3.05;
    box(x,.027,z,.16+random()*.30,.023,.18+random()*.35,'#78afb6',PI*random(),.12);
  }
  const fracture=[[13.5,2.79,-6.855],[14.1,2.38,-6.855],[14.0,2.16,-6.855],[14.7,1.65,-6.855],[14.5,1.32,-6.855]];
  fracture.slice(1).forEach((q,i)=>line(fracture[i],q,.024,'#171921'));
  line([14.1,2.38,-6.85],[14.56,2.32,-6.85],.023,'#171921');
  line([17.4,3.35,-6.78],[16.8,2.88,-5.98],.071,'#2a343e');
  line([16.8,2.88,-5.98],[17.14,2.17,-5.92],.065,'#233039');
  line([17.14,2.17,-5.92],[16.97,1.63,-5.80],.042,'#56444c');
  sign('反應艙　／　備援配電',17.2,2.86,-6.78,3.8,.45,0,'#efad78');
  camera(12.1,-3,PI/2);

  // Cultivation wing: empty glass chambers, leaves, benches and orange guards.
  for(const x of [27.2,31.05,35.1])tank(x,5.24,{green:true,radius:.72});
  table(34.6,3.9,1.42,.68);table(28.8,-3.6,1.4,.85);
  rack(37.75,-4.8,1.65,2.4,'#597e71');console(36.9,-1,1.5);
  for(const x of [26.6,30.7,36.2]){
    cylinder(x,.25,-5.28,.37,.44,'#746952');
    for(let j=0;j<8;j++)box(x+(random()-.5)*1.05,.57+random()*.43,-5.28+(random()-.5)*.8,.28,.055,.45,
      j%2?'#568473':'#39705d',random()*PI,0,random()*.6);
  }
  for(const x of [26.6,36.6]){
    for(const z of [1,2.3,3.6])box(x,.48,z,.07,.96,.07,'#ae774d');
    line([x,.91,1],[x,.91,3.6],.075,'#d8a46f');
  }
  sign('培養區出口　↗　事故紀錄',31.5,2.65,-6.73,3.8,.43,0,'#b8eed5');
  camera(29.2,-1,PI/3);

  // Archive mirrors the clean wing but only its emergency lights remain.
  rack(27.15,-14.7,2.3);rack(37.1,-19.4,2.5);rack(27.35,-10.8,2.6);
  console(35.9,-15.3,2.2);table(28,-18.8,1.65,.86);
  box(32.3,.52,-17.8,1.35,1.04,.76,'#768398',.21);post(32.3,-17.8,1.35,.76);
  sign('事故紀錄　／　內部存檔',32.3,2.7,-20.83,3.6,.46,0,'#f0c58d');
  camera(34.8,-13,PI/2);

  // Separate holding rooms behind the bars; one shutter has buckled.
  for(const [slot,x] of [-11.6,-15.8,-20.05].entries()){
    for(const dir of [-1,1]){
      const breached=slot===1&&dir<0;
      const cellZ=dir*4.45;
      const end=dir*6.23;
      for(let j=0;j<9;j++){
        if(breached&&j>=3&&j<=6)continue;
        box(x-1.63+j*.40,1.54,dir*2.64,.061,2.9,.095,'#2a3646');
      }
      if(breached){
        for(const shift of [-.59,.66])post(x+shift*1.90,dir*2.64,1.03,.15);
        line([x-.73,2.9,dir*2.62],[x-.36,.77,dir*2.79],.055,'#576377');
        line([x+.73,2.9,dir*2.62],[x+1.06,.95,dir*2.91],.057,'#626b77');
      }else post(x,dir*2.64,3.64,.14);
      box(x,.16,dir*2.66,breached?.45:3.62,.12,.14,'#46596a');
      box(x,3.00,dir*2.66,3.62,.22,.18,'#596c7d');
      box(x,1.62,end,3.77,2.96,.12,'#40515f');
      box(x-1.98,1.47,cellZ,.13,2.94,3.69,'#4c5470');
      box(x+1.98,1.47,cellZ,.13,2.94,3.69,'#4c5470');
      post(x-1.98,cellZ,.13,3.69);post(x+1.98,cellZ,.13,3.69);
      box(x+.77,.31,dir*4.94,1.09,.25,2.06,'#526779');
      box(x+.76,.49,dir*4.94,.96,.12,1.97,'#9c969c');
      box(x+.76,.57,dir*5.57,.88,.12,.58,'#b0a8a1');
      cylinder(x-.84,.28,dir*5.65,.24,.5,'#718691',0,8);
      box(x-.58,2.38,end-dir*.1,.38,.17,.07,breached?'#dc785b':'#70637e',0,breached?.6:0);
      if(breached) sign('門鎖損壞',x,2.68,dir*2.55,1.2,.29,0,'#e8a28b');
    }
  }
  for(const x of [-10.5,-14.45,-18.25,-22.4])box(x,3.18,0,.12,.12,5.35,'#7189a0');
  sign('00　特別收容',-22.72,2.56,0,2.7,.42,-PI/2,'#dfc4ef');
  console(-26,-4.6,1.32);table(-33.7,4.7,1.48,.86);
  const bx=-32,bz=-1.4;
  box(bx,.42,bz,1.9,.42,3.65,'#303d52');post(bx,bz,1.9,3.65);
  box(bx,.71,bz,1.56,.20,3.3,'#bdc2ba');
  box(bx,.84,bz-1.06,1.24,.15,.63,'#c8c7be');
  for(const z of [-2.14,-.72])box(bx,.85,z,1.58,.045,.16,'#a77849');
  rack(-36,2.2,1.4);tank(-35,-5.6,{broken:true,radius:.56});
  sign('觀察紀錄終止',-30.3,2.63,-7.78,3.2,.45,0,'#e3c3e9');
  sign('備援電力室',-30.5,2.67,-7.72,2.1,.32);
  camera(-27,-1,PI/2);

  for(const x of [-35.6,-32.75,-29.9]){
    box(x,1.28,-20.84,1.39,2.50,1.06,'#514d60');post(x,-20.84,1.39,1.06);
    for(let j=0;j<4;j++)box(x,1.8-j*.23,-20.29,.87,.064,.055,j===1?'#e4a56f':'#2c3342',0,j===1?.8:0);
    line([x,2.6,-20.9],[x,3.29,-18.9],.13,'#75889a');
  }
  console(-26.2,-17,1.65); table(-34.8,-18.5,1.4,.88);
  sign('西翼備援回路',-30.6,2.75,-21.76,3.4,.43,0,'#ffcb91');
  for(let i=0;i<5;i++){
    line([-36.0+i*.39,.025,-20],[-32.4+i*.31,.035,-13.3],.036,i%2?'#8a6d54':'#5a6871');
  }
  // Treatment bay and maintenance annex sit beyond the original two wings.
  sign('舊檢查室　／　反應艙隔離',16.5,2.72,7.24,3.6,.44);
  for(const [x,z] of [[16.6,14.3],[20.2,16.2]]){
    box(x,.48,z,1.2,.36,2.6,'#443746');post(x,z,1.2,2.6);
    box(x,.77,z,1.13,.23,2.49,'#bfb8af');
    for(const k of [-.53,.47])box(x,.90,z+k,1.24,.024,.11,'#a1674b');
    for(const k of [-1,1])box(x+k*.62,.91,z,.075,.23,1.8,'#616878');
  }
  console(13.1,20.1,1.5);table(21,18.7,1.15,.72);
  for(const z of [10.2,13.0,15.75,21.1])rack(23.1,z,1.35,2.2,'#756778');
  for(let i=0;i<6;i++)line([10,.024,9+i*.8],[13+i*.3,.035,16+i*.53],.037,'#3a333e');
  sign('舊檢查室　／　隔離控制',16.6,2.72,22.8,3.8,.45,PI,'#ffc1a9');
  camera(13.3,15.8,PI);
  sign('維修轉接站',-22.75,2.65,-17,2.6,.41,PI/2);
  for(const x of [-20.8,-17.6,-14.4]){
    rack(x,-21.27,2.6,2.65,'#5e6876');
    for(let i=0;i<3;i++)box(x+.34*i,1.21,-20.92,.21,.08,.05,'#e4ba75',0,.39);
  }
  console(-13.35,-18.2,1.6);table(-19.6,-11.5,1.6,.8);
  box(-15,.37,-13.1,1.7,.74,1.15,'#585665',.4);post(-15,-13.1,1.7,1.15);
  sign('維修轉接　／　僅限內線',-16.3,2.71,-8.2,3.7,.44,PI,'#edca90');
  camera(-15.2,-16,PI/2);

  for(const z of [-9.6,-14.7,-19.6])arch(0,z,5.55,3.1,'#917b70');
  console(1.85,-10.6,.82);
  sign('C　控制室門禁',0,2.71,-10.75,3.2,.42,0,'#f1bd94');
  for(const x of [-5.4,-2.65,0,2.65,5.4]){
    box(x,1.82,-30.05,2.50,2.75,.16,'#233646');
    box(x,1.84,-29.951,2.34,2.45,.018,'#365565',0,.28);
    for(let j=0;j<6;j++)box(x-.91+j*.35,2.13+(j%2)*.21,-29.936,.12,.16,.014,'#7bcdbf',0,.48);
  }
  table(0,-29.5,3.0,.7);table(5.9,-25.25,2.3,1.05);
  sign('隔音控制室　／　影像僅單向傳輸',0,2.82,-29.87,5.6,.48);
  camera(0,-28.4,0);
  for(let i=0;i<8;i++){
    box(-2.42+i*.69,.012,-28.15,.39,.015,.22,'#b58659',PI/4,.18);
  }

  function addFixture({x,y,z,type,color}) {
    if(type==='fuse'){
      box(x,y+.19,z,.42,.31,.24,'#a58156');
      box(x,y+.23,z+.13,.23,.055,.027,'#fbbc77',0,.8);
    }else if(type==='item'){
      cylinder(x,y+.13,z,.13,.23,'#a6c3c4',.3,8);
      cylinder(x,y+.25,z,.15,.035,'#b59360',.12,8);
    }else if(type==='paper'){
      box(x,y+.016,z,.34,.03,.43,'#c1d1c7',.2,.18);
      for(let j=0;j<4;j++)box(x+.02,y+.034,z-.10+j*.062,.23,.005,.018,'#42616a',.2);
    }else{
      box(x,y,z,.48,.36,.13,'#172937');
      box(x,y,z+.075,.39,.28,.02,color||'#64b7ad',0,.85);
      for(let i=0;i<3;i++)box(x,y-.061+i*.06,z+.087,.25-i*.046,.014,.004,'#d1efe5',0,.88);
    }
  }
  for(const fixture of fixtures){
    if(!fixture.detail&&!fixture.concealed)addFixture(fixture);
  }
  sign('備援電源',17,1.69,2.42,1.49,.33,0,'#ffc098');
  sign('訊號分析台',4.5,1.78,-3.66,1.68,.26);
  sign('電匣備品架',21,1.78,18.85,1.67,.28);
  sign('波形緩衝器',21.5,1.85,4.8,1.52,.28);

  // Service locker reveals a folded shift note when its door opens.
  box(23.1,.92,13.3,.89,1.83,.91,'#4c5263');
  box(23.1,1.14,13.77,.69,1.22,.032,'#191923');
  box(23.1,.74,13.82,.68,.065,.12,'#626d77');
  box(23.12,.805,13.88,.43,.025,.28,'#c6ad93',.17);
  post(23.1,13.3,.87,.85);
  for(let i=0;i<7;i++){
    box(-31+i*.38,.009,2.62+i*.057,.63,.012,.035,'#78515a',.18);
  }
  function stain(x,z,scale,angle){
    const center=[x,.016,z];
    const tone=tint('#592c34',.8+random()*.35);
    for(let i=0;i<12;i++){
      const edge=j=>{
        const a=j*PI/6+angle,shape=.59+(.5+.5*Math.sin(j*8.27+x))*.41;
        return [x+Math.cos(a)*scale*shape,.017,z+Math.sin(a)*scale*shape*.59];
      };
      tri(center,edge(i),edge((i+1)%12),tone);
    }
    for(let i=0;i<9;i++){
      const d=scale*(.7+random()*1.5),a=random()*PI*2;
      box(x+Math.cos(a)*d,.017,z+Math.sin(a)*d,.025+random()*.11,.013,.033+random()*.09,'#54303a',a);
    }
  }
  function toppledPlant(x,z,angle){
    line([x,.14,z],[x+.66*Math.cos(angle),.145,z+.66*Math.sin(angle)],.34,'#765950');
    box(x+.51,.018,z+.2,.76,.035,.52,'#493a3c',angle);
    for(let i=0;i<10;i++){
      box(x+random()- .18,.05+random()*.16,z+(random()-.5)*1.25,.22,.051,.37,
          i%2?'#4b5f50':'#69705c',random()*PI,0,random()*.28);
    }
  }
  function fallen(x,z,angle){
    const point=(a,b,c)=>[x+a*Math.cos(angle)+c*Math.sin(angle),b,z-a*Math.sin(angle)+c*Math.cos(angle)];
    const cube=(a,b,c,w,h,d,color,rotation=0)=>box(...point(a,b,c),w,h,d,color,angle+rotation);
    stain(x,z,1.16,angle);
    cube(0,.18,-.20,.55,.24,.67,'#a3a4a0',.06);
    cube(.065,.14,.14,.56,.15,.28,'#8e8b88');
    cube(.04,.14,-.66,.29,.25,.29,'#8e7773',-.18);
    cube(.05,.16,-.69,.301,.19,.238,'#524449',-.18);
    const appendage=(a,b,width,col)=>line(point(...a),point(...b),width,col);
    appendage([-.26,.18,-.40],[-.67,.10,-.20],.145,'#919491');
    appendage([-.67,.10,-.20],[-.73,.085,.08],.116,'#797e7d');
    appendage([.26,.17,-.42],[.52,.11,-.10],.143,'#a5a29d');
    appendage([.52,.11,-.10],[.68,.08,-.20],.106,'#7e7170');
    appendage([-.16,.15,.23],[-.29,.11,.91],.19,'#535963');
    appendage([.17,.15,.23],[.28,.103,.79],.19,'#555663');
    cube(-.29,.09,1.015,.19,.16,.30,'#303540');
    cube(.28,.088,.89,.18,.15,.29,'#303540',.12);
    cube(-.14,.306,-.31,.105,.021,.14,'#bdaad0');
  }
  for(const entry of [[-1.45,16.0,-.62],[6.3,4.75,.34],[12.25,-1.75,1.48],[19.25,11.2,-1.3],[31.3,-11.8,.74],[-21.1,1.16,1.63],[-29.45,-12.1,.28],[-.98,-24.25,2.02]])fallen(...entry);
  for(const entry of [[6.15,-2.1,.42],[27.2,-2.1,1.67],[-24.15,5.32,.43],[7.65,-24.4,2.1]])toppledPlant(...entry);
  for(const entry of [[11.5,-5.9,1.56,1],[21.9,1.52,1.04,-.7],[-30,-2.1,1.84,.6],[-1,-8.2,.96,.5],[-3.1,-27.55,1.7,2.2]])stain(...entry);
  // Industrial trim stays along the room perimeter so it doesn't obstruct play.
  for(const z of [22.5,17.5,12.5,8.4,-8.5,-14.2,-19.7]){
    const portalWidth=2.82;
    for(const side of [-1,1]){
      const x=side*portalWidth;
      box(x,1.82,z,.28,3.62,.40,'#282720');
      for(let i=0;i<10;i++)
        box(x,.24+i*.31,z+.207,.23,.11,.013,i%2?'#ac8b31':'#61502c',0,.12,.25*side);
      for(const y of [1.06,2.54])box(x,y,z+.229,.053,.053,.037,'#766d52');
    }
    box(0,3.50,z,5.62,.25,.41,'#30291b');
    box(0,3.38,z,1.75,.075,.25,'#e9b35f',0,1.16);
  }
  for(const side of [-1,1]){
    const x=side*2.68;
    for(const index of [0,1,2]){
      const y=2.63+index*.20;
      line([x,y,25.4],[x,y,7.6],.075,index===1?'#595640':'#332e25');
      line([x,y,-7.6],[x,y,-21],.075,index===1?'#595640':'#332e25');
    }
    for(let z=8;z<26;z+=2.6){
      box(x,2.83,z,.18,.62,.16,'#575041');
      box(x-side*.12,.31,z,.10,.21,.83,'#aaa27b',0,.11);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const z=-24.65-i*2.25;
      const x=side*8.69;
      box(x,2.19,z,.30,1.54,2.1,'#222d20');
      box(x-side*.17,2.24,z,.057,1.00,1.81,'#153320',0,.5);
      for(let row=0;row<4;row++){
        const width=.64+((i*7+row*3)%12)*.089;
        box(x-side*.211,2.56-row*.17,z-.82+width/2,.021,.022,width,row%2?'#86a74d':'#508757',0,1.12);
      }
      for(let key=0;key<8;key++)box(x-side*.19,1.59,z-.77+key*.21,.061,.044,.10,key%3?'#658641':'#bd773a',0,.68);
    }
  }
  const staticMesh = new Float32Array(mesh);
  mesh.length=0;
  box(23.1,1.13,13.84,.73,1.24,.068,'#48505f');
  box(22.90,1.17,13.9,.06,.20,.052,'#a0a9a5');
  const lockerFace=new Float32Array(mesh);
  function markerMesh(color){
    mesh.length=0;
    const vertices=[[0,.14,0],[.082,0,0],[0,0,.082],[-.082,0,0],[0,0,-.082],[0,-.14,0]];
    for(let j=1;j<5;j++){
      const k=j===4?1:j+1;
      tri(vertices[0],vertices[j],vertices[k],tint(color),1);
      tri(vertices[5],vertices[k],vertices[j],tint(color,.78),1);
    }
    return new Float32Array(mesh);
  }
  const markers={interact:markerMesh('#98e9ef'),pickup:markerMesh('#ffc180')};

  // Collectible geometry is kept in separate buffers so it disappears on pickup.
  for(const fixture of fixtures){
    if(!fixture.detail)continue;
    mesh.length=0;
    const {x,y,z,kind,id}=fixture;
    if(id==='restraint'){
      cylinder(x,y+.08,z,.21,.08,'#754c51');
      box(x,y+.13,z,.33,.11,.11,'#322735',.39);
    }else if(id==='pistol'||id==='baton'){
      box(x,y+.05,z,.42,.11,.14,'#333b49',.35);
      box(x-.09,y+.035,z+.09,.13,.10,.26,'#232932',.52);
      box(x+.17,y+.074,z-.065,.14,.036,.11,id==='baton'?'#c6976e':'#7b8592',.35);
    }else if(id==='sedative'){
      box(x,y+.04,z,.33,.08,.13,'#bdada2',.31);
      line([x+.14,y+.07,z],[x+.31,y+.07,z-.06],.018,'#879ca1');
    }else if(kind==='ammo'||kind==='heal'||id==='bandage'||id==='coat'){
      box(x,y+.07,z,.36,.15,.26,kind==='ammo'?'#627082':id==='coat'?'#9f9793':'#9fa7a2',.14);
      box(x,y+.15,z,.13,.012,.17,kind==='ammo'?'#c2af76':'#9b5963',.14);
    }else addFixture(fixture);
    pickups.push({id:fixture.id, vertices:new Float32Array(mesh)});
  }
  function shutterMesh(at,size){
    mesh.length=0;
    box(at[0],1.75,at[1],...size,'#514652');
    if(size[0]>size[2]){
      box(at[0],1.78,at[1]+.215,.11,3.35,.043,'#b57454',0,.5);
      for(let i=0;i<8;i++)box(-2.35+i*.65,1.75,at[1]+.206,.047,3.22,.023,'#302738');
    }else{
      for(let i=0;i<7;i++)box(at[0]+.20,1.75,-1.8+i*.6,.024,3.22,.052,'#2e2634');
      box(at[0]+.20,2.13,0,.042,.22,.58,'#d8715a',0,.7);
    }
    return new Float32Array(mesh);
  }
  const shutters=gates.map(g=>shutterMesh(g.at,g.size));
  mesh.length=0;
  cylinder(0,.28,0,.37,.42,'#110e16',.01,12);
  box(0,.48,.03,.45,.16,.24,'#241c2d',.08);
  box(0,.54,.03,.25,.032,.22,'#4e3549',.08);
  for(const side of [-1,1]){
    line([side*.22,.33,-.07],[side*.63,.13,-.19],.071,'#201825');
    line([side*.63,.13,-.19],[side*.94,.035,.07],.055,'#171322');
    line([side*.26,.28,.13],[side*.72,.09,.22],.058,'#291e2c');
    line([side*.72,.09,.22],[side*.95,.035,.43],.051,'#130f18');
  }
  const crawlerBody=new Float32Array(mesh);
  mesh.length=0;
  cylinder(0,.36,0,.52,.41,'#140e19',.05,12);
  box(0,.57,.05,.60,.14,.43,'#372032',.05);
  for(const side of [-1,1]){
    box(side*.23,.435,-.47,.103,.066,.033,'#b74d40',0,.68);
    line([side*.12,.34,-.29],[side*.46,.15,-.81],.079,'#2a1822');
    line([side*.40,.42,-.2],[side*.67,.72,-.73],.033,'#302235');
    line([side*.67,.72,-.73],[side*.75,.59,-1.05],.025,'#3a2738');
  }
  const crawlerHead=new Float32Array(mesh);
  mesh.length=0;
  // Torn coat fragments remain beneath the arched shell and extra joints.
  line([0,.65,.40],[0,1.43,.16],.42,'#41423a');
  line([0,1.43,.16],[0,1.27,-.59],.37,'#2d2928');
  box(.13,1.11,.32,.45,.38,.59,'#777664',.27,0,.47);
  box(0,1.14,-.483,.36,.24,.24,'#4a1c1a',.11,.22);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.063;
    const y=1.19+Math.sin(i*4)*.045;
    box(x,y,-.646,.047,.055,.055,i%2?'#d9775b':'#a44134',i*.38,.88);
    line([x,1.32,.05],[x*1.46,1.62,.25+i*.07],.045,'#3e3028');
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const z=-.43+i*.39;
      const left=i===1?.22:0;
      const root=[side*.18,1.23-i*.095,z];
      const elbow=[side*(.58+left),1.15+.13*(i%2),z+.15];
      const wrist=[side*(.90+left),.30+(i===1?.16:0),z-.29];
      const tip=[side*(1.03+left),.065,z-.44];
      line(root,elbow,.13,'#484138');
      line(elbow,wrist,.104,'#3a2d2c');
      line(wrist,tip,.070,'#766257');
      line(wrist,[tip[0]-.16,.065,tip[2]-.14],.042,'#524740');
    }
  }
  const mutant=new Float32Array(mesh);
  mesh.length=0;
  box(0,.15,0,.26,.20,.85,'#424651',.28);
  box(-.11,.13,-.45,.27,.20,.25,'#705860');
  line([.13,.12,-.22],[.43,.08,.02],.1,'#555764');
  line([-.06,.13,.2],[.15,.084,.81],.12,'#343745');
  const fallenMutant=new Float32Array(mesh);
  return {mesh:staticMesh,shutters,signs,solids,partitions,pickups,lockerFace,markers,crawlerBody,crawlerHead,mutant,fallenMutant};

}

function roomAt(x,z){
  return rooms.find(({bounds:[a,b,c,d]})=>x>=a&&x<=b&&z>=c&&z<=d);
}

function floorHeight(x,z){
  if(Math.abs(x)>3.50)return 0;
  const depth=Math.abs(z);
  if(depth<=1.9)return .43;
  if(Math.abs(x)>1.2||depth>2.7)return 0;
  return .105*(3-Math.min(2,Math.floor((depth-1.9)/.27)));
}
