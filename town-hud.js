import { world, cashStand, cashAccess, deliveryArea, distance } from './model.js?v=d75559dbdc87';
import {
 TOWN_GOODS, GOOD_LABELS, stallOpen, townBag, levelOf, landOf, region, REGIONS,
 townCapacity, townProjects, projectById, guardPoint, gateOf, townGateMax, threat,
 atDelivery, townGoal, recommend, waypoint, sourceOf, priceOf, workSeconds,
 townBounds, atSite, reserveOf, route, ZONE, epochOf, wellbeingReport,
 haulerCount, cutterCount, collectorCount, droneCount, creditProfile,
 internetCoverage, availableFunds, bankBalance, carriedCoins, modernityOf, townLedger
} from './town.js?v=d75559dbdc87';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const symbols={
 home:'M2 11 12 2l10 9v10h-7v-7H9v7H2z',
 mill:'M12 2 3 16h6v5h6v-5h6Z',
 land:'M2 14v8h8v-3H5v-5Zm20-4V2h-8v3h5v5Zm-13 4L19 4m-4 6L5 20',
 lodge:'M12 1 5 10h3l-5 7h7v5h4v-5h7l-5-7h3Z',
 mine:'M1 18 7 6h10l6 12-4 4H5Z M7 6l4 12m6-12-4 12',
 smoke:'M3 12c0-5 7-9 13-9 6 0 7 6 4 10-3 4-8 9-13 8-4-1-5-5-4-9Z',
 wall:'M3 3v7l2 2-1 9h16l-1-9 2-2V3h-4v3h-3V3h-4v3H7V3Z',
 depot:'M3 7h13l2 9H5ZM2 20h17l3-3',
 gear:'M12 2 3 5v6c0 5 4 9 9 11 5-2 9-6 9-11V5Z',
 treasury:'M2 9h20L12 2ZM4 11h4v8H4Zm6 0h4v8h-4Zm6 0h4v8h-4ZM2 21h20',
 bank:'M2 9h20L12 2ZM4 11h3v8H4Zm6.5 0h3v8h-3Zm6.5 0h3v8h-3ZM2 21h20',
 highway:'M7 3 3 21h6l1-5h4l1 5h6L17 3h-4l.5 4h-3L11 3Zm3.6 8h2.8l.4 3h-3.6Z',
 cityfarm:'M12 3a9 9 0 0 0-9 9v8h18v-8a9 9 0 0 0-9-9Zm0 3c3 2 4 5 0 9-4-4-3-7 0-9Z',
 aicenter:'M8 4h8v3h3v3h-3v4h3v3h-3v3H8v-3H5v-3h3v-4H5V7h3Zm2 5v6h4V9Z',
 spaceport:'M12 2c3 3 4 7 4 12l3 3v3l-4-1-3 3-3-3-4 1v-3l3-3c0-5 1-9 4-12Z',
 satcom:'M4 18a8 8 0 0 1 11-11l-3 3a4 4 0 0 0-5 5ZM15 9l5-5M3 21h9l-3-4H6Z',
 watch:'M3 6 12 1l9 5v2H3ZM6 10h12l2 11h-5v-6h-5v6H4Z',
 workshop:'M3 6l3-3 4 4 4-1 1-4 3 4-1 6-4 1-8 9-3-3 8-8Z',
 market:'M2 10 5 3h14l3 7-4 3-4-2-3 2-3-2-6 2ZM5 14h14v7H5Z',
 carpentry:'M3 8h18v3H3Zm2 3v9h3v-9Zm11 0v9h3v-9ZM7 4h10l2 4H5Z',
 tavern:'M4 10h13v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Zm13 2h3a2 2 0 0 1 0 4h-3ZM7 4c0 2 2 2 2 4m4-4c0 2 2 2 2 4',
 hearth:'M12 2c2 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 2 3 3 1 0-2 0-3 0-4ZM5 20h14',
 beacon:'M12 1 5 6h14ZM8 8h8l3 13H5Zm-5 2H1m20 0h2',
 voyage:'M1 16h22l-5 6H6ZM11 2v11H3ZM14 3l7 10h-7Z'
};
const alias={
 camp:'lodge',port:'voyage',herd:'smoke',mint:'bank',pass:'highway',
 warehouse:'home',provisions:'tavern',outpost:'wall',foundry:'workshop',exchange:'bank'
};
const symbolFor=id=>symbols[alias[id]||id]||symbols.home;
const iconFor=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbolFor(id)+'" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
export const compactCash=n=>n<10000?String(Math.floor(n)):n<1000000?(Math.floor(n/100)/10).toString().replace('.',',')+'к':(Math.floor(n/100000)/10).toString().replace('.',',')+'м';

const inks=new Map();
function chipPath(c,id,x,y,size){
 const key=symbolFor(id);
 if(!inks.has(key))inks.set(key,new Path2D(key));
 c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);
 c.lineJoin='round';c.lineWidth=2.6;c.strokeStyle='#163951';c.stroke(inks.get(key));
 c.fillStyle='#fffdf2';c.fill(inks.get(key));c.restore();
}
function ellipse(c,x,y,w,h,fill){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
function label(c,txt,x,y,col='#204057',font=12){
 c.save();c.font='800 '+font+'px system-ui,-apple-system,sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=col;c.fillText(txt,x,y);c.restore();
}
function plate(c,x,y,text,width,color='#21394ce3'){
 c.save();c.shadowColor='#12365345';c.shadowBlur=5;c.shadowOffsetY=2;
 c.beginPath();c.roundRect(x-width/2,y-10,width,20,7);c.fillStyle=color;c.fill();c.restore();
 label(c,text,x,y,'white',11);
}
function rhomb(c,project,loc,hx,hy,fill,progress=0,stroke='#fffdf2',dash=true){
 const pts=[[-hx,-hy],[hx,-hy],[hx,hy],[-hx,hy]].map(([u,v])=>project(loc.x+u,loc.y+v,.14));
 c.save();c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);c.closePath();
 c.fillStyle=fill;c.fill();
 if(progress>0){
  c.save();c.clip();const lo=Math.min(...pts.map(p=>p.y)),hi=Math.max(...pts.map(p=>p.y));
  c.fillStyle='#50fc48d9';c.fillRect(pts[0].x-160,hi-(hi-lo)*Math.min(1,progress),320,hi-lo+1);c.restore();
 }
 c.lineCap='round';c.lineJoin='round';if(dash)c.setLineDash([6,5]);
 c.lineWidth=4;c.strokeStyle='#422d283f';c.stroke();c.lineWidth=2.3;c.strokeStyle=stroke;c.stroke();c.restore();
}

