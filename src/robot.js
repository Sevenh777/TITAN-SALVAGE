// Titã colossal em pé, com o braço direito erguido. O visual vem de um GLB
// quando o arquivo existe; senão, um modelo procedural de reserva.
// Cada parte é um grupo próprio, para revelar e desmontar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SIZE, FLOOR, FINGER } from './terrain.js';
import { loadTitanGlb, PART_ORDER } from './titan-glb.js';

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

function buildFallback() {
  const group = new THREE.Group();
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
  function rod(p, a, b, r, mat) {
    const d = b.clone().sub(a), m = add(p, cyl(r, d.length(), 12), mat);
    m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  const piston = (p, a, b, r = .16) => { const mid = a.clone().lerp(b, .55); rod(p, a, mid, r, frame); rod(p, mid, b, r * .6, chrome); for (const q of [a, b]) add(p, new THREE.SphereGeometry(r * 1.35, 10, 8), rubber, q.x, q.y, q.z); };
  const cable = (p, pts, r = .09, mat = rubber) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q))), 24, r, 7), mat);
  const bolts = (p, pts, r = .11) => pts.forEach(([x, y, z]) => add(p, cyl(r, .14, 8), chrome, x, y, z));
  const vent = (p, x, y, z, n, w) => { for (let i = 0; i < n; i++) add(p, box(w, .14, .16, .04), rubber, x, y - i * .28, z, .15); };
  function joint(p, at, r) {
    add(p, new THREE.SphereGeometry(r * .8, 18, 12), frame, at.x, at.y, at.z);
    add(p, cyl(r * .62, r * 2.1, 22), ivory, at.x, at.y, at.z, 0, 0, Math.PI / 2);
    add(p, cyl(r * .34, r * 2.3, 16), orange, at.x, at.y, at.z, 0, 0, Math.PI / 2);
    add(p, new THREE.TorusGeometry(r * .66, .07, 8, 30), glow, at.x, at.y, at.z, Math.PI / 2);
  }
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

  // Pose de batalha: pés no fundo, cabeça abaixo da mão erguida, dedo na superfície.
  const headPiece = name => { const g = part(name); g.position.set(.15, -2.35, 1.55); g.rotation.set(.08, .04, -.05); return g; };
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
  rod(neck, V(.1, -4.55, 1.15), V(.15, -3.15, 1.45), .75, frame);
  for (let i = 0; i < 4; i++) add(neck, new THREE.TorusGeometry(.92, .13, 8, 28), rubber, .12, -4.35 + i * .28, 1.2 + i * .06, Math.PI / 2);
  for (const s of [-1, 1]) piston(neck, V(s * .95, -4.7, .7), V(s * 1.55, -3.2, 1.5), .16);

  const chest = part('peito');
  add(chest, box(6.6, 4.6, 2.3, .6), frame, 0, -8.3, .35);
  for (const s of [-1, 1]) {
    add(chest, box(2.75, 3.3, .85, .3), teal, s * 2.05, -7.55, 1.35, s * -.08, s * .07, 0);
    add(chest, box(2.1, 1.5, .32, .12), ivory, s * 2.05, -6.7, 1.72, s * -.1, s * .12, 0);
    add(chest, box(.14, 2.6, .12, .04), glow, s * .95, -7.7, 1.78, 0, s * .1);
    vent(chest, s * 2.3, -8.5, 1.7, 5, 1.3);
    bolts(chest, [[s * 1.0, -6.45, 1.82], [s * 3.1, -6.55, 1.78], [s * 3.1, -9.4, 1.7], [s * 1.0, -9.35, 1.74]], .13);
    cable(chest, [[s * .7, -9.5, .4], [s * 1.6, -10.4, .7], [s * 1.1, -11.5, .35], [s * .8, -12.4, .1]], .14);
    add(chest, box(1.5, 4.0, 1.7, .4), ivory, s * 3.55, -8.4, .2, 0, s * .06, s * -.12);
  }
  add(chest, cyl(1.05, .5, 36), frame, 0, -7.7, 1.55, Math.PI / 2);
  add(chest, new THREE.TorusGeometry(.8, .15, 12, 40), chrome, 0, -7.7, 1.82);
  add(chest, cyl(.56, .2, 32), glow, 0, -7.7, 1.92, Math.PI / 2);
  for (let i = 0; i < 6; i++) add(chest, box(.16, .75, .2, .04), orange, Math.sin(i * Math.PI / 3) * .95, -7.7 + Math.cos(i * Math.PI / 3) * .95, 1.88, 0, 0, i * Math.PI / 3);
  add(chest, box(3.2, .8, .45, .15), orange, 0, -6.15, 1.7, .15);

  const belly = part('abdômen');
  rod(belly, V(0, -11.1, .2), V(0, -15.1, .05), .7, frame);
  for (let i = 0; i < 4; i++) {
    const y = -11.55 - i * .85, w = 3.5 - i * .25;
    add(belly, box(w, .68, .6, .22), i % 2 ? teal : ivory, 0, y, 1.15);
    add(belly, box(w * .9, .4, 1.1, .12), rubber, 0, y, .15);
    bolts(belly, [[-w * .38, y, 1.48], [w * .38, y, 1.48]]);
  }
  for (const s of [-1, 1]) piston(belly, V(s * 2.0, -11.2, .55), V(s * 1.6, -14.9, .4), .24);

  const hips = part('quadril');
  add(hips, box(4.6, 2.5, 2.1, .5), frame, 0, -16.7, .1);
  add(hips, box(2.0, 2.2, .6, .2), teal, 0, -16.35, 1.15);
  add(hips, box(1.2, 1.0, .25, .1), orange, 0, -16.15, 1.48);
  add(hips, box(.7, .14, .1, .03), glow, 0, -16.05, 1.62);
  for (const s of [-1, 1]) add(hips, box(1.5, 1.9, .7, .25), ivory, s * 1.95, -16.55, .85, 0, 0, s * -.18);

  for (const s of [-1, 1]) {
    const lado = s < 0 ? 'esquerdo' : 'direito';
    const shoulder = part('ombro ' + lado), sh = V(s * 5.15, -7.55, .55);
    add(shoulder, new THREE.SphereGeometry(1.35, 24, 16), frame, sh.x, sh.y, sh.z);
    add(shoulder, box(2.9, 3.2, 1.05, .42), teal, sh.x + s * .15, -6.55, .7, 0, 0, s * -.18);
    add(shoulder, box(2.3, 2.3, .5, .2), ivory, sh.x + s * .28, -5.85, .85, 0, 0, s * -.18);
    add(shoulder, box(2.4, .3, .18, .07), orange, sh.x + s * .3, -5.55, 1.15, 0, 0, s * -.18);
    add(shoulder, cyl(.5, .3, 24), frame, sh.x + s * .3, -5.45, .25, Math.PI / 2);
    add(shoulder, new THREE.TorusGeometry(.34, .06, 8, 24), glow, sh.x + s * .3, -5.28, .25);
    rod(shoulder, V(s * 3.3, -7.7, .4), sh, .55, chrome);

    if (s < 0) {
      const elbow = V(-6.55, -13.4, 1.15), wrist = V(-6.85, -18.5, 1.55);
      const upper = part('braço esquerdo'); limb(upper, V(-5.45, -8.7, .7), elbow, .85, ivory); joint(upper, elbow, .85);
      const fore = part('antebraço esquerdo'); limb(fore, elbow.clone().add(V(-.05, -.45, .1)), wrist, 1.02, teal);
      const hand = part('mão esquerdo');
      joint(hand, wrist, .6);
      add(hand, box(1.7, 1.6, .85, .25), frame, -6.95, -19.55, 1.7);
      add(hand, box(1.3, 1.15, .32, .12), teal, -6.95, -19.5, 2.15);
      add(hand, cyl(.3, .14, 20), glow, -6.95, -19.5, 2.35, Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        const x = -6.95 + (i - 1.5) * .42, a = V(x, -20.4, 1.75), b = V(x, -21.15, 1.85), c = V(x, -21.7, 1.55);
        rod(hand, a, b, .2, ivory); rod(hand, b, c, .17, frame);
        for (const q of [a, b]) add(hand, new THREE.SphereGeometry(.23, 10, 8), rubber, q.x, q.y, q.z);
      }
      rod(hand, V(-6.15, -19.35, 1.85), V(-5.55, -20.15, 2.15), .24, ivory);
    } else {
      const elbow = V(6.35, -1.35, 1.35), wrist = V(6.28, 4.15, 2.05);
      const upper = part('braço direito'); limb(upper, V(5.45, -6.55, .75), elbow, .85, ivory); joint(upper, elbow, .85);
      const fore = part('antebraço direito'); limb(fore, elbow.clone().add(V(.02, .55, .12)), wrist, 1.02, teal);
      const hand = part('mão direito');
      joint(hand, wrist, .6);
      add(hand, box(1.85, 1.55, .9, .25), frame, 6.22, 5.15, 2.15);
      add(hand, box(1.4, 1.15, .32, .12), teal, 6.22, 5.2, 2.62);
      add(hand, cyl(.3, .14, 20), glow, 6.22, 5.2, 2.82, Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        const x = 6.22 + (i - 1.5) * .42, ext = i === 1;
        const a = V(x, 5.95, 2.2), b = V(x, 6.7, 2.22), c = V(x, ext ? 7.55 : 7.15, 2.18);
        rod(hand, a, b, .2, ivory); rod(hand, b, c, .17, frame);
        for (const q of [a, b]) add(hand, new THREE.SphereGeometry(.23, 10, 8), rubber, q.x, q.y, q.z);
        if (ext) {
          rod(hand, c, V(FINGER.x, 8.42, FINGER.z), .22, ivory);
          add(hand, new THREE.SphereGeometry(.28, 12, 10), chrome, FINGER.x, 8.52, FINGER.z);
          add(hand, cyl(.2, .18, 12), orange, FINGER.x, 8.28, FINGER.z);
        }
      }
      rod(hand, V(5.35, 5.05, 2.25), V(4.75, 5.85, 2.45), .24, ivory);
    }

    const hip = V(s * 1.85, -17.7, .15), knee = V(s * 2.15, -25.6, .85), ankle = V(s * 2.25, -32.5, .35);
    const thigh = part('coxa ' + lado); joint(thigh, hip, .95); limb(thigh, hip, knee, 1.15, teal);
    const shin = part('perna ' + lado); joint(shin, knee, 1.02); limb(shin, knee, ankle, 1.05, ivory);
    add(shin, box(1.7, 1.5, .7, .3), orange, knee.x, knee.y + .35, knee.z + .85, .1);

    const foot = part('pé ' + lado);
    joint(foot, ankle, .75);
    add(foot, box(2.5, 1.2, 2.7, .35), frame, s * 2.3, -33.55, 1.15, -.08);
    add(foot, box(2.1, .5, 1.7, .18), teal, s * 2.3, -33.15, 1.55, -.08);
    add(foot, box(2.6, 1.4, .7, .25), ivory, s * 2.3, -33.85, 2.35, -.08);
    add(foot, box(1.5, .14, .14, .04), glow, s * 2.3, -33.55, 2.55);
    for (const dx of [-.75, 0, .75]) add(foot, box(.6, .9, .5, .18), rubber, s * 2.3 + dx, -34.05, 2.85, -.2);
  }

  return { group, parts };
}

