import { batchParts } from './detail.js';
// Ferramentas e a animação contínua de cada escavada.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { createExcavator } from './excavator.js';

export const TOOLS = {
  hand: { name: 'Mão', radius: .6, depth: .3, time: .85, reach: 4, hold: false },
  shovel: { name: 'Pá', radius: 1.05, depth: .5, time: 1.05, reach: 4.5, hold: true },
  vacuum: { name: 'Aspirador', radius: 1.2, rate: 1.1, reach: 6, hold: true },
  blower: { name: 'Soprador', reach: 7, hold: true },
  excavator: { name: 'Escavadeira', reach: 8, hold: true },
};

// Níveis de melhoria: a mesma ferramenta cresce, leva mais areia e muda de cor.
export const UPGRADES = {
  hand: [
    { radius: .6, depth: 0.3, credits: 10, time: .85, size: 1.15, color: '#7a4a2a' },
    { radius: .7, depth: 0.33, credits: 10.5, time: .85, size: 1.3, color: '#3f5b66' },
  ],
  shovel: [
    { radius: 1.0, depth: 0.3, credits: 11, time: 1.05, size: 1, color: '#aeb9bd' },
    { radius: 1.15, depth: 0.28, credits: 11.5, time: 1.1, size: 1.1, color: '#c08a5a' },
    { radius: 1.3, depth: 0.266, credits: 12, time: 1.15, size: 1.2, color: '#d5dde2' },
    { radius: 1.43, depth: 0.26, credits: 12.5, time: 1.22, size: 1.3, color: '#e2b84a' },
    { radius: 1.57, depth: 0.25, credits: 13, time: 1.3, size: 1.42, color: '#6fc3cf' },
  ],
  vacuum: [
    { radius: 1.1, rate: 0.48, credits: 13.5, size: .8, color: '#c4622d' },
    { radius: 1.35, rate: 0.38, credits: 14, size: .95, color: '#d5dde2' },
    { radius: 1.65, rate: 0.3, credits: 14.5, size: 1.12, color: '#e2b84a' },
    { radius: 1.85, rate: 0.28, credits: 15, size: 1.28, color: '#6fc3cf' },
  ],
  blower: [
    { radius: 1.4, rate: 0.57, credits: 15.5, size: 1, color: '#d9622b' },
    { radius: 1.65, rate: 0.48, credits: 16, size: 1.15, color: '#e2b84a' },
    { radius: 1.9, rate: 0.42, credits: 16.5, size: 1.3, color: '#6fc3cf' },
  ],
  excavator: [
    { radius: 1.9, depth: 1.24, credits: 17, size: 1, color: '#e0a52b' },
    { radius: 2.15, depth: 1.16, credits: 17.5, size: 1.2, color: '#d9622b' },
    { radius: 2.4, depth: 1.11, credits: 18, size: 1.4, color: '#c9352f' },
    { radius: 2.65, depth: 1.07, credits: 18.5, size: 1.6, color: '#3d7187' },
  ],
};

