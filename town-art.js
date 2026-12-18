import * as T from './vendor/three.module.js?v=d75559dbdc87';

// Standalone winter-to-modern architecture for all 34 town buildings and 7 market/supermarket pavilions.
const P={
 wood:0xc58a55,light:0xf4bb78,dark:0x66493d,cut:0xffd29a,
 teal:0x168fa7,roof:0x3576a3,red:0xbe4b3f,green:0x2d8664,plum:0x7a4968,
 eco:0x2fbe62,lime:0x6ef28d,cyan:0x4ceaff,solar:0x1b3c63,glass:0x86d7f5,white:0xf2f7fc,slate:0x324558,
 stone:0x859bb2,stoneLight:0xb8cbd9,snow:0xebf8ff,ice:0xb4d8ef,
 iron:0x476176,copper:0xc97844,gold:0xffc84e,window:0xffd478,fire:0xff9c3b,
 black:0x203244,meat:0xc95157,fat:0xffd5b8
};
const EMISSIVE=new Set([P.window,P.fire,P.cyan,P.lime,0xffb722,0xffdd57,0xf6ad52,0xea7b36,0xffe07e]);
const TAU=Math.PI*2,V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0);

function makeBuildingMaterial(){
 const mat=new T.MeshBasicMaterial({vertexColors:true});
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vNorthN;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvNorthN=normalize(normalMatrix*normal);');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 vNorthN;')
   .replace('#include <opaque_fragment>',`
    vec3 nn=normalize(vNorthN);
    float rim=abs(nn.z);
    outgoingLight*=mix(0.32,1.03,smoothstep(0.05,0.34,rim));
    #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>'north-town-v6-ao';
 return mat;
}

function joined(parts){
 const pos=[],nor=[],col=[];
 const sun=V(-.48,.82,.38).normalize();
 for(const {g,c,m} of parts){
  const geo=g.index?g.toNonIndexed():g.clone();
  geo.applyMatrix4(m);
  const a=geo.attributes.position,n=geo.attributes.normal,color=new T.Color(c);
  const glow=EMISSIVE.has(c),isSnow=c===P.snow||c===0xf6ffff||c===0xd9f4ff||c===P.ice;
  for(let i=0;i<a.count;i++){
   const px=a.getX(i),py=a.getY(i),pz=a.getZ(i);
   pos.push(px,py,pz);
   const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
   nor.push(nx,ny,nz);
   if(glow){
    col.push(Math.min(1,color.r*1.06),Math.min(1,color.g*1.05),Math.min(1,color.b*1.04));
    continue;
   }
   const ndl=Math.max(0,nx*sun.x+ny*sun.y+nz*sun.z);
   const sky=.5+.5*ny;
   const ao=isSnow?1:(.83+.17*T.MathUtils.clamp((py-.08)/.58,0,1))*(.92+.08*T.MathUtils.clamp(Math.hypot(px,pz)/.85,0,1));
   const rShade=(.68+.36*ndl+.05*sky)*ao;
   const gShade=(.71+.32*ndl+.06*sky)*ao;
   const bShade=(.79+.25*ndl+.09*sky)*ao;
   col.push(Math.min(1,color.r*rShade),Math.min(1,color.g*gShade),Math.min(1,color.b*bShade));
  }
  geo.dispose();g.dispose();
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 out.setAttribute('color',new T.Float32BufferAttribute(col,3));
 out.computeBoundingSphere();
 return out;
}

function builder(){
 const parts=[];
 const add=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  parts.push({g,c,m:new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))});
 };
 const box=(x,y,z,w,h,d,c=P.wood,rz=0,ry=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz);
 const bevel=(x,y,z,w,h,d,c=P.wood,r=.025)=>{
  r=Math.min(r,w/5,h/5,d/5);
  const s=new T.Shape();
  s.moveTo(-w/2+r,-h/2+r);s.lineTo(w/2-r,-h/2+r);s.lineTo(w/2-r,h/2-r);s.lineTo(-w/2+r,h/2-r);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:Math.max(.008,d-2*r),bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:r,bevelThickness:r,curveSegments:1});
  g.translate(0,0,-d/2+r);add(g,c,x,y,z);
 };
 const cyl=(x,y,z,r,len,c=P.wood,rx=0,rz=0,sides=10,r2=r)=>add(new T.CylinderGeometry(r2,r,len,sides,1),c,x,y,z,rx,0,rz);
 const ball=(x,y,z,sx,sy,sz,c)=>{const g=new T.SphereGeometry(1,10,6);g.scale(sx,sy,sz);add(g,c,x,y,z)};
 const beam=(a,b,r,c=P.dark)=>{
  const d=b.clone().sub(a),g=new T.CylinderGeometry(r,r,d.length(),6);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize()));
  add(g,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
 };
 const ring=(x,y,z,r,t,c=P.iron,rx=0,ry=0)=>add(new T.TorusGeometry(r,t,5,16),c,x,y,z,rx,ry);
 return{parts,add,box,bevel,cyl,ball,beam,ring};
}

function roof(B,x,y,z,w,d,h,c=P.roof,modern=false){
 const slope=Math.atan2(h,w/2),len=Math.hypot(w/2,h),eave=len>.65?.12:.08;
 for(const side of[-1,1]){
  const ang=-side*slope;
  const plank=(f,z0,depth,th,raised,col)=>B.box(x+side*w*.25*f,y+h*(1-.5*f)+raised,z0,len*f+.025,th,depth,col,ang);
  plank(1,z,d,.112,0,modern?P.slate:c);
  const apron=len>.6?.70:.64;
  plank(apron,z,d+.026,.088,.096,P.snow);
  if(modern&&side===1){
   // Sleek rooftop photovoltaic solar array on modern upgraded buildings!
   B.box(x+w*.23,y+h*.52+.145,z,len*.62,.03,d*.72,P.stoneLight,-slope);
   B.box(x+w*.23,y+h*.52+.158,z,len*.56,.025,d*.66,P.solar,-slope);
  }else{
   const n=Math.max(2,Math.round(d/.36));
   for(let i=0;i<n;i++){
    const zz=z+d*((i+.5)/n-.5);
    const f=apron+(.035+.11*((i*7+2)%5)/4);
    B.box(x+side*w*f/2,y+h*(1-f)+.085,zz,len*(f-apron)*1.82+.016,.064,d/n*.985,i%2?0xd9f4ff:P.snow,ang);
    if(i)B.box(x+side*w*.438,y+h*.12+.064,zz-d/n*.5,eave*1.65,.027,.025,0x2c5064,ang);
   }
  }
  B.beam(V(x-side*.01,y+h+.016,z+d/2+.02),V(x+side*w/2,y,z+d/2+.02),.041,modern?P.stoneLight:P.light);
  B.box(x+side*w*.493,y-.045,z,.057,.061,d+.04,modern?P.slate:P.dark);
  B.box(x+side*w*.5,y+.041,z,.054,.037,d+.044,modern?P.cyan:P.ice);
 }
 B.box(x,y+h+.117,z,.095,.073,d+.048,0xf6ffff);
}
function windowPane(B,x,y,z,w=.28,h=.33,modern=false){
 B.bevel(x,y,z,w+.09,h+.09,.045,modern?P.slate:P.dark,.012);
 B.box(x,y,z+.026,w,h,.02,modern?P.cyan:P.window);
 if(!modern){
  B.box(x,y,z+.04,.035,h,.025,P.light);
  B.box(x,y,z+.042,w,.035,.028,P.light);
 }
 B.box(x,y-h/2-.045,z+.04,w+.14,.055,.11,P.snow);
}
function door(B,x,y,z,w=.35,h=.68,color=P.teal){
 B.bevel(x,y+h/2,z,w+.09,h+.06,.09,P.dark);
 B.bevel(x,y+h/2,z+.055,w,h,.065,color,.015);
 for(let i=-1;i<=1;i++)B.box(x+i*w/4,y+h/2,z+.092,.012,h-.07,.012,P.light);
 B.ball(x+w*.3,y+h*.48,z+.11,.027,.027,.018,P.gold);
}
function wallLantern(B,x,y,z,modern=false){
 B.box(x,y+.11,z,.04,.04,.12,P.iron);
 B.bevel(x,y,z+.05,.12,.17,.12,modern?P.cyan:P.window,.018);
 B.box(x,y+.10,z+.05,.15,.035,.15,P.dark);
}
function crate(B,x,y,z,s=.34){
 B.bevel(x,y+s/2,z,s,s,s,P.dark);
 for(let i=0;i<4;i++){
  B.box(x-s*.36+i*s*.24,y+s/2,z+s/2+.008,s*.21,s-.025,.023,i%2?P.wood:P.light);
  B.box(x+s/2+.01,y+s/2,z-s*.36+i*s*.24,.023,s-.025,s*.21,P.wood);
 }
 for(const yy of[y+.055,y+s-.055])B.box(x,yy,z+s/2+.022,s+.02,.045,.025,P.dark);
 B.box(x,y+s+.018,z,s+.02,.04,s+.02,P.snow);
}
function barrel(B,x,y,z,r=.15,h=.36){
 B.cyl(x,y+h/2,z,r*.88,h,P.wood,0,0,10,r);
 for(const yy of[y+h*.24,y+h*.76])B.ring(x,yy,z,r*.95,.016,P.iron,Math.PI/2);
 B.cyl(x,y+h+.012,z,r*.82,.024,P.snow,0,0,10);
}
function log(B,x,y,z,len=.7,r=.085){
 B.cyl(x,y,z,r,len,P.wood,0,0,10);
}
function logH(B,x,y,z,len=.7,r=.085){
 B.cyl(x,y,z,r,len,P.wood,0,Math.PI/2,10);
 for(const side of[-1,1]){
  B.cyl(x+side*(len/2+.006),y,z,r*.86,.014,P.cut,0,Math.PI/2,10);
  B.ring(x+side*(len/2+.014),y,z,r*.5,.009,P.dark,0,Math.PI/2);
 }
}
function stack(B,x,y,z,rows=3,len=.6){
 for(let row=0;row<rows;row++)for(let k=0;k<rows-row;k++)logH(B,x,y+.08+row*.145,z+(k-(rows-row-1)/2)*.16,len);
}
function cabin(B,x,z,w,d,eave,tier,color=P.wood,trim=P.roof,modern=false){
 const base=.14,wallCol=modern?P.white:color;
 B.bevel(x,base/2,z,w+.12,base,d+.12,modern?P.slate:P.stone);
 B.box(x,(eave+base)/2,z,w,eave-base,d,wallCol);
 if(!modern){
  for(let y=.22;y<eave;y+=.16){
   B.box(x,y,z+d/2+.014,w+.04,.115,.045,Math.round(y*30)%2?P.wood:P.light);
   B.box(x+w/2+.015,y,z,.045,.115,d+.03,P.wood);
  }
 }else{
  // Modern Scandi-Eco architectural panels + cyan LED accent band!
  B.box(x,eave-.08,z+d/2+.018,w+.05,.045,.04,P.cyan);
  for(const s of[-1,1])B.box(x+s*(w/2-.06),(eave+base)/2,z+d/2+.015,.10,eave-base,.035,P.slate);
 }
 for(const xx of[x-w/2,x+w/2])for(const zz of[z-d/2,z+d/2])B.cyl(xx,eave/2+.09,zz,.065,eave-.04,modern?P.slate:P.dark);
 roof(B,x,eave,z,w+.26,d+.24,.36+Math.min(tier,4)*.038,trim,modern);
 for(let q=0;q<2;q++){
  const xx=x+w*.5+.05,zz=z+d*(q?-.20:.20),yy=eave*.54;
  B.box(xx,yy,zz,.07,.32,.23,modern?P.slate:P.dark);
  B.box(xx+.04,yy,zz,.018,.23,.16,modern?P.cyan:P.window);
  B.box(xx+.055,yy-.15,zz,.10,.038,.27,P.snow);
 }
}
function chimney(B,x,y,z,height=.48){
 B.bevel(x,y+height/2,z,.24,height,.24,P.stone);
 B.box(x,y+height,z,.31,.075,.31,P.dark);
 B.box(x,y+height+.046,z,.33,.035,.33,P.snow);
}
function signIcon(B,x,y,z,kind){
 B.bevel(x,y,z,.40,.38,.07,P.dark);
 B.bevel(x,y,z+.045,.33,.31,.028,P.light);
 if(kind==='axe'||kind==='wood'){
  B.beam(V(x-.09,y-.11,z+.07),V(x+.08,y+.11,z+.07),.022,P.dark);
  B.box(x+.09,y+.08,z+.07,.15,.095,.04,P.iron,-.5);
 }else if(kind==='gold'){
  B.bevel(x,y,z+.075,.21,.12,.07,P.gold);
 }else if(kind==='plank'){
  B.box(x,y+.03,z+.072,.22,.05,.05,P.wood);
  for(const s of[-.08,.08])B.box(x+s,y-.05,z+.072,.035,.12,.04,P.dark);
 }else if(kind==='feast'){
  B.cyl(x,y-.02,z+.075,.11,.05,P.copper,Math.PI/2);
  B.ball(x,y+.02,z+.085,.09,.07,.04,P.fire);
 }else if(kind==='tools'){
  B.beam(V(x-.09,y-.1,z+.072),V(x+.09,y+.1,z+.072),.02,P.dark);
  B.ring(x,y,z+.075,.085,.022,P.iron);
 }else if(kind==='greens'){
  B.ball(x-.04,y-.01,z+.08,.08,.11,.035,P.eco);
  B.ball(x+.05,y+.02,z+.085,.07,.10,.035,P.lime);
 }else{
  B.ball(x,y,z+.075,.105,.135,.035,P.meat);
  B.ball(x+.02,y,z+.11,.048,.08,.01,P.fat);
 }
}
function rails(B,x,z,len=1.45){
 for(let n=0;n<7;n++)B.box(x,.075,z-len/2+n*len/6,.56,.07,.09,P.dark);
 for(const side of[-1,1])B.box(x+side*.2,.13,z,.035,.055,len,P.iron);
}
function cart(B,x,y,z){
 B.bevel(x,y+.22,z,.51,.35,.53,P.dark);
 for(let j=0;j<4;j++)B.box(x,y+.13+j*.075,z+.28,.56,.055,.045,P.wood);
 for(const side of[-1,1])for(const zz of[-.18,.18])B.cyl(x+side*.28,y+.05,z+zz,.09,.06,P.iron,0,Math.PI/2,10);
 for(let k=0;k<4;k++)B.bevel(x+(k%2-.5)*.16,y+.43,z+(Math.floor(k/2)-.5)*.13,.17,.1,.12,P.gold);
}
function sled(B,x,y,z,load=true){
 for(const side of[-1,1]){
  B.beam(V(x+side*.22,y+.04,z-.38),V(x+side*.22,y+.04,z+.28),.035,P.iron);
  B.beam(V(x+side*.22,y+.04,z+.28),V(x+side*.22,y+.17,z+.41),.035,P.iron);
 }
 for(let j=0;j<5;j++)B.box(x,y+.16,z-.28+j*.14,.56,.08,.11,P.light);
 if(load)stack(B,x,y+.21,z,2,.48);
}
function flag(B,x,z,h,tier){
 B.cyl(x,h/2,z,.025,h,P.dark,0,0,7);
 B.ball(x,h+.025,z,.052,.052,.052,P.gold);
 const part=builder();
 part.box(.16,0,0,.32,.22,.025,tier>=4?P.red:P.teal);
 return{part,x,y:h-.15,z};
}
function contactShadowMesh(warmFront=true,w=2.56,d=2.2,coolGlow=false){
 const shadowGeo=new T.PlaneGeometry(w,d);shadowGeo.rotateX(-Math.PI/2);
 const shadowMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{shade:{value:new T.Color(0x4b74ab)},glow:{value:new T.Color(coolGlow?0x48e5ff:0xffbd63)},warm:{value:warmFront?1:0}},
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform vec3 shade,glow;uniform float warm;
   void main(){
    vec2 sp=p-vec2(.13,-.12);
    float boxD=length(max(abs(sp)-vec2(.52,.44),0.));
    float sh=(1.-smoothstep(.02,.52,boxD))*.30;
    float gl=warm*(1.-smoothstep(.0,.56,length(p-vec2(-.05,.52))))*.22;
    vec3 col=mix(shade,glow,gl/(sh+gl+.0001));
    gl_FragColor=vec4(col,max(sh,gl*.85));
   }`,
  polygonOffset:true,polygonOffsetFactor:-1
 });
 const shadow=new T.Mesh(shadowGeo,shadowMat);
 shadow.position.y=.003;shadow.name='town-contact-shadow';
 return{shadow,shadowMat};
}

