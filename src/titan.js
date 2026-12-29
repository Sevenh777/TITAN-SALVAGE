import * as T from '../vendor/three.module.min.js';
const mat=(color,metalness=.35,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
const armor=mat(0x76898b,.5,.58), silver=mat(0xb9b2a1,.6,.48), dark=mat(0x26363a,.55,.6), rusty=mat(0xb47748,.45,.68), rubber=mat(0x161f22,.05,.95), pale=mat(0xd6ac64,.35,.58);
const lens=new T.MeshStandardMaterial({color:0x75c7c0,metalness:.3,roughness:.35,emissive:0x16423d,emissiveIntensity:.22});
const geometries=new Map();
function bevel(w,h,d,b=.17){
 const key=[w,h,d,b].join(',');if(geometries.has(key))return geometries.get(key);
 const s=new T.Shape(),x=w/2,z=d/2,cut=Math.min(b,x*.45,z*.45,h*.45);
 s.moveTo(-x+cut,-z);s.lineTo(x-cut,-z);s.lineTo(x,-z+cut);s.lineTo(x,z-cut);s.lineTo(x-cut,z);s.lineTo(-x+cut,z);s.lineTo(-x,z-cut);s.lineTo(-x,-z+cut);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:Math.max(.02,h-2*cut),bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:cut*.55,bevelThickness:cut,curveSegments:1});
 g.translate(0,0,-(h-2*cut)/2);g.rotateX(-Math.PI/2);geometries.set(key,g);return g;
}
function plate(parent,x,y,z,w,h,d,m=armor,b=.16){
 const o=new T.Mesh(bevel(w,h,d,b),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
function cyl(parent,x,y,z,r,h,m=dark,axis='y',seg=12){
 const key=['c',r,h,seg].join(',');if(!geometries.has(key))geometries.set(key,new T.CylinderGeometry(r,r,h,seg));const v=new T.Mesh(geometries.get(key),m);v.position.set(x,y,z);if(axis==='x')v.rotation.z=Math.PI/2;if(axis==='z')v.rotation.x=Math.PI/2;v.castShadow=true;v.receiveShadow=true;parent.add(v);return v;
}
function rod(parent,a,b,r,m){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),v=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),9),m);
 v.position.copy(A).add(B).multiplyScalar(.5);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());v.castShadow=true;parent.add(v);return v;
}
export function makeTitan(){
 const root=new T.Group();root.name='Titã erguido';root.position.y=-44.0;
 const between=(a,b,w,d,m=armor)=>{
   const A=new T.Vector3(...a),B=new T.Vector3(...b),v=plate(root,0,0,0,w,A.distanceTo(B),d,m,.28);
   v.position.copy(A).add(B).multiplyScalar(.5);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return v;
 };
 // Feet are bolted to the lower leg; no separate floating armor.
 for(const s of [-1,1]){
  const x=s*2.45;
  plate(root,x,1.05,.8,4.35,2.1,6.0,dark,.35);
  plate(root,x,2.02,2.06,3.9,.85,3.4,silver,.24);
  for(let j=0;j<3;j++)plate(root,x+(j-1)*1.09,2.48,2.5,.93,.24,1.5,rusty,.1);
  cyl(root,x,3.35,-.1,1.1,3.45,dark,'x');
  between([x,3.4,0],[x,11.9,.25],3.75,3.55,dark);
  plate(root,x,7.4,1.72,3.18,7.0,.8,armor,.26);
  for(let j=0;j<7;j++)plate(root,x,4.8+j*.76,2.19,2.3,.19,.16,rusty,.055);
  rod(root,[x-1.24,3.7,-1.35],[x-1.24,11.2,-1.35],.31,silver);
  rod(root,[x+1.24,3.7,-1.35],[x+1.24,11.2,-1.35],.31,silver);
  cyl(root,x,12.4,.1,1.55,4.05,dark,'x');
  cyl(root,x+s*2.09,12.4,.1,1.0,.29,silver,'x');
  plate(root,x,12.35,1.76,2.8,2.35,.82,pale,.22);
  between([x,13.65,.1],[s*1.9,20.25,-.1],3.55,3.4,dark);
  plate(root,s*2.15,17.05,1.69,2.98,5.5,.77,armor,.25);
  rod(root,[x+s*.81,13.7,-1.1],[s*2.54,20.15,-1.1],.30,silver);
 }
 plate(root,0,21,0,7.1,2.45,4.45,dark,.35);plate(root,0,21.4,2.15,6.0,1.6,.75,silver,.18);
 plate(root,0,23.1,0,4.6,1.5,3.1,dark,.23);
 for(let i=0;i<3;i++)plate(root,0,22.67+i*.43,1.77,3.6,.23,.34,rusty,.06);
 plate(root,0,26.75,0,8.0,6.2,4.6,dark,.45);
 plate(root,0,26.9,2.32,7.0,5.15,.75,armor,.24);
 plate(root,0,27.7,2.76,3.0,3.45,.56,silver,.22);
 plate(root,0,27.7,3.1,2.1,2.15,.35,dark,.17);
 for(let j=0;j<5;j++)plate(root,0,27.03+j*.34,3.31,1.55,.11,.07,lens,.035);
 for(const s of [-1,1]){
  plate(root,s*2.72,27.05,2.79,1.35,3.56,.44,rusty,.16);
  for(let j=0;j<5;j++)plate(root,s*2.72,25.76+j*.51,3.04,.96,.13,.12,dark,.045);
  cyl(root,s*4.35,28.3,0,1.35,2.1,dark,'x');cyl(root,s*5.32,28.3,0,1.02,.27,silver,'x');
  plate(root,s*4.8,28.6,0,2.72,2.35,4.15,armor,.34);
 }
 // Helmet faces the player on +Z.
 cyl(root,0,30.65,0,1.03,1.7,dark);
 plate(root,0,32.43,.15,4.15,3.2,3.45,dark,.34);
 plate(root,0,32.69,.3,3.7,2.9,3.04,armor,.30);
 plate(root,0,32.7,2.04,3.15,1.1,.4,dark,.18);
 plate(root,0,32.73,2.31,2.83,.50,.12,lens,.065);
 for(const s of [-1,1]){cyl(root,s*2.04,32.45,.15,.8,.38,silver,'x');plate(root,s*.9,33.95,.58,.64,.22,1.4,rusty,.09)}
 // Left arm hangs beside the body.
 between([-5.3,28,0],[-6.4,21.4,.25],2.9,3.3,dark);between([-5.3,27.8,1.54],[-6.4,21.7,1.75],2.48,.7,armor);
 cyl(root,-6.4,21.3,.25,1.28,3.05,dark,'x');
 between([-6.4,20.1,.25],[-6.9,15.6,.45],2.7,3.0,dark);
 plate(root,-6.72,17.9,1.83,2.35,4.1,.75,silver,.24);
 plate(root,-6.9,14.7,.65,2.8,1.75,1.65,dark,.22);
 for(let j=0;j<4;j++){const xx=-7.86+j*.61;plate(root,xx,13.54,.65,.51,1.12,.55,armor,.08);cyl(root,xx,13.04,.65,.28,.53,dark,'x');plate(root,xx,12.55,.75,.5,.65,.49,silver,.08);}
 // Raised right arm: upper segment, elbow, forearm and an extended index finger.
 between([5.13,28.4,0],[6.83,35.0,.15],2.9,3.2,dark);
 between([5.22,28.9,1.57],[6.78,34.5,1.7],2.45,.74,armor);
 rod(root,[5.6,29.0,-1.35],[7.14,34.55,-1.25],.30,silver);
 cyl(root,6.83,35.1,.15,1.20,3.18,dark,'x');cyl(root,8.49,35.1,.15,.79,.20,silver,'x');
 between([6.9,36.2,.15],[7.65,40.0,.40],2.65,2.65,dark);
 between([6.95,36.45,1.52],[7.61,39.8,1.67],2.18,.61,silver);
 for(let j=0;j<3;j++)plate(root,7.25+j*.12,36.9+j*.85,1.92,1.47,.14,.14,rusty,.04);
 cyl(root,7.66,40.3,.42,.87,2.8,dark,'x');
 plate(root,7.75,41.43,.42,2.75,1.9,1.6,armor,.25);
 plate(root,7.75,41.43,1.25,2.38,1.42,.24,silver,.09);
 for(let j=0;j<4;j++){
  const xx=6.79+j*.63, ext=j===1?1:0;
  plate(root,xx,42.84,.42,.53,1.25,.64,dark,.09);
  cyl(root,xx,43.46,.42,.31,.55,dark,'x');
  plate(root,xx,43.86+ext*.27,.42,.53,.85+ext*.55,.57,armor,.09);
  if(ext)plate(root,xx,44.76,.42,.48,.62,.56,silver,.085);
 }
 plate(root,9.1,41.9,.48,.65,1.68,.75,rusty,.13).rotation.z=-.40;
 root.updateMatrixWorld(true);return root;
}
export function makeWorker(){
 const g=new T.Group(),cloth=mat(0x44544b,.0,.95),vest=mat(0xc3a15d,.02,.85),skin=mat(0xb77b57,.0,.9);
 const box=(x,y,z,w,h,d,m)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);g.add(a);a.castShadow=true;return a};
 box(0,.77,0,.42,.66,.24,vest);for(const s of [-1,1]){box(s*.12,.28,0,.17,.52,.19,cloth);box(s*.12,.05,.07,.20,.12,.27,rubber);box(s*.28,.78,.02,.13,.55,.14,cloth)}
 const head=new T.Mesh(new T.SphereGeometry(.18,10,7),skin);head.position.y=1.24;g.add(head);
 const helmet=new T.Mesh(new T.SphereGeometry(.22,10,6,0,Math.PI*2,0,Math.PI*.56),pale);helmet.position.y=1.32;g.add(helmet);
 return g;
}