export function townLabels(g,{c,W,H,project,unit,coinIcon,outlined,item,labels}){
 const w=world(g),player=w.player,head=project(player.x,player.y,1.54),foot=project(player.x,player.y,.05);
 const inside=(p,m=48)=>p.x>-m&&p.x<W+m&&p.y>8&&p.y<H-30;
 const avoid=(p,dx=34)=>Math.abs(p.x-head.x)<dx&&p.y>head.y-31&&p.y<foot.y+18;
 const goal=townGoal(g),plan=townProjects(w),funds=availableFunds(g);
 const target=goal.kind==='build'&&plan.find(q=>q.access===goal.target);
 const rightHudY=w.unlocked>4?302:w.unlocked>3?268:188;
 const overview=unit<24;

 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const s=w.stalls[i],a=deliveryArea(s),b=project(a.x,a.y,.13);
  if(!inside(b,122))continue;
  const inZone=atDelivery(s,player);
  const isHot=w.demand?.hotType===s.type&&w.demand.hotLeft>0;
  const isContract=w.demand?.contract?.type===s.type;
  c.save();
  if(avoid(b,64)||inZone){
   c.beginPath();c.rect(0,0,W,H);
   c.roundRect(head.x-20,head.y-12,40,Math.max(48,foot.y-head.y+17),15);
   c.clip('evenodd');
  }
  rhomb(c,project,a,.94,.73,inZone?'#80fc5740':isHot?'#ffb83344':'#ffd29133',0,inZone?'#8eff74':isHot?'#ffe17d':'#fff');
  c.restore();
  if(!inZone&&!avoid(b)&&player[s.type])item(s.type,b.x,b.y,.66);
  if((isHot||isContract)&&inside(b,20)){
   const topTag=project(s.x,s.y,2.25);
   if(!avoid(topTag,42)&&topTag.y>54){
    const txt=isContract?('Заказ '+w.demand.contract.done+'/'+w.demand.contract.target):('Спрос · '+priceOf(w,s.type));
    plate(c,topTag.x,topTag.y,txt,Math.max(76,txt.length*6.6),isContract?'#176580eb':'#b5531eeb');
   }
  }
  if(s.cash){
   const cash=cashAccess(s),z=project(cash.x,cash.y,.2);
   if(inside(z)){
    c.save();ellipse(c,z.x,z.y,unit*1.18,unit*.8,'#fccc3523');c.lineWidth=2.2;c.strokeStyle='#fff4a4';c.stroke();c.restore();
    const at=project(cash.x,cash.y,.22);
    if(!avoid(at,30)&&at.x>16&&at.x<W-16)outlined(compactCash(s.cash),at.x,at.y,overview?12:14,'#fffaaf');
   }
  }
 }

 const supplySites=['mill','smoke','mine','carpentry','provisions','foundry','cityfarm'];
 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const k=TOWN_GOODS[i],s=sourceOf(k),p=project(s.x,s.y,.18),n=w.auto.buffer[k]||0;
  if(!inside(p)||!levelOf(w,supplySites[i])||!n&&i===0)continue;
  const above=project(s.x,s.y,.64+Math.ceil(Math.min(n,48)/3)*(i===0?.19:.14));
  const active=distance(player,s)<.95;
  c.save();c.lineWidth=2;c.strokeStyle=active?'#38e173':'#f7ffff';c.setLineDash([6,3]);
  c.beginPath();c.ellipse(p.x,p.y,unit*1.28,unit*.86,0,0,2*Math.PI);c.stroke();c.restore();
  if(!avoid(above)&&above.y>44&&!(above.y<196&&above.x<136||above.y<rightHudY&&above.x>W-142)){
   if(n){plate(c,above.x,above.y-11,'    '+n,58,'#1c4d62e8');item(k,above.x-13,above.y-11,.58)}
   else if(distance(player,s)<4)plate(c,p.x,p.y,'В работе',70);
  }
 }

 const maxDist=Math.max(10.5,370/Math.max(11,unit));
 for(const q of plan){
  if(!q.active&&!q.site.work)continue;
  const d=distance(player,q.access),center=project(q.access.x,q.access.y,.16);
  if(!inside(center,22)||d>maxDist)continue;
  const selected=target===q||w.aim===q.id;
  const nearPad=atSite(player,q.access),progress=q.site.work?1-q.site.work/workSeconds:q.site.paid/q.cost;
  const muted=!overview&&(q.site.latch||q.site.tier&&!selected&&d>5.8);
  if(muted&&d>6.0)continue;
  c.save();
  if(muted)c.globalAlpha=.66;
  if(!nearPad)
   rhomb(c,project,q.access,ZONE,ZONE,q.site.work?'#45adb8bb':muted?'#33597b73':selected?'#1d6b52cc':'#32404f9e',progress,selected?'#98ffcb':'#fff');
  if(avoid(center,39)||nearPad){c.restore();continue;}
  if(q.site.work){outlined('Сборка',center.x,center.y,13);c.restore();continue}
  if(muted){
   chipPath(c,q.id,center.x,center.y-8,15);outlined(compactCash(q.remaining),center.x,center.y+8,13);c.restore();continue;
  }
  const prodIcon={smoke:'meat',mine:'gold',carpentry:'plank',provisions:'feast',foundry:'tools',cityfarm:'greens'}[q.id];
  if(prodIcon)item(prodIcon,center.x,center.y-9,.66);
  else chipPath(c,q.id,center.x,center.y-9,18);
  const str=compactCash(q.remaining),size=overview?12:(str.length>3?13:16);
  coinIcon(center.x-str.length*size*.31-3,center.y+9,.61);
  outlined(str,center.x+8,center.y+9,size,funds>=q.remaining?'#edff9f':'#fff');
  const name=q.name+(q.site.tier?' ↑'+(q.site.tier+1):'');
  const titleWidth=Math.max(58,name.length*6.8+14),titleY=center.y+Math.max(22,unit*1.19);
  if(titleY<195&&center.x<127+titleWidth*.5||titleY<rightHudY&&center.x>W-139-titleWidth*.5){c.restore();continue}
  if((d<4.2||selected||!q.site.tier||overview)&&center.x>titleWidth/2&&center.x<W-titleWidth/2&&titleY<H-100&&!avoid({x:center.x,y:titleY},titleWidth*.6)&&!labels.some(a=>Math.abs(a.x+28-center.x)<titleWidth*.5+27&&Math.abs(a.y+28-titleY)<42)){
   plate(c,center.x,titleY,name,titleWidth,selected?'#146347ee':'#23394de0');
   labels.push({x:center.x-titleWidth*.5,y:titleY-14,w:titleWidth,h:28});
  }
  c.restore();
 }

 // Show live floating money badges above couriers carrying cash to Northern Bank!
 const couriers=[w.auto.collector,w.auto.collector2,w.auto.collector3,w.auto.collector4];
 const cTotal=collectorCount(w);
 for(let i=0;i<cTotal;i++){
  const co=couriers[i];
  if(!co||!co.load)continue;
  const cp=project(co.x,co.y,1.72);
  if(!inside(cp,24)||(cp.y<196&&cp.x<136)||(cp.y<rightHudY&&cp.x>W-142))continue;
  const txt='   +'+compactCash(co.load);
  const pw=Math.max(52,txt.length*7+10);
  plate(c,cp.x,cp.y,txt,pw,'#156f46eb');
  coinIcon(cp.x-pw*.5+13,cp.y,.52);
 }

 // Spaceport live launch / ready status badge in world view:
 if(levelOf(w,'spaceport')>0&&w.space){
  const sp=w.space,spPos=project(25.5,-48.5,2.75);
  if(inside(spPos,40)&&!(spPos.y<rightHudY&&spPos.x>W-145)){
   const txt=sp.phase==='launch'?'🚀 Вывод спутника!':sp.phase==='landing'?'🛬 Посадка ступени!':sp.prep>=100?'🚀 Готова к пуску':'Сборка ракеты '+Math.floor(sp.prep)+'%';
   plate(c,spPos.x,spPos.y,txt,Math.max(106,txt.length*6.8),sp.phase!=='idle'?'#b5491eeb':sp.prep>=100?'#156f4deb':'#1c4866e6');
  }
 }

 if(landOf(w)){
  const fronts=['north',...(landOf(w)>=5?['east']:[])];
  for(const fr of fronts){
   const gPos=gateOf(w,fr),active=w.raid?.front===fr||fr==='north'&&!w.enemies.length;
   if(!active&&!w.enemies.some(e=>e.front===fr))continue;
   const hp=project(gPos.x+(fr==='east'?.4:0),gPos.y+(fr==='east'?0:-.62),2.18),damage=w.gate/townGateMax(w);
   if(inside(hp)){
    c.save();c.beginPath();c.roundRect(hp.x-42,hp.y-6,84,12,6);c.fillStyle='#273753';c.fill();
    if(damage>.01){c.beginPath();c.roundRect(hp.x-40,hp.y-4,80*damage,8,4);c.fillStyle=damage<.35?'#ff6247':'#70ef53';c.fill()}
    c.restore();
    const pack=w.enemies.filter(e=>(e.front||'north')===fr);
    if(pack.length){
     const hasAlpha=pack.some(e=>e.kind==='alpha');
     plate(c,hp.x,hp.y-21,(hasAlpha?'Вожак и стая · ':'Стая · ')+pack.length,hasAlpha?108:68,'#a53825');
    }
   }
  }
 }
}

