import * as T from './vendor/three.module.js?v=d75559dbdc87';
import { townBuilding } from './town-art.js?v=d75559dbdc87';
import { rng } from './model.js?v=d75559dbdc87';
import {
 SITES, STALL_X, TOWN_GOODS, stallOpen, sourceOf, levelOf, landOf, townProjects,
 region, workSeconds, townGateMax, modernityOf, droneCount
} from './town.js?v=d75559dbdc87';

function paintGround(w,size){
 const paper=document.createElement('canvas'),c=paper.getContext('2d');
 const resolution=Math.min(2048,Math.ceil(size*24));
 paper.width=paper.height=resolution;
 const d=resolution/size;
 c.scale(d,d);c.translate(size/2,size/2);
 const [,width,depth]=region(w),random=rng(8018);
 const roadLvl=levelOf(w,'highway'),mod=modernityOf(w);
 c.fillStyle='#e6f3ff';c.fillRect(-size/2,-size/2,size,size);

 function line(points,thick,color){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=thick;c.strokeStyle=color;c.lineJoin=c.lineCap='round';c.stroke();
 }
 function area(x,y,w0,h0,color,r=.8){
  c.beginPath();c.roundRect(x,y,w0,h0,r);c.fillStyle=color;c.fill();
 }
 function shade(x,y,rx,ry,tint){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,.04,0,0,1);
  g.addColorStop(0,tint);g.addColorStop(1,'#41679c00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }

 const roads=[],squares=[];
 const road=(points,thick=1.38)=>roads.push({points,thick});

 // Western frozen river with ice cracks & snowy banks.
 const river=[];
 for(let i=-Math.floor(size/2);i<=size/2;i+=.75)river.push([-width-1.35+Math.sin(i*.44)*.3,i]);
 line(river,2.5,'#d4e5f6');line(river,2.15,'#98c1e6');line(river,1.76,'#8bc7e8');line(river,1.32,'#bcebfa');
 for(let j=0;j<210;j++){
  const y=random()*(depth+10)-depth-3,x=-width-1.35+Math.sin(y*.44)*.3+random()*1.35-.6;
  line([[x,y],[x+.09+random()*.24,y-.06]],.045,'#ffffffa6');
 }

 // Eastern glacial harbor basin beside the Maritime Terminal (from region 10 / land >= 9).
 if(landOf(w)>=9){
  area(32.5,-38.6,size/2-31,8.2,'#c8dff2',1.8);
  area(32.9,-38.1,size/2-31,7.2,'#7fb9de',1.5);
  area(33.4,-37.5,size/2-31,6.0,'#9bd4f0',1.2);
  for(let k=0;k<36;k++){
   const ix=33.8+random()*14,iy=-37.2+random()*5.4;
   area(ix,iy,.45+random()*7/10,.18+random()*.25,'#eef9ff99',.09);
  }
 }

 // Dynamic Market Promenade expanding cleanly across all 7 unlocked stalls/supermarkets.
 let minSX=-4.2,maxSX=4.2;
 for(let i=0;i<TOWN_GOODS.length;i++)if(stallOpen(w,i)){
  minSX=Math.min(minSX,w.stalls[i].x-1.8);
  maxSX=Math.max(maxSX,w.stalls[i].x+2.9);
 }
 const promX=minSX-2.1,promW=(maxSX-minSX)+4.2;
 const promModern=mod>=2||roadLvl>=4;
 for(let n=12;n>=0;n--){
  const k=n*.06;
  const fill=promModern?(n?'#93afc82e':'#c7d7e6'):(n?'#e2a36a33':'#ebb384');
  area(promX-k,-.92-k,promW+k*2,4.78+2*k,fill,1.4+k);
 }
 if(levelOf(w,'market')>0){
  for(let gx=promX+.8;gx<promX+promW-.8;gx+=.85){
   for(let gy=-.35;gy<2.95;gy+=.62){
    if((Math.round(gx*3+gy*5))%3===0)continue;
    area(gx+(gy%1.2?.14:0),gy,.46,.28,promModern?'#eef7ff52':'#d497673b',.11);
   }
  }
 }

 road([[-width-2.8,.24],[-7.8,.24],[maxSX-.5,.32]],1.5);
 if(levelOf(w,'home'))road([[-6.7,.3],[-7.1,-1.6],[-7.1,-3.1]],1.52);
 if(levelOf(w,'mill'))road([[-5.11,.32],[-5.11,-6.12],[-7.1,-6.12]],1.28);
 if(landOf(w)){
  road([[0,.5],[0,-depth+1]],2.18);
  if(landOf(w)>=5)road([[0,-17.6],[width-.8,-17.6]],1.76);
  if(landOf(w)>=13)road([[0,-48.5],[25.5,-48.5]],1.72);
  if(landOf(w)>=14)road([[0,-48.5],[-21.5,-48.5]],1.62);
  for(const q of townProjects(w)){
   if(!q.site.tier&&q.id!=='land')continue;
   const x=q.x,y=q.access.y;
   road([[0,y],[x,y],[x,q.y]],1.34);
   squares.push([x-1.64,q.y-1.35]);
  }
 }

 // 3-Era Road Infrastructure: Winter Earth -> Stone Boulevards -> Heated Smart Asphalt Highways!
 const roadLayers=roadLvl>=4?
  [[.60,'#bed2e855'],[.40,'#f2faff'],[.20,'#6e8499'],[.08,'#314253'],[0,'#3b4e61'],[-.34,'#44596e']]:
  roadLvl>=1?
  [[.62,'#bed2e866'],[.42,'#f6fbff'],[.22,'#cbd8e4'],[.08,'#8c9fb2'],[0,'#9fb1c3'],[-.32,'#b3c3d3']]:
  [[.62,'#bed2e870'],[.44,'#f8fcff'],[.24,'#d9dee2'],[.10,'#e2b68e'],[0,'#efc397'],[-.32,'#f5cea5']];
 const squareFill=roadLvl>=4?'#41556a':roadLvl>=1?'#9eb1c2':'#e7ba93';

 for(const [offset,ink] of roadLayers){
  for(const {points,thick} of roads)line(points,thick+offset,ink);
 }
 for(const [x,y] of squares)area(x,y,3.28,3.18,squareFill,.62);

 if(roadLvl>=4){
  for(const {points,thick} of roads)line(points,thick+.12,'#46e6ff2e');
  c.save();c.setLineDash([.48,.44]);
  for(const {points} of roads)line(points,.075,'#f4fbffd9');
  c.restore();
  // Smart pedestrian crosswalks at central intersections:
  for(const cy of[-.45,-13.4,-19.8,-31.0]){
   if(-cy>=depth-2)continue;
   for(let s=-3;s<=3;s++)area(s*.24-.08,cy,.15,.52,'#f4fbffd4',.03);
  }
 }

 // Central avenue roundabouts / transit plazas.
 if(landOf(w)>=2){
  for(let y=-6;y>-depth+4;y-=8){
   c.beginPath();c.ellipse(0,y,1.45,1.1,0,0,Math.PI*2);
   c.fillStyle=roadLvl>=4?'#35485bcc':roadLvl>=1?'#8ea3b7aa':'#d9ab8288';c.fill();
   if(roadLvl>=4){
    c.beginPath();c.ellipse(0,y,.92,.68,0,0,Math.PI*2);
    c.strokeStyle='#4ceaff88';c.lineWidth=.07;c.stroke();
   }
  }
 }

 // Threshold planks / pads at Northern & Eastern gates.
 if(landOf(w)){
  const y=-depth+1;
  for(let i=0;i<12;i++){
   const x=(i-5.5)*.26;
   line([[x,y+.18],[x,y+.9]],.23,roadLvl>=4?(i%2?'#485d72':'#5b738b'):(i%2?'#b88063':'#cb9171'));
  }
  if(landOf(w)>=5){
   const gx=width-.9;
   for(let i=0;i<10;i++){
    const yy=-17.6+(i-4.5)*.26;
    line([[gx-.7,yy],[gx+.05,yy]],.22,roadLvl>=4?(i%2?'#485d72':'#5b738b'):(i%2?'#b88063':'#cb9171'));
   }
  }
 }

 // Snow sparkles & subtle ice flecks.
 for(let j=0;j<Math.floor(size*size*.55);j++){
  const x=(random()-.5)*size,y=(random()-.5)*size;
  const len=random()*.07+.025;
  line([[x,y],[x+len,y]],.038,j%3?'#ffffffa4':'#8ea4c330');
 }
 if(levelOf(w,'depot')&&roadLvl<4){
  for(let i=0;i<2;i++){
   const x=i*.48-.24;
   line([[x,1.55],[x,-depth+1.5]],.044,'#a6785d6e');
   line([[-width-.2,.23+x],[maxSX,.23+x]],.044,'#ad7f606e');
  }
 }

 // Directional cast shadows & warm/tech glow pools on snow.
 for(const q of townProjects(w))if(q.site.tier){
  shade(q.x+.36,q.y-.42,2.22,1.82,'#24405f72');
  if(['home','tavern','hearth','market','treasury','exchange','bank'].includes(q.id)){
   shade(q.x-.08,q.y+1.28,1.55,1.15,'#ffba593b');
  }
  if(['cityfarm','aicenter','spaceport','satcom','highway'].includes(q.id)){
   shade(q.x,q.y+1.18,1.75,1.3,'#3de8ff36');
  }
 }
 if(levelOf(w,'hearth')){
  const glowTint=mod>=2?'#45e6ff38':'#ffa84440';
  for(let y=-2.6;y>-depth+4;y-=8.2){
   if(Math.abs(y+19.8)<3.2)continue;
   for(const s of[-1.68,1.68])shade(s,y,1.7,1.3,glowTint);
  }
 }

 for(const side of [-1,1]){
  line([[side*width+.18,-depth],[side*width+.18,side>0?2.6:-2.8]],.44,'#6381b233');
  line([[side*1.3,-depth+.13],[side*width,-depth+.13]],levelOf(w,'wall')?.78:.34,'#4f74a358');
 }
 if(landOf(w)){
  for(const k of [-1,1])for(let n=0;n<13;n++){
   const x=k*(.86+.38*Math.sin(n*.36)+n*.098)+(n%2?.17:-.17),z=-depth-.45-n*.51;
   c.save();c.translate(x,z);c.rotate(-k*.19);
   area(-.083,-.039,.168,.14,'#90aecb75',.067);
   for(const a of [-1,0,1])area(a*.072-.025,.11-.027*Math.abs(a),.054,.081,'#90aecb75',.026);
   c.restore();
  }
  if(landOf(w)>=5){
   for(const k of [-1,1])for(let n=0;n<11;n++){
    const x=width+.55+n*.52,z=-17.6+k*(.75+.3*Math.sin(n*.4));
    area(x,z,.14,.16,'#90aecb75',.06);
   }
  }
  for(let j=0;j<Math.min(260,width*depth*.065);j++){
   const x=(random()*2-1)*(width-1.5),y=-2-random()*(depth-3.4);
   if(Math.abs(x)<2.5||Math.abs(y+17.6)<2.0||Math.abs(y+48.5)<2.2||townProjects(w).some(q=>(q.active||q.site.tier)&&(Math.abs(x-q.x)<2.5&&Math.abs(y-q.y)<2.8||Math.abs(y-q.access.y)<1.0&&Math.abs(x)<Math.abs(q.x)+1)))continue;
   const len=.35+random()*.82;
   shade(x,y+.10,len+.32,.40,'#7298c45e');
   c.beginPath();c.ellipse(x-.07,y,len,.23,-.13,0,2*Math.PI);c.fillStyle='#fafdffcc';c.fill();
  }
 }
 const tex=new T.CanvasTexture(paper);tex.colorSpace=T.SRGBColorSpace;
 const plane=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:tex}));
 plane.rotation.x=-Math.PI/2;plane.position.y=.045;
 return plane;
}

