// Robô colossal deitado de costas (cabeça para +Z), inteiro e procedural.
// Cada parte é um grupo próprio, para poder ser desmontada depois.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SIZE, FLOOR } from './terrain.js';

// Textura de chapa gasta: linhas de painel, rebites, riscos e ferrugem.
function plateTexture(seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = 170 + rnd() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 5); }
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 4 + rnd() * 20, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(140,72,30,.55)'); gr.addColorStop(1, 'rgba(140,72,30,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgba(40,40,45,.6)'; g.lineWidth = 2;
  g.strokeRect(10, 10, 236, 236); g.beginPath(); g.moveTo(10, 150); g.lineTo(96, 150); g.lineTo(126, 118); g.lineTo(246, 118); g.moveTo(170, 10); g.lineTo(170, 118); g.stroke();
  g.fillStyle = 'rgba(30,30,34,.7)';
  for (let i = 22; i < 250; i += 42) for (const [x, y] of [[i, 20], [i, 236], [20, i], [236, i]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 30 - 15, y + rnd() * 10); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createRobot(scene) {
  const group = new THREE.Group(); scene.add(group);
  const map = plateTexture(7);
  const metal = (color, roughness, metalness, m = null) => new THREE.MeshStandardMaterial({ color, roughness, metalness, map: m });
  const teal = metal('#3d7187', .42, .6, map), ivory = metal('#cfd2cc', .5, .45, map), orange = metal('#cc6a2c', .5, .5, map);
  const frame = metal('#2b3036', .62, .7), chrome = metal('#b8c4c9', .22, .95), rubber = metal('#17191c', .85, .2);
  const glow = new THREE.MeshStandardMaterial({ color: '#06252b', emissive: '#48ecff', emissiveIntensity: 2.2 });

  const parts = [];
  const part = name => { const g = new THREE.Group(); g.name = name; group.add(g); parts.push(g); return g; };
  function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m;
  }
  const box = (w, h, d, r = .14) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3));
  const cyl = (r, h, s = 18, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  // Cilindro entre dois pontos.
  function rod(p, a, b, r, mat) {
    const d = b.clone().sub(a), m = add(p, cyl(r, d.length(), 12), mat);
    m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  const piston = (p, a, b, r = .16) => { const mid = a.clone().lerp(b, .55); rod(p, a, mid, r, frame); rod(p, mid, b, r * .6, chrome); for (const q of [a, b]) add(p, new THREE.SphereGeometry(r * 1.35, 10, 8), rubber, q.x, q.y, q.z); };
  const cable = (p, pts, r = .09, mat = rubber) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q))), 24, r, 7), mat);
  const bolts = (p, pts, r = .11) => pts.forEach(([x, y, z]) => add(p, cyl(r, .14, 8), chrome, x, y, z));
  const vent = (p, x, y, z, n, w) => { for (let i = 0; i < n; i++) add(p, box(w, .14, .16, .04), rubber, x, y, z - i * .3, .5); };
  function joint(p, at, r) {
    add(p, new THREE.SphereGeometry(r * .8, 18, 12), frame, at.x, at.y, at.z);
    add(p, cyl(r * .62, r * 2.1, 22), ivory, at.x, at.y, at.z, 0, 0, Math.PI / 2);
    add(p, cyl(r * .34, r * 2.3, 16), orange, at.x, at.y, at.z, 0, 0, Math.PI / 2);
    add(p, new THREE.TorusGeometry(r * .66, .07, 8, 30), glow, at.x, at.y, at.z, Math.PI / 2);
  }
  // Segmento de braço ou perna: esqueleto, carenagens, pistões, cabos e luz.
  function limb(p, a, b, r, shell) {
    const g = new THREE.Group(), d = b.clone().sub(a), L = d.length();
    g.position.copy(a); g.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); p.add(g);
    rod(g, V(0, 0, 0), V(0, 0, L), r * .5, frame);
    add(g, box(r * 1.75, r * .75, L * .66), shell, 0, r * .55, L * .48);
    add(g, box(r * 1.05, r * .3, L * .46), ivory, 0, r * 1.02, L * .44);
    add(g, box(.16, .14, L * .36, .05), glow, 0, r * 1.19, L * .46);
    for (const s of [-1, 1]) {
      add(g, box(r * .45, r * 1.1, L * .5), shell, s * r * .92, -.05, L * .52, 0, 0, s * -.16);
      piston(g, V(s * r * .72, r * .35, L * .04), V(s * r * .72, r * .35, L * .94), r * .12);
      cable(g, [[s * r * .35, r * .3, .1], [s * r * .75, -r * .2, L * .28], [s * r * .5, -r * .1, L * .7], [s * r * .3, r * .3, L - .1]], r * .08);
      bolts(g, [[s * r * .62, r * .96, L * .2], [s * r * .62, r * .96, L * .76]], r * .09);
    }
    for (const z of [.12, .88]) add(g, new THREE.TorusGeometry(r * .66, r * .12, 8, 24), orange, 0, 0, L * z);
  }

  // Cabeça: a crista fica para fora da areia, é a pista.
  // Quatro peças, na ordem em que saem na desmontagem.
  const headPiece = name => { const g = part(name); g.position.set(0, -2.6, 10); g.rotation.set(.06, 0, -.07); return g; };
  const visor = headPiece('viseira'), sides = headPiece('laterais'), crest = headPiece('crista'), head = headPiece('núcleo da cabeça');
  add(head, box(2.6, 2.2, 2.7, .6), teal);
  add(head, box(2.9, 1.0, 1.9, .3), frame, 0, -.45, .1);
  add(crest, box(2.1, .5, 1.5, .2), ivory, 0, 1.08, -.25);
  add(visor, box(2.0, .46, .4, .12), rubber, 0, .34, 1.28);
  add(visor, box(1.66, .17, .12, .05), glow, 0, .36, 1.5);
  add(visor, box(2.0, .2, .8, .08), ivory, 0, 1.12, .92);
  add(visor, box(1.1, .06, .2, .02), orange, 0, 1.23, .92);
  add(crest, box(.22, 1.7, 1.9, .08), orange, 0, 1.85, -.2, -.14);
  add(visor, box(1.0, .5, .5, .12), ivory, 0, -.55, 1.34, -.2);
  vent(visor, 0, -.95, 1.45, 1, 1.2);
  for (const s of [-1, 1]) {
    add(sides, cyl(.56, .3, 24), frame, s * 1.42, 0, -.1, 0, 0, Math.PI / 2);
    add(sides, new THREE.TorusGeometry(.38, .06, 8, 24), glow, s * 1.6, 0, -.1, 0, Math.PI / 2);
    add(sides, box(.34, 1.0, 1.1, .1), ivory, s * 1.25, -.3, .85, 0, s * .35);
    add(sides, box(.5, .2, 1.3, .08), teal, s * 1.25, .98, -.1, 0, 0, s * -.3);
    rod(sides, V(s * 1.45, .3, -.5), V(s * 1.75, 2.65, -1.2), .05, chrome);
    vent(crest, s * .62, 1.3, .25, 3, .55);
  }
  const neck = part('pescoço');
  rod(neck, V(0, -2.95, 8.7), V(0, -2.7, 7.2), .75, frame);
  for (let i = 0; i < 4; i++) add(neck, new THREE.TorusGeometry(.92, .13, 8, 28), rubber, 0, -2.95 + i * .07, 8.55 - i * .4);
  for (const s of [-1, 1]) piston(neck, V(s * .95, -2.3, 8.8), V(s * 1.7, -2.3, 6.8), .16);

  // Peito com reator.
  const chest = part('peito');
  add(chest, box(6.6, 1.9, 4.6, .6), frame, 0, -3.0, 5);
  for (const s of [-1, 1]) {
    add(chest, box(2.75, .75, 3.3, .3), teal, s * 2.05, -2.02, 5.15, 0, s * .07, s * -.1);
    add(chest, box(2.1, .3, 1.5, .12), ivory, s * 2.05, -1.6, 5.9, 0, s * .12, s * -.1);
    add(chest, box(.14, .12, 2.6, .04), glow, s * .95, -1.66, 4.9, 0, s * .1);
    vent(chest, s * 2.3, -1.62, 4.4, 5, 1.3);
    bolts(chest, [[s * 1.0, -1.62, 6.55], [s * 3.1, -1.72, 6.5], [s * 3.1, -1.72, 3.75], [s * 1.0, -1.62, 3.75]], .13);
    cable(chest, [[s * .7, -2.1, 3.9], [s * 1.6, -1.55, 3.0], [s * 1.1, -2.0, 1.9], [s * .8, -2.9, 1.2]], .14);
    add(chest, box(1.5, 1.6, 4.0, .4), ivory, s * 3.55, -3.0, 4.9, 0, s * .06, s * -.25);
  }
  add(chest, cyl(1.05, .5, 36), frame, 0, -1.9, 5);
  add(chest, new THREE.TorusGeometry(.8, .15, 12, 40), chrome, 0, -1.62, 5, Math.PI / 2);
  add(chest, cyl(.56, .2, 32), glow, 0, -1.66, 5);
  for (let i = 0; i < 6; i++) add(chest, box(.16, .2, .75, .04), orange, Math.sin(i * Math.PI / 3) * .95, -1.57, 5 + Math.cos(i * Math.PI / 3) * .95, 0, i * Math.PI / 3);
  add(chest, box(3.2, .45, .8, .15), orange, 0, -2.05, 7.0, .2);

  const belly = part('abdômen');
  rod(belly, V(0, -3.1, 2.8), V(0, -3.1, -1), .7, frame);
  for (let i = 0; i < 4; i++) {
    const z = 2.35 - i * .82, w = 3.5 - i * .25;
    add(belly, box(w, .6, .68, .22), i % 2 ? teal : ivory, 0, -2.45 - i * .04, z);
    add(belly, box(w * .9, 1.1, .4, .12), rubber, 0, -3.1, z);
    bolts(belly, [[-w * .38, -2.1 - i * .04, z], [w * .38, -2.1 - i * .04, z]]);
  }
  for (const s of [-1, 1]) piston(belly, V(s * 2.0, -2.8, 2.9), V(s * 1.6, -2.8, -.9), .24);

  const hips = part('quadril');
  add(hips, box(4.6, 1.7, 2.5, .5), frame, 0, -3.1, -2);
  add(hips, box(2.0, .6, 2.2, .2), teal, 0, -2.15, -2.1);
  add(hips, box(1.2, .25, 1.0, .1), orange, 0, -1.78, -2.1);
  add(hips, box(.7, .1, .14, .03), glow, 0, -1.62, -2.1);
  for (const s of [-1, 1]) add(hips, box(1.5, .7, 1.9, .25), ivory, s * 1.95, -2.3, -2, 0, 0, s * -.22);

  for (const s of [-1, 1]) {
    const lado = s < 0 ? 'esquerdo' : 'direito';
    const shoulder = part('ombro ' + lado), sh = V(s * 5.3, -2.75, 6);
    add(shoulder, new THREE.SphereGeometry(1.35, 24, 16), frame, sh.x, sh.y, sh.z);
    add(shoulder, box(2.9, .9, 3.2, .42), teal, sh.x + s * .1, -1.85, sh.z, 0, 0, s * -.2);
    add(shoulder, box(2.3, .45, 2.3, .2), ivory, sh.x + s * .25, -1.3, sh.z, 0, 0, s * -.2);
    add(shoulder, box(2.4, .18, .3, .07), orange, sh.x + s * .3, -1.04, sh.z + .7, 0, 0, s * -.2);
    add(shoulder, cyl(.5, .3, 24), frame, sh.x + s * .3, -1.0, sh.z - .35);
    add(shoulder, new THREE.TorusGeometry(.34, .06, 8, 24), glow, sh.x + s * .3, -.85, sh.z - .35, Math.PI / 2);
    rod(shoulder, V(s * 3.4, -2.8, 5.8), sh, .55, chrome);

    const elbow = V(s * 6.7, -2.95, 1.4), wrist = V(s * 7.5, -3.05, -3.2);
    const upper = part('braço ' + lado); limb(upper, V(s * 5.6, -2.85, 4.9), elbow, .85, ivory); joint(upper, elbow, .85);
    const fore = part('antebraço ' + lado); limb(fore, elbow.clone().add(V(s * .08, 0, -.5)), wrist, 1.02, teal);

    const hand = part('mão ' + lado);
    joint(hand, wrist, .6);
    add(hand, box(2.0, .7, 1.5, .25), frame, s * 7.6, -3.2, -4.25);
    add(hand, box(1.6, .3, 1.1, .12), teal, s * 7.6, -2.78, -4.2);
    add(hand, cyl(.3, .14, 20), glow, s * 7.6, -2.62, -4.2);
    for (let i = 0; i < 4; i++) {
      const x = s * 7.6 + (i - 1.5) * .5, a = V(x, -3.15, -5.0), b = V(x, -3.05, -5.8), c = V(x, -3.45, -6.4);
      rod(hand, a, b, .2, ivory); rod(hand, b, c, .17, frame);
      for (const q of [a, b]) add(hand, new THREE.SphereGeometry(.23, 10, 8), rubber, q.x, q.y, q.z);
    }
    rod(hand, V(s * 6.6, -3.2, -3.9), V(s * 5.9, -3.3, -4.8), .24, ivory);

    const hip = V(s * 2.0, -3.0, -3.0), knee = V(s * 2.55, -2.85, -8.8), ankle = V(s * 2.8, -3.05, -14.6);
    const thigh = part('coxa ' + lado); joint(thigh, hip, .95); limb(thigh, hip, knee, 1.15, teal);
    const shin = part('perna ' + lado); joint(shin, knee, 1.02); limb(shin, knee, ankle, 1.05, ivory);
    add(shin, box(1.7, .7, 1.5, .3), orange, knee.x, -1.75, knee.z, .1);

    const foot = part('pé ' + lado);
    joint(foot, ankle, .75);
    add(foot, box(2.5, 2.7, 1.2, .35), frame, s * 2.85, -2.65, -15.9, -.18);
    add(foot, box(2.1, 1.7, .5, .18), teal, s * 2.85, -2.7, -15.2, -.18);
    add(foot, box(2.6, .7, 1.4, .25), ivory, s * 2.85, -1.55, -16.35, -.18);
    add(foot, box(1.5, .14, .14, .04), glow, s * 2.85, -1.17, -16.25);
    for (const dx of [-.75, 0, .75]) add(foot, box(.6, .5, .9, .18), rubber, s * 2.85 + dx, -1.4, -17.2, -.3);
  }

  // Grade com a altura do topo do metal, calculada uma vez (antes de juntar as malhas).
  const CELL = .25, N = Math.round(SIZE / CELL), top = new Float32Array(N * N).fill(-Infinity);
  group.updateMatrixWorld(true);
  const down = new THREE.Raycaster(), dir = V(0, -1, 0), meshes = [], bounds = new THREE.Box3();
  group.traverse(o => { if (o.isMesh) meshes.push([o, bounds.setFromObject(o).clone()]); });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SIZE / 2 + (i + .5) * CELL, z = -SIZE / 2 + (j + .5) * CELL;
    const near = meshes.filter(([, b]) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z);
    if (!near.length) continue;
    down.set(V(x, 8, z), dir);
    const hit = down.intersectObjects(near.map(m => m[0]), false)[0];
    if (hit) top[j * N + i] = hit.point.y;
  }
  const topAt = (x, z) => {
    const i = Math.floor((x + SIZE / 2) / CELL), j = Math.floor((z + SIZE / 2) / CELL);
    return i < 0 || j < 0 || i >= N || j >= N ? -Infinity : top[j * N + i];
  };

  // Uma malha por material em cada parte: poucas chamadas de desenho no celular.
  for (const p of parts) {
    const byMat = new Map(), inverse = p.matrixWorld.clone().invert(), old = [];
    p.traverse(o => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inverse.clone().multiply(o.matrixWorld));
      (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(g); old.push(o);
    });
    old.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
    p.children.slice().forEach(c => c.removeFromParent());
    for (const [mat, geos] of byMat) {
      const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; p.add(m);
      geos.forEach(g => g.dispose());
    }
  }

  // Pista: a ponta de uma antena atravessa a duna (só visual, não bloqueia o caminho nem a escavação).
  const clue = new THREE.Group(); group.add(clue);
  const up = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, 10.25); m.castShadow = true; clue.add(m); };
  up(cyl(.105, 6.35, 12), frame, 3.1);
  up(cyl(.17, .92), orange, 5.75);
  up(cyl(.19, .12), ivory, 5.83);
  up(cyl(.22, .16), frame, 6.21);
  up(cyl(.17, .38), glow, 6.46);
  up(cyl(.21, .08), chrome, 6.69);
  const halo = document.createElement('canvas'); halo.width=halo.height=64;
  const paint=halo.getContext('2d'), fade=paint.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#baffff');fade.addColorStop(.24,'#44faff88');fade.addColorStop(1,'#22bbee00');
  paint.fillStyle=fade;paint.fillRect(0,0,64,64);
  const light = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(halo),blending:THREE.AdditiveBlending,depthWrite:false}));
  light.position.set(0,6.48,10.25);clue.add(light);
  let phase=0;
  function signal(dt,heightAt) {
    phase+=dt;light.scale.setScalar(1.7+.34*Math.sin(phase*2));
    clue.position.y=Math.min(0,heightAt(0,10.25)-2.4);
    clue.visible=crest.visible && clue.position.y>-3.4;
  }

  const samples = [];
  for (let j = 1; j < N; j += 2) for (let i = 1; i < N; i += 2) {
    const y = top[j * N + i];
    if (y > FLOOR + .35) samples.push([-SIZE / 2 + (i + .5) * CELL, y, -SIZE / 2 + (j + .5) * CELL]);
  }
  const revealed = heightAt => samples.filter(([x, y, z]) => heightAt(x, z) < y).length / samples.length;

  const q = V(0, 0, 0);
  function raycast(ray, max = 12) {
    for (let t = .2; t < max; t += .1) { ray.at(t, q); if (q.y <= topAt(q.x, q.z)) return { distance: t }; }
    return null;
  }
  // Refaz a grade numa área quando peças saem do lugar (ou voltam).
  function retop(box) {
    const cell = v => Math.min(N - 1, Math.max(0, Math.floor((v + SIZE / 2) / CELL)));
    group.updateMatrixWorld(true);
    for (let j = cell(box.min.z); j <= cell(box.max.z); j++) for (let i = cell(box.min.x); i <= cell(box.max.x); i++) {
      down.set(V(-SIZE / 2 + (i + .5) * CELL, 8, -SIZE / 2 + (j + .5) * CELL), dir);
      const hit = down.intersectObjects(parts.filter(p => p.visible), true)[0];
      top[j * N + i] = hit ? hit.point.y : -Infinity;
    }
  }
  return { signal, revealed, raycast, topAt, retop, parts };
}