export function goalArrow(g){
 const w=world(g),goal=townGoal(g);
 const wp=waypoint(w,w.player,goal.target);
 const dir=distance(w.player,wp);
 return {...goal,target:dir<.32?goal.target:wp};
}

function drawMap(canvas,w,small=false,goal=null){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const b=townBounds(w),span=b.right-b.left+b.bottom-b.top+1,d=Math.min((W-20)/(span*.58),(H-18)/(span*.43));
 const xy=(x,y)=>[W/2+(x-y-b.left*.5-b.right*.5+b.top*.5+b.bottom*.5)*d*.58,H/2+(x+y-(b.left+b.right+b.top+b.bottom)*.5)*d*.43];
 c.clearRect(0,0,W,H);
 const [,side,depth]=region(w),mod=modernityOf(w),roadLvl=levelOf(w,'highway');
 function parcel(left,right,top,bot,color){
  c.beginPath();for(const q of [[left,top],[right,top],[right,bot],[left,bot]])c.lineTo(...xy(...q));
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#ffffff';c.lineWidth=small?1.4:2;c.stroke();
 }
 parcel(b.left,-side,-depth,2.45,'#9fcfe2');
 parcel(-side,side,-depth,2.45,mod>=2?'#d6e5f2':'#ffdbac');
 if(landOf(w)>=9)parcel(32.5,side,-38.5,-30.8,'#79b8de');
 c.lineWidth=small?2:3.2;c.lineCap='round';
 c.strokeStyle=roadLvl>=4?'#3d556e':roadLvl>=1?'#708ea4':'#80a8b7';
 const routes=[[0,.3,-side-7,.3],[0,.3,side,.3],[0,.3,0,-depth]];
 if(landOf(w)>=5)routes.push([0,-17.6,side,-17.6]);
 if(landOf(w)>=13)routes.push([0,-48.5,25.5,-48.5]);
 if(landOf(w)>=14)routes.push([0,-48.5,-21.5,-48.5]);
 for(const [x0,y0,x1,y1] of routes){
  c.beginPath();c.moveTo(...xy(x0,y0));c.lineTo(...xy(x1,y1));c.stroke();
 }
 for(const tree of w.trees)if(!tree.regrow&&!tree.retired){const a=xy(tree.x,tree.y);ellipse(c,...a,small?1.4:2.3,small?1.8:2.9,'#3381a9')}
 for(const q of townProjects(w)){
  if(!q.site.tier&&!q.active)continue;
  const [x,y]=xy(q.x,q.y),r=small?2.4:7.5;
  const fill=w.aim===q.id?'#ffd32b':q.site.tier?(['bank','aicenter','spaceport','satcom','cityfarm'].includes(q.id)?'#1a7f9c':'#2e786c'):'#c28742';
  ellipse(c,x,y,r,r,fill);
  if(!small)chipPath(c,q.id,x,y,12);
 }
 for(let i=0;i<TOWN_GOODS.length;i++)if(stallOpen(w,i)){
  const s=w.stalls[i],[x,y]=xy(s.x,1.7);
  ellipse(c,x,y,small?2.4:5.5,small?2.4:5.5,w.demand?.hotType===s.type?'#ff9824':'#2bb278');
 }
 if(landOf(w)){
  ellipse(c,...xy(0,-depth+1),small?3:6,small?3:6,w.enemies.some(e=>(e.front||'north')==='north')?'#ed5042':'#872f33');
  if(landOf(w)>=5)ellipse(c,...xy(side-.9,-17.6),small?3:6,small?3:6,w.enemies.some(e=>e.front==='east')?'#ed5042':'#872f33');
 }
 if(goal?.target){
  const steps=small?[goal.target]:route(w,w.player,goal.target);
  c.save();c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(...xy(w.player.x,w.player.y));
  for(const q of steps)c.lineTo(...xy(q.x,q.y));
  c.lineWidth=small?2:5.5;c.strokeStyle='#18526c88';c.stroke();
  c.lineWidth=small?1.5:3.2;c.setLineDash(small?[2,3]:[6,7]);c.strokeStyle='white';c.stroke();c.restore();
  const [tx,ty]=xy(goal.target.x,goal.target.y);
  ellipse(c,tx,ty,small?4.8:11,small?4.8:11,'#135536');
  ellipse(c,tx,ty,small?3.3:8,small?3.3:8,'#70ff67');
 }
 if(w.enemies.length)for(const e of w.enemies){
  const [ax,ay]=xy(clamp(e.x,b.left,side+2),clamp(e.y,-depth-2,b.bottom));
  ellipse(c,ax,ay,small?2.5:4.2,small?2.5:4.2,e.kind==='alpha'?'#ffb82e':'#ed4b2b');
 }
 const [x,y]=xy(w.player.x,w.player.y);
 ellipse(c,x,y,small?5.8:9.5,small?5.8:9.5,'#fff');
 ellipse(c,x,y,small?3.8:6.8,small?3.8:6.8,'#00bfee');c.strokeStyle='#086aa0';c.lineWidth=2;c.stroke();
}

