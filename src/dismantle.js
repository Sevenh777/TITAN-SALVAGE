// Desmontagem da cabeça: mirar num ponto, segurar e soltar fixação por fixação.
import * as THREE from 'three';
import { WORKSHOP } from './workshop.js';

export const KITS = [
  { name: 'Chave Phillips', price: 0 },
  { name: 'Parafusadeira', price: 500 },
  { name: 'Furadeira', price: 900 },
  { name: 'Serra', price: 1400 },
];
// Uma etapa por peça. "at" são as fixações, em coordenadas da cabeça.
const STAGES = [
  { piece: 'viseira', label: 'Viseira', what: 'Parafuso', kit: 0, time: 2.2, reward: 600, type: 'screw',
    at: [[-.82, 1.25, .66], [.82, 1.25, .66], [-.82, 1.25, 1.18], [.82, 1.25, 1.18]] },
  { piece: 'laterais', label: 'Laterais', what: 'Porca', kit: 1, time: 1.4, reward: 1000, type: 'bolt',
    at: [-1.26, 1.26].flatMap(x => [-.5, -.1, .3].map(z => [x, 1.12, z])) },
  { piece: 'crista', label: 'Crista', what: 'Rebite', kit: 2, time: 1.9, reward: 1500, type: 'rivet',
    at: [[-.98, 1.36, .42], [.98, 1.36, .42], [-.98, 1.36, -.86], [.98, 1.36, -.86]] },
  { piece: 'núcleo da cabeça', label: 'Cabeça', what: 'Cabo', kit: 3, time: 2.8, reward: 3000, type: 'cable',
    at: [[-.65, .95, -1.72], [0, 1.02, -1.78], [.65, .95, -1.72]] },
];