const MAX_TIERS={
 home:12,mill:10,land:15,workshop:9,lodge:8,depot:9,smoke:8,wall:10,
 bank:10,mine:9,warehouse:9,gear:8,market:9,treasury:8,highway:9,watch:8,
 camp:7,carpentry:8,tavern:8,hearth:8,herd:7,provisions:8,outpost:7,cityfarm:9,
 mint:7,foundry:8,pass:6,exchange:7,port:6,aicenter:8,beacon:6,spaceport:8,satcom:7,voyage:10
};

export function townBuilding(id,tier=1){
 const maxTier=MAX_TIERS[id]||8;
 const stage=T.MathUtils.clamp(Math.floor(Number(tier)||1),1,maxTier);
 const modern=stage>=7;
 tier=Math.min(stage,6);
 const root=new T.Group();root.name=`town-${id}-${stage}`;
 const B=builder(),moving=[],animations=[],mat=makeBuildingMaterial();
 const movingPart=(part,x,y,z,animate)=>{
  const pivot=new T.Group();pivot.position.set(x,y,z);
  pivot.add(new T.Mesh(joined(part.parts),mat));
  root.add(pivot);moving.push(pivot);animations.push(t=>animate(pivot,t));return pivot;
 };
 const addFlag=(x,z,h)=>{const f=flag(B,x,z,h,tier);movingPart(f.part,f.x,f.y,f.z,(p,t)=>p.rotation.y=Math.sin(t*2)*.13)};
 B.bevel(0,.035,0,2.50,.07,2.10,modern?P.stoneLight:P.ice,.025);
 B.bevel(0,.079,0,2.43,.035,2.03,P.snow,.015);
 const larger=tier>=3,grand=tier>=5;
 let warmFront=true,coolGlow=modern;

 if(id==='home'){
  const h=1.02+tier*.09,w=larger?1.72:1.38,d=larger?1.34:1.18;
  cabin(B,-.08,-.17,w,d,h,tier,P.wood,modern?P.slate:grand?0x225b8a:0x327aa8,modern);
  door(B,-.2,.15,.51,modern?.42:.35,.68,modern?P.slate:P.teal);
  windowPane(B,.48,.77,.52,.27,.36,modern);if(larger)windowPane(B,-.65,.8,.52,.25,.35,modern);
  wallLantern(B,.14,.84,.54,modern);
  B.box(-.2,.14,.77,.62,.12,.3,P.stoneLight);B.box(-.2,.08,.97,.74,.1,.18,P.stone);
  if(!modern)chimney(B,-.6,h+.12,-.45,.4);
  if(tier>=2){for(const xx of[-.66,.64])B.cyl(xx,.58,.75,.045,.9,modern?P.slate:P.light);roof(B,0,1.01,.69,1.52,.50,.15,P.teal,modern)}
  if(larger){
   B.box(0,h+.1,.36,.64,.44,.54,modern?P.white:P.light);roof(B,0,h+.34,.36,.85,.73,.23,P.teal,modern);
   B.cyl(0,h+.25,.65,.17,.035,P.dark,Math.PI/2);B.cyl(0,h+.25,.675,.14,.015,P.snow,Math.PI/2);
   const hand=builder();hand.box(0,.05,0,.025,.12,.025,P.dark);hand.box(.04,0,0,.09,.025,.025,P.dark);
   movingPart(hand,0,h+.25,.692,(p,t)=>p.rotation.z=-t*.06);
  }
  if(grand){
   B.cyl(.71,1.05,-.48,.27,1.88,modern?P.white:P.stone,0,0,8);
   B.cyl(.71,2.10,-.48,.36,.32,modern?P.slate:P.roof,0,0,8,.02);
   B.cyl(.71,2.26,-.48,.30,.24,P.snow,0,0,8,.01);addFlag(.71,-.48,2.62);
  }
  if(stage>=8){B.bevel(-.80,.52,.12,.36,.74,.60,P.white);windowPane(B,-.80,.60,.44,.19,.28,true)}
 }else if(id==='bank'){
  // Northern Bank: Granite colonnade + golden coin crest, evolving into a modern glass Fintech Tower!
  const isTower=stage>=5,h=1.22+tier*.08;
  B.bevel(0,.16,-.06,2.08,.20,1.62,P.stone);
  B.bevel(0,h/2+.20,-.12,1.86,h,1.34,isTower?P.white:P.stoneLight);
  if(isTower){
   // Panoramic sapphire-cyan glass atrium curtain wall!
   B.box(0,h/2+.22,.56,1.44,h-.18,.04,P.glass);
   for(let k=-2;k<=2;k++)B.box(k*.34,h/2+.22,.575,.04,h-.16,.04,P.slate);
   B.box(0,h+.18,.57,1.76,.05,.05,P.cyan);
  }else{
   windowPane(B,-.58,.82,.56,.26,.36);windowPane(B,.58,.82,.56,.26,.36);
  }
  door(B,0,.20,.56,.44,.76,P.green);
  // 4 Neoclassical marble columns & portico pediment:
  for(const x of[-.76,-.28,.28,.76])B.cyl(x,.66,.80,.062,.96,P.white,0,0,10);
  B.bevel(0,1.18,.78,1.82,.14,.36,P.stoneLight);
  roof(B,0,h+.22,-.10,2.10,1.62,.30,isTower?P.slate:P.green,isTower);
  // Steel vault safe & emerald stacks on the side:
  B.bevel(-.86,.44,.76,.32,.46,.32,P.iron);B.ring(-.86,.45,.93,.09,.02,P.gold);
  for(let k=0;k<3;k++)B.bevel(.78+(k%2)*.14,.26+Math.floor(k/2)*.07,.80,.12,.06,.20,0x5ec75a);
  // Rotating golden Bank Coin Crest on top!
  const coin=builder();
  coin.cyl(0,0,0,.24,.06,P.gold,Math.PI/2,0,16);
  coin.ring(0,0,0,.24,.025,P.copper);
  movingPart(coin,0,h+.68,.42,(p,t)=>p.rotation.y=t*1.1);
 }else if(id==='highway'){
  // Smart Highway & Electric Transit Control Hub:
  warmFront=true;coolGlow=true;
  B.bevel(0,.13,0,2.28,.12,1.82,P.slate);
  for(let i=-2;i<=2;i++)B.box(i*.42,.195,.54,.22,.015,.08,P.white);
  cabin(B,-.48,-.26,1.18,1.12,1.02+tier*.05,tier,P.white,P.slate,true);
  windowPane(B,-.48,.74,.31,.48,.28,true);
  // Modern electric delivery van parked in the bay:
  B.bevel(.58,.36,.18,.68,.42,1.06,P.white,.04);
  B.box(.58,.44,.72,.54,.20,.03,P.cyan);
  B.box(.58,.24,.73,.16,.06,.03,P.window);
  for(const s of[-.34,.34])for(const z of[-.16,.50])B.cyl(.58+s,.16,z,.10,.06,P.black,0,Math.PI/2,10);
  // Rotating traffic radar beacon:
  B.cyl(-.86,1.32,-.56,.05,1.2,P.iron);
  const dish=builder();
  dish.box(0,0,0,.38,.14,.06,P.cyan);dish.cyl(0,0,-.04,.07,.08,P.slate,Math.PI/2);
  movingPart(dish,-.86,1.96,-.56,(p,t)=>p.rotation.y=t*1.8);
 }else if(id==='cityfarm'){
  // Green Eco City-Farm: Translucent Geodesic Bio-Dome + Hydroponic Vertical Towers + Wind Turbine!
  warmFront=true;coolGlow=true;
  B.bevel(0,.14,0,2.30,.14,1.90,P.stoneLight);
  // Lush hydroponic crop beds visible inside glass dome & vertical tower:
  B.cyl(-.36,.32,.08,.76,.22,P.dark,0,0,12);
  for(let r=0;r<3;r++)B.cyl(-.36,.44+r*.18,.08,.64-r*.14,.10,r%2?P.lime:P.eco,0,0,12);
  // Translucent-style geodesic glass dome ribs & panes:
  const dome=new T.SphereGeometry(.82,12,8,0,TAU,0,Math.PI*.48);
  B.add(dome,P.glass,-.36,.24,.08);
  for(let k=0;k<6;k++)B.add(new T.TorusGeometry(.82,.018,5,16,Math.PI),P.white,-.36,.24,.08,0,k*Math.PI/6,0);
  B.cyl(-.36,1.08,.08,.18,.08,P.cyan,0,0,10);
  // Vertical Hydroponic Glass Tower on the right:
  const th=1.25+tier*.08;
  B.bevel(.72,th/2+.16,-.18,.74,th,.82,P.glass,.02);
  for(let y=.34;y<th+.05;y+=.28){
   B.box(.72,y,-.18,.64,.08,.72,P.eco);
   B.box(.72,y+.08,.24,.58,.03,.03,P.lime);
  }
  B.box(.72,th+.19,-.18,.80,.07,.88,P.solar);
  // Clean Eco Wind Turbine:
  B.cyl(-.78,.96,-.66,.045,1.68,P.white);
  const rotor=builder();
  rotor.cyl(0,0,0,.07,.08,P.cyan,Math.PI/2);
  for(let k=0;k<3;k++){
   const a=k*TAU/3;
   rotor.box(Math.cos(a)*.21,Math.sin(a)*.21,.03,.065,.40,.02,P.white,-a);
  }
  movingPart(rotor,-.78,1.80,-.62,(p,t)=>p.rotation.z=t*3.2);
 }else if(id==='aicenter'){
  // AI Center: Futuristic Sapphire Quantum Server Complex + Levitating Holographic Neural Core!
  warmFront=true;coolGlow=true;
  const h=1.24+tier*.08;
  B.bevel(0,.15,0,2.28,.16,1.86,P.slate);
  // Twin quantum server wings with glowing cyan neural data strips:
  for(const s of[-1,1]){
   B.bevel(s*.68,h/2+.18,-.08,.74,h,1.36,P.black,.03);
   for(let k=0;k<4;k++){
    B.box(s*.68,.38+k*.27,.61,.56,.035,.03,k%2?P.cyan:0x39a9ff);
    B.box(s*(1.06),.38+k*.27,-.08,.03,.035,1.08,P.cyan);
   }
   B.box(s*.68,h+.20,-.08,.68,.05,1.24,P.solar);
  }
  // Central glass neural bridge:
  B.bevel(0,.62,-.06,.72,.88,1.04,P.slate);
  B.box(0,.64,.47,.54,.68,.04,P.cyan);
  // Levitating rotating holographic AI Core above the central atrium!
  const core=builder();
  const ico=new T.OctahedronGeometry(.26,0);
  core.add(ico,P.cyan,0,0,0);
  core.ring(0,0,0,.36,.022,P.gold,Math.PI/3,.3);
  core.ring(0,0,0,.32,.018,P.white,-Math.PI/4,0);
  movingPart(core,0,h+.48,-.04,(p,t)=>{
   p.rotation.y=t*1.9;p.rotation.x=Math.sin(t*1.3)*.25;
   p.position.y=h+.48+Math.sin(t*2.6)*.07;
  });
 }else if(id==='spaceport'){
  // SpaceX Starbase Launch Complex: Concrete Flame-Trench Pad, Mechazilla Tower, Cryo Tanks & (X) Landing Pad!
  warmFront=false;coolGlow=true;
  B.bevel(0,.12,0,2.44,.12,2.02,P.slate);
  // Orbital launch mount (left-center) with flame trench & 6 hold-down clamps:
  B.cyl(-.32,.26,-.12,.54,.22,P.stone,0,0,12,.64);
  B.cyl(-.32,.40,-.12,.38,.12,P.dark,0,0,12);
  // Mechazilla steel integration tower & chopstick catch arms:
  const th=2.25+Math.min(tier,6)*.12;
  B.bevel(-.88,th/2+.16,-.52,.36,th,.36,P.iron,.015);
  for(let y=.35;y<th;y+=.34)B.box(-.88,y,-.33,.38,.035,.04,P.stoneLight);
  const arms=builder();
  arms.box(.36,0,.16,.58,.055,.06,P.stoneLight);
  arms.box(.36,0,.40,.58,.055,.06,P.stoneLight);
  movingPart(arms,-.88,th*.72,-.52,(p,t)=>{p.position.y=th*.72+Math.sin(t*.8)*.06});
  // Silver LOX / Methane cryo propellant farm:
  for(let k=0;k<2;k++){
   B.cyl(-1.02,.52,.30+k*.42,.15,.72,P.white,0,0,10);
   B.ball(-1.02,.88,.30+k*.42,.15,.10,.15,P.stoneLight);
  }
  // SpaceX "(X)" Booster Return Landing Pad on the right!
  B.cyl(.68,.185,.18,.52,.04,P.black,0,0,16);
  B.ring(.68,.21,.18,.46,.022,P.gold,Math.PI/2);
  B.box(.68,.21,.18,.46,.015,.06,P.cyan,0,.785);
  B.box(.68,.21,.18,.46,.015,.06,P.cyan,0,-.785);
 }else if(id==='satcom'){
  // Satellite Communications & Global Internet Uplink Center:
  warmFront=true;coolGlow=true;
  const h=1.06+tier*.06;
  cabin(B,-.24,-.16,1.52,1.22,h,tier,P.white,P.slate,true);
  windowPane(B,-.24,.76,.46,.68,.30,true);
  // Twin rotating parabolic satellite dish antennas!
  for(const [idx,dx,dz,sc] of [[0,-.48,-.20,1],[1,.68,.28,.82]]){
   B.cyl(dx,idx? .46:h+.36,dz,.08,.48,P.iron);
   const dish=builder();
   dish.cyl(0,.08,0,.42*sc,.14*sc,P.white,.55,0,14,.08*sc);
   dish.ring(0,.12,.04,.40*sc,.018,P.cyan,1.08);
   dish.cyl(0,.22,.10,.025,.28*sc,P.iron,.55);
   dish.ball(0,.32,.16,.055*sc,.055*sc,.055*sc,P.gold);
   movingPart(dish,dx,idx?.72:h+.58,dz,(p,t)=>{p.rotation.y=Math.sin(t*(.7+idx*.3)+idx)*0.85});
  }
 }else if(id==='mill'){
  cabin(B,-.6,-.35,.9,1.08,.94+tier*.06,tier,P.wood,0x147b74,modern);signIcon(B,-.56,.8,.22,'axe');
  for(const x of[.05,1.01])for(const z of[-.64,.50])B.box(x,.59,z,.10,1.0,.10,modern?P.slate:P.dark);
  roof(B,.53,1.22,-.14,1.15,1.06,.24,0x178477,modern);B.bevel(.46,.45,.53,.89,.22,.84,P.dark);
  for(const z of[.22,.42,.62,.82])B.cyl(.45,.78-z*.2,z,.052,.78,P.iron,0,Math.PI/2,8);
  const saw=builder();saw.cyl(0,0,0,.30,.052,P.iron,Math.PI/2,0,20);
  for(let k=0;k<16;k++){const a=k*TAU/16;saw.box(Math.cos(a)*.305,Math.sin(a)*.305,0,.068,.085,.06,P.stoneLight,-a)}
  movingPart(saw,.50,.90,.45,(p,t)=>p.rotation.z=-t*(3+tier*.5));
  const wheel=builder();wheel.ring(0,0,0,.33,.05,modern?P.slate:P.dark);
  for(let k=0;k<8;k++){const a=k*Math.PI/4;wheel.beam(V(0,0,0),V(Math.cos(a)*.32,Math.sin(a)*.32,0),.024,P.light)}
  movingPart(wheel,1.08,.62,-.12,(p,t)=>{p.rotation.y=Math.PI/2;p.rotation.z=t*(1.32+stage*.16)});
  if(tier>=2)stack(B,-.71,.12,.58,2,.64);
 }else if(id==='mine'){
  warmFront=false;
  for(let k=0;k<7+tier;k++){
   const a=k*2.4,r=.53+(k%3)*.14,g=new T.DodecahedronGeometry(.36+(k%3)*.065,0);
   g.scale(1,1.08+tier*.045,.78);
   B.add(g,k%2?P.stone:P.stoneLight,Math.cos(a)*r,.52+(k%3)*.22,-.28+Math.sin(a)*.26,0,k*.7,0);
  }
  B.box(-.18,.58,.15,.84,1.0,.18,P.black);
  for(const x of[-.68,.32])B.bevel(x,.6,.3,.16,1.06,.21,P.dark);
  B.bevel(-.18,1.13,.3,1.18,.17,.25,modern?P.slate:P.light);wallLantern(B,-.68,.92,.41,modern);
  for(let i=0;i<Math.min(stage+2,7);i++){
   const g=new T.IcosahedronGeometry(.095+.02*(i%3),0);g.scale(.85,1.2,1);
   B.add(g,i%2?0xffb722:0xffdd57,-.65+i*.20,1.35+Math.sin(i*1.48)*.10,.035,.3*i,.6*i,0);
  }
  rails(B,-.18,.47,1.20);
  const wagon=builder();cart(wagon,0,0,0);
  movingPart(wagon,-.18,.13,.54,(p,t)=>p.position.z=.41+Math.sin(t*.85)*.23);
  if(tier>=2){
   for(const xx of[.62,1.01])B.box(xx,.88,-.1,.08,1.6,.08,P.dark);
   B.box(.82,1.66,-.1,.55,.12,.38,P.light);
   const lift=builder();lift.box(0,0,0,.46,.09,.40,P.iron);lift.bevel(0,.24,.01,.29,.20,.23,P.gold);
   movingPart(lift,.82,.4,-.1,(p,t)=>p.position.y=.44+(Math.sin(t*.65)+1)*.38);
  }
 }else if(id==='smoke'){
  cabin(B,-.56,-.3,.98,1.12,1.04+tier*.035,tier,P.wood,0xc6472b,modern);door(B,-.57,.14,.29,.32,.64,P.red);signIcon(B,-.56,1.02,.31,'meat');
  B.bevel(.56,.52,-.34,.70,.88,.68,P.stone);B.bevel(.56,.42,.05,.28,.30,.03,0xea7b36);
  chimney(B,.56,.96,-.34,.88+tier*.048);
  for(const x of[-.99,.92])B.cyl(x,.68,.76,.045,1.14,P.dark);
  roof(B,0,1.30,.54,2.10,.57,.20,0xc84426,modern);B.bevel(0,.53,.77,1.68,.16,.39,P.light);
  for(let k=0;k<3+tier;k++){const x=-.67+k*.185;B.box(x,1.09,.68,.012,.22,.012,P.iron);B.ball(x,.90,.78,.08,.145,.042,0xd9403d)}
  const smoke=builder();for(let k=0;k<3;k++)smoke.ball(k*.055,k*.115,0,.085+k*.02,.075+k*.02,.075+k*.02,0xb8cadc);
  movingPart(smoke,.56,1.96+tier*.048,-.34,(p,t)=>{p.position.y=1.96+tier*.048+(t*.12%.20);p.rotation.y=Math.sin(t*.7)*.2});
 }else if(id==='wall'){
  warmFront=false;
  const h=1.12+tier*.115;
  for(const side of[-1,1]){
   const x=side*.86;B.bevel(x,h/2+.1,0,.60,h,.84,modern?P.slate:P.stone);
   B.box(x,h+.15,0,.76,.19,.98,modern?P.white:P.wood);
   if(modern)B.box(x,h+.22,.50,.66,.04,.04,P.cyan);
   B.box(x,h+.42,0,.77,.05,.73,P.snow);
   if(larger)roof(B,x,h+.60,0,.78,1.0,.30,P.red,modern);
  }
  B.bevel(0,.76,.04,1.14,1.33,.2,modern?P.iron:P.red);
  for(const y of[.3,1.12])B.box(0,y,.19,1.14,.08,.06,modern?P.cyan:P.iron);
 }else if(id==='land'){
  warmFront=false;
  B.bevel(-.24,.60,.05,1.14,.11,.74,P.dark);
  for(const x of[-.66,.19])for(const z of[-.19,.29])B.box(x,.32,z,.07,.56,.07,P.wood);
  B.box(-.24,.67,.04,.96,.023,.58,modern?P.cyan:P.cut,-.05);
  B.cyl(.70,.73,-.31,.045,1.38,P.dark);
  for(let k=0;k<Math.min(tier,4);k++)B.box(.70+(k%2?-.12:.13),.77+k*.175,-.31,.56,.125,.052,k%2?P.teal:P.light,0,k%2?.13:-.12);
  addFlag(-.88,-.50,1.42+tier*.09);crate(B,.66,.12,.63,.33);
 }else if(id==='workshop'||id==='gear'){
  const gear=id==='gear',h=1.08+tier*.052;
  cabin(B,-.38,-.2,1.38,1.24,h,tier,P.wood,gear?P.plum:P.roof,modern);
  door(B,-.65,.14,.46,.31,.66,gear?P.teal:P.red);windowPane(B,-.1,.82,.46,.28,.32,modern);signIcon(B,.34,1.03,.46,gear?'tools':'axe');
  B.bevel(.70,.35,.60,.68,.45,.58,P.dark);B.bevel(.70,.63,.60,.80,.11,.64,P.iron);
  const tool=builder();tool.beam(V(0,0,0),V(.02,.32,0),.03,P.dark);tool.bevel(.02,.33,0,.30,.13,.17,gear?P.gold:P.iron);
  movingPart(tool,.70,.80,.58,(p,t)=>p.rotation.z=Math.sin(t*(1.7+tier*.1))*.28);
 }else if(id==='lodge'){
  cabin(B,-.27,-.24,1.42,1.22,1.0+tier*.052,tier,P.wood,P.roof,modern);
  door(B,-.35,.14,.41);windowPane(B,.19,.78,.41,.28,.30,modern);signIcon(B,-.77,.88,.42,'axe');
  stack(B,.70,.13,.42,Math.min(4,1+Math.ceil(tier/2)),.60);B.box(.70,.12,.53,.75,.08,.84,P.dark);
 }else if(id==='depot'){
  const h=1.04+tier*.052;
  for(const x of[-.95,.95])for(const z of[-.68,.60])B.box(x,h/2+.12,z,.15,h,.15,modern?P.slate:P.dark);
  roof(B,0,h+.1,-.04,2.22,1.70,.36,P.red,modern);B.box(0,.65,-.70,1.92,1.03,.09,modern?P.white:P.wood);
  if(modern){
   // Modern electric cargo vans inside depot!
   B.bevel(-.48,.34,.22,.58,.38,.88,P.white,.03);B.box(-.48,.40,.67,.44,.16,.03,P.cyan);
   B.bevel(.48,.34,-.08,.58,.38,.88,P.white,.03);B.box(.48,.40,.37,.44,.16,.03,P.cyan);
  }else{
   sled(B,-.47,.13,.29,tier>=2);if(larger)sled(B,.48,.13,-.1,true);else crate(B,.53,.12,-.23,.41);
  }
 }else if(id==='treasury'){
  cabin(B,-.18,-.23,1.55,1.28,1.12+tier*.048,tier,P.light,P.green,modern);door(B,-.41,.14,.46,.42,.75,P.green);
  windowPane(B,.24,.86,.46,.28,.33,modern);wallLantern(B,-.02,.92,.48,modern);
  B.bevel(.24,.35,.79,.82,.40,.41,P.dark);B.bevel(.24,.58,.79,.90,.1,.50,P.light);
  for(let k=0;k<2+tier;k++)B.bevel(.05+(k%3)*.155,.67+Math.floor(k/3)*.072,.78,.125,.052,.22,0x6cbd56);
 }else if(id==='warehouse'){
  const h=1.02+tier*.07;
  B.bevel(0,.16,-.12,2.04,.20,1.56,P.stone);B.box(0,h/2+.19,-.19,1.92,h,1.36,modern?P.white:P.wood);
  roof(B,0,h+.17,-.19,2.18,1.72,.40,P.teal,modern);door(B,0,.27,.53,.82,.84,modern?P.slate:P.dark);
  crate(B,-.77,.13,.82,.36);crate(B,.81,.13,.77,.33);
 }else if(id==='market'){
  for(const x of[-.94,.94])for(const z of[-.55,.62])B.box(x,.74,z,.11,1.23,.11,modern?P.slate:P.dark);
  roof(B,0,1.37,.03,2.18,1.52,.26,tier>=4?P.red:P.teal,modern);
  B.bevel(0,.64,.44,1.90,.17,.68,modern?P.white:P.light);
  if(modern)B.box(0,1.28,.79,2.04,.06,.05,P.cyan);
  stack(B,-.56,.75,.41,2,.58);
  wallLantern(B,-.94,1.15,.68,modern);wallLantern(B,.94,1.15,.68,modern);
 }else if(id==='carpentry'){
  const h=1.04+tier*.055;
  cabin(B,-.42,-.24,1.26,1.20,h,tier,P.wood,P.green,modern);
  door(B,-.58,.14,.40,.32,.65,P.green);windowPane(B,-.08,.80,.40,.26,.30,modern);signIcon(B,-.42,1.06,.40,'plank');
  for(const x of[.26,1.02])for(const z of[-.56,.62])B.box(x,.62,z,.09,1.02,.09,P.dark);
  roof(B,.64,1.16,.03,.98,1.36,.22,P.green,modern);
  B.bevel(.64,.52,.10,.76,.12,.98,P.light);B.bevel(.64,.63,.12,.42,.11,.74,P.cut);
  const blade=builder();blade.box(0,0,0,.54,.08,.03,P.iron);
  movingPart(blade,.64,.74,.12,(p,t)=>{p.position.z=.12+Math.sin(t*(3.4+tier*.3))*.22});
 }else if(id==='tavern'){
  const h=1.12+tier*.06;
  cabin(B,-.12,-.18,1.68,1.32,h,tier,P.wood,P.red,modern);
  door(B,-.18,.14,.52,.38,.70,P.red);
  windowPane(B,-.66,.76,.52,.28,.34,modern);windowPane(B,.42,.76,.52,.32,.34,modern);
  wallLantern(B,.08,.86,.55,modern);signIcon(B,.42,1.16,.52,'feast');
  chimney(B,.62,h+.15,-.44,.68);barrel(B,-.84,.11,.74,.14,.34);
 }else if(id==='hearth'){
  B.cyl(0,.26,0,.78,.36,P.stone,0,0,10,.88);
  B.cyl(0,.48,0,.62,.16,P.dark,0,0,10,.68);
  B.cyl(0,.58,0,.50,.08,modern?P.cyan:P.fire,0,0,10);
  for(let k=0;k<4;k++){
   const a=Math.PI/4+k*Math.PI/2,x=Math.cos(a)*.88,z=Math.sin(a)*.78;
   B.box(x,.86,z,.13,1.52,.13,modern?P.slate:P.dark);
  }
  roof(B,0,1.62,0,2.04,1.82,.38,P.copper,modern);
  const flame=builder();
  flame.cyl(0,.16,0,.30,.42,modern?P.cyan:P.fire,0,0,7,.03);
  flame.cyl(.08,.12,.05,.18,.32,P.window,0,0,6,.02);
  movingPart(flame,0,.58,0,(p,t)=>{p.scale.set(1+Math.sin(t*7)*.08,.92+Math.sin(t*9.5)*.18,1);p.rotation.y=t*.8});
 }else if(id==='provisions'){
  const h=1.05+tier*.055;
  cabin(B,-.36,-.22,1.36,1.22,h,tier,P.light,P.copper,modern);
  door(B,-.52,.14,.42,.33,.66,P.red);windowPane(B,0,.80,.42,.28,.31,modern);signIcon(B,-.36,1.08,.42,'feast');
  B.bevel(.68,.46,-.16,.72,.74,.96,P.stone);B.bevel(.68,.42,.34,.36,.38,.06,P.fire);
  roof(B,.68,1.28,.12,.92,1.24,.22,P.red,modern);
 }else if(id==='outpost'){
  warmFront=false;
  const h=1.18+tier*.11;
  B.bevel(0,h/2+.10,-.06,1.62,h,1.32,modern?P.slate:P.stone);
  door(B,0,.14,.58,.38,.68,P.red);
  B.box(0,h+.14,-.06,1.84,.18,1.52,P.dark);
  const turret=builder();
  turret.cyl(0,.12,0,.22,.22,P.dark,0,0,8);
  turret.box(0,.26,.06,.14,.10,.76,modern?P.cyan:P.wood);
  movingPart(turret,0,h+.25,-.06,(p,t)=>p.rotation.y=Math.sin(t*.75)*.55);
  addFlag(-.82,-.62,h+1.05);
 }else if(id==='foundry'){
  const h=1.08+tier*.055;
  cabin(B,-.44,-.24,1.24,1.24,h,tier,P.stone,P.iron,modern);
  door(B,-.58,.14,.41,.33,.66,P.iron);windowPane(B,-.08,.80,.41,.26,.30,modern);signIcon(B,-.44,1.08,.42,'tools');
  B.bevel(.64,.26,.14,.84,.32,1.14,P.stoneLight);
  B.bevel(.64,.50,.28,.36,.24,.24,P.iron);B.bevel(.64,.69,.28,.22,.05,.16,P.fire);
  for(const x of[.30,.98])B.box(x,.76,-.24,.10,1.02,.10,P.dark);
  roof(B,.64,1.32,.04,.96,1.28,.22,P.iron,modern);
  const hammer=builder();hammer.beam(V(0,0,-.38),V(0,0,.38),.045,P.wood);hammer.bevel(0,-.12,.34,.24,.24,.20,P.iron);
  movingPart(hammer,.64,.96,-.08,(p,t)=>{p.rotation.x=.22+Math.abs(Math.sin(t*(2.8+tier*.25)))*-.48});
 }else if(id==='exchange'){
  const h=1.16+tier*.06;
  cabin(B,0,-.22,1.88,1.28,h,tier,P.light,P.plum,modern);
  door(B,0,.14,.45,.44,.76,P.plum);
  windowPane(B,-.60,.82,.45,.28,.34,modern);windowPane(B,.60,.82,.45,.28,.34,modern);
  for(const x of[-.76,-.28,.28,.76])B.cyl(x,.56,.78,.055,.88,P.stoneLight);
  roof(B,0,1.04,.68,1.86,.48,.20,P.plum,modern);
  const scales=builder();scales.beam(V(-.28,0,0),V(.28,0,0),.022,P.gold);
  for(const s of[-.26,.26]){scales.box(s,-.12,0,.018,.22,.018,P.gold);scales.cyl(s,-.23,0,.09,.035,P.gold);}
  movingPart(scales,0,h+.38,.52,(p,t)=>p.rotation.z=Math.sin(t*1.5)*.16);
 }else if(id==='beacon'){
  const h=1.2+tier*.135;
  B.cyl(0,h/2+.1,0,.46,h,modern?P.white:P.stone,0,0,8,.30);
  B.cyl(0,h+.13,0,.62,.15,P.dark,0,0,8);B.cyl(0,h+.39,0,.30,.40,modern?P.cyan:P.window,0,0,8);
  B.cyl(0,h+.68,0,.61,.32,P.roof,0,0,8,.05);B.cyl(0,h+.77,0,.49,.26,P.snow,0,0,8,.025);
  door(B,0,.13,.45,.31,.57);
  const lamp=builder();lamp.box(.28,0,0,.22,.09,.19,P.gold);
  movingPart(lamp,0,h+.39,0,(p,t)=>p.rotation.y=t*.9);
 }else if(id==='watch'){
  const h=1.0+tier*.125;
  for(const x of[-.47,.47])for(const z of[-.41,.41]){B.box(x,h/2+.1,z,.14,h,.14,modern?P.slate:P.dark);B.beam(V(x,.2,z),V(-x,h-.15,z),.035,P.light)}
  B.bevel(0,h+.05,0,1.20,.18,1.11,modern?P.white:P.wood);
  roof(B,0,h+.68,0,1.38,1.30,.29,P.red,modern);
  const lamp=builder();lamp.box(0,0,0,.17,.26,.15,modern?P.cyan:P.window);lamp.box(0,.16,0,.27,.06,.21,P.dark);
  movingPart(lamp,0,h+.38,.63,(p,t)=>p.rotation.z=Math.sin(t*1.4)*.18);
 }else if(id==='camp'){
  roof(B,-.36,.24,-.16,1.42,1.44,1.01,P.teal,modern);B.box(-.36,.61,.52,.60,.83,.045,P.dark);
  stack(B,.79,.12,-.38,Math.min(tier+1,4),.60);crate(B,-.82,.12,.73,.30);
  const fire=builder();fire.cyl(0,0,0,.11,.27,P.fire,0,0,5,.01);
  movingPart(fire,.64,.34,.64,(p,t)=>p.scale.y=.9+Math.sin(t*6)*.2);
 }else if(id==='herd'){
  warmFront=false;
  for(const x of[-1.03,1.03])for(const z of[-.82,.34,.88]){B.box(x,.48,z,.1,.73,.1,P.red);B.box(x,.88,z,.14,.05,.14,P.snow)}
  for(const x of[-1.03,1.03])for(const y of[.39,.67])B.box(x,y,.02,.06,.075,1.76,P.red);
  for(const y of[.39,.67])B.box(0,y,-.82,2.10,.075,.06,P.red);
  cabin(B,-.53,-.48,.83,.63,.74+tier*.045,tier,P.wood,P.roof,modern);
  for(let n=0;n<Math.min(3,tier);n++){
   const deer=builder();
   deer.ball(0,.48,0,.17,.24,.33,0xa18b77);deer.ball(0,.72,.20,.09,.24,.10,0xb49b82);deer.ball(0,.90,.28,.095,.095,.18,0xa18b77);
   for(const side of[-1,1])for(const z of[-.19,.19])deer.cyl(side*.12,.28,z,.034,.40,P.dark);
   movingPart(deer,.34+(n%2)*.41,.11,-.34+Math.floor(n/2)*.55,(p,t)=>p.rotation.y=Math.sin(t*.5+n)*.12);
  }
 }else if(id==='mint'){
  cabin(B,-.47,-.27,1.11,1.26,1.10+tier*.055,tier,P.light,P.roof,modern);door(B,-.58,.14,.41,.35,.68,P.teal);
  B.bevel(.57,.34,.41,.76,.39,.86,P.stone);
  for(const x of[.27,.88])B.box(x,.93,.42,.09,.92,.11,P.iron);
  B.box(.57,1.42,.42,.79,.16,.24,P.teal);
  const press=builder();press.cyl(0,0,0,.16,.12,P.iron);press.box(0,.23,0,.09,.40,.1,P.dark);
  movingPart(press,.57,.83,.42,(p,t)=>p.position.y=.83+Math.sin(t*2)*.11);
 }else if(id==='pass'){
  warmFront=false;
  for(const side of[-1,1]){
   for(let k=0;k<3;k++){
    const g=new T.DodecahedronGeometry(.35+k*.03,0);g.scale(.74,1.36,.88);
    B.add(g,k%2?P.stone:P.stoneLight,side*(.75+k*.085),.49+k*.37,-.28+k*.06,0,k*.6,0);
   }
   for(const z of[-.70,.74])B.cyl(side*.42,.57,z,.04,.93,P.dark);
  }
  for(let k=0;k<9;k++)B.box(0,.31,-.78+k*.19,.77,.09,.155,modern?P.slate:P.wood);
  if(tier>=2){B.box(0,1.60,-.36,1.64,.19,.22,modern?P.slate:P.dark);B.box(0,1.72,-.36,1.70,.06,.30,P.snow)}
 }else if(id==='port'){
  B.bevel(.30,.14,.02,1.44,.08,1.76,0x7eb7d8);
  for(let k=0;k<7;k++)B.box(-.75+k*.28,.30,.77,.23,.12,.43,modern?P.stoneLight:P.light);
  cabin(B,-.71,-.55,.67,.63,.76+tier*.075,tier,P.wood,P.roof,modern);
  const boat=builder();const shape=new T.Shape();
  shape.moveTo(0,-.67);shape.lineTo(.29,-.41);shape.lineTo(.32,.36);shape.lineTo(0,.68);shape.lineTo(-.32,.36);shape.lineTo(-.29,-.41);shape.closePath();
  const hull=new T.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelThickness:.038,bevelSize:.032,bevelSegments:1,steps:1});
  hull.rotateX(-Math.PI/2);boat.add(hull,modern?P.white:P.teal);boat.bevel(0,.20,0,.46,.025,.98,P.dark,.006);
  movingPart(boat,.46,.21,-.06,(p,t)=>{p.position.y=.21+Math.sin(t*1.6)*.018;p.rotation.z=Math.sin(t*1.2)*.025});
 }else if(id==='voyage'){
  warmFront=false;
  sled(B,-.57,.14,.16,false);sled(B,.48,.14,.08,false);
  for(const side of[-1,1]){
   const x=side*.52;B.bevel(x,.48,-.1,.43,.45,.47,side<0?P.teal:P.red);
   B.box(x,.73,-.1,.49,.05,.48,P.snow);
  }
  addFlag(-.84,-.62,1.44+tier*.04);if(tier>=2)addFlag(.82,-.61,1.58);
 }else{
  for(const p of B.parts)p.g.dispose();mat.dispose();
  throw new RangeError(`Unknown town building: ${id}`);
 }

 if(stage>6){
  const crestCount=Math.min(4,stage-6);
  for(let k=0;k<crestCount;k++){
   const xx=-.45+k*.30;
   B.cyl(xx,.16,.96,.05,.12,P.cyan,0,0,8);
   B.ball(xx,.24,.96,.045,.045,.045,P.gold);
  }
 }

 const rigid=new T.Mesh(joined(B.parts),mat);rigid.name='town-static';root.add(rigid);
 const {shadow,shadowMat}=contactShadowMesh(warmFront,2.56,2.2,coolGlow);
 root.add(shadow);
 root.userData.tick=t=>{t=Number.isFinite(t)?t:0;for(const f of animations)f(t)};
 root.userData.town={id,tier:stage,stage,maxTier,staticDrawCalls:2,movingDrawCalls:moving.length,footprint:[2.7,2.34],entranceZ:1.84};
 root.userData.dispose=()=>{root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose();shadowMat.dispose()};
 root.userData.tick(0);
 return root;
}

