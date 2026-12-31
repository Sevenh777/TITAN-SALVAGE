import { batchParts } from './detail.js';
// Desmontagem da cabeça: mirar num ponto, segurar e soltar fixação por fixação.
import * as THREE from 'three';
import { WORKSHOP } from './workshop.js';

export const KITS = [
  { name: 'Chave Phillips', price: 0 },
  { name: 'Parafusadeira', price: 500 },
  { name: 'Furadeira', price: 900 },
  { name: 'Serra', price: 1400 },
  { name: 'Maçarico de plasma', price: 9000 },
];
// Cabeça: as fixações saem da malha da peça, para o modelo poder ser trocado.
const HEAD = [
  { piece: 'viseira', label: 'Viseira', what: 'Parafuso', kit: 0, time: 2.2, reward: 600, type: 'screw', n: 4 },
  { piece: 'laterais', label: 'Laterais', what: 'Porca', kit: 1, time: 1.4, reward: 1000, type: 'bolt', n: 6 },
  { piece: 'crista', label: 'Crista', what: 'Rebite', kit: 2, time: 1.9, reward: 1500, type: 'rivet', n: 4 },
  { piece: 'núcleo da cabeça', label: 'Cabeça', what: 'Cabo', kit: 3, time: 2.8, reward: 3000, type: 'cable', n: 3 },
];

// Resto do robô, na ordem de desmonte: [peça, nome, camadas de ferramenta, fixações por camada].
const sides = (base, female, kits, n) => [['esquerdo', 'esquerda'], ['direito', 'direita']]
  .map(([m, f]) => [`${base} ${m}`, `${base[0].toUpperCase()}${base.slice(1)} ${female ? f : m}`, kits, n]);
const BODY = [['pescoço', 'Pescoço', [1], 5],
  ...sides('mão', true, [0, 1], 4), ...sides('antebraço', false, [1, 2], 6), ...sides('braço', false, [2, 3], 6), ...sides('ombro', false, [1, 3], 5),
  ...sides('pé', false, [0, 1], 5), ...sides('perna', true, [2, 3], 6), ...sides('coxa', true, [2, 3], 6),
  ['quadril', 'Quadril', [2, 4], 6], ['abdômen', 'Abdômen', [1, 4], 7], ['peito', 'Peito e reator', [1, 2, 3, 4], 8]];
const KIND = [
  { what: 'Parafuso', type: 'screw', time: 1.8 }, { what: 'Porca', type: 'bolt', time: 1.4 }, { what: 'Rebite', type: 'rivet', time: 1.9 },
  { what: 'Cabo', type: 'cable', time: 2.4 }, { what: 'Solda', type: 'weld', time: 3 },
];
const PAY = [90, 140, 220, 330, 520]; // por fixação

// Escolhe pontos espalhados nas faces acessíveis da peça, de cima e dos lados.
function surfaces(piece, standing) {
  const box = new THREE.Box3().setFromObject(piece), ray = new THREE.Raycaster(), found = [];
  if (box.isEmpty()) return found;
  const size = box.getSize(new THREE.Vector3()), dirs = [
    [new THREE.Vector3(0, -1, 0), 'y', 'xz'],
    [new THREE.Vector3(0, 0, -1), 'z', 'xy'],
    [new THREE.Vector3(0, 0, 1), 'z', 'xy'],
    [new THREE.Vector3(-1, 0, 0), 'x', 'yz'],
    [new THREE.Vector3(1, 0, 0), 'x', 'yz'],
  ];
  for (const [dir, axis] of dirs) {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const u = (i + .5) / 12, v = (j + .5) / 12, o = box.getCenter(new THREE.Vector3());
      if (axis === 'y') { o.x = box.min.x + size.x * u; o.z = box.min.z + size.z * v; o.y = dir.y < 0 ? box.max.y + 2 : box.min.y - 2; }
      else if (axis === 'z') { o.x = box.min.x + size.x * u; o.y = box.min.y + size.y * v; o.z = dir.z < 0 ? box.max.z + 2 : box.min.z - 2; }
      else { o.z = box.min.z + size.z * u; o.y = box.min.y + size.y * v; o.x = dir.x < 0 ? box.max.x + 2 : box.min.x - 2; }
      ray.set(o, dir);
      const hit = ray.intersectObjects(standing, true)[0];
      if (hit && (hit.object.parent === piece || hit.object === piece)) found.push(hit.point);
    }
  }
  return found;
}
function spots(candidates, count, used) {
  const top = Math.max(...candidates.map(p => p.y)), high = candidates.slice(), picked = [];
  while (picked.length < count && high.length) {
    let best = null, score = -Infinity;
    for (const p of high) {
      const near = Math.min(9, ...[...picked, ...used].map(q => Math.hypot(p.x - q.x, p.z - q.z))), s = near + (p.y - top) * .25;
      if (near > .35 && s > score) { score = s; best = p; }
    }
    if (!best) break;
    picked.push(best);
  }
  return picked.map(p => p.clone().add(new THREE.Vector3(0, .035, 0)));
}