export function updateTownHud(g,ok,oldSave,zoom=1){
 const w=world(g),ch=landOf(w),d=threat(w),goal=townGoal(g),wb=wellbeingReport(g),funds=availableFunds(g);
 drawMap($('radar'),w,true,goal);
 $('district').textContent='Район '+(ch+1)+'/'+REGIONS.length;
 const zBtn=$('zoom-reset');
 if(zBtn)zBtn.textContent=zoom<.75?'Герой':'Обзор';
 const pulse=$('city-pulse');
 if(pulse){
  const parts=[wb.population+' жит.'];
  if(levelOf(w,'bank')>0){
   const inTransit=carriedCoins(w);
   parts.push('Банк '+compactCash(bankBalance(w))+(inTransit?' (+'+compactCash(inTransit)+')':'')+' · '+wb.credit.grade);
  }
  else if(wb.pct!==100||levelOf(w,'tavern')||levelOf(w,'hearth'))parts.push('КПД '+wb.pct+'%');
  if(levelOf(w,'spaceport')>0&&w.space){
   if(w.space.phase==='launch')parts.push('🚀 Взлёт');
   else if(w.space.phase==='landing')parts.push('🛬 Посадка');
   else if(w.space.satellites>0)parts.push('🛰 '+wb.internet+'%');
  }else if(w.weather?.active)parts.push('Буран');
  else if(w.demand?.contract)parts.push((w.demand.contract.kind==='ship'?'Судно ':'Заказ ')+w.demand.contract.done+'/'+w.demand.contract.target);
  else if(w.demand?.hotType&&w.demand.hotLeft>0)parts.push('Спрос: '+GOOD_LABELS[w.demand.hotType]);
  pulse.textContent=parts.join(' · ');
  pulse.hidden=!w.firstLog&&!levelOf(w,'home');
 }
 const state=$('raid');state.hidden=!d&&!w.weather?.active;
 if(d){
  const east=w.raid?.front==='east'&&ch>=5;
  state.style.background='#be4027';
  state.textContent=d==='repair'?'Ремонт · '+Math.ceil(w.raid.repair)+' с':
   d==='wave'?(east?'Восток · ':'Ворота · ')+Math.ceil(w.gate/townGateMax(w)*100)+'%':
   (east?'Восток через ':'Стая через ')+Math.ceil(w.raid.clock)+' с';
 }else if(w.weather?.active){
  state.style.background='#24638c';
  state.textContent='Буран · '+Math.ceil(w.weather.left)+' с'+(levelOf(w,'hearth')||wb.internet>=50?' (щит)':'');
 }
 let title=goal.text,note='';
 const site=townProjects(w).find(q=>(q.active||q.site.tier||q.site.work)&&distance(q.access,w.player)<1.14);
 const targeted=recommend(g,w);
 if(site){
  const t=site.site;
  title=site.name+(t.work?' · стройка':t.tier?' · ур. '+t.tier:'');
  const before=site.needs.map(([id,n])=>id==='land'?'район «'+REGIONS[n][0]+'»':projectById(w,id).name+' ур. '+n);
  note=t.work?'Собираем постройку':site.maxed?'Максимальный уровень':
    !site.active?'Для улучшения открой '+before.join(' · '):
    t.latch?'Готово · выйди с площадки или вложи из Банка':
    (t.tier?'Ур. '+(t.tier+1)+' · ':'')+t.paid+' / '+site.cost+' · '+site.benefit;
  if(site.active&&!t.work&&!t.latch&&!funds&&t.paid<site.cost)title+=' · нужно ещё '+compactCash(site.remaining);
 }else if(attackNearby(w)){
  note='Прочность '+Math.ceil(w.gate)+' / '+townGateMax(w);
 }else if(townBag(w.player)){
  note='В рюкзаке '+townBag(w.player)+' / '+townCapacity(w);
 }else if(zoom<.72&&levelOf(w,'bank')>0){
  note='Режим стратега · нажми на любую площадку для вклада из Банка ('+compactCash(funds)+')';
 }else if(w.demand?.contract){
  const c0=w.demand.contract;
  note=c0.title+': '+GOOD_LABELS[c0.type]+' '+c0.done+'/'+c0.target+' · премия +'+c0.reward;
 }else if(targeted){
  const ep=epochOf(w);
  note='Цель · '+targeted.name+' ('+compactCash(targeted.remaining)+') · '+ep.title.split(' · ')[1];
 }
 if(g.introPending){
  title='Проведи, чтобы двигаться';note=oldSave?'Прежняя лавка сохранена в паузе':'Подойди к ёлке со стрелкой';
 }
 if(!g.introPending&&w.aim&&!site&&goal.kind==='build')note=funds?(levelOf(w,'bank')?'Иди к площадке или нажми на неё для вклада из Банка':'Начни взнос прямо на площадке'):'Для первого взноса нужна выручка';
 if(!ok)note='Память недоступна. Скачай город через паузу';
 $('hint').textContent=title;$('subhint').textContent=note;
 $('subhint').hidden=!note;document.body.classList.toggle('intro',!!g.introPending);
}
function attackNearby(w){
 return w.enemies.length&&(distance(w.player,guardPoint(w,'north'))<4||landOf(w)>=5&&distance(w.player,guardPoint(w,'east'))<4);
}

