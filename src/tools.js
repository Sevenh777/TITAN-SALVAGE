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
    { radius: .6, depth: .3, time: .85, size: 1.15, color: '#7a4a2a' },
    { radius: .7, depth: .33, time: .85, size: 1.3, color: '#3f5b66' },
  ],
  shovel: [
    { radius: 1.0, depth: .14, time: 1.05, size: 1, color: '#aeb9bd' },
    { radius: 1.15, depth: .14, time: 1.1, size: 1.1, color: '#c08a5a' },
    { radius: 1.3, depth: .14, time: 1.15, size: 1.2, color: '#d5dde2' },
    { radius: 1.43, depth: .15, time: 1.22, size: 1.3, color: '#e2b84a' },
    { radius: 1.57, depth: .16, time: 1.3, size: 1.42, color: '#6fc3cf' },
  ],
  vacuum: [
    { radius: 1.1, rate: .28, size: .8, color: '#c4622d' },
    { radius: 1.35, rate: .23, size: .95, color: '#d5dde2' },
    { radius: 1.65, rate: .19, size: 1.12, color: '#e2b84a' },
    { radius: 1.85, rate: .18, size: 1.28, color: '#6fc3cf' },
  ],
  blower: [
    { radius: 1.4, rate: .33, size: 1, color: '#d9622b' },
    { radius: 1.65, rate: .25, size: 1.15, color: '#e2b84a' },
    { radius: 1.9, rate: .2, size: 1.3, color: '#6fc3cf' },
  ],
  excavator: [
    { radius: 1.9, depth: .50, size: 1, color: '#e0a52b' },
    { radius: 2.15, depth: .50, size: 1.2, color: '#d9622b' },
    { radius: 2.4, depth: .50, size: 1.4, color: '#c9352f' },
    { radius: 2.65, depth: .49, size: 1.6, color: '#3d7187' },
  ],
};