const std = (color, roughness = .7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
function part(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m;
}
// A origem de cada ferramenta é a ponta que entra na areia; o resto se estende para +Z.
function glove() {
  const g = new THREE.Group(), leather = std('#7a4a2a'), cuff = std('#35545f'), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 8);
  const pad=std('#25383f',.72), trim=std('#f8bb61',.56,.26), bone=std('#e3d2b0',.55,.23);
  const panel=(m,w,h,d,x,y,z,rx=0)=>part(g,new RoundedBoxGeometry(w,h,d,1,.009),m,x,y,z,rx);
  const fingers=[];
  for (let i=0;i<4;i++) {
    const base=new THREE.Group(), tip=new THREE.Group();
    base.position.set(-.069+i*.046,.006,.18);
    tip.position.z=-.081;
    g.add(base); base.add(tip);
    part(base,cap(.024,.05),leather,0,0,-.041,Math.PI/2);
    part(tip,cap(.022,.042-[.008,0,.007,.022][i]),leather,0,0,-.031,Math.PI/2);
    part(base,new RoundedBoxGeometry(.037,.018,.054,1,.007),pad,0,.021,-.04);
    part(base,new RoundedBoxGeometry(.034,.014,.025,1,.006),bone,0,.026,-.011);
    part(tip,new RoundedBoxGeometry(.035,.015,.036,1,.006),pad,0,.019,-.028);
    fingers.push({base,tip});
  }
  const thumb=new THREE.Group();g.add(thumb);thumb.position.set(-.079,0,.255);
  part(thumb,cap(.031,.083),leather,0,0,-.055,Math.PI/2);
  g.userData.curl = amount => {
    fingers.forEach(({base,tip},i)=>{
      base.rotation.x=-.105-amount*(.53+.066*i);
      base.rotation.y=(1-amount)*(.11-.067*i);
      tip.rotation.x=-.18-amount*(.84+.046*i);
    });
    thumb.rotation.set(-.24-amount*.41,.55-amount*.92,0,'YXZ');
  };
  g.userData.curl(0);
  part(g, new THREE.SphereGeometry(.1, 16, 12), leather, 0, .012, .23).scale.set(1.05, .5, 1.05);
  part(g, cap(.07, .12), cuff, 0, .02, .36, Math.PI / 2);
  panel(pad,.16,.029,.126,0,.056,.234);
  panel(leather,.137,.022,.095,0,.073,.234);
  for(const x of [-.042,0,.042]) panel(trim,.023,.009,.047,x,.084,.23).rotation.y=-.28;
  for(const [z,r,len,mat] of [[.345,.084,.105,cuff],[.3,.086,.016,trim],[.385,.089,.028,pad],[.422,.088,.058,cuff]])
    part(g,new THREE.CylinderGeometry(r,r,len,16),mat,0,.02,z,Math.PI/2);
  panel(pad,.123,.034,.067,0,.102,.345);
  panel(bone,.102,.012,.049,0,.122,.345);
  panel(pad,.085,.009,.036,0,.13,.345);
  const led=new THREE.MeshBasicMaterial({color:'#81fdeb'});
  for(let i=0;i<4;i++)panel(led,.012,.006,.019,-.029+.019*i,.136,.345);
  batchParts(g);
  g.userData.tint = leather;
  return g;
}
function shovel() {
  const g = new THREE.Group(), steel = std('#aeb9bd', .35, .8), wood = std('#8a5a2e', .8);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(.15, .04, .16, .17); shape.lineTo(.14, .34); shape.lineTo(-.14, .34); shape.lineTo(-.16, .17); shape.quadraticCurveTo(-.15, .04, 0, 0);
  const blade = new THREE.ExtrudeGeometry(shape, { depth: .015, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 1 }).rotateX(Math.PI / 2);
  part(g, blade, steel, 0, 0, 0);
  g.userData.tint = steel;
  for(const x of [-.088,.088]) part(g,new THREE.CapsuleGeometry(.012,.17,3,8),steel,x,.006,.211,Math.PI/2);
  for(const z of [.33,.39,.46]) part(g,new THREE.TorusGeometry(.041,.007,6,18),std('#324650'),0,.03,z);
  for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(.022, .05, .27), steel, s * .148, .018, .2);
  const scoop=new THREE.Group();scoop.add(...g.children);g.add(scoop);g.userData.blade=scoop;
  part(g, new THREE.CylinderGeometry(.033, .045, .18, 12), steel, 0, .03, .4, Math.PI / 2 - .12);
  part(g, new THREE.CylinderGeometry(.026, .026, .8, 12), wood, 0, .1, .86, Math.PI / 2 - .13);
  // A mão de apoio envolve o eixo. A dominante fecha sobre a travessa em D.
  const rubber=std('#25343a'), leather=std('#89512f'), sleeve=std('#36545f'), trim=std('#f5b457');
  const rod=(parent,a,b,r,mat)=>{
    const u=new THREE.Vector3(...a), v=new THREE.Vector3(...b), mid=u.clone().lerp(v,.5);
    const mesh=part(parent,new THREE.CapsuleGeometry(r,u.distanceTo(v),3,10),mat,...mid.toArray());
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.sub(u).normalize());
  };
  for(const side of [-1,1]) rod(g,[0,.145,1.21],[side*.114,.17,1.38],.019,steel);
  rod(g,[-.115,.17,1.38],[.115,.17,1.38],.026,rubber);
  function grip(rear) {
    const palm=new THREE.Group();g.add(palm);
    if(rear){palm.position.set(0,.17,1.38);palm.rotation.y=Math.PI/2;}
    else {palm.position.set(0,.085,.745);palm.rotation.x=-.13;palm.rotation.z=1.15;}
    const block=(mat,w,h,d,x,y,z)=>part(palm,new RoundedBoxGeometry(w,h,d,2,.018),mat,x,y,z);
    block(leather,.143,.067,.164,-.022,.056,0);
    block(rubber,.102,.025,.146,-.028,.087,0);
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.039;
      rod(palm,[.025,.052,z],[.05,.004,z],.021,leather);
      rod(palm,[.05,.004,z],[.027,-.04,z],.021,leather);
      rod(palm,[.027,-.04,z],[-.012,-.045,z],.019,leather);
      block(trim,.039,.015,.024,.003,.101,z);
    }
    const side=rear?1:-1;
    rod(palm,[-.073,.035,side*.05],[-.047,-.024,side*.083],.027,leather);
    rod(palm,[-.047,-.024,side*.083],[.007,-.037,side*.069],.024,leather);
    const wrist=new THREE.Group();palm.add(wrist);
    wrist.position.set(-.115,.031,.022);
    wrist.rotation.z=.26;
    for(const [x,r,w,mat] of [[0,.082,.11,sleeve],[.034,.084,.016,trim],[-.041,.086,.022,rubber]])
      part(wrist,new THREE.CylinderGeometry(r,r,w,16),mat,x,0,0,0,0,Math.PI/2);
    part(wrist,new RoundedBoxGeometry(.061,.026,.101,1,.009),rubber,0,.079,0);
    for(let i=0;i<3;i++)part(wrist,new THREE.BoxGeometry(.031,.01,.012),boneLED,0,.095,(i-1)*.023);
    batchParts(wrist);batchParts(palm);
    return wrist;
  }
  const boneLED=new THREE.MeshBasicMaterial({color:'#80e5e2'});
  g.userData.left=grip(false);
  g.userData.hand=grip(true);
  return g;
}