function buildMerchantShip(kit){
 const {piece,solid,cube,cylinder,paint}=kit;
 const parts=[];
 piece(parts,cube,0x6e4732,0,.22,0,1.25,.34,3.1);
 piece(parts,cube,0x8f5d3e,0,.40,0,1.42,.18,3.35);
 piece(parts,cube,0xb87e52,0,.52,-1.15,1.28,.34,.92);
 piece(parts,cube,0xffd275,0,.56,-.67,.52,.18,.06);
 piece(parts,cube,0x3576a3,0,.74,-1.15,1.38,.12,1.02);
 piece(parts,cube,0xebf8ff,0,.82,-1.15,1.32,.06,.96);
 piece(parts,cylinder,0x5a3d2e,0,1.35,.15,.065,2.2,.065);
 for(let s=-2;s<=2;s++){
  piece(parts,cube,s%2===0?0xfff6e5:0x168fa7,s*.24,1.42,.22,.23,1.05,.07);
 }
 piece(parts,cube,0xe55642,.24,2.38,.15,.46,.24,.04);
 for(const x of[-.32,.32])piece(parts,cube,0xffc84e,x,.56,.78,.36,.24,.44);
 return solid(parts,paint);
}

function buildExpeditionTeam(kit){
 const {piece,solid,cube,cylinder,paint}=kit;
 const parts=[];
 for(const z of[0,1.35]){
  for(const s of[-.28,.28])piece(parts,cube,0x486176,s,.06,z,.06,.07,1.05);
  piece(parts,cube,0xd8a26e,0,.16,z,.68,.09,.92);
  piece(parts,cube,z?0xbe4b3f:0x168fa7,0,.38,z,.56,.36,.68);
  piece(parts,cube,0xffc84e,0,.60,z,.42,.14,.42);
 }
 piece(parts,cylinder,0x5c4234,-.24,.75,0,.03,1.25,.03);
 piece(parts,cube,0xffc84e,-.06,1.24,0,.36,.24,.04);
 return solid(parts,paint);
}