export function setupCampaign(townMode,hasOld,switchTo,zoomActions=null){
 const sheet=document.querySelector('.sheet'),details=sheet.querySelector('details');
 document.body.classList.toggle('town',townMode);
 const slot=document.createElement('button');
 slot.id='change-campaign';slot.textContent=townMode?'Открыть прежнюю лавку':'Вернуться в свой город';
 slot.onclick=()=>switchTo(townMode?'classic':'town');
 if(!townMode){
  sheet.querySelector('h1').textContent='Прежняя лавка';
  sheet.querySelector('h1').after(slot);
  sheet.querySelector('h1 ~ p').textContent='Здесь сохранены прежние районы и их общий кошелёк. Город развивается отдельно.';
  return;
 }
 for(const el of Array.from(sheet.children))if(!el.matches('#close,details,small.quiet'))el.hidden=true;
 $('hud').insertAdjacentHTML('beforeend',
  '<div id="zoom-bar" role="group" aria-label="Масштаб стратега">'+
   '<button id="zoom-out" type="button" aria-label="Отдалить камеру">−</button>'+
   '<button id="zoom-reset" type="button" aria-label="Обзор мегаполиса">Обзор</button>'+
   '<button id="zoom-in" type="button" aria-label="Приблизить камеру">+</button>'+
  '</div>'+
  '<button id="city-map" aria-label="Штаб стратега, Банк и карта города"><canvas id="radar" width="184" height="106"></canvas><span id="district"></span></button>'+
  '<div id="city-pulse" hidden></div><span id="raid" hidden></span>'
 );
 document.querySelector('.bottom').insertAdjacentHTML('beforeend','<small id="subhint"></small>');
 $('city-map').onclick=()=>$('menu').click();
 if(zoomActions){
  $('zoom-out').onclick=()=>zoomActions.step(-.18);
  $('zoom-in').onclick=()=>zoomActions.step(.18);
  $('zoom-reset').onclick=()=>zoomActions.toggle();
 }
 const overview=document.createElement('section');overview.id='city-panel';details.before(overview);
 overview.innerHTML=
  '<small id="region-number"></small><h1 id="region-name"></h1>'+
  '<div id="epoch-card"></div>'+
  '<canvas id="town-map" width="740" height="340" aria-label="Карта мегаполиса. Голубой кружок отмечает героя"></canvas>'+
  '<div id="town-summary"></div>'+
  '<div id="bank-card"></div>'+
  '<div id="tech-card"></div>'+
  '<div id="wellbeing-card"></div>'+
  '<div id="demand-card"></div>'+
  '<div id="town-economy"></div>'+
  '<div id="next-region"></div>'+
  '<div id="routes"></div>';
 if(hasOld){$('region-name').after(slot);slot.insertAdjacentHTML('afterend','<p class="slot-note">У лавки и города разные кошельки и сохранения.</p>')}
 details.querySelector('p').textContent='Веди пальцем по экрану для движения героя или отдаляй камеру кнопками «− / Обзор / +» (колесом мыши / щипком) в режиме Стратега. Северный Банк и до 4 курьеров + ИИ-дроны собирают всю выручку без потерь, выдают кредиты жителям с рейтингом BB..AAA (зависит от питания, жилья, кадров и шоссе/спутников) и позволяют инвестировать в стройки дистанционно. Строй зелёные Эко Сити-Фермы, умные магистрали, Центр ИИ и Космодром SpaceX с выводом спутников интернета и посадкой первой ступени!';
 sheet.querySelector('small.quiet').textContent='Версия 6.0.1 · Без рекламы и покупок. Город сохраняется локально с проверкой нулевых потерь капитала.';
}

