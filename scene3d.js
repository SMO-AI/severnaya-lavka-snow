import * as T from './vendor/three.module.js?v=d75559dbdc87';
import { createTownView } from './town-view.js?v=d75559dbdc87';
import { townMarketStall } from './town-art.js?v=d75559dbdc87';
import {
 TOWN_GOODS, stallOpen, townBag, queueOf, harvestInterval, levelOf, landOf, region,
 townCapacity, haulerCount, cutterCount, collectorCount, populationOf, gateOf
} from './town.js?v=d75559dbdc87';
import {createInkPass} from './ink-pass.js?v=d75559dbdc87';
import {world,worldLayout,goods,bagCount,capacity,distance,rng,cashStand,cashAccess,constructionProjects,projectGeometry,navigationPath,cargoPoint} from './model.js?v=d75559dbdc87';

const UP=new T.Vector3(0,1,0),v=(x,y,z)=>new T.Vector3(x,y,z),C=x=>new T.Color(x),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const palette={snow:0xe7f3ff,ice:0xb9cde5,pine:0x2f5f9f,bark:0xb77d58,wood:0xf8b56f,roof:0x539cd6,fur:0xfff8f2,coat:0x1499bd,steel:0x9db9ba,gold:0xf2ba48};

const paint=new T.MeshBasicMaterial({vertexColors:true});
const timber=new T.MeshBasicMaterial({vertexColors:true});
const metal=new T.MeshBasicMaterial({vertexColors:true});
const glow=new T.MeshBasicMaterial({vertexColors:true});
for(const material of[paint,timber,metal,glow]){
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 northNormal;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 nn=normal;
#ifdef USE_INSTANCING
nn=mat3(instanceMatrix)*nn;
#endif
northNormal=normalize(normalMatrix*nn);`);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 northNormal;')
   .replace('#include <opaque_fragment>',`vec3 nn=normalize(northNormal);float lightNorth=max(0.0,dot(nn,normalize(vec3(-0.38,0.85,0.42))));float rimNorth=abs(nn.z);outgoingLight*=mix(0.09,0.66+0.36*lightNorth,smoothstep(0.06,0.35,rimNorth));
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>'north-v5-ink';
 const originalClone=material.clone.bind(material);
 material.clone=()=>{const copy=originalClone();copy.onBeforeCompile=material.onBeforeCompile;copy.customProgramCacheKey=material.customProgramCacheKey;return copy;};
}
function firMaterial(){
 const mat=paint.clone();
 mat.onBeforeCompile=shader=>{paint.onBeforeCompile(shader);shader.fragmentShader=shader.fragmentShader.replace('0.66+0.36*lightNorth','0.87+0.15*lightNorth');};
 mat.customProgramCacheKey=()=>'north-fir-v5-volume';
 return mat;
}
const firPaint=firMaterial();

function merge(parts){
 let pos=[],normal=[],uv=[],colors=[];
 for(const part of parts){
  let [geo,col,matrix]=part;
  geo=geo.index?geo.toNonIndexed():geo.clone();
  if(matrix)geo.applyMatrix4(matrix);
  const pp=geo.attributes.position.array,nn=geo.attributes.normal?.array,uu=geo.attributes.uv?.array,vc=geo.attributes.color?.array,cc=C(col);
  for(let i=0;i<pp.length;i++)pos.push(pp[i]);
  for(let i=0;i<pp.length;i++)normal.push(nn?nn[i]:0);
  for(let i=0;i<pp.length/3;i++){
   uv.push(uu?uu[i*2]:0,uu?uu[i*2+1]:0);
   colors.push(cc.r*(vc?vc[i*3]:1),cc.g*(vc?vc[i*3+1]:1),cc.b*(vc?vc[i*3+2]:1));
  }
  geo.dispose();
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeBoundingSphere();
 return geo;
}
const matrix=(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),v(sx,sy,sz));
const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,16,12),smallBall=new T.SphereGeometry(1,8,6),cylinder=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,8);
function bevel(w,h,d,r=.035){
 r=Math.min(r,w*.35,h*.35,d*.35);
 const s=new T.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
 s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
 s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const geo=new T.ExtrudeGeometry(s,{depth:Math.max(.01,d-r*2),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:1,steps:1,curveSegments:2});
 geo.translate(0,0,-d/2+r);return geo;
}
function piece(list,geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 list.push([geo===ball&&Math.max(sx,sy,sz)<=.12?smallBall:geo,color,matrix(x,y,z,sx,sy,sz,rx,ry,rz)]);
}
function solid(parts,material=paint){const mesh=new T.Mesh(merge(parts),material);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}

const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
const sg=shadowCanvas.getContext('2d'),rad=sg.createRadialGradient(32,32,2,32,32,31);
rad.addColorStop(0,'rgba(64,106,172,.62)');rad.addColorStop(.5,'rgba(64,106,172,.35)');rad.addColorStop(1,'rgba(64,106,172,0)');
sg.fillStyle=rad;sg.fillRect(0,0,64,64);
const shadowTex=new T.CanvasTexture(shadowCanvas),shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
function blob(group,x,z,size=1){
 const m=new T.Mesh(new T.PlaneGeometry(size*1.25,size*.75),shadowMat);
 m.rotation.x=-Math.PI/2;m.position.set(x+.3,.12,z-.8);m.renderOrder=1;group.add(m);return m;
}

const productCache=new Map();
function product(type){
 if(productCache.has(type))return productCache.get(type);
 const a=[];
 if(type==='wood'){
  piece(a,cylinder,0xc88b59,0,0,0,.16,.78,.16,0,0,Math.PI/2);
  piece(a,cylinder,0xffcf8c,.40,0,0,.15,.016,.15,0,0,Math.PI/2);
  piece(a,cylinder,0xdca55e,.411,0,0,.10,.017,.10,0,0,Math.PI/2);
  piece(a,cylinder,0xffcf8c,-.40,0,0,.15,.016,.15,0,0,Math.PI/2);
 }else if(type==='board'){
  for(let i=0;i<3;i++)piece(a,bevel(.52,.045,.12,.012),i%2?0xe4b985:0xd3a470,0,i*.05,0);
 }else if(type==='plank'){
  // Crafted northern furniture / joinery bundle with brass fittings.
  piece(a,bevel(.54,.06,.32,.015),0xe9b878,0,.09,0);
  piece(a,bevel(.50,.05,.28,.012),0xc98b50,0,.03,0);
  for(const x of[-.20,.20])piece(a,cube,0x6b4a3a,x,.06,0,.055,.14,.33);
  for(const x of[-.20,.20])piece(a,smallBall,0xffcf56,x,.13,0,.025,.02,.025);
 }else if(type==='feast'){
  // Northern smoked delicacies & golden pie hamper.
  piece(a,cylinder,0x9e5a38,0,.03,0,.22,.055,.22);
  piece(a,ball,0xd14c45,-.05,.08,.02,.15,.075,.11);
  piece(a,ball,0xf3b457,.08,.085,-.03,.12,.07,.10);
  piece(a,smallBall,0xffe8cb,-.04,.13,.02,.05,.025,.04);
 }else if(type==='tools'){
  // Forged iron utensils, hammerhead & brass gear in tray.
  piece(a,bevel(.44,.07,.28,.015),0x5a6e80,0,.035,0);
  piece(a,cylinder,0x8b5e3c,0,.09,0,.028,.42,.028,0,.4,Math.PI/2);
  piece(a,bevel(.14,.10,.22,.018),0xbacbd6,.13,.10,.02);
  piece(a,cylinder,0xffc84e,-.11,.095,-.02,.09,.035,.09);
 }else if(type==='greens'){
  // Hydroponic eco-crate overflowing with fresh emerald & lime greens.
  piece(a,bevel(.46,.085,.31,.015),0x2d8664,0,.042,0);
  piece(a,bevel(.40,.03,.25,.008),0x1f5944,0,.082,0);
  piece(a,ball,0x2fbe62,-.10,.115,.03,.11,.075,.09);
  piece(a,ball,0x6ef28d,.09,.12,-.02,.11,.08,.09);
  piece(a,ball,0x45d975,0,.135,.01,.095,.075,.085);
  piece(a,smallBall,0xc4ff9e,-.04,.165,0,.045,.03,.04);
 }else if(type==='gold'){
  piece(a,bevel(.38,.15,.2,.045),palette.gold,0,.04,0);
 }else if(type==='coin'){
  piece(a,bevel(.49,.057,.26,.012),0x67b940,0,.03,0);
  piece(a,bevel(.493,.012,.263,.003),0xc8ec9b,0,.039,0);
  piece(a,bevel(.45,.012,.23,.006),0x8bdf53,0,.066,0);
  piece(a,bevel(.37,.006,.175,.003),0x87ec5c,0,.075,0);
  piece(a,cylinder,0xf5ffd0,0,.081,0,.066,.006,.066);
  piece(a,cone,0x459536,0,.087,0,.035,.006,.048,Math.PI/2);
  for(const x of[-.17,.17])piece(a,cylinder,0xe1ffbc,x,.081,0,.018,.006,.018);
 }else{
  piece(a,ball,0xf7dfc4,0,.025,0,.23,.06,.15);
  piece(a,ball,0xc75e56,0,.05,0,.2,.05,.12);
  piece(a,ball,0xffe5cd,.07,.08,0,.046,.025,.042);
 }
 const geo=merge(a);productCache.set(type,geo);return geo;
}

const ROLE_COATS={
 cutter:0xc95835,
 hauler:0xd18832,
 collector:0x288c58,
 seller:0x9e3953,
 guard:0x3d5f82,
 helper:0xb85b6c
};
const CITIZEN_COATS=[0x1992b8,0xb84c58,0x358467,0xc78938,0x6e5385,0x2a6d9c,0x9e6143,0x447b88];

