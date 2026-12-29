import * as T from '../vendor/three.module.min.js';
import {SIZE,N,STEP,MIN,TOOLS,CREDIT_RATE,MILESTONES,initialTerrain,index,world,dig,revelation,heightAt,revealedMilestones,createState,decode,encode,upgrade,storageKey} from './terrain.js';
import {makeTitan,makeWorker} from './titan.js';
import {viewTool,setViewTool,animateViewTool} from './viewmodel.js';
import {DigSound} from './sound.js';
const el=id=>document.getElementById(id);let state;
try{state=decode(localStorage.getItem(storageKey))}catch{state=createState()}
const initial=initialTerrain(),view=el('viewport'),scene=new T.Scene();
scene.background=new T.Color(0xa4bac0);scene.fog=new T.Fog(0xa4bac0,62,155);
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;view.append(renderer.domElement)}
catch(e){el('loadText').textContent='Não foi possível iniciar o WebGL neste navegador. Tente Chrome ou outro dispositivo.';throw e}
const canvas=renderer.domElement,camera=new T.PerspectiveCamera(70,1,.08,230),toolCamera=new T.PerspectiveCamera(63,1,.03,5),toolScene=new T.Scene();
toolScene.add(new T.HemisphereLight(0xe4f5f4,0x90735a,2.4));const tl=new T.DirectionalLight(0xffdfbb,2);tl.position.set(-3,4,1);toolScene.add(tl,viewTool);
let overview=false,oyaw=.7,opitch=.86,odist=88,walkPhase=0,deepest=0,sy=heightAt(state.height,state.player.x,state.player.z),velY=0;
const look=new T.Vector3(),eye=new T.Vector3(),otarget=new T.Vector3(0,-12,0);
function updateCamera(){
 if(overview){otarget.y=-Math.min(22,deepest*.50);const h=odist*Math.cos(opitch);camera.position.set(otarget.x+h*Math.sin(oyaw),otarget.y+odist*Math.sin(opitch),otarget.z+h*Math.cos(oyaw));camera.lookAt(otarget)}
 else{const p=state.player;eye.set(p.x,sy+1.69+Math.sin(walkPhase*2)*.023,p.z);look.set(Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch));camera.position.copy(eye);camera.lookAt(eye.clone().add(look))}
 camera.updateMatrixWorld();
}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=toolCamera.aspect=w/Math.max(h,1);camera.fov=overview?48:(camera.aspect<1?77:65);camera.updateProjectionMatrix();toolCamera.updateProjectionMatrix();updateCamera()}
window.addEventListener('resize',resize);
scene.add(new T.HemisphereLight(0xd1e8e4,0x715347,2.35));
const sun=new T.DirectionalLight(0xffd2a1,2.0);sun.position.set(-32,42,24);sun.target.position.set(0,-14,0);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:155});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00055;sun.shadow.normalBias=.11;scene.add(sun,sun.target);
const ground=new T.Mesh(new T.PlaneGeometry(190,190),new T.MeshStandardMaterial({color:0x786149,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=MIN-.3;ground.receiveShadow=true;scene.add(ground);
const outsideMat=new T.MeshStandardMaterial({color:0xa4916d,roughness:1});
for(const [x,z,w,d] of [[0,66,200,68],[0,-66,200,68],[66,0,68,64],[-66,0,68,64]]){const tile=new T.Mesh(new T.PlaneGeometry(w,d),outsideMat);tile.rotation.x=-Math.PI/2;tile.position.set(x,.65,z);tile.receiveShadow=true;scene.add(tile)}
const terrainGeom=new T.PlaneGeometry(SIZE,SIZE,N,N);terrainGeom.rotateX(-Math.PI/2);const positions=terrainGeom.attributes.position,colors=new Float32Array(positions.count*3);
terrainGeom.setAttribute('color',new T.BufferAttribute(colors,3));const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=128;
const tc=textureCanvas.getContext('2d');tc.fillStyle='#dfd8cb';tc.fillRect(0,0,128,128);let rnd=2813;const random=()=>{rnd=(rnd*1664525+1013904223)>>>0;return rnd/4294967296};
for(let i=0;i<2800;i++){const g=168+Math.floor(random()*84);tc.fillStyle='rgba('+g+','+g+','+g+','+(random()*.28)+')';tc.fillRect(random()*128,random()*128,1+random()*2,1+random()*2)}
const soilTexture=new T.CanvasTexture(textureCanvas);soilTexture.colorSpace=T.SRGBColorSpace;soilTexture.wrapS=soilTexture.wrapT=T.RepeatWrapping;soilTexture.repeat.set(36,36);
const terrain=new T.Mesh(terrainGeom,new T.MeshStandardMaterial({map:soilTexture,vertexColors:true,roughness:.96,side:T.DoubleSide}));terrain.receiveShadow=true;scene.add(terrain);
const strata=[new T.Color(0xa38c68),new T.Color(0x84664e),new T.Color(0xa17b58),new T.Color(0x66534b),new T.Color(0x897467)],c=new T.Color();
function refreshVertex(k){const v=state.height[k],dep=Math.max(0,initial[k]-v);positions.setY(k,v);const layer=Math.min(3,Math.floor(dep/9)),blend=Math.min(1,dep/9-layer);c.copy(strata[layer]).lerp(strata[layer+1],blend);const rand=Math.sin(k*12.9898+Math.floor(k/(N+1))*78.233)*43758.5453;c.multiplyScalar(.91+.14*(rand-Math.floor(rand)));colors[k*3]=c.r;colors[k*3+1]=c.g;colors[k*3+2]=c.b}
function refreshTerrain(indices){if(indices)for(const k of indices)refreshVertex(k);else for(let k=0;k<positions.count;k++)refreshVertex(k);positions.needsUpdate=true;terrainGeom.attributes.color.needsUpdate=true;terrainGeom.computeVertexNormals();terrainGeom.computeBoundingSphere()}
refreshTerrain();
const titan=makeTitan();scene.add(titan);titan.updateMatrixWorld(true);
const worker=makeWorker();worker.visible=false;scene.add(worker);
const boxes=[];titan.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();boxes.push(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});
const postMat=new T.MeshStandardMaterial({color:0xc89951,roughness:.8}),postGeo=new T.BoxGeometry(.14,1.6,.14),posts=new T.InstancedMesh(postGeo,postMat,48);let pi=0;const obj=new T.Object3D();
for(let i=0;i<12;i++)for(const [x,z] of [[-32.4,-30+i*5.45],[32.4,-30+i*5.45],[-30+i*5.45,-32.4],[-30+i*5.45,32.4]]){obj.position.set(x,1.45,z);obj.updateMatrix();posts.setMatrixAt(pi++,obj.matrix)}scene.add(posts);
const skyMat=new T.MeshStandardMaterial({color:0x7d969b,roughness:1});
for(let i=0;i<32;i++){const angle=i*.72,h=4+(i*7%18),r=68+(i%5)*5,m=new T.Mesh(new T.BoxGeometry(5+i%4,h,6+i%3),skyMat);m.position.set(Math.cos(angle)*r,.65+h/2,Math.sin(angle)*r);m.rotation.y=i*.2;scene.add(m)}
const propMetal=new T.MeshStandardMaterial({color:0x657778,roughness:.8,metalness:.3}),propWood=new T.MeshStandardMaterial({color:0x9d7853,roughness:1}),propOrange=new T.MeshStandardMaterial({color:0xc18c4e,roughness:.8});
function prop(x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o)}
prop(20,1.16,-7,4,.9,2,propMetal);prop(20,1.67,-7,3.9,.14,1.9,propOrange);prop(20,.82,-7,4.2,.22,2.1,propWood);for(let i=0;i<4;i++)prop(19+i*.74,1.2,-10,.63,.9,.63,propOrange);
// Mark the discovery on the ground: simple survey stake, not part of the robot.
const marker=new T.Group();marker.position.set(8.9,1.0,-.45);const markerStem=new T.Mesh(new T.BoxGeometry(.09,1.5,.09),propOrange);markerStem.position.y=.65;marker.add(markerStem);const flag=new T.Mesh(new T.BoxGeometry(.5,.29,.05),propOrange);flag.position.set(.2,1.23,0);marker.add(flag);scene.add(marker);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),targets=[];
for(let j=0;j<=N;j+=2)for(let i=0;i<=N;i+=2){
 const x=world(i),z=world(j),k=index(i,j);if(Math.abs(x)>11||Math.abs(z)>5)continue;
 ray.set(new T.Vector3(x,5,z),down);const hits=ray.intersectObject(titan,true);if(hits.length){const lowest=hits[hits.length-1].point.y;targets.push({k,initial:initial[k],roof:Math.max(MIN+.18,lowest-.7)})}
}
const sound=new DigSound();try{sound.enabled=localStorage.getItem('titan.sound')!=='off'}catch{}
function setMute(){el('mute').textContent='Som: '+(sound.enabled?'ligado':'desligado')}
setMute();el('mute').onclick=()=>{sound.enabled=!sound.enabled;try{localStorage.setItem('titan.sound',sound.enabled?'on':'off')}catch{};if(sound.enabled)sound.unlock();setMute()};
let dirty=false,lastSave=performance.now(),lastToast=0,shownPercent=0;
function notify(msg){el('toast').textContent=msg;el('toast').classList.add('visible');lastToast=performance.now()}
function save(){try{localStorage.setItem(storageKey,encode(state));dirty=false}catch{}}
function refreshHud(){
 const rawPct=revelation(state.height,targets)*100,pct=Math.floor(rawPct);shownPercent=pct;el('percent').textContent=(rawPct<10&&rawPct>0?rawPct.toFixed(1).replace('.',','):pct)+'%';el('fill').style.width=pct+'%';el('coins').textContent=Math.floor(state.credits).toLocaleString('pt-BR');const t=TOOLS[state.tool],next=TOOLS[state.tool+1];el('toolName').textContent=t.name;el('toolIcon').textContent=t.icon;el('toolRate').textContent=t.description;el('upgradeName').textContent=next?.name||'Ferramenta máxima';el('upgradeCost').textContent=next?next.cost.toLocaleString('pt-BR')+' ¢':'✓';el('upgrade').disabled=!next||state.credits<next.cost;el('depthValue').textContent=deepest.toFixed(1).replace('.',',')+' m';
 const found=revealedMilestones(state.height);for(const i of found){if(!state.unlocked.includes(i)){state.unlocked.push(i);dirty=true;notify('Descoberta: '+MILESTONES[i].name+'!')}}
 const nextPart=MILESTONES.find((m,i)=>!state.unlocked.includes(i));el('objectiveTitle').textContent=nextPart?'Descubra: '+nextPart.name:'O gigante está à vista';
 el('hint').textContent=state.tool===0?'Mire a terra perto do metal e segure ESCAVAR. Caminhe com o analógico.':nextPart?'Desça pela escavação para revelar a próxima camada.':'Observe toda a mina pela Visão.';
 if(pct>=98&&!state.celebrated){state.celebrated=true;notify('O titã foi desenterrado!');dirty=true}
}
el('upgrade').onclick=()=>{if(upgrade(state)){setViewTool(state.tool);dirty=true;refreshHud();save();notify(TOOLS[state.tool].name+' adquirida!')}};
el('menu').onclick=()=>{el('options').hidden=false;stopInputs()};el('close').onclick=()=>el('options').hidden=true;
el('reset').onclick=()=>{el('options').hidden=true;el('confirm').hidden=false};el('resetNo').onclick=()=>el('confirm').hidden=true;
el('resetYes').onclick=()=>{state=createState();sy=heightAt(state.height,state.player.x,state.player.z);velY=0;deepest=0;refreshTerrain();setViewTool(0);refreshHud();save();el('confirm').hidden=true;notify('Nova escavação');updateCamera()};
function setOverview(value){overview=value;stopInputs();el('game').classList.toggle('overview',value);el('orbit').classList.toggle('active',value);el('orbit').setAttribute('aria-pressed',String(value));document.querySelector('.zoom').hidden=!value;worker.visible=value;resize();notify(value?'Visão geral da mina':'Primeira pessoa')}
el('orbit').onclick=()=>setOverview(!overview);
function zoom(f){odist=T.MathUtils.clamp(odist*f,25,130);updateCamera()}
el('zoomIn').onclick=()=>zoom(.8);el('zoomOut').onclick=()=>zoom(1.25);
el('home').onclick=()=>{if(overview){oyaw=.7;opitch=.86;odist=88;updateCamera();return}state.player={x:30.5,z:6,yaw:-1.3,pitch:-.40};sy=heightAt(state.height,30.5,6);velY=0;dirty=true;save();notify('Retornou à borda');updateCamera()};
const keys=new Set();let moveX=0,moveZ=0,joystickId=null,digHeld=false,lookId=null,lastX=0,lastY=0,hasSoil=false,phase=0,strokeHit=false,walkSpeed=0;
function stopInputs(){moveX=moveZ=0;keys.clear();joystickId=null;lookId=null;digHeld=false;phase=0;strokeHit=false;el('stick').style.transform='translate(-50%,-50%)';el('digButton').classList.remove('active')}
const stick=el('stick'),joy=el('joystick');
function joyMove(e){const r=joy.getBoundingClientRect();let x=(e.clientX-r.x-r.width/2)/(r.width*.36),z=(e.clientY-r.y-r.height/2)/(r.height*.36),len=Math.hypot(x,z);if(len>1){x/=len;z/=len}moveX=x;moveZ=-z;stick.style.transform='translate(calc(-50% + '+x*r.width*.32+'px), calc(-50% + '+z*r.height*.32+'px))'}
joy.addEventListener('pointerdown',e=>{e.preventDefault();joystickId=e.pointerId;joy.setPointerCapture?.(e.pointerId);joyMove(e);sound.unlock()});
joy.addEventListener('pointermove',e=>{if(joystickId===e.pointerId)joyMove(e)});for(const type of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(type,e=>{if(joystickId===e.pointerId){joystickId=null;moveX=moveZ=0;stick.style.transform='translate(-50%,-50%)'}});
const db=el('digButton');function startDig(){if(overview||!el('options').hidden||!el('confirm').hidden)return;digHeld=true;strokeHit=false;phase=0;hasSoil=false;db.classList.add('active');sound.unlock()}
function endDig(){digHeld=false;db.classList.remove('active');if(dirty)save()}
db.addEventListener('pointerdown',e=>{e.preventDefault();db.setPointerCapture?.(e.pointerId);startDig()});for(const type of ['pointerup','pointercancel','lostpointercapture'])db.addEventListener(type,endDig);
canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{e.preventDefault();if(lookId!==null)return;lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId);sound.unlock()});
canvas.addEventListener('pointermove',e=>{if(lookId!==e.pointerId)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 if(overview){oyaw-=dx*.008;opitch=T.MathUtils.clamp(opitch+dy*.006,.32,1.43)}else{state.player.yaw+=dx*.005;state.player.pitch=T.MathUtils.clamp(state.player.pitch-dy*.005,-1.47,1.27);dirty=true}updateCamera()
});for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(lookId===e.pointerId)lookId=null});
canvas.addEventListener('wheel',e=>{if(overview){e.preventDefault();zoom(Math.exp(e.deltaY*.001))}},{passive:false});
window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!digHeld)startDig()}});window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')endDig()});
window.addEventListener('blur',()=>{stopInputs();if(dirty)save()});window.addEventListener('pagehide',()=>{if(dirty)save()});
function blocked(x,z,y){return boxes.some(b=>x>b.min.x-.23&&x<b.max.x+.23&&z>b.min.z-.23&&z<b.max.z+.23&&y+1.45>b.min.y&&y+.2<b.max.y)}
function move(dt){
 if(overview)return;const p=state.player;let x=moveX+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),z=moveZ+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);const len=Math.hypot(x,z);if(len>1){x/=len;z/=len}
 const sp=3.0,dx=(Math.cos(p.yaw)*x+Math.sin(p.yaw)*z)*sp*dt,dz=(Math.sin(p.yaw)*x-Math.cos(p.yaw)*z)*sp*dt;
 let moved=false;
 function tryPosition(nx,nz){nx=T.MathUtils.clamp(nx,-32.5,32.5);nz=T.MathUtils.clamp(nz,-32.5,32.5);const y=heightAt(state.height,nx,nz);if(y>sy+Math.max(.35,dt*3)||blocked(nx,nz,Math.max(y,sy)))return false;p.x=nx;p.z=nz;return true}
 if(Math.abs(dx)+Math.abs(dz)>0.0001){moved=tryPosition(p.x+dx,p.z+dz)||tryPosition(p.x+dx,p.z)||tryPosition(p.x,p.z+dz);dirty=true}
 const floor=heightAt(state.height,p.x,p.z);if(sy>floor+.04){velY=Math.max(-10,velY-9.8*dt);sy=Math.max(floor,sy+velY*dt)}else{sy=floor;velY=0}
 if(moved)walkPhase+=dt*10;else walkPhase*=.91;updateCamera();
}
// Static target with exact surface geometry: a tool cannot dig at a distant clicked point.
const hitPoint=new T.Vector3();let aimValid=false,metalContact=false,aimTimer=0;
const aimRay=new T.Raycaster();const center=new T.Vector2(0,0);
function findAim(){if(overview){aimValid=false;return false}aimRay.setFromCamera(center,camera);const hit=aimRay.intersectObject(terrain,false)[0];const reach=TOOLS[state.tool].reach;
 if(!hit||hit.distance>reach||Math.abs(hit.point.x)>31.9||Math.abs(hit.point.z)>31.9){aimValid=false;el('reticle').classList.add('bad');return false}
 hitPoint.copy(hit.point);const m=aimRay.intersectObject(titan,true)[0];metalContact=!!m&&m.distance<=hit.distance+.25;
 // Dig around exposed metal (never remove its mesh).
 if(metalContact){const near=m.point;hitPoint.x=near.x;hitPoint.z=near.z;hitPoint.y=heightAt(state.height,near.x,near.z)}
 aimValid=true;el('reticle').classList.remove('bad');return true;
}
const dustCount=120,dp=new Float32Array(dustCount*3),dc=new Float32Array(dustCount*3),life=new Float32Array(dustCount),vel=new Float32Array(dustCount*3);let dustCursor=0;
for(let i=0;i<dustCount;i++){dp[i*3+1]=-100;dc.set([.66,.47,.28],i*3)}
const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));dg.setAttribute('color',new T.BufferAttribute(dc,3));const dust=new T.Points(dg,new T.PointsMaterial({size:.10,vertexColors:true,transparent:true,opacity:.89}));dust.frustumCulled=false;scene.add(dust);
function spray(p){for(let j=0;j<12;j++){const i=(dustCursor++)%dustCount,k=i*3;dp[k]=p.x+(Math.random()-.5)*.58;dp[k+1]=p.y+.08;dp[k+2]=p.z+(Math.random()-.5)*.58;vel[k]=(Math.random()-.5)*2.0;vel[k+1]=1.5+Math.random()*2.3;vel[k+2]=(Math.random()-.5)*2;life[i]=.4+Math.random()*.55}}
function updateDust(dt){for(let i=0;i<dustCount;i++){if(life[i]<=0)continue;const k=i*3;life[i]-=dt;if(life[i]<=0){dp[k+1]=-100;continue}vel[k+1]-=6*dt;dp[k]+=vel[k]*dt;dp[k+1]+=vel[k+1]*dt;dp[k+2]+=vel[k+2]*dt}dg.attributes.position.needsUpdate=true}
function excavate(){if(!findAim())return false;const t=TOOLS[state.tool],r=dig(state.height,hitPoint.x,hitPoint.z,t,Math.min(.45,t.stroke*.59));
 if(r.volume<=1e-6){if(metalContact)sound.play(0,true);return false}state.volume+=r.volume;state.credits+=r.volume*CREDIT_RATE;dirty=true;for(const k of r.changed)deepest=Math.max(deepest,initial[k]-state.height[k]);refreshTerrain(r.changed);spray(hitPoint);sound.play(state.tool,metalContact);return true}