export function showTownMap(g,go,actions={}){
 const w=world(g),level=landOf(w),all=townProjects(w),active=all.filter(q=>q.active&&!q.site.work),next=projectById(w,'land'),focus=recommend(g,w);
 const ep=epochOf(w),wb=wellbeingReport(g),cp=creditProfile(w),ledger=townLedger(g),funds=availableFunds(g);
 const modNames=['Зимовье','Каменный посад','Эко-Сити','ИИ-Космоград'];
 $('region-number').textContent='РАЙОН '+(level+1)+' ИЗ '+REGIONS.length+' · '+wb.population+' ЖИТЕЛЕЙ · '+modNames[modernityOf(w)].toUpperCase();
 $('region-name').textContent=region(w)[0];
 const money=n=>new Intl.NumberFormat('ru').format(Math.floor(n));

 $('epoch-card').innerHTML=`<div class="ep-head"><b>${ep.title}</b><span>${ep.progress}% мегаполиса</span></div><p>${ep.goal}</p><div class="ep-bar"><i style="width:${Math.max(4,ep.progress)}%"></i></div>`;

 const summary=$('town-summary');summary.replaceChildren();
 const bankBal=bankBalance(w);
 for(const [key,value] of [
  ['Всего доступно',funds],
  ['Счёт в Банке',bankBal],
  ['В кассах и несут',ledger.tills+ledger.carried],
  ['Вложено в город',ledger.builtSpent]
 ]){
  const d=document.createElement('div'),b=document.createElement('b');b.textContent=money(value);d.append(b,key);summary.append(d);
 }

 // Northern Bank & 4-Pillar Credit Rating Card:
 const bc=$('bank-card');bc.replaceChildren();
 const bankLvl=levelOf(w,'bank');
 if(!bankLvl){
  bc.innerHTML='<b>🏛 Северный Банк (откроется с 3-го района)</b><span>Замкнёт экономику без потолка казны: курьеры непрерывно свозят выручку из маркетов в сейф, Банк выдаёт кредиты жителям под %, а ты инвестируешь в любые районы одним нажатием.</span>';
 }else{
  const gradeCls=cp.score>=80?'grade-aaa':cp.score>=68?'grade-a':'grade-bb';
  const head=document.createElement('div');head.className='bank-head';
  head.innerHTML=`<b>🏛 Северный Банк · ур. ${bankLvl}</b><span class="grade-badge ${gradeCls}">Рейтинг ${cp.grade} · ${cp.score}/99</span>`;
  const statsLine=document.createElement('span');
  statsLine.textContent=`Счёт в Банке: ${money(bankBal)} (резерв ${money(w.bank.vault)} · работает в кредитах ${money(w.bank.loaned)}${w.bank.overdue?', отсрочка '+money(w.bank.overdue):''}) · На руках: ${money(g.money)}${ledger.carried?' · Курьеры несут: +'+money(ledger.carried):''}`;
  const yieldLine=document.createElement('span');
  yieldLine.textContent=`Возврат выплат: ${Math.round(cp.repayRate*100)}% · Ставка дохода: +${(cp.yieldRate*100).toFixed(1).replace('.',',')}% · Заработано %: +${money(w.bank.interestEarned)} · Курьеров: ${collectorCount(w)}/4`;
  const factors=document.createElement('div');factors.className='factor-grid';
  for(const [lbl,pct] of [
   ['🥗 Питание и фермы',cp.nutrition],
   ['🏠 Жильё и тепло',cp.housing],
   ['🧠 Кадры и ИИ',cp.workforce],
   ['🛣 Шоссе и спутники',cp.infra]
  ]){
   const item=document.createElement('div');item.className='factor-item';
   item.innerHTML=`<div class="f-top"><i>${lbl}</i><b>${pct}%</b></div><div class="f-bar"><span style="width:${Math.max(5,pct)}%"></span></div>`;
   factors.append(item);
  }
  const polRow=document.createElement('div');polRow.className='pill-row';
  for(const [key,txt] of [['safe','Надёжная · 28%'],['balanced','Баланс · 52%'],['growth','Рост · 72%']]){
   const btn=document.createElement('button');btn.type='button';
   btn.className='pill-btn'+(w.bank.policy===key?' active':'');
   btn.textContent=txt;
   btn.onclick=()=>{if(actions.setPolicy){actions.setPolicy(key);showTownMap(g,go,actions)}};
   polRow.append(btn);
  }
  bc.append(head,statsLine,yieldLine,factors,polRow);
 }

 // AI Center, Self-Scaling & SpaceX Spaceport Card:
 const tc=$('tech-card');tc.replaceChildren();
 const aiLvl=levelOf(w,'aicenter'),spLvl=levelOf(w,'spaceport'),net=internetCoverage(w);
 const branches=w.autoscale?.branches||0;
 const scaleLine=document.createElement('div');scaleLine.className='tech-block';
 scaleLine.innerHTML=`<b>⚡ Самомасштабирование и ИИ</b><span>Авто-филиалов города: ${branches} (дивиденды в Банк: +${money(w.autoscale?.dividends||0)})${aiLvl?` · Центр ИИ ур. ${aiLvl}: ${droneCount(w)} дронов (рейсов ${w.ai.droneTrips}, авто-строек ${w.ai.autoBuilds})`:' · Центр ИИ (с 11-го района) запустит дронов и авто-стройку кварталов'}</span>`;
 tc.append(scaleLine);
 if(aiLvl>0){
  const aiRow=document.createElement('div');aiRow.className='pill-row';
  const aiBtn=document.createElement('button');aiBtn.type='button';
  aiBtn.className='pill-btn'+(w.ai.autoInvest?' active':'');
  aiBtn.textContent='🤖 ИИ-автоинвест из Банка: '+(w.ai.autoInvest?'ВКЛ':'ВЫКЛ');
  aiBtn.onclick=()=>{if(actions.toggleAI){actions.toggleAI();showTownMap(g,go,actions)}};
  aiRow.append(aiBtn);tc.append(aiRow);
 }
 const spBlock=document.createElement('div');spBlock.className='tech-block space-block';
 if(!spLvl){
  spBlock.innerHTML='<b>🚀 Космодром SpaceX и Спутники (с 14-го района)</b><span>Многоразовые ракеты выводят спутники интернета на орбиту и сажают первую ступень обратно на площадку (X), переводя торговлю на мгновенный безнал в Банк.</span>';
  tc.append(spBlock);
 }else{
  const sp=w.space;
  const phaseTxt=sp.phase==='launch'?'🔥 Идёт вертикальный пуск ракеты на орбиту!':sp.phase==='landing'?'🛬 Первая ступень садится на площадку (X)!':`Подготовка ракеты на стартовом столе: ${Math.floor(sp.prep)}%`;
  spBlock.innerHTML=`<b>🚀 Космодром SpaceX · ур. ${spLvl} · 🛰 Интернет ${net}%</b><span>Пусков: ${sp.rockets} · Спутников на орбите: ${sp.satellites} · Космо-контракты в Банк: +${money(sp.payouts)}</span><span class="space-status">${phaseTxt}</span>`;
  const spRow=document.createElement('div');spRow.className='pill-row';
  const launchBtn=document.createElement('button');launchBtn.type='button';
  const ready=sp.phase==='idle'&&sp.prep>=100;
  launchBtn.className='pill-btn launch-btn'+(ready?' ready':'');
  launchBtn.disabled=!ready;
  launchBtn.textContent=ready?'🚀 Запустить ракету SpaceX':(sp.phase!=='idle'?'🚀 Ракета в полёте':'Готовность '+Math.floor(sp.prep)+'%');
  launchBtn.onclick=()=>{if(ready&&actions.launchRocket)actions.launchRocket()};
  const autoSpBtn=document.createElement('button');autoSpBtn.type='button';
  autoSpBtn.className='pill-btn'+(sp.autoLaunch?' active':'');
  autoSpBtn.textContent='Автопуск: '+(sp.autoLaunch?'ВКЛ':'ВЫКЛ');
  autoSpBtn.onclick=()=>{if(actions.toggleAutoLaunch){actions.toggleAutoLaunch();showTownMap(g,go,actions)}};
  spRow.append(launchBtn,autoSpBtn);
  spBlock.append(spRow);tc.append(spBlock);
 }

 const crews=cutterCount(w)+' лесор. · '+haulerCount(w)+' трансп. · '+collectorCount(w)+' курьер.'+(droneCount(w)?' · '+droneCount(w)+' дрон.':'');
 $('wellbeing-card').innerHTML=`<b>Люди и условия труда · КПД ${wb.pct}% (${wb.mood})</b><span>Тепло ${wb.warmth}% · Сытость ${wb.morale}% · Штат: ${crews} · Замкнутый оборот без потерь монет</span>`;

 const dc=$('demand-card');
 const demandLines=[];
 const openPrices=TOWN_GOODS.filter((_,i)=>stallOpen(w,i)).map(k=>`${GOOD_LABELS[k]}: ${priceOf(w,k)}`).join(' · ');
 demandLines.push('<b>Маркеты ('+w.unlocked+' из '+TOWN_GOODS.length+')'+(net>=35?' · Онлайн-эквайринг в Банк '+Math.min(75,Math.round(net*.75))+'%':'')+'</b><span>Цены: '+openPrices+'</span>');
 if(w.demand?.hotType&&w.demand.hotLeft>0){
  demandLines.push('<span class="hot-line">Ажиотаж: '+w.demand.hotReason+' · осталось '+Math.ceil(w.demand.hotLeft)+' с</span>');
 }
 if(w.demand?.contract){
  const c0=w.demand.contract;
  demandLines.push('<span class="contract-line">'+c0.title+': '+GOOD_LABELS[c0.type]+' '+c0.done+' / '+c0.target+' · премия +'+money(c0.reward)+' ('+Math.ceil(c0.left)+' с)</span>');
 }
 if(w.expedition?.active){
  demandLines.push('<span class="contract-line">Арктическая миссия в пути: возврат через '+Math.ceil(w.expedition.left)+' с (+'+money(w.expedition.bounty)+' в Банк)</span>');
 }
 dc.innerHTML=demandLines.join('');

 $('town-economy').textContent=landOf(w)?
  'Оборона периметра '+Math.ceil(w.gate)+' / '+townGateMax(w)+' · '+(threat(w)==='wave'?'Идёт набег ('+(w.raid.front==='east'?'восток':'север')+')':w.raid.repair?'Ремонт ворот':'До набега '+Math.ceil(w.raid.clock)+' с')+(w.weather?.active?' · Идёт морозный буран':''):
  !levelOf(w,'home')?'Для первого дома нужны 6 монет. Продай три бревна и забери деньги у кассы.':
  !levelOf(w,'mill')?'Собери 12 монет на лесопилку. Выручка за древесину вырастет.':
  'За мостом на западе лес восстанавливается. Расширение откроет ворота, бригады, Банк и новые товары.';

 const previews=[
  'Лесорубы, транспорт, коптильня и защита северных ворот',
  'Северный Банк, золотой прииск, склад, кузня и Гостиный двор',
  'Инкассация, дорожная сеть, башня и 4-й маркет (мебель)',
  'Гастро-квартал, энерго-теплосеть и рост кредитного рейтинга',
  'Олений агропарк, Восточный редут и 5-й маркет (провиант)',
  'Зелёные био-купола Эко Сити-Ферм и 7-й маркет (эко-зелень)!',
  'Финансовый двор и 6-й маркет (точные приборы и техника)',
  'Скоростной туннель и умные асфальтовые магистрали',
  'Фондовая биржа и Морской терминал для океанских судов',
  'Центр ИИ: грузовые дроны, нейро-скоринг и авто-масштабирование!',
  'Расширение портового кластера и второй эшелон ИИ-дронов',
  'Энерго-маяк мегаполиса и рост стоимости всех 7 товаров',
  'Космодром SpaceX: сборка и пуски ракет с посадкой ступени!',
  'Спутниковый центр: глобальный интернет, безнал в Банк и рейтинг AAA',
  'Северный Космоград и дальние Арктические миссии'
 ];
 $('next-region').textContent=next.maxed?'Все 16 районов Северного Космограда открыты! Масштабируй кварталы, запускай ракеты SpaceX и выводи спутники.':
  'Дальше · '+REGIONS[level+1][0]+(next.needs.length?'\nНужно · '+next.needs.map(([id,n])=>projectById(w,id).name+' ур. '+n).join(' · '):'\nВложи ещё '+money(next.remaining)+' в границу города');
 if(!next.maxed){
  const note=document.createElement('span');note.textContent=previews[level]||'Новые кварталы Космограда';$('next-region').append(note);
 }

 const routes=$('routes');routes.replaceChildren();
 const title=document.createElement('h2');title.textContent='Инвестиции и развитие';routes.append(title);
 const caption=document.createElement('p');
 caption.textContent=bankLvl>0?'Вкладывай средства из Банка одним нажатием или выбери площадку как маршрут для героя.':'Выбери цель для стрелки или вложи накопленные монеты.';
 routes.append(caption);
 const chosen=active.find(p=>p.id===w.aim);
 if(chosen){
  const clear=document.createElement('button');clear.type='button';clear.className='reset-aim';clear.textContent='Снять цель · '+chosen.name;clear.onclick=()=>go('');routes.append(clear);
 }
 const priority=q=>q.id===w.aim?-4:q===focus?-3:q.site.paid?-2:q.remaining<=funds?-1:q.site.tier?1:0;
 for(const q of active.sort((a,b)=>priority(a)-priority(b)||a.remaining-b.remaining)){
  const row=document.createElement('div');
  row.className='route'+(q.remaining<=funds?' affordable':'')+(q===focus?' preferred':'');
  row.dataset.target=q.id;
  const main=document.createElement('button');main.type='button';main.className='route-main';
  main.innerHTML=iconFor(q.id);
  const detail=document.createElement('span'),heading=document.createElement('b');
  heading.textContent=q.name+(q.site.tier?' · ур. '+(q.site.tier+1):'');
  detail.append(heading,q.site.paid>0?`Внесено ${money(q.site.paid)} из ${money(q.cost)} · ${q.benefit}`:q.benefit);
  main.append(detail);
  main.onclick=()=>go(q.id);

  const side=document.createElement('div');side.className='route-actions';
  const cost=document.createElement('b');cost.textContent=money(q.remaining);cost.className='price';
  side.append(cost);
  if(funds>0&&actions.invest&&(bankLvl>0||funds>=q.remaining)){
   const inv=document.createElement('button');inv.type='button';
   inv.className='invest-btn'+(funds>=q.remaining?' full':'');
   inv.textContent=funds>=q.remaining?'Построить':'Вложить';
   inv.onclick=e=>{
    e.stopPropagation();
    actions.invest(q.id);
    showTownMap(g,go,actions);
   };
   side.append(inv);
  }
  row.append(main,side);
  routes.append(row);
 }
 if(!bankLvl&&w.auto.staff.collector&&g.money>=reserveOf(w)){
  $('town-economy').textContent+=' · Казна полна до резерва — построй Северный Банк, чтобы снять потолок навсегда.';
 }
 drawMap($('town-map'),w,false,townGoal(g));
}

