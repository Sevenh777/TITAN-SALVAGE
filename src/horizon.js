// Chapadas estratificadas e turbinas fora da área escavável.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function horizon(scene,terrain) {
  let seed=715;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const stone=[],metal=[],rotors=[];
  function add(list,geo,color,x,y,z,rz=0) {
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');g.rotateZ(rz).translate(x,y,z);
    const c=new T.Color(color),a=[];
    for(let i=0;i<g.attributes.position.count;i++) a.push(c.r,c.g,c.b);
    g.setAttribute('color',new T.Float32BufferAttribute(a,3));list.push(g);
  }
  function batch(list) {
    const mesh=new T.Mesh(mergeGeometries(list),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
    scene.add(mesh);return mesh;
  }
  const layers=[[-.2,1.4],[.38,.81],[.44,.72],[.49,.72],[.53,.61],[.85,.57],[.91,.55],[.94,.58],[1,.54]];
  function mesa(x,z,r,h) {
    const palette=['#b65f46','#ba6348','#de8761','#ad5044','#a44838','#be5e44','#da855d','#b55c44'];
    const shape=Array.from({length:11},()=>.76+rand()*.42);
    for(let k=1;k<layers.length;k++){
      const [base,b]=layers[k-1],[top,t]=layers[k];
      const geo=new T.CylinderGeometry(r*t,r*b,(top-base)*h,11,1,true);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const s=shape[i%12%11];
        p.setXYZ(i,p.getX(i)*s,p.getY(i)+h*.05*(s-1),p.getZ(i)*s*.78);
      }
      add(stone,geo,palette[k-1],x,h*(base+top)*.5,z);
    }
    add(stone,new T.CylinderGeometry(r*.56,r*.6,.45,11).scale(1,1,.8),'#eb986f',x,h,z);
  }
  for(let i=0;i<36;i++){
    const a=i*2.4,r=75+rand()*79;
    mesa(r*Math.sin(a),r*Math.cos(a),9+rand()*23,14+rand()*23);
  }
  for(const m of [[-48,-46,15,29],[-33,-49,6,23],[34,-53,11,24],[47,-51,14,30],[58,-40,6,20],[-42,37,17,22],[47,40,18,24]]) mesa(...m);
  batch(stone);
  for(const [x,z,h] of [[21,-38,23],[7,-49,20],[-27,43,19],[-38,48,23]]){
    add(metal,new T.CylinderGeometry(.21,.54,h,8),'#e1cec0',x,h/2,z);
    add(metal,new T.CylinderGeometry(.28,.31,1.6,8),'#c05532',x,h*.85,z);
    add(metal,new T.BoxGeometry(1,.85,1.65),'#f5ead1',x,h,z);
    const fan=[];
    for(let i=0;i<3;i++){
      const a=2*Math.PI*i/3;
      add(fan,new T.CylinderGeometry(.045,.32,7,4).translate(0,3.65,0),'#fff4dc',0,0,0,a);
      add(fan,new T.BoxGeometry(.13,.8,.1).translate(0,7.3,0),'#ed6737',0,0,0,a);
    }
    add(fan,new T.SphereGeometry(.56,10,6),'#e7784a',0,0,0);
    const rotor=batch(fan);rotor.position.set(x,h,z+1);rotor.rotation.z=rand()*6;rotors.push(rotor);
  }
  batch(metal);
  // Bandeirolas de prospecção acompanham o solo e recuam quando a areia sai.
  const markers=[[-2.85,14.9],[3.15,14.6],[-8,-8],[8,-10]].map(([x,z])=>{
    const post=[],g=new T.Group(); scene.add(g);
    add(post,new T.CylinderGeometry(.019,.032,1.68,8),'#233744',0,.78,0);
    for(const y of [.35,.52,1.3]) add(post,new T.CylinderGeometry(.033,.033,.08,8),'#fff4d4',0,y,0);
    add(post,new T.SphereGeometry(.051,8,6),'#ffc579',0,1.64,0);
    g.add(batch(post));g.scale.setScalar(.76);
    const flag=new T.PlaneGeometry(.8,.36,12,1).translate(.4,0,0);
    const pos=flag.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)*(1-pos.getX(i)*1.16));
    const fabric=new T.Mesh(flag,new T.MeshStandardMaterial({color:'#f05125',emissive:'#842812',side:T.DoubleSide}));
    fabric.position.y=1.39;g.add(fabric);
    g.position.set(x,terrain.heightAt(x,z),z);
    return {g,pos,start:g.position.y};
  });
  let phase=0;
  return (dt)=>{
    phase+=dt;
    for(const rotor of rotors)rotor.rotation.z-=dt*.32;
    for(const {g,pos,start} of markers){
      const p=g.position;p.y=terrain.heightAt(p.x,p.z);g.visible=start-p.y<.55;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i);pos.setZ(i,u*.15*Math.sin(10*u-phase*4+p.x));
      }
      pos.needsUpdate=true;
    }
  };
}