const clueV=new T.Vector3(7.4,.92,.42),projection=new T.Vector3();
function updateClue(){projection.copy(clueV).project(camera);const clue=el('clue');if(overview||state.unlocked.length>0||projection.z>1||Math.abs(projection.x)>.85||Math.abs(projection.y)>.76){clue.style.display='none';return}clue.style.display='block';clue.style.left=((projection.x+1)/2*view.clientWidth)+'px';clue.style.top=((1-projection.y)/2*view.clientHeight)+'px'}
for(let k=0;k<initial.length;k++)deepest=Math.max(deepest,initial[k]-state.height[k]);
setViewTool(state.tool);resize();refreshHud();el('loading').hidden=true;
let previous=performance.now(),hudAccum=0;
function frame(now){const dt=Math.min(.14,(now-previous)/1000);previous=now;hudAccum+=dt;aimTimer+=dt;
 move(dt);if(aimTimer>.13){findAim();aimTimer=0}
 if(digHeld&&!overview){phase+=dt/TOOLS[state.tool].stroke;if(phase>=1){phase%=1;strokeHit=false;hasSoil=false}if(phase>=.43&&!strokeHit){strokeHit=true;hasSoil=excavate()}}
 else{phase=0;strokeHit=false;hasSoil=false}
 if(hudAccum>=.23){refreshHud();hudAccum=0}if(dirty&&now-lastSave>2500){save();lastSave=now}
 if(lastToast&&now-lastToast>2700){el('toast').classList.remove('visible');lastToast=0}
 updateClue();updateDust(dt);worker.position.set(state.player.x,heightAt(state.height,state.player.x,state.player.z),state.player.z);worker.rotation.y=-state.player.yaw;
 renderer.autoClear=true;renderer.render(scene,camera);if(!overview){animateViewTool(phase,digHeld,walkPhase,hasSoil);renderer.autoClear=false;renderer.clearDepth();renderer.render(toolScene,toolCamera)}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