function nozzle() {
  const g = new THREE.Group(), body = std('#3f6478', .45, .6), rim = std('#c4622d', .5, .5), dark = std('#22272b', .6, .5);
  part(g, new THREE.CylinderGeometry(.11, .19, .22, 20, 1, true), dark, 0, .11, 0).material.side = THREE.DoubleSide;
  part(g, new THREE.TorusGeometry(.19, .024, 8, 28), rim, 0, .01, 0, Math.PI / 2);
  part(g, new THREE.CylinderGeometry(.085, .11, .25, 16), body, 0, .34, 0);
  part(g, new THREE.TorusGeometry(.09, .018, 8, 20), rim, 0, .46, 0, Math.PI / 2);
  for(let i=0;i<5;i++)part(g,new THREE.TorusGeometry(.107-i*.004,.009,6,22),i===2?rim:dark,0,.25+i*.04,0,Math.PI/2);
  g.userData.tint = rim;
  return g;
}

// Soprador: tubo com motor; o bico (origem) aponta para -Z e a mão segura o punho.
function blower() {
  const g = new THREE.Group(), body = std('#d9622b', .5, .3), dark = std('#22272b', .6, .5), steel = std('#aeb9bd', .35, .8);
  const tube = (a, b, len, mat, z) => part(g, new THREE.CylinderGeometry(a, b, len, 18), mat, 0, 0, z, Math.PI / 2);
  part(g, new THREE.TorusGeometry(.075, .014, 8, 24), steel, 0, 0, 0);
  tube(.085, .065, .14, dark, .07); tube(.065, .075, .5, steel, .38); tube(.085, .085, .08, dark, .66);
  part(g, new THREE.CylinderGeometry(.18, .18, .16, 24), body, 0, .02, .86, 0, 0, Math.PI / 2);
  part(g, new THREE.CylinderGeometry(.1, .1, .19, 20), dark, 0, .02, .86, 0, 0, Math.PI / 2);
  tube(.09, .12, .2, body, .73);
  part(g, new THREE.TorusGeometry(.11, .022, 8, 20, Math.PI), dark, 0, .17, .84, 0, Math.PI / 2);
  for(let i=0;i<6;i++) tube(.078,.078,.018,i===4?body:dark,.2+.071*i);
  const h = glove(); h.position.set(0, .2, .52); h.rotation.set(-.1, -.2, 0); g.add(h);
  g.userData.tint = body; g.userData.hand = h;
  return g;
}

const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));