const humanCache=new Map(),limbCache=new Map();let bootGeo=null,axeGeo=null;
function makeHuman(variant=0,hero=false,role=''){
 const root=new T.Group(),body=new T.Group();root.add(body);
 const shadow=new T.Mesh(new T.CircleGeometry(.4,24),new T.MeshBasicMaterial({color:0x7da0d1,transparent:true,opacity:.8,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.set(.12,.14,-.32);shadow.scale.set(1,.62,1);shadow.renderOrder=2;root.add(shadow);
 const skin=[0xf0cdb1,0xd3a182,0xe8bb94,0xb98a6d][variant%4];
 const coat=hero?0x26b7dd:(ROLE_COATS[role]||CITIZEN_COATS[variant%CITIZEN_COATS.length]);
 const key=hero?'hero':(role||'cit-'+(variant%CITIZEN_COATS.length))+'-'+(variant%3===0?'beard':'plain');
 let geo=humanCache.get(key);
 if(!geo){
  const a=[];
  piece(a,bevel(.60,.66,.45,.09),coat,0,.86,0);
  piece(a,bevel(.018,.54,.015,.004),hero?0x65c6df:0xfff3dd,0,.87,.235);
  piece(a,cylinder,coat,0,.61,0,.33,.16,.25);
  piece(a,cylinder,role==='collector'?0xffd46b:0xf8fcff,0,.55,0,.345,.09,.265);
  piece(a,ball,role==='guard'?0x567491:coat,0,1.28,-.035,.285,.29,.255);
  piece(a,ball,0x08627e,0,1.3,.15,.219,.23,.14);
  piece(a,ball,skin,0,1.3,.235,.175,.19,.115);
  for(let n=0;n<11;n++){
   const a0=(-.95+n/10*3.75);
   piece(a,ball,role==='guard'?0xc8d8e6:0xf8fcff,Math.sin(a0)*.225,1.3+Math.cos(a0)*.24,.215,.055,.06,.05);
  }
  for(const x of[-.067,.067]){
   piece(a,ball,0x2d221e,x,1.34,.361,.023,.024,.017);
   piece(a,bevel(.065,.018,.025,.005),0x68452f,x,1.385,.333,1,1,1,0,0,x*2);
  }
  piece(a,ball,skin,0,1.3,.365,.049,.047,.046);
  if(hero||role==='cutter'||role==='guard'||variant%3===0){
   for(let n=0;n<5;n++)piece(a,ball,0xf8fcff,(n-2)*.044,1.18-Math.cos((n-2)*.4)*.025,.31,.06,.1,.055);
   piece(a,ball,0x76503d,-.041,1.255,.35,.057,.025,.025);
   piece(a,ball,0x76503d,.041,1.255,.35,.057,.025,.025);
  }
  if(role==='seller'){
   // Merchant cream apron.
   piece(a,bevel(.42,.42,.06,.015),0xfff5e4,0,.74,.24);
  }else{
   piece(a,bevel(.31,.21,.115,.035),role==='collector'?0xd99b2e:0x8c4f2b,-.045,.75,.267);
   piece(a,bevel(.33,.08,.13,.02),role==='collector'?0xffcf5e:0xb57b45,-.045,.84,.282);
   piece(a,bevel(.047,.61,.035,.012),0xb48650,.02,1.02,.25,1,1,1,0,0,-.55);
   piece(a,bevel(.075,.045,.025,.009),0xe9bf73,-.045,.785,.342);
  }
  for(const x of[-.34,.34])piece(a,ball,coat,x,1.04,0,.105,.13,.16);
  if(hero||role==='hauler'){
   piece(a,bevel(.32,.34,.14,.04),0x98623b,-.06,.83,-.285);
   piece(a,bevel(.34,.08,.15,.02),0xc28b50,-.06,1.0,-.3);
   for(const x of[-.17,.17])piece(a,bevel(.045,.56,.025,.009),0xd4ad71,x,1.0,-.248);
  }
  geo=merge(a);humanCache.set(key,geo);
 }
 const bodyMesh=new T.Mesh(geo,paint);bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;body.add(bodyMesh);
 const segments=[];
 for(let i=0;i<8;i++){
  const color=i<4?0x4b3228:coat;
  const lKey=color+'-'+(i<4?'leg':'arm-'+i%2);
  if(!limbCache.has(lKey))limbCache.set(lKey,(()=>{
   const pp=[],r=i<4?.075:.10;
   piece(pp,cylinder,color,0,-.5,0,r,1,r);
   if(i>=4&&i%2){piece(pp,cylinder,0xf8fcff,0,-.9,0,.112,.20,.112);piece(pp,ball,0x3a4249,0,-1.06,0,.105,.18,.105);}
   return merge(pp);
  })());
  const m=new T.Mesh(limbCache.get(lKey),paint);root.add(m);m.castShadow=true;segments.push(m);
 }
 const boots=[];
 for(let i=0;i<2;i++){
  bootGeo??=merge([[bevel(.17,.12,.29,.03),0x3b2924,matrix(0,.07,.045)]]);
  const boot=new T.Mesh(bootGeo,paint);root.add(boot);boot.castShadow=true;boots.push(boot);
 }
 const axe=new T.Group();
 if(!axeGeo){
  const ap=[];
  piece(ap,cylinder,0x835c3d,0,.33,0,.026,.66,.026);
  piece(ap,bevel(.25,.22,.06,.018),0xb2ccca,.09,.59,0);
  piece(ap,bevel(.035,.22,.075,.01),0xe5f0e5,.22,.59,0);
  axeGeo=merge(ap);
 }
 axe.add(new T.Mesh(axeGeo,metal));root.add(axe);
 axe.visible=hero||role==='cutter'||role==='guard';
 const cargo=new T.Group();body.add(cargo);cargo.position.set(0,.65,-.37);
 return {root,body,shadow,segments,boots,axe,cargo,variant,hero,role,angle:0,travel:0,last:v(0,0,0),init:false,feet:[{},{}],hitTime:-100,hitTarget:null};
}

function worldPosition(a){return {x:a.root.position.x,y:a.root.position.z};}
function segment(mesh,a,b,radius=1){
 const d=b.clone().sub(a);mesh.position.copy(a);
 mesh.quaternion.setFromUnitVectors(v(0,-1,0),d.clone().normalize());
 mesh.scale.set(radius,d.length(),radius);
}
function twoBone(parts,index,from,to,bend){const mid=from.clone().lerp(to,.5).add(bend);segment(parts[index],from,mid);segment(parts[index+1],mid,to);}
function turnAngle(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;}

function animateHuman(a,pos,dt,time,options={}){
 const dx=pos.x-a.last.x,dz=pos.y-a.last.z,move=Math.hypot(dx,dz);
 if(!a.init||move>1.5){a.last.set(pos.x,0,pos.y);a.feet=[{},{}];a.init=true;}
 a.root.position.set(pos.x,.025,pos.y);
 const moving=move>.0002&&move<2;
 const desired=options.target?Math.atan2(options.target.x-pos.x,options.target.y-pos.y):moving?Math.atan2(dx,dz):a.angle;
 a.angle=turnAngle(a.angle,desired,1-Math.exp(-dt*12));
 a.root.rotation.y=a.angle;
 a.root.updateMatrixWorld(true);
 if(a.shadow){a.shadow.position.copy(a.root.worldToLocal(v(pos.x+.12,.13,pos.y-.32)));a.shadow.rotation.z=-a.angle;}
 a.travel+=moving?move:0;
 a.body.position.y=moving?Math.abs(Math.sin(a.travel*9))*.025:Math.sin(time*2+a.variant)*.007;
 a.body.rotation.z=options.chop?Math.sin(options.phase*Math.PI*2)*.07:0;
 a.body.rotation.x=options.chop?-.08:0;
 const phase=a.travel/.72;
 for(let i=0;i<2;i++){
  const f=a.feet[i],p=(phase+i*.5)%1,side=i===0?-.13:.13;
  const forward=v(Math.sin(a.angle),0,Math.cos(a.angle)),right=v(Math.cos(a.angle),0,-Math.sin(a.angle));
  if(f.anchor&&Math.hypot(f.anchor.x-pos.x,f.anchor.z-pos.y)>.65)f.anchor=null;
  if(!f.anchor){f.anchor=a.root.position.clone().addScaledVector(right,side);f.anchor.y=.035;f.start=f.anchor.clone();f.end=f.anchor.clone();f.phase=p;}
  if(moving&&p<.44){
   if(f.phase>=.44){f.start=f.anchor.clone();f.end=a.root.position.clone().addScaledVector(forward,.29).addScaledVector(right,side);f.end.y=.035;}
   f.anchor.copy(f.start).lerp(f.end,p/.44);f.anchor.y=.035+Math.sin(p/.44*Math.PI)*.13;
  }else if(!moving){
   const goal=a.root.position.clone().addScaledVector(right,side);goal.y=.035;f.anchor.lerp(goal,Math.min(1,dt*12));
  }
  f.phase=p;
  const foot=a.root.worldToLocal(f.anchor.clone());foot.y=Math.max(.03,foot.y);
  const hip=v(side,.6,0);twoBone(a.segments,i*2,hip,foot,v(0,0,.12));
  a.boots[i].position.copy(foot);a.boots[i].rotation.y=0;
 }
 const swing=moving?Math.sin(a.travel*9)*.25:0;
 twoBone(a.segments,4,v(-.27,1.06,0),v(-.43,.7,.10+Math.sin(a.travel*9)*.12),v(-.09,0,.08));
 twoBone(a.segments,6,v(.27,1.06,0),v(.43,.7,.10-swing*.4),v(.09,0,.08));
 if(options.chop&&options.target){
  a.axe.visible=true;
  const target=v(options.target.x,.48,options.target.y),shoulder=v(pos.x,1.1,pos.y),toward=target.clone().sub(shoulder).normalize();
  const ph=options.phase,start=shoulder.clone().add(v(.25,.55,-.12)),contact=target.clone();
  const k=ph<.58?0:Math.pow((ph-.58)/.42,1.5),tip=start.lerp(contact,k);
  const hand=tip.clone().addScaledVector(toward,-.6*a.root.scale.y);
  const local=a.root.worldToLocal(hand.clone()),pivot=v(.27,1.06,0);
  local.sub(pivot).clampLength(.14,.53).add(pivot);
  twoBone(a.segments,6,pivot,local,v(.08,0,-.13));
  a.axe.position.copy(local);
  const localTip=a.root.worldToLocal(tip);
  a.axe.quaternion.setFromUnitVectors(UP,localTip.sub(local).normalize());
 }else{
  a.axe.visible=a.hero||a.role==='cutter'||a.role==='guard';
  a.axe.position.set(.29,.66,.06);a.axe.rotation.set(0,0,-1.1);
 }
 a.last.set(pos.x,0,pos.y);a.root.updateMatrixWorld(true);
}

function foliage(){
 const green=[],snow=[],wood=[];
 piece(wood,cylinder,0xb77d58,0,.55,0,.07,1.1,.07);
 for(let tier=0;tier<3;tier++){
  const radius=1.32-tier*.34,y=.4+tier*.84,height=1.62-tier*.20;
  for(const cap of[false,true]){
   const profile=cap?[[.86,.31,0xc1f8ff],[.66,.51,0xd8ffff],[.29,.84,0xf1ffff],[0,1.045,0xffffff]]:[[1,.01,0x5e9fe0],[.76,.33,0x82c4ff],[.31,.77,0x94d4ff],[0,1,0xbbf5fe]];
   const pos=[],colors=[],segments=32;
   const point=(ring,n)=>{
    let[rr,yy,col]=profile[ring];const cut=n%4===0;
    if(ring===0&&cut){rr*=.775;yy+=.180;}
    const angle=n/segments*Math.PI*2;
    return{
     v:[Math.sin(angle)*radius*rr,y+height*yy,Math.cos(angle)*radius*rr],
     c:(()=>{const c=new T.Color(cut&&!cap?0x1b4d87:col);if(!cap)c.multiplyScalar(tier===0?.78:tier===1?.93:1.08);return c;})()
    };
   };
   for(let ring=0;ring<profile.length-1;ring++)for(let n=0;n<segments;n++){
    const a=point(ring,n),b=point(ring,n+1),c=point(ring+1,n),d=point(ring+1,n+1);
    for(const q of[a,b,c,b,d,c]){pos.push(...q.v);colors.push(q.c.r,q.c.g,q.c.b);}
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.computeVertexNormals();
   piece(cap?snow:green,geo,0xffffff);
  }
 }
 return{wood:merge(wood),green:merge(green),snow:merge(snow)};
}

function hutParts(type=0,level=1){
 const wood=[],snow=[],details=[],lit=[];
 for(const x of[-1.02,1.02])for(const z of[-.36,.36])piece(wood,bevel(.15,.8,.15,.025),0xb77d58,x,.44,z);
 for(let n=0;n<5;n++){
  piece(wood,bevel(2.5,.13,.19,.025),n%2?0xf8b56f:0xe99a62,0,.92,-.4+n*.2);
  piece(details,bevel(2.4,.012,.012,.002),0xb8774c,0,1.0,-.31+n*.2);
 }
 for(const x of[-1.02,1.02])piece(wood,bevel(.12,.1,.84,.02),0x8e5939,x,.35,0);
 if(level>1)for(let n=0;n<3;n++)piece(details,bevel(.25,.26,.25,.02),0xbc885d,1.25,.25+n*.18,.1);
 return{wood:merge(wood),snow:merge(snow),details:merge(details),lit:merge(lit)};
}

function animalSections(spiny){
 return [[-1.17,1.02,.035,.07],[-.98,1.05,.42,.43],[-.65,1.08,.57,.55],[-.2,1.1,.61,.59],[.26,1.14,.64,spiny?.79:.68],[.57,1.16,.55,.61],[.81,1.06,.43,.45],[1.04,.94,.39,.32],[1.29,.83,.29,.23],[1.55,.75,.21,.15],[1.72,.72,.16,.11],[1.81,.72,.075,.075]];
}
function animalSkin(spiny,alpha=false){
 const sections=animalSections(spiny||alpha),pos=[],col=[],index=[],rings=48,sides=20;
 for(let i=0;i<=rings;i++){
  const u=i/rings*(sections.length-1),k=Math.min(sections.length-2,Math.floor(u)),f=u-k,a=sections[k],b=sections[k+1];
  const sample=c=>{
   const p=sections[Math.max(0,k-1)][c],q=a[c],r=b[c],ss=sections[Math.min(sections.length-1,k+2)][c];
   return .5*((2*q)+(-p+r)*f+(2*p-5*q+4*r-ss)*f*f+(-p+3*q-3*r+ss)*f*f*f);
  };
  const z=sample(0),cy=sample(1),rx=Math.max(.015,sample(2)),ry=Math.max(.02,sample(3));
  for(let j=0;j<=sides;j++){
   const angle=j/sides*Math.PI*2,xx=Math.cos(angle),yy=Math.sin(angle);
   pos.push(xx*rx,cy+yy*ry,z);
   const c=alpha?C(yy<-.3?0x8ea9c4:yy<.18?0xbfd4e8:0xeaf6ff):C(yy<-.3?0xc7b8ac:yy<.18?0xe5d8cc:0xfff8f2);
   col.push(c.r,c.g,c.b);
   if(i<rings&&j<sides){const n=i*(sides+1)+j;index.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}
function legSkin(){
 const rings=7,sides=12,g=new T.BufferGeometry(),ind=[];
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array((rings+1)*(sides+1)*3),3));
 g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array((rings+1)*(sides+1)*3),3));
 const colors=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){
  const c=C(i<3?0xe8dace:0xfff8f2);colors.push(c.r,c.g,c.b);
  if(i<rings&&j<sides){const n=i*(sides+1)+j;ind.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);
 const mesh=new T.Mesh(g,paint);mesh.frustumCulled=false;return mesh;
}
function shapeLeg(mesh,hip,foot,bend){
 const mid=hip.clone().lerp(foot,.48).add(bend),pos=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal;
 for(let i=0;i<=7;i++){
  const t=i/7,point=hip.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(mid,2*t*(1-t)).addScaledVector(foot,t*t);
  const tangent=mid.clone().sub(hip).multiplyScalar(1-t).addScaledVector(foot.clone().sub(mid),t).normalize();
  const right=v(1,0,0).addScaledVector(tangent,-tangent.x).normalize(),side=new T.Vector3().crossVectors(tangent,right).normalize();
  const r=t<.25?lerp(.155,.235,t/.25):lerp(.235,.125,(t-.25)/.75);
  for(let j=0;j<=12;j++){
   const a=j/12*Math.PI*2,n=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a)),k=i*13+j;
   pos.setXYZ(k,point.x+n.x*r,point.y+n.y*r,point.z+n.z*r);normal.setXYZ(k,n.x,n.y,n.z);
  }
 }
 pos.needsUpdate=normal.needsUpdate=true;
}
function curvedQuill(length,fan,alpha=false){
 const pos=[],colors=[],idx=[];
 for(let i=0;i<=7;i++){
  const t=i/7,rr=Math.max(.001,(1-t)*.11),center=v(fan*t*t*length*.38,t*length,-t*t*length*.8);
  for(let j=0;j<=8;j++){
   const aa=j/8*Math.PI*2;
   pos.push(center.x+Math.cos(aa)*rr,center.y+Math.sin(aa)*rr*.65,center.z+Math.sin(aa)*rr);
   const c=C(alpha?(t>.7?0xffd36b:0x3f7aa8):(t>.8?0xcab8a4:0x75665c));
   colors.push(c.r,c.g,c.b);
   if(i<7&&j<8){const n=i*9+j;idx.push(n,n+9,n+1,n+1,n+9,n+10);}
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
function wolfModel(id,kind){
 const root=new T.Group(),body=new T.Group();root.add(body);
 const alpha=kind==='alpha',spiny=alpha||(kind?kind==='spine':id%3===0),fur=alpha?0xdbeeff:0xfff8f2,a=[];
 piece(a,animalSkin(spiny,alpha),0xffffff);
 piece(a,ball,0x312b29,0,.735,1.81,.135,.085,.07);
 piece(a,ball,0x81746a,-.035,.78,1.86,.025,.012,.009);
 for(const side of[-1,1]){
  const x=side*.278;
  piece(a,ball,0xc4b3a5,x,1.005,1.18,.085,.055,.055);
  piece(a,ball,alpha?0xff9d2e:0x292d33,x,1.025,1.225,.057,.039,.032);
  piece(a,smallBall,0xffffff,x-side*.012,1.042,1.253,.014,.013,.01);
  piece(a,bevel(.15,.035,.05,.012),alpha?0x3a6285:0x8e8175,x,1.074,1.222,1,1,1,0,0,side*-.2);
  piece(a,ball,fur,side*.265,1.255,.93,.105,.125,.075);
  piece(a,ball,0xa9988c,side*.265,1.27,.985,.063,.075,.025);
  if(alpha)piece(a,curvedQuill(.68,side*1.5,true),0xffffff,side*.24,1.26,.95,1,1,1,.35,0,-side*.35);
  const mouth=new T.CatmullRomCurve3([v(side*.01,.638,1.84),v(side*.15,.641,1.69),v(side*.23,.699,1.47)]);
  piece(a,new T.TubeGeometry(mouth,8,.012,4,false),0x6e5c51);
 }
 piece(a,ball,fur,0,1.04,-1.13,.15,.16,.23);
 if(spiny){
  const sec=animalSections(true);
  for(let row=-1;row<=1;row++)for(let n=0;n<9;n++){
   const z=1.22-n*.245,k=Math.max(0,sec.findIndex((q,i)=>i<sec.length-1&&q[0]<=z&&sec[i+1][0]>=z)),aa=sec[k],bb=sec[k+1],f=(z-aa[0])/(bb[0]-aa[0]),yy=lerp(aa[1]+aa[3],bb[1]+bb[3],f)-.14,hh=(.48+Math.sin((n+1)/11*Math.PI)*.4)*(row?.88:1);
   piece(a,curvedQuill(hh,row*1.1,alpha),0xffffff,row*.19,yy,z,1,1,1,0,0,-row*.16);
  }
  for(const side of[-1,1])for(let n=0;n<5;n++)piece(a,curvedQuill(.46+n*.025,side*1.8,alpha),0xffffff,side*.37,1.15+n*.07,1.12-n*.26,1,.8,1,0,0,-side*.42);
 }
 body.add(solid(a));
 const legs=[],paws=[];
 for(let i=0;i<4;i++){const m=legSkin();root.add(m);legs.push(m);}
 for(let i=0;i<4;i++){
  const pp=[];piece(pp,ball,fur,0,.075,.05,.23,.10,.235);
  for(let n=0;n<3;n++){
   piece(pp,ball,0xf4e9df,(n-1)*.12,.07,.20,.08,.075,.09);
   piece(pp,cone,0x36312c,(n-1)*.12,.055,.29,.03,.09,.035,Math.PI/2);
  }
  const paw=solid(pp);root.add(paw);paws.push(paw);
 }
 const tail=new T.Group();root.add(tail);
 return{root,body,legs,tail,paws,feet:[{},{},{},{}],last:v(0,0,0),angle:0,travel:0,id,spiny};
}

function registerGeometry(){
 const a=[];piece(a,bevel(1.85,.065,1.18,.08),0x77716e,0,.19,0);piece(a,bevel(1.73,.025,1.06,.07),0x4d4844,0,.24,0);return merge(a);
}
function infrastructureModel(id,tier){
 const wood=[],roof=[],detail=[];
 const open=id==='hauler'||id==='processor',wide=id==='warehouse'?1.8:1.5;
 piece(wood,bevel(wide+.2,.15,1.3,.04),0xb3976f,0,.1,0);
 if(open){for(const x of[-.7,.7])for(const z of[-.5,.5])piece(wood,bevel(.12,1.35,.12,.02),0xa57b51,x,.8,z);}
 else{
  piece(wood,bevel(wide,1.2,1.05,.05),0xa47b53,0,.76,0);
  for(let n=0;n<5;n++)piece(detail,bevel(wide+.04,.06,1.08,.012),0xbd9667,0,.3+n*.23,0);
  piece(detail,bevel(.37,.78,.05,.02),0x345754,0,.53,.55);
  for(const x of[-.48,.48]){piece(detail,bevel(.27,.32,.05,.02),0xffd18a,x,1.0,.56);piece(detail,cube,0x765d43,x,1.0,.6,.035,.33,.04);}
 }
 for(const side of[-1,1]){
  piece(roof,bevel(wide*.72,.1,1.55,.025),0x507ca5,side*wide*.27,1.58,0,1,1,1,0,0,side*.42);
  piece(roof,bevel(wide*.74,.08,1.6,.02),0xeff5e8,side*wide*.27,1.65,0,1,1,1,0,0,side*.42);
 }
 if(tier>1){piece(wood,bevel(.55,.85,.82,.03),0xaa8153,.95,.52,0);piece(roof,bevel(.64,.09,.93,.025),0xeaf1e4,.95,.99,0);}
 if(tier>2)for(const x of[-.9,.9])piece(detail,bevel(.08,.4,.08,.01),0xe6bd6d,x,1.8,0);
 if(id==='cutter')for(let n=0;n<5;n++)piece(detail,cylinder,0x8b5d3b,-.92,.2+(n%3)*.17,(Math.floor(n/3)-.5)*.22,.08,.52,.08,0,0,Math.PI/2);
 if(id==='hauler'){for(const x of[-.4,.4])piece(detail,bevel(.06,.07,.9,.02),0x8b9b91,x,.2,0);piece(detail,bevel(.85,.1,.55,.02),0xc49b63,0,.3,0);}
 if(id==='warehouse')for(let n=0;n<3;n++)piece(detail,bevel(.34,.36,.34,.025),0xc6a170,-.5+n*.42,.4,.73);
 if(id==='collector')for(let n=0;n<7;n++)piece(detail,cylinder,0xf1bf51,-.5+(n%3)*.17,.2+Math.floor(n/3)*.07,.76,.09,.045,.09);
 if(id==='seller')piece(detail,bevel(.7,.3,.08,.025),0xd5ab6b,0,1.28,.6);
 return {wood:merge(wood),roof:merge(roof),detail:merge(detail)};
}

export function createScene3D(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=false;
 const scene=new T.Scene();scene.background=new T.Color(0xe7f3ff);
 const sun=new T.DirectionalLight(0xffffff,1.05);sun.position.set(-7,14,9);scene.add(sun,sun.target);
 const camera=new T.OrthographicCamera(-8,8,10,-10,.1,260),mapGroup=new T.Group(),actorsGroup=new T.Group(),fxGroup=new T.Group();
 scene.add(mapGroup,actorsGroup,fxGroup);

 const hero=makeHuman(0,true);actorsGroup.add(hero.root);
 const orbit=[];for(let n=0;n<3;n++){const m=new T.Mesh(axeGeo,metal);m.scale.setScalar(.55);scene.add(m);orbit.push(m);}
 const focus=new T.Mesh(new T.TorusGeometry(.64,.055,6,40,Math.PI*.72),new T.MeshBasicMaterial({color:0x47efff}));
 focus.rotation.x=-Math.PI/2;scene.add(focus);
 const focus2=new T.Mesh(focus.geometry,focus.material);focus2.rotation.set(-Math.PI/2,0,Math.PI);scene.add(focus2);

 const heroStacks=new Map();let cashUntil=0;
 const workers=new Map(),trees=new Map(),stalls=[],wolves=new Map(),customers=[],citizens=[],products=[],dynamicProps=[],siteModels=[];
 let roadMesh=null,roadTier=-1,comboPulse={time:-100,tier:1},currentWorld=null,level=-1,lastTime=0,width=0,height=0,quality=2,perf=[],frameCounter=0;
 const ink=createInkPass(renderer,scene,camera);
 if(new URLSearchParams(location.search).has('noink'))ink.disable('requested');
 renderer.info.autoReset=false;
 const stats={engine:'webgl-three',quality:'high',drawCalls:0,triangles:0,frameMs:[],frameIntervalMs:[],renderer:T.REVISION};
 const intervals=[];
 let currentTown=null,groveGeo=null;

 const crowd=new Map(),crowdShade=new T.CircleGeometry(.4,24);
 const crowdShadeMat=new T.MeshBasicMaterial({color:0x7ea0d0,transparent:true,opacity:.8,depthWrite:false});
 function submitPart(geo,mat,transform){
  let batch=crowd.get(geo);
  if(!batch||batch.count>=batch.instanceMatrix.count){
   const n=batch?2*batch.instanceMatrix.count:96;
   const next=new T.InstancedMesh(geo,mat,n);
   next.instanceMatrix.setUsage(T.DynamicDrawUsage);
   next.frustumCulled=false;next.count=0;
   if(geo===crowdShade)next.renderOrder=2;
   if(batch){
    next.instanceMatrix.array.set(batch.instanceMatrix.array);
    next.count=batch.count;actorsGroup.remove(batch);batch.dispose();
   }
   actorsGroup.add(next);crowd.set(geo,next);batch=next;
  }
  batch.setMatrixAt(batch.count++,transform);
 }
 function submitActorToCrowd(a){
  a.root.updateMatrixWorld(true);
  for(const limb of a.segments)submitPart(limb.geometry,paint,limb.matrixWorld);
  for(const boot of a.boots)submitPart(boot.geometry,paint,boot.matrixWorld);
  submitPart(a.body.children[0].geometry,paint,a.body.children[0].matrixWorld);
  submitPart(crowdShade,crowdShadeMat,a.shadow.matrixWorld);
 }
 function submitQueue(opt,enabled){
  for(const m of crowd.values())m.count=0;
  let visible=0;
  if(enabled){
   for(const a of [...customers,...citizens]){
    if(!a.root.visible)continue;
    const x=a.pos.x-opt.cam.x,y=a.pos.y-opt.cam.y;
    if(Math.abs(x-y)>width/opt.unit*.53+1.1||Math.abs(x+y)>height/opt.unit*.76+2.8)continue;
    submitActorToCrowd(a);
    visible++;
   }
  }
  stats.queueVisible=visible;stats.queueDraws=0;
  for(const m of crowd.values()){
   m.visible=m.count>0;
   if(m.visible){
    m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,16*m.count);
    m.instanceMatrix.needsUpdate=true;stats.queueDraws++;
   }
  }
 }

 const snowGeo=new T.BufferGeometry(),snowPos=new Float32Array(180*3);
 snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));
 const snowMat=new T.PointsMaterial({color:0xffffff,size:.048,transparent:true,opacity:.82,depthWrite:false});
 const snowFall=new T.Points(snowGeo,snowMat);scene.add(snowFall);

 const steamGeo=new T.BufferGeometry(),steamPos=new Float32Array(48*3);
 steamGeo.setAttribute('position',new T.BufferAttribute(steamPos,3));
 scene.add(new T.Points(steamGeo,new T.PointsMaterial({color:0xffffff,size:.11,transparent:true,opacity:.24,depthWrite:false})));

 const particleGeometry=new T.SphereGeometry(.035,5,4);
 const particleMaterials={snow:new T.MeshBasicMaterial({color:0xf9fbef}),chip:new T.MeshBasicMaterial({color:0xcaa271}),gold:new T.MeshBasicMaterial({color:0xffd46b})};
 const pool=[];
 for(let i=0;i<90;i++){const m=new T.Mesh(particleGeometry,particleMaterials.snow);m.visible=false;fxGroup.add(m);pool.push({mesh:m,life:0,v:v(0,0,0)})}
 function particles(pos,count=5,kind='snow'){
  let used=0;
  for(const f of pool){
   if(f.life>0)continue;
   f.mesh.material=particleMaterials[kind];
   f.mesh.position.set(pos.x,(kind==='snow'?1.7:.55)+Math.random()*.3,pos.y);
   f.mesh.visible=true;f.life=.5+Math.random()*.4;
   f.v.set((Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2);
   if(++used>=count)break;
  }
 }
 function addProduct(type,from,to,life=.42){
  const mesh=new T.Mesh(product(type),type==='coin'||type==='greens'?paint:type==='gold'||type==='tools'?metal:timber);
  mesh.castShadow=false;fxGroup.add(mesh);
  const effect={mesh,from:v(from.x,from.z??.8,from.y),to:v(to.x,to.z??1,to.y),life,max:life,arc:type==='meat'?.165*10:.9};
  products.push(effect);
  if(products.length>60){const old=products.shift();fxGroup.remove(old.mesh)}
  return effect;
 }
 function disposeObject(root){
  const shared=new Set([...productCache.values(),...humanCache.values(),...limbCache.values(),bootGeo,axeGeo,cube,ball,smallBall,cylinder,cone]);
  const disposed=new Set(),materials=new Set([paint,timber,metal,glow,shadowMat,firPaint]);
  root.traverse(o=>{
   if(o.geometry&&!shared.has(o.geometry)&&!disposed.has(o.geometry)){o.geometry.dispose();disposed.add(o.geometry)}
   if(o.material&&!materials.has(o.material)){o.material.dispose();materials.add(o.material)}
  });
 }
 function addTrees(w){
  for(const t of w.trees){
   if(trees.has(t.id))continue;
   const group=new T.Group(),stump=new T.Group(),geo=groveGeo??(groveGeo=foliage(level)),folMat=firMaterial();
   folMat.transparent=true;folMat.opacity=1;
   group.add(new T.Mesh(geo.wood,timber),new T.Mesh(geo.green,folMat),new T.Mesh(geo.snow,folMat));
   group.position.set(t.x,0,t.y);
   const stumpParts=[];
   piece(stumpParts,cylinder,0x7f573c,0,.13,0,.13,.26,.13);
   piece(stumpParts,cylinder,0xe2be89,0,.27,0,.12,.014,.12);
   stump.add(solid(stumpParts,timber));stump.position.set(t.x,0,t.y);
   mapGroup.add(stump,group);
   const shadow=blob(mapGroup,t.x,t.y,w.town?1.25:1.45);
   trees.set(t.id,{shadow,group,stump,folMat,fall:0,kick:0,seed:t.id,lastHp:t.hp});
  }
 }

 function makeSledProp(startPos){
  const sledParts=[];
  piece(sledParts,bevel(.78,.09,.63,.02),0xb68252,0,.16,0);
  for(const x of[-.37,.37])piece(sledParts,bevel(.055,.08,1.0,.025),0x7d8b86,x,.06,0);
  for(const z of[-.3,.3])piece(sledParts,cube,0x9a6b44,0,.27,z,.84,.06,.065);
  const sled=solid(sledParts,timber);actorsGroup.add(sled);
  const load=new T.InstancedMesh(product('wood'),timber,16);actorsGroup.add(load);
  return {kind:'sled',mesh:sled,load,x:startPos.x,z:startPos.y,angle:0,lastLoad:0};
 }

 function build(g){
  currentTown?.dispose();currentTown=null;groveGeo=null;roadMesh=null;roadTier=-1;
  level=g.level;currentWorld=world(g);
  disposeObject(mapGroup);mapGroup.clear();trees.clear();
  for(const p of dynamicProps)if(p.kind==='sled'){actorsGroup.remove(p.mesh,p.load);disposeObject(p.mesh);disposeObject(p.load);}
  for(const s of stalls)s.pavilion?.userData.dispose?.();
  for(const a of workers.values()){actorsGroup.remove(a.root);disposeObject(a.root);}workers.clear();
  for(const a of wolves.values()){actorsGroup.remove(a.root,a.shadow,a.contactShadow);disposeObject(a.root);if(a.shadow)disposeObject(a.shadow);}wolves.clear();
  for(const a of [...customers,...citizens]){actorsGroup.remove(a.root);disposeObject(a.root);}
  customers.length=0;citizens.length=0;stalls.length=0;siteModels.length=0;dynamicProps.length=0;

  const w=world(g),l=worldLayout(w),r=rng(level*319);
  const floor=new T.Mesh(new T.PlaneGeometry(340,340),new T.MeshBasicMaterial({color:0xe7f3ff}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.02;mapGroup.add(floor);

  if(w.town){
   currentTown=createTownView(mapGroup,w,{matrix,paint,timber,metal,product,foliage,firPaint,piece,solid,cube,cylinder,disposeObject});
  }else{
   const yc=document.createElement('canvas');yc.width=512;yc.height=384;const yg=yc.getContext('2d');
   function paintYard(large){
    yg.clearRect(0,0,512,384);yg.filter='blur(7px)';yg.shadowBlur=14;yg.shadowColor='#e9ab80';yg.fillStyle='#e9ab80';yg.beginPath();
    const shape=large?[[-11,-8],[-6.5,-4],[-2.5,0],[9,0],[10,6.2],[-11,.9]]:[[-11,.5],[-6.5,.15],[-2.5,0],[9,0],[10,6.2],[-11,4]];
    for(const [i,[x,z]]of shape.entries()){const xx=(x+11)/22*512,yy=(z+8)/14*384;i?yg.lineTo(xx,yy):yg.moveTo(xx,yy);}
    yg.closePath();yg.fill();
   }
   paintYard(w.unlocked>=2);
   const tex=new T.CanvasTexture(yc);tex.colorSpace=T.SRGBColorSpace;
   const yard=new T.Mesh(new T.PlaneGeometry(22,14),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
   yard.rotation.x=-Math.PI/2;yard.position.set(0,.04,-1);yard.renderOrder=-10;mapGroup.add(yard);
   dynamicProps.push({kind:'yard',expanded:w.unlocked>=2,redraw(){paintYard(true);tex.needsUpdate=true;}});
   const crumbs=[];
   for(let n=0;n<260;n++){const xx=-11+r()*21,zz=n%2?(r()-.5)*.65:5+xx*.16+(r()-.5)*.6;crumbs.push(xx,.075,zz);}
   const crumbGeo=new T.BufferGeometry();crumbGeo.setAttribute('position',new T.Float32BufferAttribute(crumbs,3));
   mapGroup.add(new T.Points(crumbGeo,new T.PointsMaterial({color:0xfaffff,size:.035,transparent:true,opacity:.9,depthWrite:false})));
  }

  for(const [idx,st] of w.stalls.entries()){
   const shape=new T.Shape();
   shape.moveTo(st.x-.74,st.y+.3);shape.quadraticCurveTo(st.x,st.y+.05,st.x+.74,st.y+.3);
   shape.lineTo(st.x+.56,st.y+2.1);shape.lineTo(st.x+.62,st.y+14);shape.lineTo(st.x-.62,st.y+14);shape.lineTo(st.x-.56,st.y+2.1);shape.closePath();
   const geo=new T.ShapeGeometry(shape,10);geo.rotateX(-Math.PI/2);geo.scale(1,1,-1);
   const edge=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xd5e5f7,side:T.DoubleSide}));edge.position.y=.065;mapGroup.add(edge);
   const inner=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xb9cde5,side:T.DoubleSide}));inner.scale.x=.88;inner.position.x=st.x*.12;inner.position.y=.07;mapGroup.add(inner);
   edge.userData.stallLane=idx;inner.userData.stallLane=idx;
   dynamicProps.push({kind:'lane',idx,edge,inner});
  }

  if(!w.town){
   const deco=foliage(level%4),decoData=[];
   for(let n=0;n<70;n++){
    const x=n%2?-10+r()*2:8+r()*3,z=-14+r()*27,at={x,y:z};
    if(Object.values(projectGeometry(w,l)).some(q=>distance(at,q.access)<2.25||distance(at,q.building)<1.85))continue;
    decoData.push(matrix(x,0,z,.8+r()*.5,.9+r()*.5,.8+r()*.5,0,r()*6.28));
   }
   for(let j=0;j<14;j++){const sz=1+(j%5)*.06;decoData.push(matrix(-9.45+j*.97,0,-9.5+Math.sin(j*1.75)*.45,sz,sz,sz,0,j))}
   for(const key of ['wood','green','snow']){
    const mesh=new T.InstancedMesh(deco[key],key==='wood'?timber:firPaint,decoData.length);
    decoData.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;mapGroup.add(mesh);
   }
   const decoShadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMat,decoData.length);
   decoShadows.renderOrder=1;
   decoData.forEach((m,i)=>decoShadows.setMatrixAt(i,matrix(m.elements[12]+.28,.11,m.elements[14]-.4,2.5,2.5,1,-Math.PI/2)));
   mapGroup.add(decoShadows);
  }

  addTrees(w);

  const stallTotal=w.stalls.length;
  for(let i=0;i<stallTotal;i++){
   const st=w.stalls[i],group=new T.Group();group.position.set(st.x,0,st.y);mapGroup.add(group);
   const stallShadow=blob(mapGroup,st.x,st.y,2.7);
   const stock=new T.InstancedMesh(product(st.type),st.type==='gold'||st.type==='tools'?metal:st.type==='greens'?paint:timber,20);
   mapGroup.add(stock);
   const cash=new T.InstancedMesh(product('coin'),paint,96),cashGhostMat=paint.clone();
   cashGhostMat.transparent=true;cashGhostMat.opacity=.005;cashGhostMat.depthWrite=false;
   const cashGhost=new T.InstancedMesh(product('coin'),cashGhostMat,96);
   stock.frustumCulled=cash.frustumCulled=cashGhost.frustumCulled=false;
   mapGroup.add(cash,cashGhost);
   const cp=cashStand(st),reg=new T.Mesh(registerGeometry(),timber);reg.position.set(cp.x,0,cp.y);mapGroup.add(reg);
   const ring=new T.Mesh(new T.TorusGeometry(w.town?.86:.68,.045,6,28),new T.MeshBasicMaterial({color:0xf0c55e}));
   ring.rotation.x=-Math.PI/2;const access=cashAccess(st);ring.position.set(access.x,.21,access.y);mapGroup.add(ring);
   stalls.push({group,stallShadow,stock,cash,cashGhost,register:reg,cashRing:ring,stage:-1,birth:0,lastServed:st.served,line:[],initial:true,pavilion:null});
   for(let n=0;n<11;n++){
    const actor=makeHuman(i*3+n+1);
    if(!w.town)actorsGroup.add(actor.root);
    actor.root.visible=false;actor.role='customer';actor.slot=n;actor.shop=i;
    actor.root.position.set(st.x,0,st.y+1.25+n*.95);
    actor.pos={x:st.x,y:st.y+1.25+n*.95};
    if(w.town&&!w.firstLog){actor.pos.y+=2.95;actor.root.position.z=actor.pos.y}
    actor.last.set(actor.pos.x,0,actor.pos.y);
    customers.push(actor);stalls[i].line.push(actor);
   }
  }

  // Strolling town citizens batched into the crowd instancer (0 extra draw calls).
  if(w.town){
   for(let n=0;n<16;n++){
    const cit=makeHuman(n+2);
    cit.root.visible=false;cit.root.scale.setScalar(.82);
    cit.pos={x:(n%2?-1.4:1.4),y:-2-n*1.5};
    cit.last.set(cit.pos.x,0,cit.pos.y);
    cit.seed=n;
    citizens.push(cit);
   }
  }

  if(!w.town){
   const prop=[];
   for(let n=0;n<12;n++)piece(prop,bevel(.19,.11,2.7,.025),n%2?0xb78b5f:0xc69e6b,-9.2+n*.2,.1,1.6);
   for(const x of[-9.4,-6.8])for(const z of[.25,2.95])piece(prop,cylinder,0x97734e,x,.4,z,.065,.7,.065);
   for(const z of[.25,2.95])piece(prop,cube,0x9c7c58,-8.1,.6,z,2.8,.065,.065);
   const gateParts=[];
   for(let n=-9;n<=9;n++){
    if(Math.abs(n)<3)continue;
    const x=n*.4;piece(gateParts,bevel(.39,1.18,.27,.025),n%2?0xc07b57:0xa96649,x,.65,0);piece(gateParts,cone,0xe7f3ff,x,1.37,0,.24,.43,.2);
   }
   for(const x of[-.92,.92])piece(gateParts,bevel(.16,1.35,.32,.02),0xbf752d,x,.72,.04);
   for(const x of[-.45,.45]){
    piece(gateParts,bevel(.85,1.08,.18,.025),0xb32021,x,.62,.02);
    for(let n=0;n<5;n++)piece(gateParts,bevel(.025,1.02,.03,.004),0xe24430,x-.32+n*.16,.62,.13);
    piece(gateParts,bevel(1.06,.11,.09,.015),0xe9a542,x,.64,.17,1,1,1,0,0,x<0?.8:-.8);
   }
   for(const yy of[.14,1.22])piece(gateParts,bevel(2.05,.13,.3,.025),0xe4a94c,0,yy,.12);
   const gate=solid(gateParts,timber.clone());gate.position.set(l.gate.x,0,l.gate.y);mapGroup.add(gate);dynamicProps.push({kind:'gate',mesh:gate});
   const gateDecor=[];
   for(let n=0;n<3;n++){
    piece(gateDecor,bevel(.65,.6,.65,.025),0xb78b64,l.gate.x-2.6+n%2*.58,.34+Math.floor(n/2)*.6,l.gate.y+.7);
    for(const off of[-.25,.25])piece(gateDecor,bevel(.06,.58,.04,.008),0xe0b88c,l.gate.x-2.6+n%2*.58+off,.34+Math.floor(n/2)*.6,l.gate.y+1.04);
   }
   for(let n=0;n<8;n++){
    const xx=l.gate.x+3.7+n*.18,zz=l.gate.y-3+n*.4;
    piece(gateDecor,bevel(1.05,.10,.18,.02),0xe2bd7e,xx,.15,zz);
    for(const dx of[-.4,.4])piece(gateDecor,bevel(.07,.12,.6,.015),0x514454,xx+dx,.23,zz);
   }
   const gateDecorMesh=solid(gateDecor);mapGroup.add(gateDecorMesh);dynamicProps.push({kind:'gateDecor',mesh:gateDecorMesh});
   for(const [x,z]of[[-5,3.5],[5.6,5.8],[3,-4.8]]){
    piece(prop,cylinder,0x806649,x,1,z,.045,2,.045);piece(prop,bevel(.23,.32,.23,.025),0xfac777,x,1.83,z);piece(prop,bevel(.29,.07,.29,.02),0x496d6a,x,2.01,z);
    const lightParts=[];piece(lightParts,cube,0xffc169,x,1.83,z,.15,.24,.15);mapGroup.add(solid(lightParts,glow));
   }
   for(let n=0;n<15;n++){
    const x=6.9+(n%2)*.35,z=-4+n*.6;
    piece(prop,cylinder,0x9a7951,x,.38,z,.055,.76,.055);piece(prop,ball,0xebf1e7,x,.79,z,.085,.04,.085);
    if(n<14)piece(prop,cube,0xb69a72,x,.45,z+.28,.06,.09,.65);
   }
   mapGroup.add(solid(prop,timber));
   const mineParts=[];
   for(let n=0;n<5;n++)piece(mineParts,new T.DodecahedronGeometry(.5,0),n%2?0x869b9a:0x748b8b,(n%3-1)*.37,.3+(n%2)*.3,(Math.floor(n/3)-.5)*.36,1,1.2,1);
   for(let n=0;n<7;n++)piece(mineParts,bevel(.18,.12,.11,.025),palette.gold,(n%3-1)*.2,.5+(n%2)*.23,.3);
   const mine=solid(mineParts);mine.position.set(l.mine.x,0,l.mine.y);mapGroup.add(mine);
   const warehouse=new T.Group(),pp=[];
   for(const x of[-.6,.6])piece(pp,cube,0x90704e,x,.25,0,.1,.5,.8);
   piece(pp,bevel(1.45,.1,.9,.02),0xb99569,0,.1,0);
   warehouse.add(solid(pp,timber));warehouse.position.set(l.forest.x,0,l.forest.y+.7);mapGroup.add(warehouse);
   dynamicProps.push({kind:'polenitsa',mesh:warehouse});
   const pile=new T.InstancedMesh(product('wood'),timber,36);mapGroup.add(pile);dynamicProps.push({kind:'pile',mesh:pile});
   for(const p of constructionProjects(g,w,l)){
    const group=new T.Group();group.position.set(p.building.x,0,p.building.y);mapGroup.add(group);
    const foundation=solid([[bevel(1.85,.08,1.4,.04),0xc5d9ee,matrix(0,.15,0)]]);group.add(foundation);
    const structure=new T.Group();group.add(structure);
    const ghostParts=[];
    for(const x of[-.85,.85])for(const z of[-.6,.6])piece(ghostParts,cube,0x88afa6,x,.6,z,.035,1.2,.035);
    for(const y of[.18,1.2])for(const z of[-.6,.6])piece(ghostParts,cube,0x88afa6,0,y,z,1.7,.035,.035);
    const ghost=solid(ghostParts,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.65}));group.add(ghost);
    const stand=new T.Mesh(registerGeometry(),timber);stand.position.set(p.stand.x,0,p.stand.y);mapGroup.add(stand);
    const coins=new T.InstancedMesh(product('coin'),paint,80);mapGroup.add(coins);
    const ring=new T.Mesh(new T.TorusGeometry(.62,.045,6,28),new T.MeshBasicMaterial({color:0x65c6e2}));
    ring.rotation.x=-Math.PI/2;ring.position.set(p.access.x,.21,p.access.y);mapGroup.add(ring);
    const banner=new T.Group(),postParts=[];
    for(const x of[-.53,.53])piece(postParts,cube,0x8e7452,x,.63,0,.045,1.25,.045);
    piece(postParts,bevel(1.16,.42,.055,.025),0x466b69,0,1.17,0);
    banner.add(solid(postParts));banner.position.set(p.stand.x,0,p.stand.y-.35);mapGroup.add(banner);
    siteModels.push({id:p.id,group,structure,foundation,ghost,stand,coins,ring,banner,tier:-1});
   }
  }

  for(const [k,role,variant] of [
   ['cutter','cutter',0],['cutter2','cutter',1],
   ['hauler','hauler',1],['hauler2','hauler',2],['hauler3','hauler',3],
   ['seller','seller',4],['seller2','seller',5],['seller3','seller',6],
   ['collector','collector',2],['collector2','collector',3],['collector3','collector',4],['collector4','collector',5],
   ['guardNorth','guard',6],['guardEast','guard',7],
   ['helper','helper',5]
  ]){
   const actor=makeHuman(variant,false,role);
   actorsGroup.add(actor.root);workers.set(k,actor);
  }
  dynamicProps.push({...makeSledProp(w.auto.hauler),slot:'hauler',actorKey:'hauler'});
  if(w.town){
   dynamicProps.push({...makeSledProp(w.auto.hauler2||w.auto.hauler),slot:'hauler2',actorKey:'hauler2'});
   dynamicProps.push({...makeSledProp(w.auto.hauler3||w.auto.hauler),slot:'hauler3',actorKey:'hauler3'});
  }else{
   const sawParts=[];piece(sawParts,bevel(1.25,.7,.8,.05),0xa3835c,0,.35,0);piece(sawParts,bevel(1.4,.1,.9,.02),0xc0a277,0,.75,0);
   const saw=solid(sawParts,timber),sp=projectGeometry(w,l).processor.building;
   saw.position.set(sp.x,0,sp.y);mapGroup.add(saw);
   const blade=new T.Mesh(new T.CylinderGeometry(.35,.35,.035,20),new T.MeshStandardMaterial({color:0xa8c5c3,roughness:.3,metalness:.5}));
   blade.rotation.z=Math.PI/2;blade.position.set(sp.x,.9,sp.y);mapGroup.add(blade);
   dynamicProps.push({kind:'saw',mesh:saw,blade});
  }
  hero.init=false;hero.feet=[{},{}];
 }

 const footprints=[];
 const feetInst=new T.InstancedMesh(new T.PlaneGeometry(.13,.26),new T.MeshBasicMaterial({color:0x83a6ad,transparent:true,opacity:.25,depthWrite:false}),140);
 scene.add(feetInst);feetInst.count=0;
 function trailPrint(x,z,angle,size=1){footprints.push({x,z,angle,size});if(footprints.length>140)footprints.shift();}
 function worker(k,pos,dt,time,options={}){
  const a=workers.get(k);if(!a)return;
  a.root.visible=!!pos;
  if(pos){animateHuman(a,pos,dt,time,options);a.root.scale.setScalar(.86)}
 }
 function fallDirection(tr,g){
  const w=world(g),p=w.player,away=Math.atan2(tr.x-p.x,tr.y-p.y);
  let best=away,score=-Infinity;
  for(let n=0;n<12;n++){
   const a=n*Math.PI/6;let s=Math.cos(a-away)*.8;
   for(const d of [.7,1.4,2.1]){
    const q={x:tr.x+Math.sin(a)*d,y:tr.y+Math.cos(a)*d};
    if(distance(q,p)<.8)s-=5;
    for(const t of w.trees)if(t.id!==tr.id&&t.regrow<=0&&distance(q,t)<.8)s-=2;
    for(const [i,st] of w.stalls.entries())if((w.town?stallOpen(w,i):i<w.unlocked)&&distance(q,st)<1.5)s-=3;
   }
   if(s>score){score=s;best=a}
  }
  return best;
 }
 const pulses=[];
 function flashGate(data,g){
  const w=world(g),front=data.front||'north',at=w.town?gateOf(w,front):w.mapLayout.gate;
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.82,color:data.manual?0x35efff:0xffcb6d,side:T.DoubleSide});
  const startAng=front==='east'?-Math.PI*.38:.12;
  const arc=new T.Mesh(new T.RingGeometry(.90,1,32,1,startAng,Math.PI-.24),material);
  arc.rotation.x=-Math.PI/2;
  arc.position.set(at.x+(front==='east'?.68:0),.32,at.y+(front==='east'?0:-.68));
  const reach=Math.min(6.5,Math.max(2,distance(at,data.to)));
  fxGroup.add(arc);pulses.push({arc,time:lastTime,reach});
 }

 function event(kind,data,g){
  if(kind==='wallet'&&!data.worker)cashUntil=lastTime+(world(g).town?1.3:2.3);
  if(kind==='invest')cashUntil=lastTime+.8;
  if(kind==='combo')comboPulse={time:lastTime,tier:data.tier};
  if(kind==='harvest'){
   const owned=data.to===world(g).player;
   const target=owned?cargoPoint(data.to,data.type,data.type==='wood'?.38+Math.min(29,Math.max(0,data.to.wood-1))*.35:.3+Math.min(25,Math.max(0,(data.to[data.type]||1)-1))*(data.type==='meat'?.14:.18)):{...data.to,z:1.02};
   const effect=addProduct(data.type,{...data.from,z:data.from.z??(data.type==='wood'?.65:.55)},target,data.type==='meat'?.52:.42);
   if(owned){effect.follow=data.type;effect.followHeight=target.z;}
   particles(data.from,data.type==='wood'?6:2,data.type==='wood'?'chip':'gold');
   const tree=trees.get(data.from.id);
   if(tree){tree.kick=.25;tree.fall=fallDirection(data.from,g);particles(data.from,7,'snow')}
   if(data.to===world(g).player&&data.type!=='meat'){hero.hitTarget=data.from;hero.hitTime=lastTime;}
   else if(data.type==='wood'){
    const actor=workers.get('cutter');if(actor){actor.hitTarget=data.from;actor.hitTime=lastTime;}
   }
  }
  if(kind==='tree'){const tree=trees.get(data.id);if(tree)tree.fall=fallDirection(data,g);}
  if(kind==='deliver'){for(let i=0;i<Math.min(6,data.count||1);i++)addProduct(data.type,{...data.from,z:1.05},{...data.to,z:.98},.36+i*.045);}
  if(['receipt','invest','cashFlight'].includes(kind)&&data.from&&data.to){
   for(let i=0;i<Math.min(12,Math.ceil(data.amount));i++){
    const pickup=kind==='cashFlight'&&data.kind==='pickup';
    const from=kind==='invest'?cargoPoint(world(g).player,'coin',1.05):data.from;
    const to=pickup?cargoPoint(world(g).player,'coin',.25+Math.min(world(g).town?41:64,Math.max(0,Math.floor(g.money)-data.amount)+i)*.13):data.to;
    const effect=addProduct('coin',from,to,(data.duration||.42)+i*.004);
    if(pickup){effect.follow='coin';effect.followHeight=to.z;}
   }
  }
  if(kind==='sell'&&data.from&&data.to)addProduct(data.type,{...data.from,z:1.05},{...data.to,z:1.1},.28);
  if(kind==='coinLand')particles(data.to,2,'gold');
  if(kind==='buildStart')for(let i=0;i<Math.min(12,data.units||12);i++)addProduct('coin',{...data.from,z:1.0},{...data.to,z:.6},.6+i*.07);
  if(kind==='built')particles(data.to,22,'gold');
  if(['unlock','staff','complete','orderReward','combo'].includes(kind)){
   const p=data.to||world(g).player;particles(p,kind==='combo'?Math.min(28,8+data.tier*5):12,'gold');
   if(kind==='unlock'||kind==='staff'){const idx=data.id==='gold'?2:data.id==='meat'?1:0;if(stalls[idx])stalls[idx].stage=-1;}
  }
  if(kind==='fight'){
   if(world(g).town)flashGate(data,g);
   if(data.manual){hero.hitTarget=data.to;hero.hitTime=lastTime}
   particles(data.to,4,'snow');
   const a=wolves.get(data.to.id);if(a)a.flinch=.25;
  }
  if(kind==='process'){addProduct('wood',{...data.from,z:.6},{...data.to,z:.9});addProduct('board',{...data.to,z:.9},{...data.from,z:.6},.6);}
 }

 function render(g,opt){
  renderer.info.reset();
  const start=performance.now(),w=world(g),l=worldLayout(w),a=w.auto,time=opt.t,dt=clamp(time-lastTime,.001,.1);
  lastTime=time;
  if(g.level!==level||world(g)!==currentWorld)build(g);
  if(width!==opt.W||height!==opt.H){width=opt.W;height=opt.H;renderer.setSize(width,height,false)}

  // Subtle atmospheric shift during blizzards & polar capital chapters.
  if(w.town){
   const storm=w.weather?.active;
   scene.background.setHex(storm?0xd8e8f8:landOf(w)>=10?0xe3f0ff:0xe7f3ff);
  }

  const scale=opt.unit*1.4;
  camera.left=-width/(2*scale);camera.right=width/(2*scale);camera.top=height/(2*scale);camera.bottom=-height/(2*scale);
  camera.updateProjectionMatrix();
  const target=v(opt.cam.x,0,opt.cam.y);
  camera.position.copy(target).add(v(36,49.14,36));camera.lookAt(target);camera.updateMatrixWorld();
  sun.position.set(opt.cam.x-5,15,opt.cam.y+5);sun.target.position.set(opt.cam.x,0,opt.cam.y);sun.target.updateMatrixWorld();

  if(w.town){if(trees.size!==w.trees.length)addTrees(w);currentTown.update(w,time,project,opt.unit)}

  for(const tr of w.trees){
   const obj=trees.get(tr.id);if(!obj)continue;
   const age=w.town?w.elapsed-tr.cutAt:(tr.cycle||5)-tr.regrow;
   const dx=tr.x-w.player.x,dy=tr.y-w.player.y;
   const range=!tr.retired&&Math.abs(dx-dy)<width/opt.unit*.58+3&&Math.abs(dx+dy)<height/opt.unit*.83+6;
   obj.shadow.visible=range&&tr.regrow<=0;
   if(!range){obj.stump.visible=false;obj.group.visible=false;continue;}
   obj.stump.visible=tr.regrow>0;obj.stump.position.set(tr.x,0,tr.y);
   obj.group.position.set(tr.x,0,tr.y);obj.group.rotation.set(0,0,0);obj.group.scale.setScalar(1);
   if(tr.regrow>0){
    if(age<.72){
     const f=clamp(age/.72,0,1);obj.group.visible=true;
     const rot=new T.Quaternion().setFromAxisAngle(v(Math.cos(obj.fall),0,-Math.sin(obj.fall)),Math.min(Math.PI*.49,f*f*1.6));
     obj.group.quaternion.copy(rot);obj.group.position.y=-f*f*.15;
    }else if(tr.regrow<1.7){obj.group.visible=true;obj.group.scale.setScalar(.08+(1-tr.regrow/1.7)*.92);}
    else obj.group.visible=false;
   }else{
    obj.group.visible=true;obj.kick=Math.max(0,obj.kick-dt);obj.group.rotation.z=Math.sin(time*35)*obj.kick*.12;
   }
   const slender=w.town?(tr.local?.465:.54+(tr.id%4)*.034):.68;
   obj.group.scale.x*=slender;obj.group.scale.z*=slender;
   obj.group.scale.y*=w.town?(tr.local?.73:.81+(tr.id%4)*.044):.89;
   const pp=project(tr.x,tr.y,1),hp=project(w.player.x,w.player.y,.9);
   const occludes=Math.abs(pp.x-hp.x)<64&&pp.y>hp.y-78&&pp.y<hp.y+100,cover=occludes&&pp.y>hp.y-25;
   obj.folMat.opacity=cover?(age<.72?.24:.13):1;obj.folMat.depthWrite=!cover;obj.group.children[0].visible=!cover;
  }

  const nearTree=w.trees.find(tr=>tr.regrow<=0&&distance(w.player,tr)<1.24);
  const contact=time-hero.hitTime<.075;
  const bagNow=w.town?townBag(w.player):bagCount(w.player);
  const chop=!g.introPending&&(contact||nearTree&&bagNow<(w.town?townCapacity(w):capacity(g)));
  const duration=w.town?harvestInterval(w):.29/(1+Math.min(g.upgrades.tool,6)*.22);
  animateHuman(hero,w.player,dt,time,{
   chop,
   target:g.introPending?{x:w.player.x+2,y:w.player.y+2}:contact?hero.hitTarget:chop?nearTree:null,
   phase:contact?1:clamp(w.timers.harvest/duration,0,1)
  });
  hero.root.scale.setScalar(1);

  const activeGate=w.town?gateOf(w,w.raid?.front||'north'):l.gate;
  orbit.forEach((m,i)=>{
   m.visible=w.town?(w.enemies.length>0&&distance(w.player,activeGate)<4.8&&i<Math.min(3,1+levelOf(w,'gear'))):i<Math.min(3,g.upgrades.tool);
   const ang=time*5+i*2.094;
   m.position.set(w.player.x+Math.cos(ang)*.85,.55,w.player.y+Math.sin(ang)*.85);
   m.rotation.set(0,ang,Math.PI/2);
  });
  focus.position.set(w.player.x,.21,w.player.y);
  const pulseAge=time-comboPulse.time;
  focus.scale.setScalar(1+(pulseAge<.45?Math.sin(pulseAge/.45*Math.PI)*.08*comboPulse.tier:0));
  focus2.position.copy(focus.position);focus2.scale.copy(focus.scale);

  hero.cargo.visible=false;
  const activeGoods=w.town?TOWN_GOODS:goods;
  for(const type of[...activeGoods,'coin']){
   let mesh=heroStacks.get(type);
   if(!mesh){
    mesh=new T.InstancedMesh(product(type),type==='coin'||type==='greens'?paint:type==='gold'||type==='tools'?metal:timber,80);
    scene.add(mesh);mesh.frustumCulled=false;heroStacks.set(type,mesh);
   }
   const amount=type==='coin'?(time<cashUntil?Math.min(w.town?42:65,Math.floor(g.money)):0):Math.min(w.town?24:30,w.player[type]||0);
   mesh.count=amount;
   const stackBase=cargoPoint(w.player,type);
   for(let n=0;n<amount;n++){
    const yy=type==='wood'?.38+n*.35:type==='meat'||type==='feast'?.3+n*.14:type==='coin'?.25+n*.13:.3+n*.18;
    mesh.setMatrixAt(n,matrix(stackBase.x,yy,stackBase.y,1.12,type==='coin'?1:1.12,1.12));
   }
   mesh.instanceMatrix.needsUpdate=true;
  }

  for(let i=0;i<w.stalls.length;i++){
   const st=w.stalls[i],o=stalls[i];
   const isOpen=w.town?stallOpen(w,i):i<w.unlocked;
   const stage=isOpen?(w.town?1+Math.min(3,Math.floor((levelOf(w,'market')+levelOf(w,'highway')+levelOf(w,'aicenter')+Math.floor(levelOf(w,'exchange')/2))/2)):1+Math.min(2,a.staff.seller+a.staff.processor)):0;
   if(o.stage!==stage){
    o.pavilion?.userData.dispose?.();o.pavilion=null;
    disposeObject(o.group);o.group.clear();o.stage=stage;o.birth=o.initial?time-1:time;o.initial=false;
    if(w.town){
     if(stage>0){
      const pav=townMarketStall(st.type,stage);
      o.pavilion=pav;o.group.add(pav);
     }
    }else if(stage){
     const p=hutParts(i,stage);
     for(const k of ['wood','snow','details','lit']){
      const mat=(k==='wood'?timber:k==='lit'?glow:paint).clone();
      if(k==='snow'||k==='details')mat.transparent=true;
      const mesh=new T.Mesh(p[k],mat);mesh.userData.canopy=k==='snow'||k==='details';o.group.add(mesh);
     }
    }else{
     const p=hutParts(i,1);o.group.add(new T.Mesh(p.wood,timber),new T.Mesh(p.details,paint));
     const lock=[];piece(lock,bevel(.38,.38,.15,.04),0xb8bbc1,0,1.3,.05);piece(lock,bevel(.08,.13,.025,.012),0x6a6c76,0,1.3,.14);
     o.group.add(solid(lock));
     const arc=new T.Mesh(new T.TorusGeometry(.13,.045,8,16,Math.PI),new T.MeshBasicMaterial({color:0xa8abb3}));
     arc.position.set(0,1.48,.05);o.group.add(arc);
    }
   }
   o.group.visible=!w.town||isOpen;
   o.stallShadow.visible=o.group.visible&&!w.town;
   o.group.scale.y=Math.min(1,.1+(time-o.birth)*2.5);
   const occlusion=distance(w.player,{x:st.x,y:st.y-.8})<1.75;
   o.group.traverse(m=>{if(m.userData?.canopy&&m.material){m.material.opacity=occlusion?.26:1;m.material.depthWrite=!occlusion;}});
   const closeEnough=!w.town||Math.abs(st.x-opt.cam.x-st.y+opt.cam.y)<width/opt.unit*.56+6&&Math.abs(st.x-opt.cam.x+st.y-opt.cam.y)<height/opt.unit*.82+7;
   o.stock.count=closeEnough&&isOpen?Math.min(18,Math.floor(st.stock)):0;
   for(let n=0;n<o.stock.count;n++)o.stock.setMatrixAt(n,matrix(st.x+(n%2-.5)*.55,1.04+Math.floor(n/2)*.22,st.y,.92,.92,.92));
   o.stock.instanceMatrix.needsUpdate=true;
   o.register.visible=isOpen;o.cashRing.visible=isOpen&&st.cash>=1;
   const cashCount=closeEnough&&isOpen?Math.min(90,Math.ceil(st.cash)):0,cp=cashStand(st);
   const heroHead=project(w.player.x,w.player.y,1.35),heroFoot=project(w.player.x,w.player.y,.1);
   let opaque=0,ghost=0;
   for(let n=0;n<cashCount;n++){
    const xx=cp.x+(n%3-1)*.48,yy=.305+Math.floor(n/6)*.109,zz=cp.y+(Math.floor(n/3)%2-.5)*.4,pp=project(xx,zz,yy);
    const occludes=distance(w.player,cp)<2.5&&Math.abs(pp.x-heroHead.x)<25&&pp.y>heroHead.y-14&&pp.y<heroFoot.y-7;
    const mesh=occludes?o.cashGhost:o.cash;
    mesh.setMatrixAt(occludes?ghost++:opaque++,matrix(xx,yy,zz,1,1,1));
   }
   o.cash.count=opaque;o.cashGhost.count=ghost;o.cash.instanceMatrix.needsUpdate=o.cashGhost.instanceMatrix.needsUpdate=true;

   while(st.served>o.lastServed&&o.line.length){
    const leaving=o.line.shift();leaving.exit=true;leaving.root.visible=true;leaving.goal={x:st.x-1.4,y:st.y+14};
    const entrant=makeHuman((o.lastServed+i+4)%8);
    entrant.shop=i;entrant.pos={x:st.x,y:st.y+(w.town?Math.max(2.6,queueOf(w,i)+1):11)};
    entrant.root.visible=false;entrant.last.set(st.x,0,entrant.pos.y);
    if(!w.town)actorsGroup.add(entrant.root);
    customers.push(entrant);o.line.push(entrant);o.lastServed++;
   }
   o.line.forEach((person,n)=>{
    const should=isOpen&&(!w.town||n<queueOf(w,i));
    if(should&&!person.arrived&&w.town){
     person.pos.x=st.x;person.pos.y=st.y+1.25+n*.95+(!w.elapsed||w.elapsed>2.5&&o.initial?0:2.65);person.init=false;
    }
    person.arrived=should;person.root.visible=should;if(!should)return;
    const goal={x:st.x,y:st.y+1.25+n*.95},d=distance(person.pos,goal),vmax=2.4*dt;
    if(d>0){person.pos.x+=(goal.x-person.pos.x)*Math.min(1,vmax/d);person.pos.y+=(goal.y-person.pos.y)*Math.min(1,vmax/d)}
    const shiftX=person.pos.x-opt.cam.x,shiftY=person.pos.y-opt.cam.y;
    if(w.town&&(Math.abs(shiftX-shiftY)>width/opt.unit*.55+2||Math.abs(shiftX+shiftY)>height/opt.unit*.8+3)){
     person.root.visible=false;person.root.position.set(person.pos.x,0,person.pos.y);return;
    }
    animateHuman(person,person.pos,dt,time,{target:d<.1?{x:st.x,y:st.y}:null});person.root.scale.setScalar(.8);
   });
  }

  for(let n=customers.length-1;n>=0;n--){
   const act=customers[n];if(!act.exit)continue;
   const goal=act.goal,d=distance(act.pos,goal);
   if(d<.1){actorsGroup.remove(act.root);disposeObject(act.root);customers.splice(n,1);continue}
   act.pos.x+=(goal.x-act.pos.x)/d*dt*2;act.pos.y+=(goal.y-act.pos.y)/d*dt*2;
   if(w.town){
    const dx=act.pos.x-opt.cam.x,dy=act.pos.y-opt.cam.y;
    act.root.visible=Math.abs(dx-dy)<width/opt.unit*.55+2&&Math.abs(dx+dy)<height/opt.unit*.8+3;
    if(!act.root.visible)continue;
   }
   animateHuman(act,act.pos,dt,time);
  }

  // Animate strolling townsfolk as settlement population grows!
  if(w.town){
   const activeCitizens=Math.min(citizens.length,Math.max(0,Math.floor((populationOf(w)-3)/4)));
   const depthSpan=Math.max(7,region(w)[2]-4);
   for(let i=0;i<citizens.length;i++){
    const cit=citizens[i];
    if(i>=activeCitizens){cit.root.visible=false;continue}
    cit.root.visible=true;
    const lane=i%3;
    let gx,gy;
    if(lane===0){
     // Stroll along central boulevard between market square & northern plaza.
     const ph=(time*.11+i*.27)%2,u=ph<1?ph:2-ph;
     gx=(i%2?-1.15:1.15);gy=.4-u*Math.min(depthSpan,24);
    }else if(lane===1){
     // Stroll along the Market Promenade.
     const ph=(time*.13+i*.31)%2,u=ph<1?ph:2-ph;
     const span=Math.min(13,3+w.unlocked*2);
     gx=-span*.6+u*span*1.3;gy=.65+(i%2)*.42;
    }else{
     // Stroll between residential quarter, tavern & hearth.
     const ph=(time*.10+i*.23)%2,u=ph<1?ph:2-ph;
     gx=-6.2+u*10.4;gy=-2.1-(i%4)*3.8;
     if(-gy>depthSpan)gy=-2.1;
    }
    const dx=gx-cit.pos.x,dy=gy-cit.pos.y,d=Math.hypot(dx,dy);
    if(d>8){cit.pos.x=gx;cit.pos.y=gy;cit.init=false}
    else if(d>.02){const step=Math.min(d,1.85*dt);cit.pos.x+=dx/d*step;cit.pos.y+=dy/d*step}
    if(Math.abs(cit.pos.x-opt.cam.x-cit.pos.y+opt.cam.y)>width/opt.unit*.55+2||Math.abs(cit.pos.x-opt.cam.x+cit.pos.y-opt.cam.y)>height/opt.unit*.8+3)continue;
    animateHuman(cit,cit.pos,dt,time);cit.root.scale.setScalar(.81);
   }
  }

  // Workers, extra brigades & gate sentinels.
  const cCount=w.town?cutterCount(w):(a.staff.cutter?1:0);
  const hCount=w.town?haulerCount(w):(a.staff.hauler?1:0);
  const colCount=w.town?collectorCount(w):(a.staff.collector?1:0);
  worker('cutter',cCount>=1?a.cutter:null,dt,time,{
   chop:cCount>=1&&distance(a.cutter,w.trees[a.cutter.tree%w.trees.length])<.65,
   target:w.trees[a.cutter.tree%w.trees.length],
   phase:time-(workers.get('cutter')?.hitTime||-100)<.075?1:(a.clock%(1/Math.max(.8,(a.staff.cutter||1)*.8)))*Math.max(.8,(a.staff.cutter||1)*.8)
  });
  worker('cutter2',w.town&&cCount>=2?a.cutter2:null,dt,time,{
   chop:w.town&&cCount>=2&&distance(a.cutter2,w.trees[a.cutter2.tree%w.trees.length])<.65,
   target:w.trees[a.cutter2.tree%w.trees.length],
   phase:(a.clock*1.15)%1
  });
  worker('hauler',hCount>=1?a.hauler:null,dt,time);
  worker('hauler2',w.town&&hCount>=2?a.hauler2:null,dt,time);
  worker('hauler3',w.town&&hCount>=3?a.hauler3:null,dt,time);
  worker('seller',a.staff.seller?{x:w.stalls[0].x+(w.town?-1.48:.5),y:w.stalls[0].y-(w.town?1.5:.7)}:null,dt,time,{target:w.stalls[0]});
  worker('seller2',w.town&&levelOf(w,'market')>=3&&stallOpen(w,3)?{x:w.stalls[3].x-1.45,y:w.stalls[3].y-1.45}:null,dt,time,{target:w.stalls[3]});
  worker('seller3',w.town&&levelOf(w,'cityfarm')>=2&&stallOpen(w,6)?{x:w.stalls[6].x-1.45,y:w.stalls[6].y-1.45}:null,dt,time,{target:w.stalls[6]});
  worker('collector',colCount>=1?a.collector:null,dt,time);
  worker('collector2',w.town&&colCount>=2?a.collector2:null,dt,time);
  worker('collector3',w.town&&colCount>=3?a.collector3:null,dt,time);
  worker('collector4',w.town&&colCount>=4?a.collector4:null,dt,time);
  const northG=w.town&&levelOf(w,'watch')>0?(()=>{const g0=gateOf(w,'north');return{x:g0.x-1.45,y:g0.y+.85}})():null;
  const eastG=w.town&&levelOf(w,'outpost')>0&&landOf(w)>=5?(()=>{const g0=gateOf(w,'east');return{x:g0.x-.85,y:g0.y+1.45}})():null;
  worker('guardNorth',northG,dt,time,{target:w.enemies[0]||gateOf(w,'north')});
  worker('guardEast',eastG,dt,time,{target:w.enemies.find(e=>e.front==='east')||gateOf(w,'east')});
  worker('helper',g.upgrades.helper?w.helper:null,dt,time);

  const cLoads=n0=>n0?Math.min(6,Math.max(2,Math.ceil(n0/15))):0;
  for(const [k,n,type]of [['helper',w.helper.load,w.helper.type],['collector',cLoads(a.collector.load),'coin'],['collector2',cLoads(a.collector2?.load),'coin'],['collector3',cLoads(a.collector3?.load),'coin'],['collector4',cLoads(a.collector4?.load),'coin']]){
   const actor=workers.get(k);if(!actor)continue;
   while(actor.cargo.children.length<Math.min(6,n))actor.cargo.add(new T.Mesh(product(type),paint));
   actor.cargo.children.forEach((m,i)=>{m.visible=i<Math.min(6,n);m.geometry=product(type);m.position.set(0,i*.12,0);m.scale.setScalar(.82)});
  }

  const live=new Set();
  for(const e of w.enemies){
   live.add(e.id);
   let act=wolves.get(e.id);
   if(!act){
    act=wolfModel(e.id,e.kind);wolves.set(e.id,act);actorsGroup.add(act.root);
    act.shadow=blob(actorsGroup,e.x,e.y,e.kind==='alpha'?3.0:2.5);
    act.contactShadow=new T.InstancedMesh(new T.PlaneGeometry(.64,.64),shadowMat,4);
    act.contactShadow.renderOrder=1;actorsGroup.add(act.contactShadow);
    act.last.set(e.x,0,e.y);
   }
   const dx=e.x-act.last.x,dz=e.y-act.last.z,dist=Math.hypot(dx,dz);
   act.travel+=dist;
   act.root.scale.setScalar(e.size||(.78+(e.id%4)*.12));
   act.root.position.set(e.x,.08,e.y);
   act.shadow.position.set(e.x+.28,.18,e.y-.42);act.shadow.material.opacity=1;act.shadow.scale.set(.6,1.55,1);act.shadow.rotation.z=-act.angle;
   const gTarget=w.town?gateOf(w,e.front||'north'):l.gate;
   const moving=dist>.0003,angle=moving?Math.atan2(dx,dz):Math.atan2(gTarget.x-e.x,gTarget.y-e.y);
   act.angle=turnAngle(act.angle,angle,Math.min(1,dt*7));
   act.root.rotation.y=act.angle;
   act.flinch=Math.max(0,(act.flinch||0)-dt);
   act.body.rotation.x=act.flinch>0?-.18:!moving?Math.sin(time*4)*.035:Math.sin(act.travel*8)*.055;
   act.tail.rotation.z=Math.sin(time*3+e.id)*.14;
   act.root.updateMatrixWorld(true);
   for(let leg=0;leg<4;leg++){
    const ph=(act.travel/1.15+(leg===0||leg===3?0:.5))%1,x=leg%2?-.40:.40,z=leg<2?.68:-.65,f=act.feet[leg];
    const forward=v(Math.sin(act.angle),0,Math.cos(act.angle)),right=v(Math.cos(act.angle),0,-Math.sin(act.angle));
    if(!f.anchor){f.anchor=act.root.localToWorld(v(x,.02,z));f.anchor.y=.04;f.start=f.anchor.clone();f.end=f.anchor.clone();f.phase=ph;}
    if(moving&&ph<.46){
     if(f.phase>=.46){f.start=f.anchor.clone();f.end=act.root.position.clone().addScaledVector(right,x).addScaledVector(forward,z+.22);f.end.y=.04;}
     f.anchor.copy(f.start).lerp(f.end,ph/.46);f.anchor.y=.04+Math.sin(ph/.46*Math.PI)*.18;
    }
    f.phase=ph;
    const planted=act.root.localToWorld(v(x,.02,z)),reach=.58*act.root.scale.x,offset=v(f.anchor.x-planted.x,0,f.anchor.z-planted.z);
    if(offset.length()>reach){offset.setLength(reach);f.anchor.x=planted.x+offset.x;f.anchor.z=planted.z+offset.z;f.start=f.anchor.clone();f.end=planted.clone();f.end.y=.04;}
    const foot=act.root.worldToLocal(f.anchor.clone()),hip=v(x<0?-.265:.265,1.08,z);
    shapeLeg(act.legs[leg],hip,foot,v(0,0,leg<2?-.13:.12));
    act.legLengths??=[];act.legLengths[leg]=hip.distanceTo(foot)*act.root.scale.x*.5;
    act.paws[leg].position.copy(foot);
    act.contactShadow.setMatrixAt(leg,matrix(f.anchor.x,.045,f.anchor.z,1,1,1,-Math.PI/2));
    act.contactShadow.instanceMatrix.needsUpdate=true;
   }
   if(frameCounter%8===0&&moving)trailPrint(e.x,e.y,act.angle,.7);
   act.last.set(e.x,0,e.y);
  }
  for(const[id,act]of wolves)if(!live.has(id)){
   act.root.scale.multiplyScalar(Math.max(.1,1-dt*7));
   if(act.root.scale.x<.08){
    actorsGroup.remove(act.root,act.shadow,act.contactShadow);disposeObject(act.root);disposeObject(act.shadow);
    if(act.contactShadow)disposeObject(act.contactShadow);wolves.delete(id);
   }
  }

  for(const prop of dynamicProps){
   if(prop.kind==='lane'&&w.town){
    const vis=stallOpen(w,prop.idx);prop.edge.visible=vis;prop.inner.visible=vis;
   }
   if(prop.kind==='yard'&&!prop.expanded&&w.unlocked>=2){prop.expanded=true;prop.redraw();}
   if(prop.kind==='polenitsa'){prop.mesh.visible=!!a.staff.cutter;prop.mesh.position.set(l.forest.x,0,l.forest.y+.7);}
   if(prop.kind==='gateDecor')prop.mesh.visible=w.unlocked>=2;
   if(prop.kind==='gate'){
    const pressure=w.enemies.length?Math.min(.75,(1-w.gate/100)*.65+.12+Math.sin(time*7)*.04):0;
    prop.mesh.material.color.setRGB(1,1-pressure,1-pressure*.85);prop.mesh.visible=w.unlocked>=2;
    prop.mesh.position.z=l.gate.y+(w.gate<95?Math.sin(time*18)*.025:0);
   }
   if(prop.kind==='pile'){
    prop.mesh.count=Math.min(36,Math.floor(a.buffer.wood+a.boardStock));
    for(let n=0;n<prop.mesh.count;n++)prop.mesh.setMatrixAt(n,matrix(l.forest.x+(n%4-1.5)*.27,.25+Math.floor(n/8)*.18,l.forest.y+.7+(Math.floor(n/4)%2-.5)*.24,.78,.78,.78));
    prop.mesh.instanceMatrix.needsUpdate=true;
   }
   if(prop.kind==='sled'){
    const idx=prop.slot==='hauler2'?1:prop.slot==='hauler3'?2:0;
    const active=idx<hCount,h=a[prop.slot];
    prop.mesh.visible=prop.load.visible=active&&!!h;
    if(active&&h){
     const actor=workers.get(prop.actorKey),goalx=h.x-Math.sin(actor.angle)*.8,goalz=h.y-Math.cos(actor.angle)*.8;
     prop.x+=(goalx-prop.x)*Math.min(1,dt*5);prop.z+=(goalz-prop.z)*Math.min(1,dt*5);
     prop.angle=turnAngle(prop.angle,actor.angle,Math.min(1,dt*4));
     prop.mesh.position.set(prop.x,.02,prop.z);prop.mesh.rotation.y=prop.angle;
     prop.load.geometry=product(h.type==='wood'&&h.boards>0?'board':h.type);
     prop.load.material=h.type==='gold'||h.type==='tools'?metal:paint;
     prop.load.count=Math.min(16,h.load);
     for(let n=0;n<prop.load.count;n++){
      const m=matrix((n%2-.5)*.22,.33+Math.floor(n/4)*.15,(Math.floor(n/2)%2-.5)*.23,.8,.8,.8);
      m.premultiply(matrix(prop.x,0,prop.z,1,1,1,0,prop.angle));
      prop.load.setMatrixAt(n,m);
     }
     prop.load.instanceMatrix.needsUpdate=true;
     if(h.load>prop.lastLoad)for(let n=0;n<Math.min(4,h.load-prop.lastLoad);n++)addProduct(h.type,{x:h.x,y:h.y,z:.8},{x:prop.x,y:prop.z,z:.4},.3+n*.035);
     prop.lastLoad=h.load;
    }
   }
   if(prop.kind==='saw'){prop.mesh.visible=prop.blade.visible=!!a.staff.processor;prop.blade.rotation.x=time*12;}
  }

  if(!w.town){
   if(roadTier!==a.staff.hauler+':'+l.forest.x+':'+l.forest.y){
    roadTier=a.staff.hauler+':'+l.forest.x+':'+l.forest.y;
    if(roadMesh){mapGroup.remove(roadMesh);disposeObject(roadMesh);}
    const parts=[];
    if(a.staff.hauler){
     const points=[projectGeometry(w,l).hauler.access,{x:l.forest.x,y:l.forest.y+.7},{x:w.stalls[0].x,y:w.stalls[0].y-1}];
     for(let k=0;k<points.length-1;k++){
      let from=points[k];
      for(const to of navigationPath(from,points[k+1],w)){
       const length=distance(from,to),angle=Math.atan2(to.x-from.x,to.y-from.y);
       for(let n=0;n<Math.ceil(length/.45);n++){
        const f=(n+.5)/Math.ceil(length/.45);
        piece(parts,cube,n%2?0xc2c4ae:0xd9d6be,from.x+(to.x-from.x)*f,.17,from.y+(to.y-from.y)*f,.7,.035,length/Math.ceil(length/.45)*.8,0,angle,0);
       }
       from=to;
      }
     }
    }
    if(parts.length){roadMesh=solid(parts,paint);roadMesh.receiveShadow=true;mapGroup.add(roadMesh);}
   }
   for(const p of constructionProjects(g,w,l)){
    const o=siteModels.find(o=>o.id===p.id),built=p.site.tier>0,building=p.site.constructing,visible=p.active||built||building;
    o.group.visible=visible;o.stand.visible=o.banner.visible=o.ring.visible=false;o.foundation.visible=built||!!building;o.ghost.visible=false;
    if(o.tier!==p.site.tier){
     disposeObject(o.structure);o.structure.clear();
     const geo=infrastructureModel(p.id,Math.max(1,p.site.tier+(building?1:0)));
     for(const k of ['wood','roof','detail']){
      const material=(k==='wood'?timber:paint).clone();material.transparent=true;
      const mesh=new T.Mesh(geo[k],material);mesh.userData.phase=k;o.structure.add(mesh);
     }
     o.tier=p.site.tier;
    }
    const progress=building?1-building.left/building.duration:built?1:0;
    o.structure.visible=progress>0;
    let occludes=false;
    if(distance(w.player,p.building)<3.6&&p.building.x+p.building.y>w.player.x+w.player.y-.25){
     const hp=project(w.player.x,w.player.y,1.55),fp=project(w.player.x,w.player.y,.05),points=[];
     for(const dx of[-1.4,1.4])for(const dz of[-1.05,1.05])for(const yy of[.05,2.3])points.push(project(p.building.x+dx,p.building.y+dz,yy));
     occludes=Math.min(...points.map(q=>q.x))<hp.x+24&&Math.max(...points.map(q=>q.x))>hp.x-24&&Math.min(...points.map(q=>q.y))<fp.y&&Math.max(...points.map(q=>q.y))>hp.y;
    }
    for(const mesh of o.structure.children){
     mesh.material.opacity=occludes?.065:1;mesh.material.depthWrite=!occludes;
     const stage=mesh.userData.phase==='roof'?.65:mesh.userData.phase==='detail'?.4:.1;
     const k=clamp((progress-stage)/.32,0,1);
     mesh.scale.y=Math.max(.001,k);mesh.position.y=(1-k)*.6;mesh.visible=k>0;
    }
    if(p.id==='meat'||p.id==='gold'){o.structure.visible=false;o.group.visible=false;o.ghost.visible=false;o.foundation.visible=false;}
    o.coins.count=(p.active||building)?Math.min(72,Math.ceil(p.site.paid*(building?1-progress:1))):0;
    for(let n=0;n<o.coins.count;n++)o.coins.setMatrixAt(n,matrix(p.stand.x+(n%3-1)*.23,.22+Math.floor(n/6)*.09,p.stand.y+(Math.floor(n/3)%2-.5)*.23,1.15,1.15,1.15));
    o.coins.instanceMatrix.needsUpdate=true;
    const foc=w.construction.focus;o.ring.material.color.set(foc.id===p.id&&foc.hold>=.8?0xc3f5ff:0x65c6e2);
   }
  }

  for(let i=products.length-1;i>=0;i--){
   const f=products[i];f.life-=dt;
   if(f.life<=0){fxGroup.remove(f.mesh);products.splice(i,1);continue}
   if(f.follow){const target=cargoPoint(w.player,f.follow,f.followHeight);f.to.set(target.x,target.z,target.y);}
   const k=1-f.life/f.max;
   f.mesh.position.copy(f.from).lerp(f.to,k);f.mesh.position.y+=Math.sin(k*Math.PI)*(f.arc||.9);f.mesh.rotation.y=k*2;
  }
  for(let i=pulses.length-1;i>=0;i--){
   const e=pulses[i],age=(time-e.time)/.39;
   if(age>=1){fxGroup.remove(e.arc);e.arc.geometry.dispose();e.arc.material.dispose();pulses.splice(i,1);continue}
   e.arc.scale.setScalar(.24+e.reach*Math.sqrt(age));e.arc.material.opacity=.85*(1-age*age);
  }
  for(const f of pool){
   if(f.life<=0)continue;
   f.life-=dt;f.v.y-=dt*3.5;f.mesh.position.addScaledVector(f.v,dt);
   f.mesh.scale.setScalar(Math.min(1,f.life*3));f.mesh.visible=f.life>0&&f.mesh.position.y>0;
  }
  if(frameCounter%7===0&&Math.hypot(hero.last.x-opt.cam.x,hero.last.z-opt.cam.y)>.02)trailPrint(w.player.x,w.player.y,hero.angle);
  feetInst.count=footprints.length;
  footprints.forEach((f,i)=>feetInst.setMatrixAt(i,matrix(f.x,.16,f.z,f.size,1,f.size,-Math.PI/2,0,-f.angle)));
  feetInst.instanceMatrix.needsUpdate=true;

  const blizzard=w.town&&w.weather?.active;
  snowMat.size=blizzard?.068:.048;snowMat.opacity=blizzard?.95:.8;
  const snowCount=blizzard?180:120;
  for(let n=0;n<180;n++){
   if(n>=snowCount){snowPos[n*3+1]=-20;continue}
   const windX=blizzard?time*2.6:time*.17,fallY=blizzard?time*1.35:time*.25;
   snowPos[n*3]=opt.cam.x+((n*1.754+windX)%24)-12;
   snowPos[n*3+1]=4.2-((n*.371+fallY)%4.2);
   snowPos[n*3+2]=opt.cam.y+((n*3.17+Math.sin(time*.2+n)*(blizzard?.9:.3))%24)-12;
  }
  snowGeo.attributes.position.needsUpdate=true;

  const chimneys=w.town?
   [[-7.75,-3.9,'home'],[7.66,-8.84,'smoke'],[-6.86,-7.88,'mill'],[-3.18,-20.24,'tavern'],[3.8,-19.8,'hearth'],[19.88,-27.26,'foundry']]:
   [[-6,5.25],[7.2,6.75],[-5.2,-7.05]];
  for(let n=0;n<48;n++){
   const ch=chimneys[n%chimneys.length],age=(time*.35+Math.floor(n/chimneys.length)*.12)%1;
   const active=!w.town||levelOf(w,ch[2])>0;
   steamPos[n*3]=ch[0]+age*(blizzard?1.1:.42)+Math.sin(n+time)*.05;
   steamPos[n*3+1]=active?2.35+age*1.35:-20;
   steamPos[n*3+2]=ch[1]+Math.cos(n+time)*.07;
  }
  steamGeo.attributes.position.needsUpdate=true;

  submitQueue(opt,w.town);

  if(!ink.render()&&!renderer.getContext().isContextLost())renderer.render(scene,camera);
  stats.ink=ink.status;stats.memory={...renderer.info.memory};
  stats.drawCalls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;
  const ms=performance.now()-start;perf.push(ms);if(perf.length>180)perf.shift();stats.frameMs=perf.slice();
  if(frameCounter>25){intervals.push(opt.dt*1000);if(intervals.length>180)intervals.shift();}
  stats.frameIntervalMs=intervals.slice();frameCounter++;
  if(frameCounter%120===0&&perf.length>90){
   const avg=perf.reduce((a,b)=>a+b)/perf.length,med=intervals.length?[...intervals].sort((a,b)=>a-b)[Math.floor(intervals.length*.5)]:16;
   if((avg>18||med>23)&&ink.status==='active')ink.disable('performance');
   if((avg>26||med>26)&&quality>0){quality--;renderer.setPixelRatio(quality===1?1.1:1);stats.quality=quality===1?'medium':'low';}
   else if(avg<11&&med<19&&quality<2&&frameCounter>500){quality++;renderer.setPixelRatio(quality===1?1.1:1.5);stats.quality=quality===2?'high':'medium';}
  }
 }

 function project(x,z,y=0){const p=v(x,y,z).project(camera);return {x:(p.x+1)*width/2,y:(1-p.y)*height/2};}
 function dispose(){
  currentTown?.dispose();ink.dispose();
  for(const s of stalls)s.pavilion?.userData.dispose?.();
  for(const m of crowd.values())m.dispose();crowd.clear();crowdShade.dispose();crowdShadeMat.dispose();
  const geometries=new Set(),materials=new Set(),textures=new Set();
  scene.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry);
   for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[])){
    materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
   }
  });
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  scene.clear();renderer.dispose();
 }
 return {
  render,event,project,stats,dispose,renderer,scene,camera,
  occluders(){
   const stacks=[];
   for(const [,mesh]of heroStacks)if(mesh.count){
    const first=new T.Matrix4(),last=new T.Matrix4();
    mesh.getMatrixAt(0,first);mesh.getMatrixAt(mesh.count-1,last);
    stacks.push({x:first.elements[12],y:first.elements[14],height:last.elements[13]+.2,width:.6,scale:1});
   }
   return [{...worldPosition(hero),scale:1},...stacks,...customers.filter(a=>a.root.visible).map(a=>({...a.pos,scale:.8})),...[...workers.values()].filter(a=>a.root.visible).map(a=>({...worldPosition(a),scale:.86}))];
  },
  diagnostics(){
   return {
    hero:hero.root.position.toArray(),
    axe:hero.axe.localToWorld(v(.09,.6,0)).toArray(),
    hitTarget:hero.hitTarget?{x:hero.hitTarget.x,y:hero.hitTarget.y,id:hero.hitTarget.id}:null,
    hitAge:lastTime-hero.hitTime,
    trees:[...trees].map(([id,t])=>({id,visible:t.group.visible,angle:t.group.rotation.toArray().slice(0,3),scale:t.group.scale.x})),
    wolves:[...wolves].map(([id,a])=>({id,pos:a.root.position.toArray(),legs:a.legs.map(l=>l.quaternion.toArray()),legLengths:a.legLengths||[],feet:a.paws.map(p=>p.position.toArray())}))
   };
  }
 };
}