// Evolves from a snowy timber pavilion (stage 1..2) to a stone arcade (stage 3) to a Modern Glass Eco-Supermarket (stage 4)!
export function townMarketStall(type='wood',stage=1){
 const colors={
  wood:[P.teal,P.wood],
  meat:[P.red,P.wood],
  gold:[0xd48b28,P.light],
  plank:[P.green,P.light],
  feast:[P.copper,P.wood],
  tools:[P.plum,P.stoneLight],
  greens:[P.eco,P.white]
 }[type]||[P.teal,P.wood];
 const modern=stage>=4||type==='greens'&&stage>=2;
 const B=builder(),canopy=builder(),mat=makeBuildingMaterial(),canopyMat=makeBuildingMaterial();
 canopyMat.transparent=true;

 B.bevel(0,.04,0,2.38,.08,1.24,modern?P.stoneLight:P.ice,.02);
 B.bevel(0,.46,0,2.14,.76,.86,modern?P.white:P.dark,.025);
 if(modern){
  // Glowing glass supermarket display counter & LED trim:
  B.box(0,.46,.44,1.92,.54,.035,P.glass);
  B.box(0,.82,.45,2.16,.05,.04,type==='greens'?P.lime:P.cyan);
  for(const s of[-1,1])B.box(s*1.04,.84,0,.14,1.52,.14,P.slate);
  // Flat modern architectural supermarket roof with solar skylight:
  canopy.bevel(0,1.62,.02,2.48,.16,1.30,P.slate,.025);
  canopy.box(0,1.71,.02,2.12,.04,.94,P.solar);
  canopy.box(0,1.52,.66,2.40,.06,.05,type==='greens'?P.lime:P.cyan);
  signIcon(canopy,0,1.76,.62,type);
 }else{
  for(let i=0;i<7;i++)B.box(-.84+i*.28,.45,.44,.22,.66,.035,i%2?colors[1]:P.light);
  B.bevel(0,.88,.02,2.32,.13,.98,P.cut,.02);
  for(const s of[-1,1])B.box(s*1.04,.82,0,.13,1.48,.13,P.dark);
  if(stage>=2){barrel(B,-1.18,.08,-.22,.13,.32);crate(B,1.18,.08,.18,.28)}
  roof(canopy,0,1.56,0,2.46,1.26,.28,colors[0],false);
  for(let i=0;i<5;i++)canopy.box(-.88+i*.44,1.44,.63,.36,.11,.04,i%2?colors[0]:0xfff8ec);
  signIcon(canopy,0,1.66,.58,type);
  wallLantern(canopy,1.04,1.28,.48);
 }
 const root=new T.Group();
 const baseMesh=new T.Mesh(joined(B.parts),mat);
 const topMesh=new T.Mesh(joined(canopy.parts),canopyMat);
 topMesh.userData.canopy=true;
 root.add(baseMesh,topMesh);
 const {shadow,shadowMat}=contactShadowMesh(true,2.48,1.38,modern);
 root.add(shadow);
 root.userData.dispose=()=>{baseMesh.geometry.dispose();topMesh.geometry.dispose();shadow.geometry.dispose();mat.dispose();canopyMat.dispose();shadowMat.dispose()};
 return root;
}
