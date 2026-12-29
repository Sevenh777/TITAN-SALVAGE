import * as T from '../vendor/three.module.min.js';
import {SIZE,N,STEP,MIN,TOOLS,initialTerrain,index,world,dig,revelation,createState,decode,encode,upgrade,storageKey} from './terrain.js';
import {makeTitan,makeWorker} from './titan.js';
const el=id=>document.getElementById(id);
let state;try{state=decode(localStorage.getItem(storageKey))}catch{state=createState()}
const initial=initialTerrain();
const view=el('viewport'), scene=new T.Scene();
scene.background=new T.Color(0xa7bcb7);scene.fog=new T.FogExp2(0xa7bcb7,.012);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;view.append(renderer.domElement)}
catch(e){el('loadText').textContent='Não foi possível iniciar o WebGL neste navegador. Tente Chrome ou outro dispositivo.';throw e}
const canvas=renderer.domElement;
const camera=new T.PerspectiveCamera(42,1,.15,220);
let yaw=.69,pitch=.77,distance=36;
const target=new T.Vector3(3,-.35,1.2);
function updateCamera(){const h=distance*Math.cos(pitch);camera.position.set(target.x+h*Math.sin(yaw),target.y+distance*Math.sin(pitch),target.z+h*Math.cos(yaw));camera.lookAt(target);camera.updateMatrixWorld()}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.fov=camera.aspect<1?58:42;camera.updateProjectionMatrix();updateCamera()}
window.addEventListener('resize',resize);
scene.add(new T.HemisphereLight(0xcce3df,0x705344,2.0));
const sun=new T.DirectionalLight(0xffd4a1,2.35);sun.position.set(-12,28,15);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:75});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;scene.add(sun);
const ground=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0x98866b,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=MIN-.15;ground.receiveShadow=true;scene.add(ground);
const outsideMat=new T.MeshStandardMaterial({color:0x98866b,roughness:1});
for(const [x,z,w,d] of [[0,42,116,52],[0,-42,116,52],[42,0,52,32],[-42,0,52,32]]){
 const tile=new T.Mesh(new T.PlaneGeometry(w,d),outsideMat);tile.rotation.x=-Math.PI/2;tile.position.set(x,.65,z);tile.receiveShadow=true;scene.add(tile)
}
const terrainGeom=new T.PlaneGeometry(SIZE,SIZE,N,N);terrainGeom.rotateX(-Math.PI/2);
const positions=terrainGeom.attributes.position,colors=new Float32Array(positions.count*3);
terrainGeom.setAttribute('color',new T.BufferAttribute(colors,3));
const terrain=new T.Mesh(terrainGeom,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,metalness:0,side:T.DoubleSide}));terrain.receiveShadow=true;scene.add(terrain);
const soil0=new T.Color(0xa88e67),soil1=new T.Color(0x6f5240),soil2=new T.Color(0x94745c),c=new T.Color();
function refreshVertex(k){const v=state.height[k],dep=Math.max(0,initial[k]-v);positions.setY(k,v);c.copy(soil0).lerp(soil1,Math.min(1,dep/.95)).lerp(soil2,Math.min(1,Math.max(0,dep-1.5)/2)*.65);const rand=Math.sin(k*12.9898+Math.floor(k/(N+1))*78.233)*43758.5453;c.multiplyScalar(.94+.10*(rand-Math.floor(rand)));colors[k*3]=c.r;colors[k*3+1]=c.g;colors[k*3+2]=c.b}
function refreshTerrain(indices){if(indices)for(const k of indices)refreshVertex(k);else for(let k=0;k<positions.count;k++)refreshVertex(k);positions.needsUpdate=true;terrainGeom.attributes.color.needsUpdate=true;terrainGeom.computeVertexNormals();terrainGeom.computeBoundingSphere()}
refreshTerrain();
const titan=makeTitan();scene.add(titan);
const worker=makeWorker();worker.position.set(9,1,5);scene.add(worker);
// Cliff-like perimeter side faces, fixed boundaries stay intact.
const sideMat=new T.MeshStandardMaterial({color:0x78614d,roughness:1});
const sideVertices=[],sideIndices=[];
function sidePoint(i,z,k){return [world(i),initial[index(i,z)],world(z)]}
for(const edge of [[0,0,N,0],[N,0,N,N],[N,N,0,N],[0,N,0,0]]){
 for(let p=0;p<N;p++){const [x1,z1,x2,z2]=edge, u=p/N,v=(p+1)/N, a=sidePoint(Math.round(x1+(x2-x1)*u),Math.round(z1+(z2-z1)*u)), b=sidePoint(Math.round(x1+(x2-x1)*v),Math.round(z1+(z2-z1)*v)),q=sideVertices.length/3;sideVertices.push(...a,...b,b[0],MIN,b[2],a[0],MIN,a[2]);sideIndices.push(q,q+1,q+2,q,q+2,q+3)}}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sideVertices,3));sg.setIndex(sideIndices);sg.computeVertexNormals();const sides=new T.Mesh(sg,sideMat);sides.material.side=T.DoubleSide;scene.add(sides);