// Low-draw 2D fallback supporting all 16 regions, 34 buildings, 7 markets, SpaceX rocket & multi-crews.
export function drawTown2D(g,kit){
 const {c,W,H,t,unit,project,poly,box,entities,tree,stall,cashCounter,person,shadow,wolf,item,line,rock}=kit;
 const w=world(g),[,side,dep]=region(w),a=w.auto,p=w.player,roadLvl=levelOf(w,'highway');
 const rect=(x,y,r,h,col)=>poly([[x-r,y-h],[x+r,y-h],[x+r,y+h],[x-r,y+h]],col);
 const isVisible=(x,y,pad=130)=>{const q=project(x,y);return q.x>=-pad&&q.x<=W+pad&&q.y>=-pad&&q.y<=H+pad};
 const at=(x,y,draw)=>{if(isVisible(x,y))entities.push({depth:x+y,draw})};
 c.fillStyle=w.weather?.active?'#d5e6f7':'#e4f1ff';c.fillRect(0,0,W,H);
 rect(0,1.14,side,1.72,roadLvl>=4?'#b7c9db':'#efad81');
 rect(-side,-dep*.5,.97,dep*.5+3,'#b7d9f5');
 if(landOf(w)>=9)rect(36,-34.5,4.2,3.8,'#8bc4e6');
 rect(-side,.28,2.3,1,roadLvl>=3?'#556b82':'#ba8560');
 for(let i=-6;i<=6;i++)box(-side+i*.31,.3,.28,1.96,.08,roadLvl>=3?'#698097':'#dca571','#4d6073','#3c4c5c');

 const roadCol=roadLvl>=4?'#44596e':roadLvl>=1?'#9eb2c4':'#e6caad';
 for(const q of townProjects(w)){
  const n=q.site.tier,run=q.site.work;
  if(!n&&!run&&!q.active)continue;
  rect(q.x,(q.y+1.3)/2,.88,(-q.y+1.3)/2,roadCol);
  if(!n&&!run){rect(q.x,q.y,1.15,.96,'#d2dfeb');continue}
  const h=(run&&!n?1-run/workSeconds:1)*(.95+Math.min(n,8)*.07);
  at(q.x,q.y,()=>{
   const x=q.x,y=q.y;shadow(x,y,1.4);
   box(x,y,2.35,1.94,.19,'#d4e0ec','#7e92a6','#98acc0');
   if(q.id==='mine'||q.id==='pass'){
    rock(x-.25,y-.18,true);rock(x+.52,y-.1,true);
    box(x,y+.6,1.3,.4,h,'#de9d60','#8e6545','#845038',.18);
    return;
   }
   if(q.id==='spaceport'){
    box(x-.85,y-.45,.42,.42,h*1.65,'#7f94a8','#475b6e','#5b7287',.18);
    const sp=w.space,ry=sp?.phase==='launch'?.3+sp.timer*sp.timer*.8:sp?.phase==='landing'?.25+Math.pow(1-Math.min(1,sp.timer/4.15),1.8)*12:.25;
    const rx=sp?.phase==='landing'?x+.65:x-.3;
    box(rx,y,0.38,0.38,1.5,'#f5faff','#cfdce8','#e2edf7',ry);
    return;
   }
   const roof=['smoke','wall','gear','tavern','provisions','outpost'].includes(q.id)?'#b7412d':
    ['cityfarm'].includes(q.id)?'#28a85c':
    ['aicenter','satcom','highway'].includes(q.id)?'#1d6d96':
    ['bank','mill','lodge','carpentry','treasury'].includes(q.id)?'#2f827c':
    ['exchange','foundry'].includes(q.id)?'#694b78':'#426aa0';
   const modern=n>=7||['bank','cityfarm','aicenter','satcom','highway'].includes(q.id);
   const roofEdge=h+.24,peak=h+1.04;
   box(x,y,2,1.65,h,modern?'#eaf2f9':'#c4824d',modern?'#9fb3c7':'#98613b',modern?'#bdd0e2':'#c5864f',.18);
   box(x-.27,y+.839,.55,.035,.85*h,'#5f7066','#305069','#634536',.18);
   for(const [dx,dy] of [[1,.3],[1,-.42],[.58,.836]])box(x+dx,y+dy,dx===1?.04:.34,dx===1?.38:.04,.35,modern?'#67ebff':'#fcda73','#ffc74c','#fff5a0',h*.6);
   for(const j of [-1,1]){
    poly([[x-1.24,y+j,roofEdge],[x+1.24,y+j,roofEdge],[x+1.24,y,peak],[x-1.24,y,peak]],roof,'#455061',1);
    poly([[x-1.22,y+j*.75,roofEdge+.25],[x+1.22,y+j*.75,roofEdge+.25],[x+1.22,y,peak+.05],[x-1.22,y,peak+.05]],j===1?'#c5def2':'#f8ffff');
   }
  });
 }
 for(let i=-dep;i<-1.93;i+=.58)if(isVisible(-side,i))box(-side,i,.31,.52,.82,'#fff','#8d5534','#be8153');
 if(landOf(w)){
  const gN=gateOf(w,'north');
  for(let i=-side;i<side;i+=.55)if(isVisible(i,gN.y)&&Math.abs(i)>1.6)box(i,gN.y,.53,.32,.76+.06*levelOf(w,'wall'),'#fff','#82432f','#bc7953');
  at(0,gN.y,()=>box(0,gN.y,3.1,.4,1.17,'#ffa648','#9d2a1b','#cb3424'));
  if(landOf(w)>=5){
   const gE=gateOf(w,'east');
   at(gE.x,gE.y,()=>box(gE.x+.6,gE.y,.4,2.8,1.2,'#ffa648','#9d2a1b','#cb3424'));
  }
 }
 for(const o of w.trees)if(!o.retired)at(o.x,o.y,()=>{c.save();c.globalAlpha=distance(o,p)<1.7?.38:1;tree(o);c.restore()});
 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const s=w.stalls[i],spot=sourceOf(s.type),n=Math.min(a.buffer[s.type]||0,28);
  rect(s.x,s.y+7,.91,6.5,'#c2d8ef');
  at(s.x,s.y,()=>stall(s,i));at(s.x+1.84,s.y-.28,()=>cashCounter(s));
  if(n)at(spot.x,spot.y,()=>{for(let j=0;j<n;j++){
   const pos=project(spot.x+(j%3-1)*.44,spot.y,.4+Math.floor(j/3)*.2);
   item(s.type,pos.x,pos.y,.75);
  }});
 }
 for(const e of w.enemies)at(e.x,e.y,()=>wolf(e));
 const workersList=[
  [cutterCount(w)>=1,a.cutter,'#c95835'],
  [cutterCount(w)>=2,a.cutter2,'#c95835'],
  [haulerCount(w)>=1,a.hauler,'#d18832'],
  [haulerCount(w)>=2,a.hauler2,'#d18832'],
  [haulerCount(w)>=3,a.hauler3,'#d18832'],
  [collectorCount(w)>=1,a.collector,'#288c58'],
  [collectorCount(w)>=2,a.collector2,'#288c58'],
  [collectorCount(w)>=3,a.collector3,'#288c58'],
  [collectorCount(w)>=4,a.collector4,'#288c58']
 ];
 for(const [on,o,col] of workersList)if(on&&o)at(o.x,o.y,()=>person(o.x,o.y,col,true,false,true));
}
