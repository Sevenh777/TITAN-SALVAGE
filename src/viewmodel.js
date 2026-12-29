import * as T from '../vendor/three.module.min.js';
const mat=(color,metalness=0,roughness=.8)=>new T.MeshStandardMaterial({color,metalness,roughness});
const glove=mat(0x513f2e),sleeve=mat(0x34494b),lining=mat(0x7c8c86),steel=mat(0x899da4,.7,.4),wood=mat(0x96714c),dirt=mat(0x8a6346);
const root=new T.Group(), main=new T.Group(), hand=new T.Group();root.add(main);main.add(hand);
function capsule(parent,r,len,m,x,y,z,rz=0){const v=new T.Mesh(new T.CapsuleGeometry(r,len,4,8),m);v.position.set(x,y,z);v.rotation.z=rz;parent.add(v);return v}
function box(parent,w,h,d,x,y,z,m){const v=new T.Mesh(new T.BoxGeometry(w,h,d),m);v.position.set(x,y,z);parent.add(v);return v}
capsule(main,.105,.35,sleeve,.20,-.20,.15,-.56);capsule(main,.085,.17,lining,.10,-.02,.03,-.65);capsule(hand,.085,.12,glove,0,0,0,1.35);for(let i=0;i<4;i++)capsule(hand,.025,.065,glove,-.076+i*.04,.044,-.05,1.0);
let model=null,soil=null,kind=-1;
function clear(){if(model){hand.remove(model);model.traverse(o=>{if(o.isMesh)o.geometry.dispose()});model=null}}
export function setViewTool(i){
 if(i===kind)return;kind=i;clear();model=new T.Group();hand.add(model);
 if(i<3){
   const length=i===0?.54:1.12;
   capsule(model,i===0?.022:.042,length, i===0?steel:wood,-.12,.03,-length*.34,0).rotation.x=Math.PI/2;
   const scoop=new T.Mesh(new T.SphereGeometry(1,14,9,0,Math.PI*2,Math.PI*.45,Math.PI*.55),steel);
   scoop.scale.set(i===0?.105:i===1?.21:.31, i===0?.043:.10, i===0?.18:.34);scoop.position.set(-.12,.015,-length*.87);model.add(scoop);
   const rim=new T.Mesh(new T.TorusGeometry(1,.04,5,20),steel);rim.rotation.x=Math.PI/2;rim.scale.set(i===0?.105:i===1?.21:.31,i===0?.18:.34,.95);rim.position.copy(scoop.position);rim.position.y+=.008;model.add(rim);
   soil=new T.Mesh(new T.SphereGeometry(1,9,6),dirt);soil.scale.set(i===0?.08:.16,.055,i===0?.13:.25);soil.position.copy(scoop.position);soil.position.y+=.05;soil.visible=false;model.add(soil);
 }else{
   box(model,.33,.37,.60,-.18,.12,-.29, lining);const tube=capsule(model,.13,.72,steel,-.18,.12,-.78);tube.rotation.x=Math.PI/2;
   const mouth=new T.Mesh(new T.CylinderGeometry(.21,.25,.17,10,1,true),steel);mouth.rotation.x=Math.PI/2;mouth.position.set(-.18,.12,-1.16);model.add(mouth);
   box(model,.16,.27,.24,.02,.04,-.28,glove);soil=null;
 }
}
export function animateViewTool(phase,active,walkPhase=0,hasSoil=false){
 const s=active?Math.sin(Math.PI*phase):0, hit=active?Math.pow(Math.sin(Math.PI*phase),2):0;
 root.position.set(.43+Math.sin(walkPhase)*.018,-.26+Math.sin(walkPhase*2)*.012,-.81);
 root.rotation.set(-.10-hit*.72,-.20+s*.18,-.23+s*.12);main.position.set(-s*.07,s*.12,-s*.12);
 if(soil)soil.visible=active&&hasSoil&&phase>.53&&phase<.90;
}
export {root as viewTool};