// Scene dressing: low-cost boundary posts and distant industrial ruins.
const postMat=new T.MeshStandardMaterial({color:0xc89951,roughness:.8});
const postGeo=new T.BoxGeometry(.13,.95,.13),posts=new T.InstancedMesh(postGeo,postMat,28);
let pi=0;const obj=new T.Object3D();
for(let i=0;i<7;i++)for(const [x,z] of [[-16.5,-13.8+i*4.6],[16.5,-13.8+i*4.6],[-13.8+i*4.6,-16.5],[-13.8+i*4.6,16.5]]){obj.position.set(x,1.05,z);obj.updateMatrix();posts.setMatrixAt(pi++,obj.matrix)}scene.add(posts);
const skyMat=new T.MeshStandardMaterial({color:0x899c9b,roughness:1});
for(let i=0;i<28;i++){
 const angle=i*.72,h=4+(i*7%15),r=49+(i%5)*5;
 const m=new T.Mesh(new T.BoxGeometry(3+i%4,h,3+i%3),skyMat);m.position.set(Math.cos(angle)*r,.65+h/2,Math.sin(angle)*r);m.rotation.y=i*.2;scene.add(m)
}
const propMetal=new T.MeshStandardMaterial({color:0x697a79,roughness:.78,metalness:.2}),propWood=new T.MeshStandardMaterial({color:0x9e7852,roughness:1}),propOrange=new T.MeshStandardMaterial({color:0xc18c4e,roughness:.8});
function prop(x,y,z,w,h,d,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m)}
prop(18,1.15,-4,2.8,.78,1.5,propMetal);prop(18,1.6,-4,2.7,.15,1.4,propOrange);
prop(18,.81,-4,3,.26,1.6,propWood);
for(let i=0;i<3;i++)prop(17.3+i*.65,1.05,-7,.5,.8,.5,propOrange);
for(let j=0;j<4;j++)prop(17.9,.8+j*.21,6,1.6,.12,1.1,propWood);
const clueV=new T.Vector3(6.85,.05,2.4);
function updateClue(){
 const p=clueV.clone().project(camera),clue=el('clue');
 if(state.tool>0||shownPercent>=8||p.z>1||Math.abs(p.x)>.88||Math.abs(p.y)>.8){clue.style.display='none';return}
 clue.style.display='block';clue.style.left=((p.x+1)/2*view.clientWidth)+'px';clue.style.top=((1-p.y)/2*view.clientHeight)+'px';
}
// Precompute top-facing metal targets. This reads the same robot model the player sees.
const targets=[],ray=new T.Raycaster();const down=new T.Vector3(0,-1,0);
titan.updateMatrixWorld(true);
for(let z=18;z<=65;z++)for(let x=18;x<=62;x++){
 const k=index(x,z);ray.set(new T.Vector3(world(x),8,world(z)),down);
 const hit=ray.intersectObject(titan,true)[0];if(hit&&hit.point.y>MIN+.18&&hit.point.y<initial[k]-.03)targets.push({k,initial:initial[k],roof:hit.point.y});
}
const probeElement=el('percent');
let shownPercent=0,saveDirty=false,lastSave=performance.now(),lastToast=0;
function notify(message){el('toast').textContent=message;el('toast').classList.add('visible');lastToast=performance.now()}
function save(){try{localStorage.setItem(storageKey,encode(state));saveDirty=false}catch{}}
function refreshHud(){
 const pct=Math.floor(revelation(state.height,targets)*100);shownPercent=pct;
 probeElement.textContent=pct+'%';el('fill').style.width=pct+'%';el('coins').textContent=Math.floor(state.credits).toLocaleString('pt-BR');const t=TOOLS[state.tool],next=TOOLS[state.tool+1];el('toolName').textContent=t.name;el('toolIcon').textContent=t.icon;el('toolRate').textContent=t.description;
 el('upgradeName').textContent=next?.name||'Ferramenta máxima';el('upgradeCost').textContent=next?next.cost+' ¢':'✓';el('upgrade').disabled=!next||state.credits+1e-9<next.cost;
 if(pct>=96){el('objectiveTitle').textContent='O gigante foi descoberto!';el('hint').textContent='Continue limpando o solo ao redor ou examine o titã com a câmera.';if(!state.celebrated){state.celebrated=true;notify('Descoberta concluída!');saveDirty=true}}
 else if(state.tool>0){el('objectiveTitle').textContent='Revele o gigante';el('hint').textContent='Retire terra ao redor das peças para descobrir sua forma.'}
 else{el('objectiveTitle').textContent='Uma descoberta enterrada';el('hint').textContent='Segure ou arraste sobre a terra. Use os créditos para comprar uma pá.'}
}
el('upgrade').onclick=()=>{if(upgrade(state)){saveDirty=true;refreshHud();save();notify(TOOLS[state.tool].name+' adquirida!')}};
el('menu').onclick=()=>{el('options').hidden=false;releaseAll()};el('close').onclick=()=>el('options').hidden=true;
el('reset').onclick=()=>{el('options').hidden=true;el('confirm').hidden=false};
el('resetNo').onclick=()=>el('confirm').hidden=true;
el('resetYes').onclick=()=>{state=createState();refreshTerrain();refreshHud();save();el('confirm').hidden=true;notify('Nova escavação iniciada')};
let cameraMode=false;
el('orbit').onclick=()=>{cameraMode=!cameraMode;el('orbit').classList.toggle('active',cameraMode);el('orbit').setAttribute('aria-pressed',String(cameraMode));releaseAll();notify(cameraMode?'Arraste para girar a câmera':'Segure na terra para escavar')};
const zoom=f=>{distance=T.MathUtils.clamp(distance*f,15,64);updateCamera()};el('zoomIn').onclick=()=>zoom(.8);el('zoomOut').onclick=()=>zoom(1.25);
el('home').onclick=()=>{yaw=.69;pitch=.77;distance=43;target.set(0,-.6,0);updateCamera()};
const mouse=new T.Vector2(),hitPoint=new T.Vector3();let pointerValid=false;let pointerX=0,pointerY=0,held=false;
const pointers=new Map();
let prevPinch=0,prevAngle=0,prevCenter=null;
function sampleHeight(x,z){const i=T.MathUtils.clamp(Math.round(x/STEP+N/2),0,N),j=T.MathUtils.clamp(Math.round(z/STEP+N/2),0,N);return state.height[index(i,j)]}
const brushGeom=new T.BufferGeometry();const brushArray=new Float32Array(49*3);brushGeom.setAttribute('position',new T.BufferAttribute(brushArray,3));const brush=new T.Line(brushGeom,new T.LineBasicMaterial({color:0xffd080,transparent:true,opacity:.95,depthTest:false}));brush.frustumCulled=false;brush.renderOrder=4;brush.visible=false;scene.add(brush);
function pointAt(x,y){const bounding=canvas.getBoundingClientRect();mouse.set((x-bounding.left)/bounding.width*2-1,-((y-bounding.top)/bounding.height)*2+1);ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(terrain,false)[0];if(!hit){brush.visible=false;return false}hitPoint.copy(hit.point);const r=TOOLS[state.tool].radius;for(let k=0;k<=48;k++){const a=k*Math.PI*2/48,X=hitPoint.x+Math.cos(a)*r,Z=hitPoint.z+Math.sin(a)*r;brushArray[k*3]=X;brushArray[k*3+1]=sampleHeight(X,Z)+.06;brushArray[k*3+2]=Z}brushGeom.attributes.position.needsUpdate=true;brush.visible=true;return true}
function releaseAll(){held=false;pointerValid=false;pointers.clear();prevPinch=0;prevCenter=null;brush.visible=false}
function setPointer(e){pointerX=e.clientX;pointerY=e.clientY;pointerValid=true}
function orbit(dx,dy){yaw-=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.006,.42,1.45);updateCamera()}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(!el('loading').hidden)return;e.preventDefault();canvas.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,orbit:e.button===2||cameraMode});
 if(pointers.size>1){held=false;brush.visible=false;prevPinch=0;return}
 setPointer(e);held=!(cameraMode||e.button===2);if(held&&pointAt(pointerX,pointerY)){excavate(.12);}
});
canvas.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);if(old){const next={...old,x:e.clientX,y:e.clientY};pointers.set(e.pointerId,next);
 if(pointers.size>=2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y),ang=Math.atan2(a.y-b.y,a.x-b.x),C={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(prevPinch>0&&d>12){zoom(prevPinch/d);yaw+=prevAngle-ang;if(prevCenter){const dx=(C.x-prevCenter.x)*distance*.0018,dy=(C.y-prevCenter.y)*distance*.002;target.x=T.MathUtils.clamp(target.x-dx*Math.cos(yaw)-dy*Math.sin(yaw),-12,12);target.z=T.MathUtils.clamp(target.z+dx*Math.sin(yaw)-dy*Math.cos(yaw),-12,12)}updateCamera()}prevPinch=d;prevAngle=ang;prevCenter=C;held=false;brush.visible=false;return}
 if(old.orbit){orbit(next.x-old.x,next.y-old.y);return}
 if(held){const dx=e.clientX-old.x,dy=e.clientY-old.y,steps=Math.min(12,Math.ceil(Math.hypot(dx,dy)/18));for(let i=1;i<=steps;i++){pointerX=old.x+dx*i/steps;pointerY=old.y+dy*i/steps;if(pointAt(pointerX,pointerY))excavate(.024)}}
 }
 if(!cameraMode){setPointer(e);pointAt(pointerX,pointerY)}
});
function ended(e){pointers.delete(e.pointerId);held=false;prevPinch=0;prevCenter=null;if(e.pointerType!=='mouse'){pointerValid=false;brush.visible=false}if(saveDirty)save()}
canvas.addEventListener('pointerup',ended);canvas.addEventListener('pointercancel',ended);canvas.addEventListener('lostpointercapture',ended);canvas.addEventListener('pointerleave',()=>{if(!held){pointerValid=false;brush.visible=false}});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));brush.visible=false},{passive:false});
window.addEventListener('blur',()=>{releaseAll();if(saveDirty)save()});
window.addEventListener('pagehide',()=>{if(saveDirty)save()});
// Reusable grains: no new objects allocated per particle.
const dustCount=105,dp=new Float32Array(dustCount*3),dc=new Float32Array(dustCount*3),life=new Float32Array(dustCount),vel=new Float32Array(dustCount*3);let dustCursor=0;
for(let i=0;i<dustCount;i++){dp[i*3+1]=-100;dc.set([.75,.54,.33],i*3)}
const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));dg.setAttribute('color',new T.BufferAttribute(dc,3));const dust=new T.Points(dg,new T.PointsMaterial({size:.10,vertexColors:true,transparent:true,opacity:.88}));dust.frustumCulled=false;scene.add(dust);
function spray(p){for(let j=0;j<5;j++){const i=(dustCursor++)%dustCount,k=i*3;dp[k]=p.x+(Math.random()-.5)*.45;dp[k+1]=p.y+.08;dp[k+2]=p.z+(Math.random()-.5)*.45;vel[k]=(Math.random()-.5)*1.8;vel[k+1]=1.2+Math.random()*2.2;vel[k+2]=(Math.random()-.5)*1.8;life[i]=.3+Math.random()*.45}}
function updateDust(dt){for(let i=0;i<dustCount;i++){if(life[i]<=0)continue;const k=i*3;life[i]-=dt;if(life[i]<=0){dp[k+1]=-100;continue}vel[k+1]-=5.5*dt;dp[k]+=vel[k]*dt;dp[k+1]+=vel[k+1]*dt;dp[k+2]+=vel[k+2]*dt}dg.attributes.position.needsUpdate=true}
function excavate(dt){
 const r=dig(state.height,hitPoint.x,hitPoint.z,TOOLS[state.tool],dt);if(r.volume<=0)return;
 state.volume+=r.volume;state.credits+=r.volume*13;saveDirty=true;refreshTerrain(r.changed);spray(hitPoint);
 worker.position.set(T.MathUtils.clamp(hitPoint.x+1.5,-15,15),0,T.MathUtils.clamp(hitPoint.z+1.6,-15,15));worker.position.y=sampleHeight(worker.position.x,worker.position.z);worker.rotation.y=Math.atan2(hitPoint.x-worker.position.x,hitPoint.z-worker.position.z);
}
let previous=performance.now(),digAccum=0,hudAccum=0;
function frame(now){const dt=Math.min(.12,(now-previous)/1000);previous=now;digAccum+=dt;hudAccum+=dt;
 if(held&&pointerValid&&pointers.size===1&&digAccum>=.075){if(pointAt(pointerX,pointerY))excavate(digAccum);digAccum=0}else if(!held)digAccum=0;
 if(hudAccum>=.2){refreshHud();hudAccum=0}if(saveDirty&&now-lastSave>2000){save();lastSave=now}
 if(lastToast&&now-lastToast>2600){el('toast').classList.remove('visible');lastToast=0}
 updateClue();updateDust(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}
resize();refreshHud();el('loading').hidden=true;requestAnimationFrame(frame);