export function createDismantle(scene, camera, { terrain, robot, sound, hint, onProgress, onPiece }) {
  const std = (color, roughness = .5, metalness = .6) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const chrome = std('#c5d0d4', .25, .9), dark = std('#1d2024', .6, .5), orange = std('#d9622b', .5, .3), red = std('#b23b2e', .45, .2),
    yellow = std('#e0a52b', .5, .3), hot = new THREE.MeshBasicMaterial({ color: '#ff8a2a' }), flame = new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: .85 }), blue = std('#2f6f8f', .5, .3), leather = std('#7a4a2a', .8, 0), cableMat = std('#c4622d', .75, .2);
  const mark = new THREE.MeshBasicMaterial({ color: '#48ecff', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m;
  }
  const cyl = (r, h, s = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // Etapas e fixações. No GLB, os alvos são os parafusos, grampos e pontos do modelo.
  const byName = name => robot.parts.find(p => p.name === name);
  robot.parts.forEach(p => p.updateMatrixWorld(true));
  const STAGES = [];
  const glb = robot.source === 'glb' && robot.points && Object.keys(robot.points).length > 8;
  function boltCenters(mesh) {
    if (!mesh?.geometry?.attributes?.position) return [];
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.attributes.position, clusters = [];
    for (let i = 0; i < pos.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const hit = clusters.find(c => c.center.distanceTo(p) < 1.35);
      if (!hit) clusters.push({ center: p, n: 1 });
      else { hit.center.multiplyScalar(hit.n).add(p).divideScalar(++hit.n); }
    }
    return clusters.map(c => c.center);
  }
  function meshCenter(name) {
    const mesh = robot.named?.(name);
    if (!mesh) return null;
    const box = new THREE.Box3().setFromObject(mesh);
    return box.isEmpty() ? null : box.getCenter(new THREE.Vector3());
  }
  if (glb) {
    const armor = [
      ['shoulder_armor_L', 'Ombreira esquerda', 0], ['shoulder_armor_R', 'Ombreira direita', 0],
      ['upper_arm_armor_L', 'Braçadeira esquerda', 0], ['upper_arm_armor_R', 'Braçadeira direita', 0],
      ['forearm_armor_L', 'Antebraço esquerdo · placa', 1], ['forearm_armor_R', 'Antebraço direito · placa', 1],
      ['cannon_emitter_L', 'Canhão esquerdo', 1], ['cannon_emitter_R', 'Canhão direito', 1],
      ['torso_armor_chest_L', 'Peitoral esquerdo', 1], ['torso_armor_chest_R', 'Peitoral direito', 1],
      ['torso_armor_collar', 'Gola', 1], ['torso_armor_back_fins', 'Aletas', 2],
      ['pelvis_armor_front', 'Quadril · frente', 2], ['pelvis_armor_rear', 'Quadril · costas', 2],
      ['thigh_armor_L', 'Coxa esquerda · placa', 2], ['thigh_armor_R', 'Coxa direita · placa', 2],
      ['knee_armor_L', 'Joelheira esquerda', 1], ['knee_armor_R', 'Joelheira direita', 1],
      ['shin_armor_L', 'Canela esquerda · placa', 2], ['shin_armor_R', 'Canela direita · placa', 2],
    ];
    for (const [node, label, kit] of armor) {
      const bolts = boltCenters(robot.named('bolts_' + node));
      const point = robot.points[node];
      const spots = [...bolts, point].filter(Boolean).map(v => ({ at: v.clone(), turn: new THREE.Quaternion(), node }));
      if (!spots.length) continue;
      STAGES.push({ piece: node, label, kit, what: 'Parafuso', type: 'bolt', time: 1.5, reward: spots.length * PAY[kit], spots, hide: [node, 'bolts_' + node], glb: true });
    }
    const limbs = [
      ['hand_L', 'Mão esquerda', 1, ['bolts_hand_L', 'clamp_wrist_L', 'connector_wrist_L']],
      ['hand_R', 'Mão direita', 1, ['bolts_hand_R', 'clamp_wrist_R', 'connector_wrist_R']],
      ['forearm_L', 'Antebraço esquerdo', 2, ['clamp_elbow_L', 'connector_elbow_L']],
      ['forearm_R', 'Antebraço direito', 2, ['clamp_elbow_R', 'connector_elbow_R']],
      ['upper_arm_L', 'Braço esquerdo', 3, ['clamp_shoulder_L', 'connector_shoulder_L']],
      ['upper_arm_R', 'Braço direito', 3, ['clamp_shoulder_R', 'connector_shoulder_R']],
      ['shoulder_L', 'Ombro esquerdo', 2, []], ['shoulder_R', 'Ombro direito', 2, []],
      ['foot_L', 'Pé esquerdo', 1, ['bolts_foot_L', 'clamp_ankle_L', 'connector_ankle_L']],
      ['foot_R', 'Pé direito', 1, ['bolts_foot_R', 'clamp_ankle_R', 'connector_ankle_R']],
      ['shin_L', 'Perna esquerda', 3, ['clamp_knee_L', 'connector_knee_L']],
      ['shin_R', 'Perna direita', 3, ['clamp_knee_R', 'connector_knee_R']],
      ['thigh_L', 'Coxa esquerda', 3, ['clamp_hip_L', 'connector_hip_L']],
      ['thigh_R', 'Coxa direita', 3, ['clamp_hip_R', 'connector_hip_R']],
      ['head', 'Cabeça', 3, ['bolts_head', 'clamp_neck', 'connector_neck']],
      ['neck', 'Pescoço', 2, []],
      ['pelvis', 'Quadril', 3, []],
      ['torso', 'Tronco', 4, ['clamp_waist', 'connector_waist']],
    ];
    for (const [node, label, kit, hardware] of limbs) {
      const spots = [];
      for (const name of hardware) {
        if (name.startsWith('bolts_')) boltCenters(robot.named(name)).forEach(v => spots.push({ at: v, turn: new THREE.Quaternion(), node: name }));
        else { const c = meshCenter(name); if (c) spots.push({ at: c, turn: new THREE.Quaternion(), node: name }); }
      }
      if (robot.points[node]) spots.push({ at: robot.points[node].clone(), turn: new THREE.Quaternion(), node: 'dismantle_point_' + node, point: true });
      if (!spots.length) continue;
      STAGES.push({ piece: node, label, kit, what: hardware.some(n => n.startsWith('clamp_')) ? 'Grampo' : 'Ponto', type: 'bolt', time: 1.7, reward: spots.length * PAY[kit], spots, hide: [node, ...hardware], glb: true });
    }
    const coreSpots = boltCenters(robot.named('bolts_chest_core')).map(v => ({ at: v, turn: new THREE.Quaternion(), node: 'bolts_chest_core' }));
    if (robot.points.chest_core) coreSpots.push({ at: robot.points.chest_core.clone(), turn: new THREE.Quaternion(), node: 'dismantle_point_chest_core', point: true });
    STAGES.push({ piece: 'chest_core', label: 'Núcleo do peito', kit: 4, what: 'Solda', type: 'weld', time: 2.6, reward: Math.max(1, coreSpots.length) * PAY[4], spots: coreSpots.length ? coreSpots : [{ at: meshCenter('chest_core') || new THREE.Vector3(), turn: new THREE.Quaternion() }], hide: ['chest_core', 'bolts_chest_core'], glb: true });
  } else {
    const standingAll = robot.parts.filter(p => p.children.length);
    for (const s of HEAD) {
      const piece = byName(s.piece), candidates = surfaces(piece, standingAll);
      const at = spots(candidates.length ? candidates : [new THREE.Box3().setFromObject(piece).getCenter(new THREE.Vector3())], s.n, []);
      STAGES.push({ ...s, spots: at.map(v => ({ at: v, turn: new THREE.Quaternion() })) });
    }
    const standing = robot.parts.filter(p => !HEAD.some(s => s.piece === p.name));
    for (const [name, label, kits, n] of BODY) {
      const piece = byName(name), used = [];
      const host = piece.children.length ? piece : (byName('peito') || byName('quadril'));
      const candidates = surfaces(host, standing);
      for (const k of kits) {
        const at = spots(candidates.length ? candidates : [new THREE.Box3().setFromObject(host).getCenter(new THREE.Vector3())], n, used); used.push(...at);
        STAGES.push({ piece: name, label, kit: k, ...KIND[k], reward: at.length * PAY[k], spots: at.map(v => ({ at: v, turn: new THREE.Quaternion() })) });
      }
      standing.splice(standing.indexOf(piece), 1);
    }
  }
  const pieces = STAGES.map(s => glb ? (robot.named(s.piece) || byName('peito')) : byName(s.piece)), areas = pieces.map(p => new THREE.Box3().setFromObject(p));
  const order = [...new Set(pieces)];
  const holder = new THREE.Group(); scene.add(holder);
  const fasteners = STAGES.flatMap((stage, n) => stage.spots.map((spot, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); holder.add(g); g.add(body);
    g.position.copy(spot.at); g.quaternion.copy(spot.turn);
    if (stage.glb) {
      // O modelo já traz o parafuso ou o grampo; aqui só o alvo de mira.
      if (spot.point) add(body, new THREE.SphereGeometry(.16, 12, 8), mark);
    } else {
    if (stage.type === 'screw') { add(body, cyl(.095, .06), chrome); add(body, box(.13, .02, .028), dark, 0, .032, 0); add(body, box(.028, .02, .13), dark, 0, .032, 0); }
    if (stage.type === 'bolt') { add(body, cyl(.13, .05), dark, 0, -.01, 0); add(body, cyl(.095, .11, 6), chrome, 0, .045, 0); add(body, cyl(.04, .14, 8), dark, 0, .05, 0); }
    }
    if (stage.type === 'rivet') add(body, new THREE.SphereGeometry(.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), chrome);
    if (!stage.glb && stage.type === 'weld') { add(body, box(.5, .035, .09), dark); add(body, box(.46, .045, .035), hot); }
    let halves = null;
    if (!stage.glb && stage.type === 'cable') {
      // Cabo grosso em duas metades que se abrem no corte; na cabeça liga ao pescoço.
      const ends = n === 3 ? [[0, -.12, .48], [0, -.45, -.55]] : [[.42, .02, 0], [-.42, .02, 0]];
      halves = ends.map(end => {
        const d = new THREE.Vector3(...end), m = add(body, cyl(.09, d.length(), 12), cableMat, d.x / 2, d.y / 2, d.z / 2);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); m.userData.home = m.position.clone(); return m;
      });
    }
    const ring = add(g, new THREE.RingGeometry(.15, .19, 24), mark, 0, stage.type === 'cable' ? .14 : .045, 0, -Math.PI / 2);
    ring.castShadow = false;
    return { id: stage.glb ? `${stage.piece}:${i}` : `${n}.${i}`, stage: n, g, body, ring, halves, pos: g.position, p: 0, done: false, node: spot.node };
  }));

  // Ferramentas na mão: a ponta fica na origem e o cabo vai para +Z.
  function hand(g, x, y, z) {
    const h = new THREE.Group(); h.position.set(x, y, z); g.add(h);
    for (let i = 0; i < 4; i++) add(h, new THREE.CapsuleGeometry(.022, .08, 4, 8), leather, -.05, -.05 + i * .035, 0, 0, 0, 1.35);
    add(h, new THREE.SphereGeometry(.07, 14, 10), leather, .03, 0, .02);
    add(h,cyl(.074,.074),dark,.055,-.032,.103,1.1,.2);
    add(h,cyl(.076,.019),yellow,.06,-.048,.135,1.1,.2);
    for(let i=0;i<4;i++) add(h,box(.041,.025,.03),dark,-.074,-.05+i*.035,.017);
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
    for (let i=0;i<4;i++) add(g,cyl(.087,.012),dark,0,0,.34+.026*i,Math.PI/2);
    add(g,cyl(.079,.027),chrome,0,0,.275+len,Math.PI/2);
    add(g,box(.038,.015,.082),mark,0,.086,.18+len);
    add(g,box(.13,.03,.16),dark,0,-.35,.25+len);
    hand(g, 0, -.16, .22 + len);
    return { g, spin };
  }
  function screwdriver() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, cyl(.016, .34), chrome, 0, 0, .17, Math.PI / 2);
    add(spin, cyl(.055, .24, 8), red, 0, 0, .46, Math.PI / 2); add(spin, cyl(.062, .05, 8), dark, 0, 0, .36, Math.PI / 2);
    add(spin,cyl(.056,.038,12),dark,0,0,.59,Math.PI/2);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      add(spin,cyl(.008,.17,6),dark,Math.sin(a)*.05,Math.cos(a)*.05,.48,Math.PI/2);
    }
    add(spin,cyl(.021,.046,12),yellow,0,0,.312,Math.PI/2);
    hand(g, 0, 0, .47);
    return { g, spin };
  }
  function saw() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, box(.012, .07, .46), chrome, 0, 0, .2);
    for (let i = 0; i < 11; i++) add(spin, cyl(0, .03, 4, .018), chrome, 0, -.045, .01 + i * .038, Math.PI);
    add(g, box(.14, .18, .34), yellow, 0, .03, .58); add(g, box(.1, .1, .1), dark, 0, .02, .39);
    add(g, box(.07, .2, .09), dark, 0, -.1, .72, -.3);
    for(let i=0;i<5;i++) add(g,box(.147,.077,.014),dark,0,.047,.535+.033*i,.18);
    add(g,box(.17,.22,.024),dark,0,.028,.425);
    add(g,box(.1,.025,.23),dark,0,.13,.6);
    hand(g, 0, -.1, .72);
    return { g, spin };
  }
  function torch() {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    add(spin, cyl(0, .12, 10, .03), flame, 0, 0, .04, -Math.PI / 2);
    add(g, cyl(.035, .16), chrome, 0, 0, .18, Math.PI / 2); add(g, cyl(.06, .34), dark, 0, 0, .42, Math.PI / 2);
    add(g, cyl(.075, .08), yellow, 0, 0, .3, Math.PI / 2); add(g, cyl(.02, .5, 8), cableMat, 0, -.14, .7, 1.1);
    for(let i=0;i<6;i++) add(g,cyl(.045,.012),i===2?flame:dark,0,0,.13+.021*i,Math.PI/2);
    add(g,cyl(.07,.045),blue,0,0,.58,Math.PI/2);
    hand(g, 0, -.04, .48);
    return { g, spin };
  }
  const models = [screwdriver(), pistol(blue, .24, .025), pistol(orange, .32, .035), saw(), torch()];
  for (const m of models) { batchParts(m.g); batchParts(m.spin); m.g.visible = false; scene.add(m.g); }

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

  // Peça guardada: uma cópia pequena fica exposta nos dois lados da oficina.
  function trophy(piece) {
    if (!piece.isMesh && !piece.children.length) return;
    const k = order.indexOf(piece), i = k % 12, copy = piece.clone(); copy.visible = true; copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(.34);
    const box3 = new THREE.Box3().setFromObject(copy), c = box3.getCenter(new THREE.Vector3());
    copy.position.set(WORKSHOP.x + (k < 12 ? -1 : 1) * (6 + (i % 4) * 3.3) - c.x, .08 - box3.min.y, 25 + (i >> 2) * 4 - c.z);
    trophies.add(copy);
  }
  function refresh() {
    const c = current();
    for (const f of fasteners) {
      f.g.visible = !f.done && f.stage === c;
      f.ring.visible = active && f.g.visible;
    }
  }
  // A peça só sai quando a última camada dela termina.
  const gone = n => fasteners.every(f => pieces[f.stage] !== pieces[n] || f.done);
  function finishStage(n, silent) {
    if (gone(n) && !silent && !sound.gentle) {
      const copy=pieces[n].clone(), center=areas[n].getCenter(new THREE.Vector3());
      const lift=new THREE.Group();lift.position.copy(center);copy.position.sub(center);
      lift.add(copy);scene.add(lift);departing={lift,center,t:0};
    }
    if (gone(n)) {
      if (STAGES[n].hide) for (const name of STAGES[n].hide) robot.showNode?.(name, false);
      else pieces[n].visible = false;
      if (!areas[n].isEmpty()) robot.retop(areas[n]);
      trophy(pieces[n]);
    }
    if (!silent) { sound.clank(); onPiece(STAGES[n], gone(n)); }
  }
  function release(f) {
    f.done = true; f.ring.visible = false; spark(f.pos, 8); sound.release(kit); sound.motor(0);
    if (leaving) leaving.f.g.visible = false;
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
  let departing;
  function update(dt, holding, shopping=false) {
    if (departing) {
      const d=departing, u=Math.min(1,d.t+=dt*1.45);
      d.lift.position.y=d.center.y+.42*Math.sin(u*Math.PI)+u*u*.6;
      d.lift.rotation.y=.26*u;d.lift.scale.setScalar(1-u*u);
      if(u===1){scene.remove(d.lift);departing=null;}
    }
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
    mark.opacity = sound.gentle ? .85 : .76 + .21 * Math.sin(time * 3.5);
    models.forEach((m, i) => m.g.visible = active && !shopping && i === kit);
    if (shopping && active) {
      tapped=0; sound.motor(0); label.textContent=''; aim.classList.remove('working');
      return;
    }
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
    if (!m.placed) { m.g.position.copy(rest); m.placed = true; }
    if (working) {
      up.copy(camera.position).sub(t.pos).normalize().add(new THREE.Vector3(0, 1.4, 0)).normalize();
      if (stage.type === 'cable') up.set(camera.position.x - t.pos.x, .9, camera.position.z - t.pos.z).normalize();
      goal.copy(t.pos).addScaledVector(up, stage.type === 'screw' || stage.type === 'bolt' ? .06 : .09);
      if (stage.type === 'weld') goal.x += (t.p - .5) * .44;
      if (stage.type === 'cable') goal.addScaledVector(up, -.3 + Math.sin(time * 38) * .07 - t.p * .08);
      if (kit === 1 || kit === 2) goal.x += Math.sin(time * 70) * .004;
      m.g.position.lerp(goal, 1-Math.exp(-dt*17));
      const prior = m.g.quaternion.clone();
      m.g.lookAt(m.g.position.clone().add(up));
      m.g.quaternion.slerp(prior,Math.exp(-dt*18));
      const before = t.p; t.p = Math.min(1, t.p + dt / stage.time);
      if (stage.type === 'screw' || stage.type === 'bolt') { t.body.rotation.y += dt * (kit ? 16 : 5); t.body.position.y = t.p * .12; m.spin.rotation.z -= dt * (kit ? 30 : 5); }
      else if (stage.type === 'rivet') { m.spin.rotation.z -= dt * 40; t.body.scale.set(1, 1 - t.p * .7, 1); if (Math.random() < dt * 25) spark(t.pos, 2); }
      else if (stage.type === 'cable') spark(t.pos, Math.random() < dt * 40 ? 3 : 0);
      else { m.spin.scale.setScalar(.8 + Math.random() * .5); if (Math.random() < dt * 40) spark(goal, 3); if (t.body.children[1]) t.body.children[1].scale.x = 1 - t.p * .9; }
      sound.motor([0, 190, 130, 75, 340][kit]);
      if (kit === 0 && (before * 7 | 0) !== (t.p * 7 | 0)) sound.click();
      if (t.p >= 1) release(t);
    } else {
      sound.motor(0);
      m.g.position.lerp(rest, Math.min(1, dt * 12));
      m.g.quaternion.slerp(camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.15,.25,0))),1-Math.exp(-dt*17));
      m.spin.position.z = 0;
    }
    aim.classList.toggle('working', !!t && t.p > 0 && !t.done);
    if (t) aim.style.setProperty('--p', `${Math.round(t.p * 360)}deg`);
    const left = stage ? fasteners.filter(f => f.stage === current() && !f.done).length : 0;
    label.textContent = !stage ? 'Robô desmontado!' : t ? `${stage.what} · ${Math.round(t.p * 100)}%` : `${stage.label}: faltam ${left} · ${KITS[stage.kit].name}`;
  }

  refresh();
  return {
    update,
    // Para a seta e a altura da visão: a fixação mais próxima da etapa atual.
    nearest(x, z) {
      const c = current(); if (c < 0) return null;
      let best = null, d = Infinity;
      for (const f of fasteners) if (f.stage === c && !f.done) { const v = Math.hypot(f.pos.x - x, f.pos.z - z); if (v < d) { d = v; best = f; } }
      return { distance: d, pos: best.pos, label: STAGES[c].label, kit: STAGES[c].kit };
    },
    get ready() { return current() >= 0 && kit >= STAGES[current()].kit; },
    tap() { tapped = .12; const c = current(); if (c >= 0 && !target()) hint('Mire num ponto azul e segure'); },
    setActive(on) { active = on; refresh(); if (!on) { sound.motor(0); label.textContent = ''; aim.classList.remove('working'); } },
    upgrade() { kit = Math.min(KITS.length - 1, kit + 1); },
    get nextKit() { return current() < 0 ? null : KITS[kit + 1] || null; },
    get kitName() { return KITS[kit].name; },
    get finished() { return current() < 0; },
    get fasteners() { return fasteners; },
    save: () => ({ schema: glb ? 2 : 1, kit, done: fasteners.filter(f => f.done).map(f => f.id) }),
    // Sem dados, volta ao robô inteiro.
    load(d) {
      if(departing){scene.remove(departing.lift);departing=null;}
      kit = Math.min(KITS.length - 1, Math.max(0, d?.kit || 0)); leaving = null; trophies.clear();
      const done = Array.isArray(d?.done) ? d.done : [];
      // Save antigo da desmontagem procedural: ids "0.0". Se já estava no fim, o núcleo continua obtido.
      const oldDone = done.length && done.every(id => /^\d+\.\d+$/.test(id));
      const finishedOld = oldDone && done.length >= 200;
      for (const f of fasteners) {
        f.done = finishedOld || done.includes(f.id); f.p = 0; f.body.position.set(0, 0, 0); f.body.scale.set(1, 1, 1);
        f.halves?.forEach(m => m.position.copy(m.userData.home));
        if (f.stage > 3 && f.body.children[1] && STAGES[f.stage].type === 'weld') f.body.children[1].scale.x = 1;
      }
      for (const piece of order) {
        const n = pieces.indexOf(piece), was = !piece.visible;
        piece.visible = true;
        if (STAGES[n]?.hide) for (const name of STAGES[n].hide) robot.showNode?.(name, true);
        if (gone(n)) finishStage(n, true); else if (was) robot.retop(areas[n]);
      }
      refresh();
    },
  };
}