// Reusable SpaceX-style 2-stage Orbital Rocket with Booster Grid Fins, Landing Legs & Raptor Flame!
function buildSpaceXRocket(kit){
 const {piece,solid,cube,cylinder,paint}=kit;
 const root=new T.Group();
 const boosterParts=[];
 // First-stage stainless/white fuselage + black interstage + engine skirt:
 piece(boosterParts,cylinder,0xf3f8fd,0,.80,0,.19,1.38,.19);
 piece(boosterParts,cylinder,0x1f2e3e,0,1.48,0,.196,.16,.196);
 piece(boosterParts,cylinder,0x203040,0,.10,0,.205,.14,.205);
 piece(boosterParts,cube,0x3bcfff,0,.84,.192,.045,.92,.02);
 // 4 Titanium grid fins near top of first stage:
 for(let k=0;k<4;k++){
  const a=k*Math.PI/2;
  piece(boosterParts,cube,0x3c5166,Math.cos(a)*.23,1.38,Math.sin(a)*.23,a%Math.PI===0?.12:.04,.07,a%Math.PI===0?.04:.12);
 }
 // 4 Deployed/angled carbon landing legs at base:
 for(let k=0;k<4;k++){
  const a=Math.PI/4+k*Math.PI/2;
  piece(boosterParts,cube,0x253646,Math.cos(a)*.22,.14,Math.sin(a)*.22,.05,.28,.05,Math.sin(a)*-.28,0,Math.cos(a)*.28);
 }
 const booster=solid(boosterParts,paint);
 booster.frustumCulled=false;
 root.add(booster);

 // Upper stage / satellite payload fairing (detaches once in orbit during booster landing!):
 const upperParts=[];
 piece(upperParts,cylinder,0xf6fbff,0,1.88,0,.19,.66,.19);
 piece(upperParts,cube,0x203040,0,1.88,-.185,.14,.64,.03);
 piece(upperParts,cylinder,0x4ceaff,0,2.04,0,.195,.05,.195);
 const nose=new T.ConeGeometry(.19,.48,12);
 piece(upperParts,nose,0xf6fbff,0,2.45,0,1,1,1);
 for(const s of[-1,1])piece(upperParts,cube,0x243648,s*.19,2.22,0,.08,.22,.025,0,0,-s*.25);
 const upperStage=solid(upperParts,paint);
 upperStage.frustumCulled=false;
 nose.dispose();
 root.add(upperStage);

 // Multi-layer glowing engine exhaust plume:
 const flame=new T.Group();
 const outerCone=new T.Mesh(new T.ConeGeometry(.22,.96,8),new T.MeshBasicMaterial({color:0xff8e26}));
 outerCone.rotation.x=Math.PI;outerCone.position.y=-.46;outerCone.frustumCulled=false;
 const innerCone=new T.Mesh(new T.ConeGeometry(.12,.60,8),new T.MeshBasicMaterial({color:0xfff8c2}));
 innerCone.rotation.x=Math.PI;innerCone.position.y=-.28;innerCone.frustumCulled=false;
 flame.add(outerCone,innerCone);
 flame.visible=false;
 root.add(flame);

 const exhaustRing=new T.Mesh(
  new T.TorusGeometry(.38,.09,6,16),
  new T.MeshBasicMaterial({color:0xf2f9ff,transparent:true,opacity:.72,depthWrite:false})
 );
 exhaustRing.rotation.x=Math.PI/2;exhaustRing.visible=false;exhaustRing.frustumCulled=false;
 return {root,booster,upperStage,flame,exhaustRing};
}

