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
 const root=new T.Group();root.name='Colosso soterrado';root.position.y=-1.65;
 // Lying supine: the chest, helmet visor and greave armor face the sky.
 plate(root,0,0,-3.8,5.8,1.7,5.6,dark,.34);
 plate(root,0,.74,-3.9,4.95,.67,3.85,armor,.24);
 plate(root,0,.99,-4.45,2.0,.36,1.75,silver,.17);
 plate(root,0,1.05,-4.45,1.4,.25,.98,dark,.12);
 for(let i=0;i<5;i++)plate(root,0,1.16,-4.8+i*.17,1.1,.05,.065,lens,.02);
 for(const s of [-1,1]){
   plate(root,s*2.0,.96,-4.1,1.22,.48,2.48,rusty,.19);
   for(let j=0;j<5;j++)plate(root,s*1.98,1.2,-4.95+j*.31,.74,.07,.11,dark,.03);
   plate(root,s*2.22,.65,-2.35,1.0,.56,.76,silver,.16);
   cyl(root,s*3.1,-.05,-5.1,1.35,1.78,dark,'x');
   cyl(root,s*3.92,-.05,-5.1,.76,.22,silver,'x');
   plate(root,s*3.55,.56,-5,2.15,.64,2.55,armor,.23);
   // elbow and asymmetric arms angled outward, clearly connected
   const upper=new T.Group();upper.position.set(s*3.9,0,-3.9);upper.rotation.y=s*.36;root.add(upper);
   plate(upper,0,0,1.15,1.68,1.26,3.55,dark,.19);
   plate(upper,0,.55,1.0,1.45,.52,2.7,silver,.2);
   rod(upper,[-.65,.12,-.08],[-.65,.18,2.38],.15,rusty);
   cyl(upper,0,0,2.9,.85,1.9,dark,'x');
   const fore=new T.Group();fore.position.set(s*5.3,.02,-.55);fore.rotation.y=s*.40;root.add(fore);
   plate(fore,0,0,.75,1.65,1.35,2.55,dark,.18);plate(fore,0,.63,.65,1.45,.58,2.1,armor,.21);
   for(let i=0;i<3;i++)plate(fore,0,.87,.1+i*.48,1.06,.08,.16,rusty,.04);
   // hands: palm and distinct jointed fingers. Right knuckles are initially exposed.
   const hand=new T.Group();hand.position.set(s*6.7,s===1?.79:0,1.6);hand.rotation.y=s*.28;root.add(hand);
   plate(hand,0,0,0,1.85,.84,1.22,dark,.13);plate(hand,0,.47,0,1.62,.32,1.0,silver,.12);
   for(let i=0;i<4;i++){
     const x=(i-1.5)*.43;plate(hand,x,0,.84,.34,.48,.87,armor,.07);cyl(hand,x,0,1.24,.21,.34,dark,'x');plate(hand,x,-.08,1.49,.34,.38,.6,silver,.06);
   }plate(hand,-s*1.05,.03,.18,.43,.54,.95,rusty,.08).rotation.y=s*.45;
   rod(root,[s*5.65,.11,.4],[s*6.65,s===1?.78:0,1.5],.24,dark);
   // Pelvis and legs.
   plate(root,s*1.45,0,.05,2.15,1.4,2.35,dark,.22);plate(root,s*1.48,.6,.2,1.86,.45,1.76,armor,.18);
   cyl(root,s*1.57,-.08,1.48,.94,1.98,dark,'x');
   const leg=new T.Group();leg.position.set(s*1.75,-.05,1.45);leg.rotation.y=s*.085;root.add(leg);
   plate(leg,0,0,1.75,2.13,1.48,3.8,dark,.24);plate(leg,0,.67,1.8,1.78,.55,3.4,armor,.25);
   plate(leg,s*.55,.99,1.75,.45,.15,2.75,rusty,.07);rod(leg,[-.86,.1,.35],[-.86,.1,3.1],.18,silver);
   cyl(leg,0,0,3.85,1.02,2.2,dark,'x');cyl(leg,s*1.12,0,3.85,.74,.22,silver,'x');
   plate(leg,0,.65,3.9,1.62,.60,1.25,pale,.22);
   plate(leg,0,-.06,5.92,2.16,1.42,3.7,dark,.24);plate(leg,0,.65,5.92,1.8,.55,3.32,armor,.23);
   for(let i=0;i<5;i++)plate(leg,0,.90,5.05+i*.38,1.24,.1,.13,dark,.03);
   plate(leg,0,-.25,8.02,2.55,1.16,2.12,dark,.18);plate(leg,0,.39,8.15,2.3,.47,1.77,silver,.16);
   for(let j=0;j<3;j++)plate(leg,(j-1)*.68,.68,8.38,.53,.17,.71,rusty,.06);
 }
 plate(root,0,-.03,-1.04,3.05,1.17,1.55,dark,.2);
 for(let i=0;i<4;i++)plate(root,0,.55,-1.55+i*.26,2.56,.23,.21,silver,.05);
 cyl(root,0,-.1,-7, .8,1.65,dark,'z');
 plate(root,0,.05,-8,3.05,1.52,2.85,dark,.24);
 plate(root,0,.61,-8.2,2.8,.74,2.5,armor,.28);
 plate(root,0,1.02,-7.93,1.97,.48,.82,dark,.13);
 plate(root,0,1.27,-7.93,1.73,.07,.42,lens,.04);
 for(const s of [-1,1]){
   cyl(root,s*1.58,.14,-8.1,.49,.33,silver,'x');
   plate(root,s*.96,.99,-8.77,.51,.17,.64,rusty,.07);
 }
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