function mergeParts(parts) {
  for (const p of parts) {
    const byMat = new Map(), inverse = p.matrixWorld.clone().invert(), old = [];
    p.updateMatrixWorld(true);
    p.traverse(o => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inverse.clone().multiply(o.matrixWorld));
      (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(g); old.push(o);
    });
    old.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
    p.children.slice().forEach(c => c.removeFromParent());
    for (const [mat, geos] of byMat) {
      if (!geos.length) continue;
      const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; p.add(m);
      geos.forEach(g => g.dispose());
    }
  }
}

function missingHeadBits(parts) {
  const by = n => parts.find(p => p.name === n);
  const head = by('núcleo da cabeça');
  if (!head) return;
  const box = new THREE.Box3().setFromObject(head);
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const plate = (name, w, h, d, x, y, z, color) => {
    const g = by(name); if (!g || g.children.length) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, metalness: .55, roughness: .4 }));
    m.position.set(x, y, z); m.castShadow = true; g.add(m);
  };
  plate('viseira', s.x * .7, s.y * .18, .18, c.x, c.y + s.y * .08, box.max.z + .05, '#1a1d20');
  plate('laterais', .22, s.y * .45, s.z * .4, box.min.x - .05, c.y, c.z, '#cfd2cc');
  plate('crista', .18, s.y * .55, s.z * .35, c.x, box.max.y + .2, c.z - s.z * .1, '#cc6a2c');
}