// Sleek Autonomous Quadcopter AI Drone (fintech banking & shelf restocking):
function buildAIDrone(kit,idx){
 const {piece,solid,cube,cylinder,paint}=kit;
 const parts=[];
 piece(parts,cube,0xf2f7fc,0,0,0,.32,.10,.32);
 piece(parts,cylinder,0x4ceaff,0,.07,0,.11,.05,.11);
 piece(parts,cube,idx%2?0xffc84e:0x38d475,0,-.09,0,.18,.11,.18);
 for(const sx of[-.22,.22])for(const sz of[-.22,.22]){
  piece(parts,cube,0x324558,sx*.5,.01,sz*.5,.22,.03,.04,0,sx*sz>0?.78:-.78,0);
  piece(parts,cylinder,0x4ceaff,sx,.05,sz,.11,.018,.11);
 }
 const m=solid(parts,paint);
 m.frustumCulled=false;
 return m;
}

export function createTownView(parent,w,kit){
 const {matrix,paint,timber,metal,product,foliage,firPaint,piece,solid,cube,cylinder,disposeObject}=kit;
 const frame=new T.Group(),grounds=new T.Group(),props=new T.Group(),units=new Map();
 frame.add(grounds,props);parent.add(frame);
 let current='',gate=null,eastGate=null,ground=null,ship=null,expeditionSled=null,rocket=null;
 const flames=[],drones=[];
 let maxX=16,maxY=32,lastUnit=0;
 const nearScreen=(q,player)=>Math.abs(q.x-player.x-q.y+player.y)<maxX&&Math.abs(q.x-player.x+q.y-player.y)<maxY;
 const instance=(geo,mat,n,group=props)=>{
  const mesh=new T.InstancedMesh(geo,mat,n);mesh.count=0;mesh.frustumCulled=false;group.add(mesh);return mesh;
 };
 const bundles=TOWN_GOODS.map(k=>instance(product(k),k==='gold'||k==='tools'?metal:k==='greens'?paint:timber,48));
 const funds=instance(product('coin'),paint,520);
 const stakes=instance(cube,new T.MeshBasicMaterial({color:0x935638}),260);
 const caps=instance(cube,new T.MeshBasicMaterial({color:0xfff9e5}),260);
 const pennants=instance(cube,new T.MeshBasicMaterial({color:0x1badd0}),260);
 const scaffolds=instance(cube,new T.MeshBasicMaterial({color:0xc98f5b}),240);
 const outskirts=[];
 let frameX=999,frameY=999,viewWidth=0,viewHeight=0;

 function makeGateDoors(modern=false){
  const doorParts=[];
  for(const d of [-1,1]){
   const h=1.08,x=d*.68;
   piece(doorParts,cube,modern?0x2e4358:0x8c1e20,x,h*.5,0,1.34,h,.15);
   for(let j=0;j<6;j++)piece(doorParts,cube,modern?(j%2?0x3d556e:0x32475d):(j%2?0xc92a25:0xb81f23),x+(j-2.5)*.214,h*.5,.078,.201,h*.95,.027);
   for(const a of [-.646,.646])piece(doorParts,cube,modern?0x4ceaff:0xd88422,x+a,h*.5,.124,.094,h,.121);
   for(const y of [.13,h-.03])piece(doorParts,cube,modern?0x93adc4:0xec9432,x,y,.09,1.36,.1,.12);
   piece(doorParts,cube,modern?0x4ceaff:0xf9a039,x,h*.52,.118,Math.hypot(1.22,h-.20),.11,.09,0,0,Math.atan2(h-.20,1.22)*d);
  }
  return solid(doorParts,paint.clone());
 }

 function renew(w){
  const [,side,depth]=region(w),wall=levelOf(w,'wall'),hearth=levelOf(w,'hearth'),mod=modernityOf(w),r=rng(6142);
  if(ground)ground.material.map.dispose();
  outskirts.length=0;flames.length=0;drones.length=0;frameX=frameY=999;ship=null;expeditionSled=null;eastGate=null;rocket=null;
  disposeObject(grounds);grounds.clear();
  ground=paintGround(w,Math.max(58,2*(side+22),depth*2+34));grounds.add(ground);

  const planks=[];
  const box=(x,y,z,dx,dy,dz,c,rx=0,ry=0,rz=0)=>piece(planks,cube,c,x,y,z,dx,dy,dz,rx,ry,rz);
  const pillar=(x,z,h=.82)=>{
   box(x,h*.5,z,.24,h,.24,mod>=2?0x4e657b:0x9d6143);box(x,h,z,.29,.13,.29,0xfff9f2);
  };
  const post=new T.CylinderGeometry(1,1,1,7),crown=new T.ConeGeometry(1,1,7);
  const hasEastGate=landOf(w)>=5;

  for(const sign of [-1,1]){
   const x=sign*side;
   for(let y=-depth;y<=(sign<0?-2.1:3.1);y+=1.65){
    if(sign>0&&hasEastGate&&Math.abs(y+17.6)<1.85)continue;
    if(sign>0&&landOf(w)>=9&&y>-38.5&&y<-30.8)continue;
    const h=.82+Math.min(.65,wall*.09);
    pillar(x,y,h);
    if(sign<0&&y>-3.74)break;
    if(sign>0&&hasEastGate&&Math.abs(y+.825+17.6)<1.6)continue;
    if(sign>0&&landOf(w)>=9&&y+.825>-38.5&&y+.825<-30.8)continue;
    for(const a of [.28,.8])box(x,h*a,y+.825,.11,.115,1.7,mod>=2?0x728ba3:0xc88354);
   }
   for(let i=0;i<side-1.25;i++){
    const px=sign*(1.57+i),z=-depth+.23,h=.70+.10*wall;
    if(wall){
     for(const k of [0,.5]){
      const x1=px+k*sign,hh=h+(i%3===0?.045:k*.045);
      const wallCol=mod>=2?[0x5c748b,0x6e879f,0x4e667d,0x647e96][(i*2+k*2)%4]:[0xb4603d,0xc87450,0xab503a,0xba6042][(i*2+k*2)%4];
      piece(planks,post,wallCol,x1,hh*.5,z,.262,hh,.222,0,.22,0);
      piece(planks,crown,0xf6fdff,x1,hh+.141,z,.276,.37,.237,0,.22,0);
      if(wall>=3)box(x1,hh*.29,z+.195,.5,.115,.074,mod>=2?0x4ceaff:wall>=5?0x53728b:0x80452c);
     }
    }else{
     if(i%2===0)pillar(px,z);
     box(px+.46*sign,.49,z,1.05,.164,.15,0xbf7d4c);
    }
   }
   pillar(1.43*sign,-depth+.26,1.38+.1*wall);
  }

  // Western bridge over frozen creek (modernizes into steel-and-stone overpass at highway >= 3).
  const bridgeMod=levelOf(w,'highway')>=3;
  for(let n=0;n<16;n++){
   const x=-side-3.05+n*.224;
   box(x,.104,.23,.215,.132,2.66,bridgeMod?(n%3===1?0x495e73:0x597087):(n%3===1?0xb17549:0xce905c));
   for(const sign of [-1,1]){
    if(n%5===0)pillar(x,.23+sign*1.28,.64);
    box(x,.5,.23+sign*1.28,.23,.075,.09,bridgeMod?0x4ceaff:0x8e5535);
   }
  }

  // Northern Gate towers.
  if(wall>=2){
   for(const sideSign of [-1,1]){
    const x=sideSign*1.94,z=-depth+.29,height=1.18+wall*.15;
    box(x,height/2,z,.88,height,.78,mod>=2?0x41566b:0x8997aa);
    for(let i=0;i<3;i++)box(x,height*(.18+i*.29),z,.92,.087,.84,mod>=2?0x4ceaff:0x617885);
    box(x,height,z,.97,.23,.95,mod>=2?0x2b3e50:0x714e39);
    box(x,height+.14,z,.98,.095,.99,0xfffbef);
    if(wall>=4){
     box(x,height+.38,z,.67,.47,.62,mod>=2?0xf0f6fc:0xb27649);
     box(x,height+.39,z+.32,.40,.22,.047,mod>=2?0x4ceaff:0xffd172);
     piece(planks,cylinder,mod>=2?0x1b3c63:0x266d91,x,height+.77,z,.69,.48,.69);
     box(x,height+1.05,z,.99,.11,.985,0xeafaff);
    }
   }
  }

  // Eastern Gate stone/composite towers (from region 6 / land >= 5).
  if(hasEastGate){
   for(const sSign of [-1,1]){
    const x=side-.25,z=-17.6+sSign*1.85,height=1.22+wall*.12;
    box(x,height/2,z,.82,height,.86,mod>=2?0x41566b:0x8596aa);
    box(x,height,z,.94,.22,.94,mod>=2?0x2b3e50:0x6d4b37);
    box(x,height+.14,z,.96,.09,.96,0xf4fbff);
   }
  }

  // Harbor pier & bollards beside Maritime Terminal (from region 10 / land >= 9).
  if(landOf(w)>=9){
   for(let k=0;k<8;k++)box(32.9+k*.36,.24,-34.5,.30,.12,2.4,mod>=2?(k%2?0x7d92a6:0x687e94):(k%2?0xd79f6a:0xbe8553));
   for(const z of[-35.6,-33.4])for(const x of[33.1,34.3,35.5])pillar(x,z,.62);
  }

  // Streetlamps at corners, gates & modern highway boulevards.
  const posts=[[-side+.06,-1.44],[side-.15,2.6],[-side+.1,2.6],[-1.59,-depth+.19],[1.59,-depth+.19]];
  if(hasEastGate)posts.push([side-.3,-19.7],[side-.3,-15.5]);
  if(levelOf(w,'highway')>=2){
   for(let y=-6.5;y>-depth+5;y-=9.5)posts.push([-2.15,y],[2.15,y]);
  }
  for(const [x,z] of posts){
   piece(planks,cylinder,mod>=2?0x3a4f63:0x60483e,x,1.04,z,.05,2.08,.05);
   box(x,2,z,.29,.36,.28,mod>=2?0x7ef2ff:0xffc766);
   box(x,2.21,z,.39,.12,.35,0x365468);box(x,2.29,z,.38,.068,.36,0xf9fcff);
  }

  // Street braziers / geothermal pylons when Энерго-теплосеть is built!
  if(hearth>0){
   const flameGeo=new T.ConeGeometry(.18,.42,6);
   const flameMat=new T.MeshBasicMaterial({color:mod>=2?0x45eaff:0xff9c38});
   for(let y=-2.6;y>-depth+4;y-=8.2){
    if(Math.abs(y+19.8)<3.2)continue;
    for(const sx of[-1.68,1.68]){
     piece(planks,cylinder,0x6d7f92,sx,.21,y,.26,.42,.26);
     piece(planks,cylinder,0x3c4c5c,sx,.44,y,.32,.11,.32);
     const fl=new T.Mesh(flameGeo,flameMat);
     fl.position.set(sx,.65,y);
     grounds.add(fl);flames.push(fl);
    }
   }
  }

  // Self-Scaling Autonomous City Branches (w.autoscale.branches): modern glass/solar civic & commercial pods!
  const branches=Math.min(48,w.autoscale?.branches||0);
  if(branches>0){
   let placed=0;
   for(let ring=0;ring<8&&placed<branches;ring++){
    const bz=-4.5-ring*7.2;
    if(bz<-depth+3.5)break;
    for(const sideSign of[-1,1]){
     for(const dist of[side-1.55,side-4.2,4.8+ring*1.4]){
      if(placed>=branches)break;
      if(dist<3.6||dist>side-1.3)continue;
      const bx=sideSign*dist;
      if(Math.abs(bz+17.6)<2.6||Math.abs(bz+48.5)<2.6)continue;
      if(bx>29&&bz>-39.5&&bz<-29.5)continue;
      if(SITES.some(s=>Math.hypot(s.x-bx,s.y-bz)<3.1))continue;
      if(TOWN_GOODS.some(t=>{const sp=sourceOf(t);return Math.hypot(sp.x-bx,sp.y-bz)<2.6}))continue;
      const bh=.74+(placed%3)*.16;
      box(bx,.10,bz,1.08,.12,.92,0x859bb2);
      box(bx,bh*.5+.14,bz,.94,bh,.78,placed%2?0xf2f7fc:0xdbe8f4);
      box(bx,bh*.55+.14,bz+.40,.64,bh*.45,.04,placed%3===0?0x2fbe62:0x4ceaff);
      box(bx,bh+.18,bz,1.04,.07,.88,0x324558);
      box(bx,bh+.23,bz,.82,.04,.64,0x1b3c63);
      placed++;
     }
    }
   }
  }

  // Monumental Arctic Mission Obelisks & Flags in the Northern Plaza!
  const voyages=Math.min(32,levelOf(w,'voyage'));
  for(let i=0;i<voyages;i++){
   const x=4.6+(i%11)*.72,z=-depth+2.6+Math.floor(i/11)*1.15;
   box(x,.45,z,.24,.90,.24,0x869bb2);
   box(x,.96,z,.18,.18,.18,0xffc84e);
   box(x,.95,z,.05,1.5,.05,0x60483e);
   box(x+.20,1.48,z,.40,.28,.036,i%2?0x26a9c8:0xe55642);
  }

  const parts=solid(planks,paint);grounds.add(parts);post.dispose();crown.dispose();

  gate=makeGateDoors(mod>=2);gate.position.set(0,.08,-depth+.3);grounds.add(gate);
  if(hasEastGate){
   eastGate=makeGateDoors(mod>=2);
   eastGate.rotation.y=-Math.PI/2;
   eastGate.position.set(side-.28,.08,-17.6);
   grounds.add(eastGate);
  }
  if(landOf(w)>=9){
   ship=buildMerchantShip(kit);
   ship.position.set(36.2,.06,-34.5);
   ship.visible=false;
   grounds.add(ship);
  }
  if(levelOf(w,'beacon')>=1){
   expeditionSled=buildExpeditionTeam(kit);
   expeditionSled.visible=false;
   grounds.add(expeditionSled);
  }
  // SpaceX Reusable Orbital Rocket & Exhaust Plume on the Spaceport pad!
  if(levelOf(w,'spaceport')>=1){
   rocket=buildSpaceXRocket(kit);
   grounds.add(rocket.root,rocket.exhaustRing);
  }
  // Aerial AI Fintech & Cargo Drones!
  const nDrones=droneCount(w);
  for(let i=0;i<nDrones;i++){
   const dr=buildAIDrone(kit,i);
   grounds.add(dr);
   drones.push(dr);
  }

  // Deep surrounding pine forest outside the city perimeter.
  const outer=foliage(42),positions=[];
  function plant(x,y,s){positions.push({x,y,m:matrix(x,0,y,s,s*(.94+r()*.18),s,0,r()*6,0)})}
  for(let i=0;i<side*2+26;i++){
   const x=i-side-13;
   if(Math.abs(x)>4.8)plant(x,-depth-3.6-r()*3,.67+r()*.32);
   plant(x,-depth-8-r()*2,.81+r()*.26);
  }
  for(let j=-depth-3;j<8;j+=1.6){
   for(let i=0;i<2;i++){
    if(!(hasEastGate&&Math.abs(j+17.6)<3.2)&&!(landOf(w)>=9&&j>-39.5&&j<-29.5)){
     plant(side+2.5+i*1.7+r(),j+r(),.65+r()*.18);
    }
    plant(-side-11.65-i*1.6,j+r(),.67+r()*.14);
   }
  }
  for(const key of ['wood','green','snow']){
   const m=new T.InstancedMesh(outer[key],key==='wood'?timber:firPaint,positions.length);
   m.frustumCulled=false;m.count=0;outskirts.push({positions,m});grounds.add(m);
  }
 }

 function frameSite(p){
  if(!p.site.tier&&!p.site.work)return;
  const tier=p.site.tier+(p.site.work?1:0);
  let c=units.get(p.id);
  if(!c||c.tier!==tier){
   if(c){props.remove(c.obj);c.obj.userData.dispose?.()}
   const obj=townBuilding(p.id,tier);obj.position.set(p.x,.073,p.y);
   const mats=new Set();
   obj.traverse(a=>{if(a.material?.isMeshBasicMaterial)mats.add(a.material)});
   props.add(obj);c={tier,obj,mats,fade:false};units.set(p.id,c);
  }
  return c;
 }

 const droneWaypoints=[
  [-14.5,-36.5],[-18.4,-21.2],[-3.8,-13.4],[-2.6,2.8],[5.8,2.8],[12.2,-4.2],[12.2,-13.4],[-3.8,-19.8]
 ];

 function update(w,time,project,unitOverride=0){
  const projects=townProjects(w),player=w.player;
  const key=projects.map(p=>['land','wall','hearth','market','port','beacon','voyage','highway','aicenter','spaceport','satcom'].includes(p.id)?p.site.tier:+!!p.site.tier).join('/')+':'+(w.autoscale?.branches||0);
  if(key!==current){renew(w);current=key}
  const unit=unitOverride||Math.min(44,innerWidth/13.3,innerHeight/13);
  if(Math.abs(player.x-frameX)+Math.abs(player.y-frameY)>1.05||viewWidth!==innerWidth||viewHeight!==innerHeight||Math.abs(unit-lastUnit)>.25){
   viewWidth=innerWidth;viewHeight=innerHeight;lastUnit=unit;
   const xLimit=viewWidth/unit*.58+8,yLimit=viewHeight/unit*.82+10;
   frameX=player.x;frameY=player.y;
   maxX=xLimit-1;maxY=yLimit-1;
   for(const {positions,m} of outskirts){
    m.count=0;
    for(const p of positions){
     if(Math.abs(p.x-frameX-p.y+frameY)>xLimit||Math.abs(p.x-frameX+p.y-frameY)>yLimit)continue;
     m.setMatrixAt(m.count++,p.m);
    }
    m.instanceMatrix.needsUpdate=true;
   }
  }
  const northAttack=w.enemies.some(e=>(e.front||'north')==='north')&&w.gate<townGateMax(w)*.94;
  gate.material.color.setRGB(1,northAttack?.45+.29*Math.sin(time*9):1,northAttack?.51:1);
  gate.rotation.y=w.raid.repair>0&&w.raid.front!=='east'?.96:0;
  gate.position.z=-region(w)[2]+.3+(northAttack?.045*Math.sin(time*17):0);

  if(eastGate){
   const eastAttack=w.enemies.some(e=>e.front==='east')&&w.gate<townGateMax(w)*.94;
   eastGate.material.color.setRGB(1,eastAttack?.45+.29*Math.sin(time*9):1,eastAttack?.51:1);
   eastGate.rotation.y=-Math.PI/2+(w.raid.repair>0&&w.raid.front==='east'?.85:0);
   eastGate.position.x=region(w)[1]-.28+(eastAttack?.045*Math.sin(time*17):0);
  }

  for(let i=0;i<flames.length;i++){
   const fl=flames[i],boost=w.weather?.active?1.25:1;
   fl.scale.set(boost*(.9+Math.sin(time*8+i)*.12),boost*(.88+Math.sin(time*11+i*1.7)*.22),boost*(.9+Math.cos(time*7+i)*.12));
  }

  if(ship){
   const active=w.demand?.shipActive||levelOf(w,'port')>=2;
   ship.visible=active;
   if(active){
    const approach=w.demand?.shipActive?0:1.6;
    ship.position.set(35.3+approach+Math.sin(time*.6)*.12,.08+Math.sin(time*1.8)*.03,-34.5);
    ship.rotation.z=Math.sin(time*1.4)*.03;
    ship.rotation.y=Math.PI*.04*Math.sin(time*.5);
   }
  }

  if(expeditionSled){
   const ex=w.expedition;
   expeditionSled.visible=!!ex?.active;
   if(ex?.active){
    const phase=1-ex.left/(ex.total||28);
    const out=phase<.5?phase*2:(1-phase)*2;
    expeditionSled.position.set(8.5,.09,-52.2-out*12);
    expeditionSled.rotation.y=phase<.5?Math.PI:0;
   }
  }

  // Animate SpaceX Orbital Launch & Vertical First-Stage Booster Landing!
  if(rocket&&w.space){
   const sp=w.space;
   const mountX=25.5-.32,mountZ=-48.5-.12;
   const padX=25.5+.68,padZ=-48.5+.18;
   rocket.root.visible=true;
   if(sp.phase==='idle'){
    const prep=Math.max(0,Math.min(1,(sp.prep||0)/100));
    const sc=.62+.38*prep;
    rocket.root.position.set(mountX,.48,mountZ);
    rocket.root.rotation.set(0,0,0);
    rocket.root.scale.setScalar(sc);
    rocket.upperStage.visible=prep>.32;
    rocket.flame.visible=false;
    rocket.exhaustRing.visible=prep>.86;
    if(rocket.exhaustRing.visible){
     const pulse=(time*1.4)%1;
     rocket.exhaustRing.position.set(mountX,.32,mountZ);
     rocket.exhaustRing.scale.setScalar(.7+pulse*.9);
     rocket.exhaustRing.material.opacity=.55*(1-pulse);
    }
   }else if(sp.phase==='launch'){
    const t0=sp.timer||0;
    const climb=t0<.45?t0*t0*.6:.12+Math.pow(t0-.3,2.05)*1.12;
    const jitter=t0<1.3?Math.sin(time*56)*.02:0;
    rocket.root.scale.setScalar(1);
    rocket.root.rotation.set(0,t0*.25,0);
    rocket.root.position.set(mountX+jitter,.48+climb,mountZ);
    rocket.upperStage.visible=true;
    rocket.flame.visible=true;
    rocket.flame.scale.set(1+Math.sin(time*48)*.16,1.15+Math.sin(time*62)*.28,1+Math.cos(time*45)*.16);
    rocket.exhaustRing.visible=t0<1.9;
    if(rocket.exhaustRing.visible){
     const k=t0/1.9;
     rocket.exhaustRing.position.set(mountX,.31,mountZ);
     rocket.exhaustRing.scale.setScalar(.8+k*2.6);
     rocket.exhaustRing.material.opacity=.78*(1-k);
    }
   }else if(sp.phase==='landing'){
    const u=Math.min(1,(sp.timer||0)/4.15);
    const alt=Math.pow(1-u,1.85)*20;
    const drift=(1-u)*.55;
    rocket.root.scale.setScalar(1);
    rocket.upperStage.visible=false;
    rocket.root.position.set(padX+drift,.28+alt,padZ-drift*.35);
    rocket.root.rotation.set(0,0,(1-u)*.14);
    rocket.flame.visible=u<.98;
    if(rocket.flame.visible){
     rocket.flame.scale.set(.78+Math.sin(time*50)*.12,(.88-u*.38)+Math.sin(time*64)*.18,.78);
    }
    rocket.exhaustRing.visible=u>.70&&u<.99;
    if(rocket.exhaustRing.visible){
     const k=(u-.70)/.29;
     rocket.exhaustRing.position.set(padX,.29,padZ);
     rocket.exhaustRing.scale.setScalar(.65+k*1.8);
     rocket.exhaustRing.material.opacity=.7*(1-Math.abs(k-.4));
    }
   }
  }

  // Animate Aerial AI Drones cruising between AI Center, Bank, Eco City-Farm & Supermarkets!
  if(drones.length){
   const count=droneWaypoints.length;
   for(let i=0;i<drones.length;i++){
    const dr=drones[i];
    const rawU=(time*(.22+i*.025)+i*(count/drones.length))%count;
    const u=(rawU+count)%count;
    const i0=Math.min(count-1,Math.max(0,Math.floor(u))),i1=(i0+1)%count,f=u-i0;
    const s=f*f*(3-2*f);
    const a0=droneWaypoints[i0],a1=droneWaypoints[i1];
    const x=a0[0]+(a1[0]-a0[0])*s;
    const z=a0[1]+(a1[1]-a0[1])*s;
    const y=2.68+Math.sin(time*2.6+i*1.4)*.18;
    dr.position.set(x,y,z);
    dr.rotation.y=Math.atan2(a1[0]-a0[0],a1[1]-a0[1]);
    dr.rotation.z=Math.sin(time*3.2+i)*.08;
   }
  }

  const head=project(player.x,player.y,1.55);
  const foot=project(player.x,player.y,.07);
  let coins=0,pins=0,banners=0,beams=0;
  for(const p of projects){
   const near=nearScreen(p,player)||(p.id==='spaceport'&&w.space?.phase!=='idle');
   let info=units.get(p.id);
   if(info)info.obj.visible=near;
   if(!near)continue;
   info=frameSite(p);
   if(info){
    const {obj,mats}=info;
    obj.userData.tick(time);
    const progress=p.site.work?1-p.site.work/workSeconds:1;
    obj.position.y=.073-(1-progress)*.95;
    obj.scale.setScalar(.84+.16*Math.min(1,progress*1.2));
    if(p.site.work>0&&beams<220){
     for(const sx of[-1.08,1.08])for(const sz of[-.88,.88]){
      scaffolds.setMatrixAt(beams++,matrix(p.x+sx,.85,p.y+sz,.07,1.65,.07));
     }
     for(const sy of[.55,1.25]){
      scaffolds.setMatrixAt(beams++,matrix(p.x,sy,p.y+.88,2.24,.06,.06));
      scaffolds.setMatrixAt(beams++,matrix(p.x,sy,p.y-.88,2.24,.06,.06));
     }
    }
    const mid=project(p.x,p.y,0),top=project(p.x,p.y,2.9),right=project(p.x+1.32,p.y-1.05,.1);
    const dx=Math.abs(head.x-mid.x);
    const fade=p.x+p.y>player.x+player.y+.12 && dx<Math.abs(right.x-mid.x)*.79+6
     &&top.y+dx*.5<foot.y-12&&mid.y>head.y-14;
    if(fade!==info.fade){
     info.fade=fade;
     for(const m of mats){m.transparent=fade;m.opacity=fade?.36:1;m.depthWrite=!fade;m.needsUpdate=true}
    }
   }
   if(!p.active&&!p.site.work)continue;
   if(!p.site.tier&&!p.site.work&&pins<255){
    for(const side of [-1,1]){
     const x=p.x+side*.89,z=p.y+.68;
     stakes.setMatrixAt(pins,matrix(x,.34,z,.103,.59,.103));
     caps.setMatrixAt(pins++,matrix(x,.67,z,.13,.125,.13));
     pennants.setMatrixAt(banners++,matrix(x+.158,.526,z,.27,.155,.029));
    }
   }
   const count=Math.min(20,p.site.paid);
   for(let k=0;k<count&&coins<515;k++)funds.setMatrixAt(coins++,matrix(p.stand.x+(k%2)*.34,.18+Math.floor(k/2)*.086,p.stand.y,.82,.88,.82));
  }
  for(const [mesh,n] of [[stakes,pins],[caps,pins],[pennants,banners],[funds,coins],[scaffolds,beams]]){
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<TOWN_GOODS.length;i++){
   const type=TOWN_GOODS[i],spot=sourceOf(type),b=bundles[i];
   b.count=stallOpen(w,i)&&nearScreen(spot,player)?Math.min(48,w.auto.buffer[type]||0):0;
   for(let n=0;n<b.count;n++){
    b.setMatrixAt(n,matrix(spot.x+(n%3-1)*.36,.28+Math.floor(n/3)*(i===0?.19:.14),spot.y,.89,.9,.89,0,i===0?Math.PI/2:.16,0));
   }
   b.instanceMatrix.needsUpdate=true;
  }
 }
 return {update,dispose(){ground?.material.map?.dispose()}};
}