export function createRig(scene, camera, { terrain, robot, particles, sound, onRemoved, onDone, kick }) {
  const excavator = createExcavator(scene, camera, { terrain, robot, particles, sound, onRemoved, onDone, kick });
  const models = { hand: glove(), shovel: shovel(), vacuum: nozzle(), blower: blower() };
  let level = 1;
  models.hand.scale.setScalar(1.15);
  // Base achatada, crista irregular e pequenas diferenças de tom entre grãos.
  const loadGeo = new THREE.IcosahedronGeometry(1, 5);
  const lp = loadGeo.attributes.position;
  const tones = new Float32Array(lp.count*3);
  for (let i=0;i<lp.count;i++) {
    const x=lp.getX(i), y=lp.getY(i), z=lp.getZ(i);
    const jitter=Math.sin(x*17+z*21+y*13);
    const k=1+.055*jitter;
    lp.setXYZ(i,x*k,y>0 ? y*y*.85+y*.17+.053*jitter : y*.32,z*k);
    tones.fill(.91+.13*jitter,i*3,i*3+3);
  }
  loadGeo.setAttribute('color',new THREE.BufferAttribute(tones,3));
  loadGeo.computeVertexNormals();
  const loadMat = new THREE.MeshStandardMaterial({color:'#dbad72',vertexColors:true,roughness:1});
  const loads = {};
  for (const [id, m] of Object.entries(models)) {
    scene.add(m);
    if (id !== 'vacuum' && id !== 'blower') loads[id] = part(m, loadGeo, loadMat, 0, id === 'hand' ? .045 : .035, id === 'hand' ? .13 : .2);
  }
  let id = 'hand', act = null, idle = 0, feed = 0, carry = 0, puff = 0;
  // Antebraço: liga o pulso da luva ao ombro, para o braço nunca ficar solto no ar.
  const armGeo = new THREE.CylinderGeometry(.089, .122, 1, 14).rotateX(Math.PI / 2);
  const arm = new THREE.Group(); scene.add(arm);
  const sleeve=std('#35545f'), seam=std('#20323c'), trim=std('#c57943');
  part(arm,armGeo,sleeve,0,0,0);
  for(const z of [.27,.31,.35,.39]) {
    const radius=.094-.035*z;
    part(arm,new THREE.CylinderGeometry(radius,radius,.024,14),z===.35?trim:seam,0,0,z,Math.PI/2);
  }
  batchParts(arm);arm.children.forEach(m=>m.castShadow=false);
  const wrist = new THREE.Vector3(), shoulder = new THREE.Vector3();
  const leftArm=arm.clone();scene.add(leftArm);
  function connect(mesh,hand,side) {
    hand.localToWorld(id==='shovel' ? wrist.set(-.036,0,0) : wrist.set(0,.02,.4));
    camera.localToWorld(shoulder.set(side*.54,-.58,.06));
    mesh.position.copy(wrist).lerp(shoulder,.5);
    const radius=id==='shovel'?1:hand.scale.x;
    mesh.scale.set(radius,radius,wrist.distanceTo(shoulder));
    mesh.lookAt(wrist);
  }
  function placeArm() {
    const m=models[id];
    leftArm.visible=id==='shovel';
    arm.visible=id!=='vacuum';
    if(!arm.visible)return;
    if(leftArm.visible) connect(leftArm,m.userData.left,-1);
    connect(arm,id==='hand'?m:m.userData.hand,1);
  }
  let stowed = false;
  const setTool = (next, lv = 1) => {
    id = next; level = lv; act = null; carry = 0;
    const up = UPGRADES[id]?.[lv - 1];
    if (up) {
      Object.assign(TOOLS[id], up);
      if (id === 'excavator') excavator.upgrade(up);
      else { models[id].scale.setScalar(id==='shovel'?1:up.size);
        if(id==='shovel') models.shovel.userData.blade.scale.x=up.size; models[id].userData.tint.color.set(up.color); }
    } sound.vacuum(false); sound.blower(false); feed = 0; excavator.setActive(id === 'excavator'); for (const k in models) models[k].visible = !stowed && k === id; };
  setTool('hand');

  const REST = { hand: [.34, -.226, -.86], shovel: [-.63, -.19, -1.7], vacuum: [.55, -.62, -1.6], blower: [.34, -.34, -1.25] };
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  function restPose(local=false) {
    const p = new THREE.Vector3(...REST[id]);

    p.x *= Math.min(1, .35 + camera.aspect * .65); // tela em pé: ferramenta mais ao centro
    if(!sound.gentle) p.y += Math.sin(idle * 1.8) * .006;
    if(!local) camera.localToWorld(p);
    q.setFromEuler(e.set(id === 'hand' ? .26 : id === 'vacuum' ? .5 : id==='shovel' ? .212 : .1, id==='shovel' ? .94 : .12, 0));
    if(!local) q.premultiply(camera.quaternion);
    return { p, q: q.clone() };
  }

  // Aspirador: age enquanto for "alimentado"; o bocal persegue o ponto mirado.
  const hose = part(scene, new THREE.BufferGeometry(), std('#2a2f34', .7, .3), 0, 0, 0);
  hose.castShadow = false; hose.frustumCulled = false;
  const mouth = new THREE.Vector3(), aim = new THREE.Vector3();
  function placeHose() {
    hose.visible = id === 'vacuum';
    if (!hose.visible) return;
    const m = models.vacuum; m.updateMatrixWorld(true);
    const a = m.localToWorld(new THREE.Vector3(0, .46, 0)), b = m.localToWorld(new THREE.Vector3(0, .9, .1));
    const c = camera.localToWorld(new THREE.Vector3(.7, -.9, -.5)), d = camera.localToWorld(new THREE.Vector3(.5, -.8, .1));
    hose.geometry.dispose();
    hose.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(a, b, c, d), 24, .07, 10);
  }
  function updateVacuum(dt) {
    const m = models.vacuum, T = TOOLS.vacuum, on = feed > 0;
    feed -= dt;
    const goal = on ? aim.clone().add(new THREE.Vector3(Math.sin(idle * 23) * .02, .32, Math.cos(idle * 19) * .02)) : restPose().p;
    const goalQ = on ? new THREE.Quaternion().setFromEuler(new THREE.Euler(.4, camera.rotation.y, 0, 'YXZ')) : restPose().q;
    const k = 1 - Math.exp(-dt * (on ? 10 : 9));
    if (!m.userData.placed) { m.position.copy(goal); m.quaternion.copy(goalQ); m.userData.placed = true; }
    m.position.lerp(goal,k); m.quaternion.slerp(goalQ,k);
    m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, on ? T.size * 1.35 : T.size, k));
    mouth.copy(m.position).y += .05;
    sound.vacuum(on);
    if (on && m.position.distanceTo(goal) < .8) {
      particles.suck(aim, T.radius * .8, mouth, Math.ceil(dt * 700 * T.radius));
      carry += dt;
      if (carry >= .06) { onRemoved(terrain.dig(aim.x, aim.z, T.radius, T.rate * carry)); carry = 0; }
      kick(.12);
    }
    if (!on && act) { act = null; onDone(); }
  }

  // Soprador: a areia sai voando para a frente enquanto o botão é mantido.
  function updateBlower(dt) {
    const m = models.blower, T = TOOLS.blower, on = feed > 0;
    feed -= dt;
    const r = restPose(); m.position.copy(r.p);
    if (on) {
      m.position.x += Math.sin(idle * 61) * .006; m.position.y += Math.sin(idle * 47) * .006;
      m.lookAt(m.position.clone().multiplyScalar(2).sub(aim)); // -Z aponta para a mira
    } else m.quaternion.copy(r.q);
    sound.blower(on); 
    if (on) {
      m.updateMatrixWorld(true); mouth.copy(m.position);
      particles.wind(mouth, aim, T.radius * .7);
      // Tudo se organiza num cone que nasce no bico: chão, grãos e poeira.
      const away = new THREE.Vector3(aim.x - mouth.x, 0, aim.z - mouth.z), length = Math.max(1, away.length());
      away.normalize();
      const side = new THREE.Vector3(-away.z, 0, away.x), width = T.radius * .7;
      terrain.blow(mouth, away, width, length);
      const dir = new THREE.Vector3(), push = new THREE.Vector3();
      for (let n = Math.ceil(dt * 2200 * T.radius); n > 0; n--) {
        const t = .5 + Math.random() * .65, s = (Math.random() - .5) * 2, lift = Math.random();
        const p = mouth.clone().addScaledVector(away, length * t).addScaledVector(side, s * width * t);
        dir.copy(away).multiplyScalar(length).addScaledVector(side, s * width).normalize(); // abre a partir do bico
        particles.blow(p, dir.clone().multiplyScalar(.8 + Math.random() * 3).setY(.3 + lift * lift * 3.2), push.copy(dir).multiplyScalar(11));
      }
      for (let n = Math.ceil(dt * 500); n > 0; n--) {
        const v = aim.clone().sub(mouth), reach = v.length(), speed = 9 + Math.random() * 6;
        v.addScaledVector(side, (Math.random() - .5) * 2 * width).add(new THREE.Vector3(0, (Math.random() - .3) * width * .7, 0)).normalize().multiplyScalar(speed);
        particles.spray(mouth, v, reach / speed * (.5 + Math.random() * .5));
      }
      puff -= dt;
      if (puff <= 0) {
        puff = .08; const s = (Math.random() - .5) * 1.2;
        const p = aim.clone().addScaledVector(side, s * width * .5); p.y = terrain.heightAt(p.x, p.z) + .06;
        particles.cloud(p, away.clone().multiplyScalar(3 + Math.random() * 2).addScaledVector(side, s * 1.4).setY(1 + Math.random()), T.radius * .5);
      }
      carry += dt;
      if (carry >= .05) {
        const c = aim.clone().addScaledVector(away, T.radius * .2);
        onRemoved(terrain.dig(c.x, c.z, T.radius, T.rate * carry)); carry = 0;
      }
      kick(.14);
    }
    if (!on && act) { act = null; onDone(); }
  }

  function start(target) {
    if (id === 'excavator') return excavator.start(target);
    if (id === 'vacuum' || id === 'blower') { aim.copy(target); feed = Math.max(feed, .25); act ||= { vacuum: true }; return true; }
    if (act) return false;
    const yaw = camera.rotation.y;
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    // As poses intermediárias são relativas à câmera. O contato real continua na mira.
    const view=(x,y,z,pitch,turn,roll)=>({
      p:new THREE.Vector3(x,y,z),
      q:new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,turn,roll,'YXZ'))
    });
    const keys=id==='hand' ? [
      [0,restPose(true)],
      // Supinação da mão direita: sobe o polegar, entra pela borda do
      // mindinho, fecha os dedos no retorno e abre para despejar à direita.
      [.15,view(.166,-.096,-.988,-.084,.245,-.59)],
      [.29,view(.038,-.067,-1.136,-.162,.325,-1.43)],
      [.43,view(-.043,-.103,-.994,.099,.443,-2.35)],
      [.55,view(-.065,-.071,-.878,.252,.522,-2.87)],
      [.65,view(.036,-.041,-.812,.302,.47,-3.01)],
      [.76,view(.347,.006,-.875,.183,.295,-1.92)],
      [.87,view(.497,-.064,-.944,.104,.115,-.65)],
      [1,null]
    ] : [
      [0,restPose(true)],
      [.17,view(-.28,.135,-1.89,.23,.6,-.08)],
      [.32,view(0,-.04,-2.02,.105,.39,.04)],
      [.5,view(-.085,-.17,-1.87,.23,.49,.03)],
      [.65,view(-.27,.068,-1.66,.32,.68,.13)],
      [.79,view(-.87,.21,-1.57,.29,1.03,1.31)],
      [.9,view(-.94,-.071,-1.64,.16,1.13,.63)],
      [1,null]
    ];
    act={t:0,target,yaw,removed:0,volume:0,fwd,right,flags:{},keys};
    return true;
  }

  // Curva suave (Catmull-Rom) passando pelas poses, para não haver paradas secas.
  function sample(keys, t) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const get = n => { const k = keys[Math.min(keys.length - 1, Math.max(0, n))]; return k[1] || restPose(true); };
    const a = get(i), b = get(i + 1), p0 = get(i - 1).p, p3 = get(i + 2).p;
    const u = clamp01((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
    const cr = c => .5 * (2 * a.p[c] + (b.p[c] - p0[c]) * u + (2 * p0[c] - 5 * a.p[c] + 4 * b.p[c] - p3[c]) * u * u + (3 * a.p[c] - p0[c] - 3 * b.p[c] + p3[c]) * u * u * u);
    return { p: camera.localToWorld(new THREE.Vector3(cr('x'), cr('y'), cr('z'))), q: a.q.clone().slerp(b.q, ease(u)).premultiply(camera.quaternion) };
  }

  // Durante a desmontagem a ferramenta de escavar fica guardada.

  function stow(on) {
    if (on === stowed) return;
    stowed = on; feed = 0; act = null; sound.vacuum(false); sound.blower(false);
    for (const k in models) models[k].visible = !on && k === id;
    if (on) leftArm.visible = arm.visible = hose.visible = false;
  }
  function update(dt) {
    idle += dt;
    excavator.update(dt);
    if (stowed) return;
    if (id === 'excavator') { leftArm.visible = arm.visible = hose.visible = false; return; }
    if (id === 'vacuum') { updateVacuum(dt); placeArm(); placeHose(); return; }
    hose.visible = false;
    if (id === 'blower') { updateBlower(dt); placeArm(); return; }
    const m = models[id], load = loads[id], size = id === 'hand' ? .077 : .15 * Math.cbrt(TOOLS.shovel.radius ** 2 * TOOLS.shovel.depth / .30);
    let fill = 0;
    if(id==='hand') m.userData.curl(0);
    if (!act) { const r = restPose(); m.position.copy(r.p); m.quaternion.copy(r.q); }
    else {
      const T = TOOLS[id];
      const before = act.t; act.t = Math.min(1, act.t + dt / T.time); const t = act.t;
      if(id==='hand') m.userData.curl(ease(clamp01((t-.28)/.23))*(1-ease(clamp01((t-.65)/.16))));
      const s = sample(act.keys, t); m.position.copy(s.p); m.quaternion.copy(s.q);
      if (!act.flags.hit && t >= .27) {
        terrain.colorAt(act.target.x,act.target.z,loadMat.color);
        act.flags.hit = true; particles.dust(act.target, T.radius*.68); sound.sand(id,'cut'); kick(id === 'hand' ? .5 : 1);
      }
      // A areia some aos poucos, acompanhando o arrasto.
      const k = ease(clamp01((t - .3) / .24)), step = k - act.removed;
      if (step > 0) {
        act.removed = k;
        const c = act.target.clone().addScaledVector(act.fwd, T.radius * (.25 - .5 * k));
        const volume=terrain.dig(c.x,c.z,T.radius,T.depth*step);
        act.volume+=volume;
        onRemoved(volume);
        if(volume>0) particles.scrape(c,T.radius,step,act.fwd,id==='hand'?155:310*T.radius);
      }
      const full = Math.PI*.5*T.radius*T.radius*T.depth;
      const loadRatio=Math.min(1,act.volume/full);
      const poured = ease(clamp01((t-.665)/.162));
      const released = poured-ease(clamp01((before-.665)/.162));
      fill = Math.cbrt(loadRatio*(1-poured));
      if (loadRatio>0 && !act.flags.lift && t>=.4) {
        act.flags.lift=true; sound.sand(id,'lift',T.radius*Math.sqrt(loadRatio));
      }
      const side=id==='hand'?1:-1;
      if (t>.49 && before<.84 && loadRatio>0) {
        const lip=m.localToWorld(new THREE.Vector3(side*size*.62,id==='hand'?-.074:.054,id==='hand'?.143:.13));
        if (released>0) {
          const velocity=act.right.clone().multiplyScalar(side*(id==='hand'?1.28:1.94)).setY(.53);
          particles.pour(act.lip||lip,lip,velocity,size*1.18,Math.round(released*loadRatio*(id==='hand'?178:410)));
        } else if (t<.665) {
          particles.pour(act.lip||lip,lip,new THREE.Vector3(0,-.32,0),size*.42,Math.ceil(dt*145*loadRatio));
        }
        act.lip=lip;
      }
      if (loadRatio>0 && !act.flags.toss && t>=.7) {
        act.flags.toss=true; sound.sand(id,'spill',T.radius*Math.sqrt(loadRatio));
      }
      if (t >= 1) { act = null; onDone(); }
    }
    if(id==='hand') { load.position.set(.006,-.067,.172); load.rotation.z=Math.PI; }
    placeArm();
    load.visible = fill > .02;
    load.scale.set(size*fill,size*.53*fill*fill,size*fill);
    if(id==='shovel') load.position.y=.005+.016*fill;
  }
  return { start, update, setTool, stow, get tool() { return id; }, get creditsPerVolume() { return UPGRADES[id][level - 1].credits; }, get busy() { return excavator.busy || (!!act && !act.vacuum); }, excavator };
}