export async function createRobot(scene) {
  let built = null, source = 'reserva';
  try { built = await loadTitanGlb(); } catch { built = null; }
  if (built) source = 'glb';
  else built = buildFallback();
  const { group, parts } = built;
  const tip = built.tip || group.userData.tip || FINGER;
  scene.add(group);
  if (source !== 'glb') missingHeadBits(parts);
  for (const name of PART_ORDER) if (!parts.find(p => p.name === name)) {
    const g = new THREE.Group(); g.name = name; group.add(g); parts.push(g);
  }

  const CELL = .25, N = Math.round(SIZE / CELL), top = new Float32Array(N * N).fill(-Infinity);
  const owner = new Int16Array(N * N).fill(-1);
  group.updateMatrixWorld(true);
  if (source !== 'glb') mergeParts(parts);
  group.updateMatrixWorld(true);
  const down = new THREE.Raycaster(), dir = new THREE.Vector3(0, -1, 0), meshes = [], bounds = new THREE.Box3();
  parts.forEach((p, pi) => p.traverse(o => { if (o.isMesh) meshes.push([o, bounds.setFromObject(o).clone(), pi]); }));
  const RAY_Y = 20;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SIZE / 2 + (i + .5) * CELL, z = -SIZE / 2 + (j + .5) * CELL;
    const near = meshes.filter(([, b]) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z);
    if (!near.length) continue;
    down.set(new THREE.Vector3(x, RAY_Y, z), dir);
    const hit = down.intersectObjects(near.map(m => m[0]), false)[0];
    if (hit) { top[j * N + i] = hit.point.y; owner[j * N + i] = near.find(m => m[0] === hit.object)?.[2] ?? -1; }
  }
  const topAt = (x, z) => {
    const i = Math.floor((x + SIZE / 2) / CELL), j = Math.floor((z + SIZE / 2) / CELL);
    return i < 0 || j < 0 || i >= N || j >= N ? -Infinity : top[j * N + i];
  };

  const clue = new THREE.Group(); group.add(clue);
  const halo = document.createElement('canvas'); halo.width = halo.height = 64;
  const paint = halo.getContext('2d'), fade = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, '#baffff'); fade.addColorStop(.24, '#44faff88'); fade.addColorStop(1, '#22bbee00');
  paint.fillStyle = fade; paint.fillRect(0, 0, 64, 64);
  const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, depthWrite: false }));
  const tipX = tip.x, tipZ = tip.z;
  light.position.set(tipX, 8.62, tipZ); clue.add(light);
  let phase = 0;
  function signal(dt, heightAt) {
    phase += dt; light.scale.setScalar(1.7 + .34 * Math.sin(phase * 2));
    clue.visible = heightAt(tipX, tipZ) < 8.7;
  }

  const samples = [];
  for (let j = 1; j < N; j += 2) for (let i = 1; i < N; i += 2) {
    const y = top[j * N + i];
    if (y > FLOOR + .35) samples.push([-SIZE / 2 + (i + .5) * CELL, y, -SIZE / 2 + (j + .5) * CELL, owner[j * N + i]]);
  }
  const revealed = heightAt => samples.length ? samples.filter(([x, y, z]) => heightAt(x, z) < y).length / samples.length : 0;
  const FIND = [
    ['mão direito', 'A mão do colosso aparece.'],
    ['antebraço direito', 'O antebraço emerge da areia.'],
    ['núcleo da cabeça', 'A cabeça do Titã surge na mina.'],
    ['peito', 'O peito e o reator ficam à vista.'],
    ['coxa direito', 'As pernas do gigante aparecem.'],
    ['pé direito', 'Os pés estão no fundo da mina.'],
  ];
  function discoveries(heightAt) {
    const seen = [];
    if (heightAt(tipX, tipZ) < 8.5) seen.push('Um dedo de metal atravessa a duna.');
    for (const [name, text] of FIND) {
      const i = parts.findIndex(p => p.name === name);
      const mine = samples.filter(s => s[3] === i);
      if (mine.length && mine.filter(([x, y, z]) => heightAt(x, z) < y).length / mine.length > .18) seen.push(text);
    }
    return seen;
  }

  const q = new THREE.Vector3();
  function raycast(ray, max = 80) {
    for (let t = .2; t < max; t += .12) { ray.at(t, q); if (q.y <= topAt(q.x, q.z)) return { distance: t }; }
    return null;
  }
  function retop(box) {
    const cell = v => Math.min(N - 1, Math.max(0, Math.floor((v + SIZE / 2) / CELL)));
    group.updateMatrixWorld(true);
    for (let j = cell(box.min.z); j <= cell(box.max.z); j++) for (let i = cell(box.min.x); i <= cell(box.max.x); i++) {
      down.set(new THREE.Vector3(-SIZE / 2 + (i + .5) * CELL, RAY_Y, -SIZE / 2 + (j + .5) * CELL), dir);
      const hit = down.intersectObjects(parts.filter(p => p.visible), true)[0];
      top[j * N + i] = hit ? hit.point.y : -Infinity;
    }
  }
  // Parede: metal bem acima da areia impede atravessar o corpo.
  function blocked(x, z, feet) {
    const steel = topAt(x, z);
    return steel > feet + 1.15 && steel > FLOOR;
  }
  const named = name => {
    let found = null;
    group.traverse(o => { if (!found && (o.name === name || o.userData.node === name)) found = o; });
    return found;
  };
  const showNode = (name, on) => {
    group.traverse(o => { if (o.name === name || o.userData.node === name) o.visible = on; });
  };
  return { signal, revealed, discoveries, raycast, topAt, retop, blocked, parts, source, group, tip: { x: tipX, z: tipZ }, points: built.points || {}, named, showNode };
}