const std = (color, roughness = .7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
function part(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m;
}
// A origem de cada ferramenta é a ponta que entra na areia; o resto se estende para +Z.
function glove() {
  const g = new THREE.Group(), leather = std('#7a4a2a'), cuff = std('#35545f'), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 8);
  for (let i = 0; i < 4; i++) {
    const x = -.072 + i * .048;
    part(g, cap(.022, .07), leather, x, -.012, .055, Math.PI / 2 - .35);
    part(g, cap(.024, .06), leather, x, .012, .135, Math.PI / 2 - .08);
  }
  part(g, new THREE.SphereGeometry(.1, 16, 12), leather, 0, .012, .23).scale.set(1.05, .5, 1.05);
  part(g, cap(.028, .09), leather, -.12, -.005, .2, Math.PI / 2, 0, -.6);
  part(g, cap(.07, .12), cuff, 0, .02, .36, Math.PI / 2);
  const pad=std('#25383f',.72), trim=std('#f8bb61',.56,.26), bone=std('#e3d2b0',.55,.23);
  const panel=(m,w,h,d,x,y,z,rx=0)=>part(g,new RoundedBoxGeometry(w,h,d,1,.009),m,x,y,z,rx);
  for(let i=0;i<4;i++){
    const x=-.072+i*.048;
    panel(pad,.038,.019,.059,x,.032,.133,-.08);
    panel(bone,.035,.014,.036,x,.045,.158,-.22);
    panel(pad,.036,.013,.04,x,.012,.068,-.35);
  }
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
  part(g, new THREE.CylinderGeometry(.033, .045, .18, 12), steel, 0, .03, .4, Math.PI / 2 - .12);
  part(g, new THREE.CylinderGeometry(.026, .026, .8, 12), wood, 0, .1, .86, Math.PI / 2 - .13);
  part(g, new THREE.TorusGeometry(.07, .022, 8, 20), wood, 0, .16, 1.31, Math.PI / 2);
  const h = glove(); h.position.set(.0, .075, .58); h.rotation.set(-.15, -.25, 0); g.add(h);
  g.userData.hand = h;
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
  const loadGeo = new THREE.IcosahedronGeometry(1, 2);
  const lp = loadGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) { const k = 1 + .13 * Math.sin(lp.getX(i)*7 + lp.getZ(i)*9 + lp.getY(i)*13); lp.setXYZ(i, lp.getX(i) * k, lp.getY(i) * k, lp.getZ(i) * k); }
  const loadMat = std('#c99255', 1);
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
  function placeArm() {
    const m = models[id], hand = id === 'hand' ? m : m.userData.hand;
    m.updateMatrixWorld(true);
    arm.visible = id !== 'vacuum';
    if (!arm.visible) return;
    hand.localToWorld(wrist.set(0, .02, .4));
    camera.localToWorld(shoulder.set(.42, -.62, .05));
    arm.position.copy(wrist).add(shoulder).multiplyScalar(.5);
    const length = wrist.distanceTo(shoulder);
    arm.scale.set(hand.scale.x,hand.scale.x,length);
    arm.lookAt(wrist);
  }
  const setTool = (next, lv = 1) => {
    id = next; level = lv; act = null;
    const up = UPGRADES[id]?.[lv - 1];
    if (up) {
      Object.assign(TOOLS[id], up);
      if (id === 'excavator') excavator.upgrade(up);
      else { models[id].scale.setScalar(up.size); models[id].userData.tint.color.set(up.color); }
    } sound.vacuum(false); sound.blower(false); feed = 0; excavator.setActive(id === 'excavator'); for (const k in models) models[k].visible = k === id; };
  setTool('hand');

  const REST = { hand: [.34, -.226, -.86], shovel: [.36, -.44, -1.28], vacuum: [.55, -.62, -1.6], blower: [.34, -.34, -1.25] };
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  function restPose() {
    const p = new THREE.Vector3(...REST[id]);
    if (id === 'shovel') p.multiplyScalar(1 + (level - 1) * .06); // pá maior fica um pouco mais afastada
    p.x *= Math.min(1, .35 + camera.aspect * .65); // tela em pé: ferramenta mais ao centro
    if(!sound.gentle) p.y += Math.sin(idle * 1.8) * .006;
    camera.localToWorld(p);
    q.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(e.set(id === 'hand' ? .26 : id === 'vacuum' ? .5 : .1, .12, 0)));
    return { p, q: q.clone() };
  }
  const pose = (p, pitch, yaw, roll = 0) => ({ p, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')) });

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
    const r = TOOLS[id].radius;
    const at = (f, s, y) => target.clone().addScaledVector(fwd, f).addScaledVector(right, s).add(new THREE.Vector3(0, y, 0));
    // Instantes (0 a 1) e poses: aproximar, cravar, arrastar, erguer, jogar.
    act = { t: 0, target, yaw, removed: 0, fwd, right, flags: {}, keys: [
      [0, restPose()],
      [.22, pose(at(-r * .1, 0, .38), -.55, yaw)],
      [.34, pose(at(r * .2, 0, -.14), -.75, yaw)],
      [.52, pose(at(-r * .45, 0, -.08), -.12, yaw)],
      [.66, pose(at(-r * .55, .05, .5), .14, yaw)],
      [.78, pose(at(-r * .15, r * .95, .7), .2, yaw - .65, -1.15)],
      [1, null],
    ] };
    return true;
  }

  // Curva suave (Catmull-Rom) passando pelas poses, para não haver paradas secas.
  function sample(keys, t) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const get = n => { const k = keys[Math.min(keys.length - 1, Math.max(0, n))]; return k[1] || restPose(); };
    const a = get(i), b = get(i + 1), p0 = get(i - 1).p, p3 = get(i + 2).p;
    const u = clamp01((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
    const cr = c => .5 * (2 * a.p[c] + (b.p[c] - p0[c]) * u + (2 * p0[c] - 5 * a.p[c] + 4 * b.p[c] - p3[c]) * u * u + (3 * a.p[c] - p0[c] - 3 * b.p[c] + p3[c]) * u * u * u);
    return { p: new THREE.Vector3(cr('x'), cr('y'), cr('z')), q: a.q.clone().slerp(b.q, ease(u)) };
  }

  // Durante a desmontagem a ferramenta de escavar fica guardada.
  let stowed = false;
  function stow(on) {
    if (on === stowed) return;
    stowed = on; feed = 0; act = null; sound.vacuum(false); sound.blower(false);
    for (const k in models) models[k].visible = !on && k === id;
    if (on) arm.visible = hose.visible = false;
  }
  function update(dt) {
    idle += dt;
    excavator.update(dt);
    if (stowed) return;
    if (id === 'excavator') { arm.visible = hose.visible = false; return; }
    if (id === 'vacuum') { updateVacuum(dt); placeArm(); placeHose(); return; }
    hose.visible = false;
    if (id === 'blower') { updateBlower(dt); placeArm(); return; }
    const m = models[id], load = loads[id], size = id === 'hand' ? .085 : .15;
    let fill = 0;
    if (!act) { const r = restPose(); m.position.copy(r.p); m.quaternion.copy(r.q); }
    else {
      const T = TOOLS[id];
      const before = act.t; act.t = Math.min(1, act.t + dt / T.time); const t = act.t;
      const s = sample(act.keys, t); m.position.copy(s.p); m.quaternion.copy(s.q);
      if (!act.flags.hit && t >= .27) {
        act.flags.hit = true; if(id==='shovel') sound.click(); particles.dust(act.target, T.radius); sound.sand(.25, 900, .22); kick(id === 'hand' ? .5 : 1);
        particles.emit(act.target, new THREE.Vector3(0, 1.3, 0), 1.6, id === 'hand' ? 20 : 45);
      }
      // A areia some aos poucos, acompanhando o arrasto.
      const k = ease(clamp01((t - .3) / .24)), step = k - act.removed;
      if (step > 0) {
        act.removed = k;
        const c = act.target.clone().addScaledVector(act.fwd, T.radius * (.25 - .5 * k));
        onRemoved(terrain.dig(c.x, c.z, T.radius, T.depth * step));
        particles.emit(m.position, act.fwd.clone().multiplyScalar(-.3).setY(.6), .9, Math.ceil(step * (id === 'hand' ? 30 : 60)));
      }
      if (!act.flags.lift && t >= .4) { act.flags.lift = true; sound.sand(.45, 1700, .14); }
      fill = t < .68 ? k : 1 - clamp01((t - .68) / .12);
      if (t > .53 && t < .68) particles.emit(m.position, new THREE.Vector3(0, -.2, 0), .35, 2);
      if (t > .68 && before < .8) particles.emit(load.getWorldPosition(new THREE.Vector3()), act.right.clone().multiplyScalar(2.3).setY(1.3), .7, id === 'hand' ? 5 : 11);
      if (!act.flags.toss && t >= .7) { act.flags.toss = true; sound.sand(.4, 2600, .09); }
      if (t >= 1) { act = null; onDone(); }
    }
    // Compensa a perspectiva da luva durante o alcance e mantém o punho junto à manga.
    if(id==='hand') m.scale.setScalar(TOOLS.hand.size * (1 + (act ? .7*Math.sin(act.t*Math.PI)**2 : 0)));
    placeArm();
    load.visible = fill > .02;
    load.scale.set(size * fill, size * .55 * fill, size * fill);
  }
  return { start, update, setTool, stow, get tool() { return id; }, get busy() { return excavator.busy || (!!act && !act.vacuum); }, excavator };
}