export function createDismantle(scene, camera, { terrain, robot, sound, hint, onProgress, onPiece }) {
  const std = (color, roughness = .5, metalness = .6) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const chrome = std('#c5d0d4', .25, .9), dark = std('#1d2024', .6, .5), orange = std('#d9622b', .5, .3), red = std('#b23b2e', .45, .2),
    yellow = std('#e0a52b', .5, .3), blue = std('#2f6f8f', .5, .3), leather = std('#7a4a2a', .8, 0), cableMat = std('#c4622d', .75, .2);
  const mark = new THREE.MeshBasicMaterial({ color: '#48ecff', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m;
  }
  const cyl = (r, h, s = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // Fixações.
  const pieces = STAGES.map(s => robot.parts.find(p => p.name === s.piece));
  pieces.forEach(p => p.updateMatrixWorld(true));
  const holder = new THREE.Group(); scene.add(holder);
  const area = new THREE.Box3(); pieces.forEach(p => area.expandByObject(p));
  const fasteners = STAGES.flatMap((stage, n) => stage.at.map((local, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); holder.add(g); g.add(body);
    g.position.copy(pieces[n].localToWorld(new THREE.Vector3(...local))); g.quaternion.copy(pieces[n].quaternion);
    if (stage.type === 'screw') { add(body, cyl(.095, .06), chrome); add(body, box(.13, .02, .028), dark, 0, .032, 0); add(body, box(.028, .02, .13), dark, 0, .032, 0); }
    if (stage.type === 'bolt') { add(body, cyl(.13, .05), dark, 0, -.01, 0); add(body, cyl(.095, .11, 6), chrome, 0, .045, 0); add(body, cyl(.04, .14, 8), dark, 0, .05, 0); }
    if (stage.type === 'rivet') add(body, new THREE.SphereGeometry(.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
    let halves = null;
    if (stage.type === 'cable') {
      // Cabo grosso entre a cabeça e o pescoço, em duas metades que se abrem no corte.
      const c = new THREE.Vector3(...local), head = c.clone().add(new THREE.Vector3(0, -.12, .48)), neck = c.clone().add(new THREE.Vector3(0, -.45, -.55));
      halves = [head, neck].map(end => {
        const d = end.clone().sub(c), m = add(body, cyl(.11, d.length(), 12), cableMat, d.x / 2, d.y / 2, d.z / 2);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return m;
      });
    }
    const ring = add(g, new THREE.RingGeometry(.15, .19, 24), mark, 0, stage.type === 'cable' ? .14 : .045, 0, -Math.PI / 2);
    ring.castShadow = false;
    return { id: `${n}.${i}`, stage: n, g, body, ring, halves, pos: g.position, p: 0, done: false };
  }));

  // Ferramentas na mão: a ponta fica na origem e o cabo vai para +Z.
  function hand(g, x, y, z) {
    const h = new THREE.Group(); h.position.set(x, y, z); g.add(h);
    for (let i = 0; i < 4; i++) add(h, new THREE.CapsuleGeometry(.022, .08, 4, 8), leather, -.05, -.05 + i * .035, 0, 0, 0, 1.35);
    add(h, new THREE.SphereGeometry(.07, 14, 10), leather, .03, 0, .02);
    add(h, new THREE.CapsuleGeometry(.06, .3, 4, 8), std('#35545f', .8, 0), .08, -.08, .2, 1.1, .2, 0);
  }
  function pistol(body, len, bit) {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, cyl(bit, .2, 8), chrome, 0, 0, .1, Math.PI / 2);
    for (let i = 0; i < 3; i++) add(spin, new THREE.TorusGeometry(bit, .006, 6, 12), dark, 0, 0, .05 + i * .05);
    add(spin, cyl(.05, .08), dark, 0, 0, .23, Math.PI / 2);
    add(g, cyl(.085, len), body, 0, 0, .27 + len / 2, Math.PI / 2);
    add(g, cyl(.092, .05), dark, 0, 0, .3, Math.PI / 2);
    add(g, box(.08, .24, .1), dark, 0, -.17, .22 + len, .25);
    add(g, box(.14, .08, .17), body, 0, -.3, .25 + len);
    hand(g, 0, -.16, .22 + len);
    return { g, spin };
  }
  function screwdriver() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, cyl(.016, .34), chrome, 0, 0, .17, Math.PI / 2);
    add(spin, cyl(.055, .24, 8), red, 0, 0, .46, Math.PI / 2); add(spin, cyl(.062, .05, 8), dark, 0, 0, .36, Math.PI / 2);
    hand(g, 0, 0, .47);
    return { g, spin };
  }
  function saw() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, box(.012, .07, .46), chrome, 0, 0, .2);
    for (let i = 0; i < 11; i++) add(spin, cyl(0, .03, 4, .018), chrome, 0, -.045, .01 + i * .038, Math.PI);
    add(g, box(.14, .18, .34), yellow, 0, .03, .58); add(g, box(.1, .1, .1), dark, 0, .02, .39);
    add(g, box(.07, .2, .09), dark, 0, -.1, .72, -.3);
    hand(g, 0, -.1, .72);
    return { g, spin };
  }
  const models = [screwdriver(), pistol(blue, .24, .025), pistol(orange, .32, .035), saw()];
  for (const m of models) { m.g.visible = false; scene.add(m.g); }

  // Faíscas.
  const sparks = Array.from({ length: 60 }, () => {
    const m = new THREE.Mesh(box(.012, .012, .07), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); m.visible = false; scene.add(m);
    return { m, v: new THREE.Vector3(), life: 0 };
  });
  let ns = 0;
  function spark(at, n) {
    for (let i = 0; i < n; i++) {
      const s = sparks[ns = (ns + 1) % sparks.length];
      s.m.position.copy(at); s.v.set((Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3); s.life = .25 + Math.random() * .25; s.m.visible = true;
    }
  }

  let active = false, kit = 0, tapped = 0, time = 0, tick = 0;
  const trophies = new THREE.Group(); scene.add(trophies);
  let leaving = null;
  const current = () => STAGES.findIndex((s, n) => fasteners.some(f => f.stage === n && !f.done));

  // Peça guardada: uma cópia menor fica exposta ao lado da oficina.
  function trophy(n) {
    const copy = pieces[n].clone(); copy.visible = true; copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(.55);
    const box3 = new THREE.Box3().setFromObject(copy), c = box3.getCenter(new THREE.Vector3());
    copy.position.set(WORKSHOP.x - 5 - c.x - (n % 2) * 1.7, .08 - box3.min.y, WORKSHOP.z - 2 + (n >> 1) * 1.8 - c.z);
    trophies.add(copy);
  }
  function refresh() {
    const c = current();
    for (const f of fasteners) {
      const cableLeft = f.halves && !f.done;
      f.g.visible = !f.done && (f.stage === c || cableLeft);
      f.ring.visible = active && f.stage === c && !f.done;
    }
  }
  function finishStage(n, silent) {
    pieces[n].visible = false; robot.retop(area); trophy(n);
    if (!silent) { sound.clank(); onPiece(STAGES[n].label, STAGES[n].reward); }
  }
  function release(f) {
    f.done = true; f.ring.visible = false; spark(f.pos, 8); sound.clank();
    leaving = { f, t: 0 };
    if (!fasteners.some(o => o.stage === f.stage && !o.done)) finishStage(f.stage);
    onProgress(); 
  }

  // Não vale mirar através de uma peça.
  const sight = new THREE.Raycaster(), dir = new THREE.Vector3();
  function hidden(f) {
    const d = dir.copy(f.pos).sub(camera.position).length();
    sight.set(camera.position, dir.normalize()); sight.far = d - .25;
    return sight.intersectObjects(pieces.filter(p => p.visible), true).length > 0;
  }
  function target() {
    const c = current(); if (c < 0) return null;
    const ray = new THREE.Ray(camera.position, camera.getWorldDirection(new THREE.Vector3()));
    let best = null, bd = .3;
    for (const f of fasteners) {
      if (f.stage !== c || f.done) continue;
      const d = ray.distanceToPoint(f.pos);
      if (d < bd && f.pos.distanceTo(camera.position) < 4.5 && !hidden(f)) { bd = d; best = f; }
    }
    return best;
  }

  const rest = new THREE.Vector3(), up = new THREE.Vector3(), goal = new THREE.Vector3(), aim = document.getElementById('aim'), label = document.getElementById('work');
  function update(dt, holding) {
    time += dt;
    for (const s of sparks) if (s.life > 0) {
      s.life -= dt; s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); s.m.lookAt(s.m.position.clone().add(s.v)); s.m.visible = s.life > 0;
    }
    if (leaving) { // a fixação solta sobe girando e vai para o inventário
      leaving.t += dt; const { f, t } = leaving;
      if (f.halves) { f.halves[0].position.y -= dt * .25; f.halves[1].position.y -= dt * .25; }
      else { f.g.visible = true; f.body.position.y += dt * .9; f.body.rotation.y += dt * 12; f.body.scale.setScalar(Math.max(0, 1 - t / .5)); if (t > .5) { f.g.visible = false; leaving = null; refresh(); } }
      if (f.halves && t > .5) { f.g.visible = false; leaving = null; refresh(); }
    }
    mark.opacity = .55 + .35 * Math.sin(time * 5);
    models.forEach((m, i) => m.g.visible = active && i === kit);
    if (!active) { sound.motor(0); return; }
    const t = target(), stage = current() >= 0 ? STAGES[current()] : null, m = models[kit];
    const covered = t && terrain.heightAt(t.pos.x, t.pos.z) > t.pos.y + .05;
    tapped -= dt;
    let working = false;
    if (t && (holding || tapped > 0)) {
      if (kit < stage.kit) { if (tick <= 0) { hint(`Precisa de: ${KITS[stage.kit].name} (compre na oficina)`); tick = 1.5; } }
      else if (covered) { if (tick <= 0) { hint('Tire a areia de cima primeiro'); tick = 1.5; } }
      else working = true;
    }
    tick -= dt;
    // Pose: parada no canto da tela ou encostada na fixação.
    rest.set(.34 * Math.min(1, camera.aspect * .65), -.3, -.95); camera.localToWorld(rest);
    if (working) {
      up.copy(camera.position).sub(t.pos).normalize().add(new THREE.Vector3(0, 1.4, 0)).normalize();
      if (stage.type === 'cable') up.set(camera.position.x - t.pos.x, .9, camera.position.z - t.pos.z).normalize();
      goal.copy(t.pos).addScaledVector(up, stage.type === 'screw' || stage.type === 'bolt' ? .06 : .09);
      if (stage.type === 'cable') goal.addScaledVector(up, -.3 + Math.sin(time * 38) * .07 - t.p * .08);
      if (kit === 1 || kit === 2) goal.x += Math.sin(time * 70) * .004;
      m.g.position.lerp(goal, Math.min(1, dt * 14)); m.g.lookAt(m.g.position.clone().add(up));
      const before = t.p; t.p = Math.min(1, t.p + dt / stage.time);
      if (stage.type === 'screw' || stage.type === 'bolt') { t.body.rotation.y += dt * (kit ? 16 : 5); t.body.position.y = t.p * .12; m.spin.rotation.z -= dt * (kit ? 30 : 5); }
      else if (stage.type === 'rivet') { m.spin.rotation.z -= dt * 40; t.body.scale.set(1, 1 - t.p * .7, 1); if (Math.random() < dt * 25) spark(t.pos, 2); }
      else { spark(t.pos, Math.random() < dt * 40 ? 3 : 0); }
      sound.motor(kit === 0 ? 0 : kit === 1 ? 190 : kit === 2 ? 130 : 75);
      if (kit === 0 && (before * 7 | 0) !== (t.p * 7 | 0)) sound.sand(.07, 3200, .12);
      if (t.p >= 1) release(t);
    } else {
      sound.motor(0);
      m.g.position.lerp(rest, Math.min(1, dt * 12));
      m.g.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, .25, 0)));
      m.spin.position.z = 0;
    }
    aim.classList.toggle('working', !!t && t.p > 0 && !t.done);
    if (t) aim.style.setProperty('--p', `${Math.round(t.p * 360)}deg`);
    const left = stage ? fasteners.filter(f => f.stage === current() && !f.done).length : 0;
    label.textContent = !stage ? 'Cabeça desmontada!' : t ? `${stage.what} · ${Math.round(t.p * 100)}%` : `${stage.label}: faltam ${left} · ${KITS[stage.kit].name}`;
  }

  refresh();
  return {
    update,
    tap() { tapped = .12; const c = current(); if (c >= 0 && !target()) hint('Mire num ponto azul e segure'); },
    setActive(on) { active = on; refresh(); if (!on) { sound.motor(0); label.textContent = ''; aim.classList.remove('working'); } },
    upgrade() { kit = Math.min(KITS.length - 1, kit + 1); },
    get nextKit() { return current() < 0 ? null : KITS[kit + 1] || null; },
    get kitName() { return KITS[kit].name; },
    get finished() { return current() < 0; },
    get fasteners() { return fasteners; },
    save: () => ({ kit, done: fasteners.filter(f => f.done).map(f => f.id) }),
    // Sem dados, volta ao robô inteiro.
    load(d) {
      kit = d?.kit || 0; leaving = null; trophies.clear();
      for (const f of fasteners) {
        f.done = !!d?.done.includes(f.id); f.p = 0; f.body.position.set(0, 0, 0); f.body.scale.set(1, 1, 1);
      }
      STAGES.forEach((s, n) => { pieces[n].visible = true; if (!fasteners.some(f => f.stage === n && !f.done)) finishStage(n, true); });
      robot.retop(area); refresh();
    },
  };
}
