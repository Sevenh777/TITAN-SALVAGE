// Carrega o Titã em GLB e agrupa as malhas pelos nomes das peças do jogo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FLOOR } from './terrain.js';

export const MODEL_URLS = ['./assets/models/titan.glb', './models/titan.glb', './titan.glb'];

// Nomes do jogo (saves e desmontagem) e apelidos aceitos no arquivo.
export const PART_ORDER = [
  'viseira', 'laterais', 'crista', 'núcleo da cabeça', 'pescoço', 'peito', 'abdômen', 'quadril',
  'ombro esquerdo', 'ombro direito', 'braço esquerdo', 'braço direito', 'antebraço esquerdo', 'antebraço direito',
  'mão esquerdo', 'mão direito', 'coxa esquerdo', 'coxa direito', 'perna esquerdo', 'perna direito', 'pé esquerdo', 'pé direito',
];

const SIDE = { esquerdo: ['l', 'left', 'esquerdo', 'esquerda'], direito: ['r', 'right', 'direito', 'direita'] };
const ALIAS = {
  'viseira': ['visor', 'viseira', 'head_visor', 'faceplate'],
  'laterais': ['laterais', 'head_sides', 'ears', 'head_side'],
  'crista': ['crest', 'crista', 'head_crest', 'horn'],
  'núcleo da cabeça': ['head', 'helmet', 'núcleo da cabeça', 'cabeca', 'cabeça', 'skull'],
  'pescoço': ['neck', 'pescoço', 'pescoco'],
  'peito': ['torso', 'chest', 'peito', 'body', 'chest_core', 'core'],
  'abdômen': ['abdomen', 'abdômen', 'abdomen_armor', 'waist', 'stomach', 'belly'],
  'quadril': ['hips', 'pelvis', 'quadril', 'hip'],
  'ombro esquerdo': ['shoulder_l', 'shoulder.l', 'l_shoulder', 'ombro_esquerdo', 'pauldron_l', 'shoulder_armor_l'],
  'ombro direito': ['shoulder_r', 'shoulder.r', 'r_shoulder', 'ombro_direito', 'pauldron_r', 'shoulder_armor_r'],
  'braço esquerdo': ['upper_arm_l', 'upperarm_l', 'arm_l', 'l_upper_arm', 'braço_esquerdo', 'upper_arm_armor_l'],
  'braço direito': ['upper_arm_r', 'upperarm_r', 'arm_r', 'r_upper_arm', 'braço_direito', 'upper_arm_armor_r'],
  'antebraço esquerdo': ['forearm_l', 'lower_arm_l', 'l_forearm', 'antebraço_esquerdo', 'forearm_armor_l', 'cannon_emitter_l'],
  'antebraço direito': ['forearm_r', 'lower_arm_r', 'r_forearm', 'antebraço_direito', 'forearm_armor_r', 'cannon_emitter_r'],
  'mão esquerdo': ['hand_l', 'l_hand', 'mão_esquerdo', 'mao_l'],
  'mão direito': ['hand_r', 'r_hand', 'mão_direito', 'mao_r'],
  'coxa esquerdo': ['thigh_l', 'upper_leg_l', 'l_thigh', 'coxa_esquerdo', 'thigh_armor_l'],
  'coxa direito': ['thigh_r', 'upper_leg_r', 'r_thigh', 'coxa_direito', 'thigh_armor_r'],
  'perna esquerdo': ['shin_l', 'calf_l', 'lower_leg_l', 'leg_l', 'l_shin', 'perna_esquerda', 'perna_esquerdo', 'shin_armor_l', 'knee_armor_l'],
  'perna direito': ['shin_r', 'calf_r', 'lower_leg_r', 'leg_r', 'r_shin', 'perna_direita', 'perna_direito', 'shin_armor_r', 'knee_armor_r'],
  'pé esquerdo': ['foot_l', 'l_foot', 'pé_esquerdo', 'pe_l'],
  'pé direito': ['foot_r', 'r_foot', 'pé_direito', 'pe_r'],
};

const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[\s-]+/g, '_');

function sideOf(name) {
  const n = '_' + norm(name) + '_';
  if (SIDE.direito.some(s => n.includes('_' + s + '_') || n.endsWith('_' + s))) return 'direito';
  if (SIDE.esquerdo.some(s => n.includes('_' + s + '_') || n.endsWith('_' + s))) return 'esquerdo';
  return null;
}

function matchPart(name) {
  const n = norm(name);
  if (!n || n === 'titan_root' || n === 'scene') return null;
  for (const part of PART_ORDER) {
    if (norm(part) === n) return part;
    if ((ALIAS[part] || []).some(a => n === norm(a) || n.startsWith(norm(a) + '_') || n.endsWith('_' + norm(a)))) return part;
  }
  if (/finger|thumb|polegar|indicador|dedo/.test(n)) {
    const side = sideOf(name) || 'direito';
    return side === 'esquerdo' ? 'mão esquerdo' : 'mão direito';
  }
  if (/chest_core|reactor|reator/.test(n)) return 'peito';
  if (/cannon/.test(n)) return sideOf(name) === 'esquerdo' ? 'antebraço esquerdo' : 'antebraço direito';
  if (/knee_armor/.test(n)) return sideOf(name) === 'direito' ? 'perna direito' : 'perna esquerdo';
  return null;
}

function resolvePart(obj) {
  for (let o = obj; o; o = o.parent) {
    const part = matchPart(o.name);
    if (part) return part;
  }
  return null;
}

function nodeName(mesh) {
  if (mesh.name && !/_mesh(_\d+)?$/.test(mesh.name)) return mesh.name;
  for (let o = mesh.parent; o; o = o.parent) {
    if (o.name && !/_mesh(_\d+)?$/.test(o.name) && o.name !== 'titan_root') return o.name;
  }
  return mesh.name;
}
function bake(mesh) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  const mat = mesh.material;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  m.name = nodeName(mesh);
  m.userData.node = m.name;
  return m;
}

function findTip(root) {
  let tip = null, best = -Infinity;
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh) return;
    const named = /finger_.*_r_3|finger_middle_r/.test(norm(o.name) + '_' + norm(o.parent?.name));
    if (!named && resolvePart(o) !== 'mão direito') return;
    box.setFromObject(o);
    if (box.max.y > best) {
      best = box.max.y;
      tip = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    }
  });
  if (tip) return tip;
  const all = new THREE.Box3().setFromObject(root);
  return new THREE.Vector3((all.min.x + all.max.x) / 2, all.max.y, (all.min.z + all.max.z) / 2);
}

function fit(root) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  const height = Math.max(.01, box.max.y - box.min.y);
  const feetY = FLOOR + .55, tipY = 8.52;
  root.scale.multiplyScalar((tipY - feetY) / height);
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  // Centraliza o corpo na mina; a pista da areia segue a ponta real do dedo.
  root.position.x -= (box.min.x + box.max.x) / 2;
  root.position.z -= (box.min.z + box.max.z) / 2;
  let tip = findTip(root);
  root.position.y += tipY - tip.y;
  root.updateMatrixWorld(true);
  tip = findTip(root);
  // A ponta fica perto do meio da duna, com folga para o corpo inteiro.
  root.position.x += 1.5 - tip.x;
  root.position.z += 1.2 - tip.z;
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  const limit = 30;
  if (box.max.x > limit) root.position.x -= box.max.x - limit;
  if (box.min.x < -limit) root.position.x += -limit - box.min.x;
  if (box.max.z > limit) root.position.z -= box.max.z - limit;
  if (box.min.z < -limit) root.position.z += -limit - box.min.z;
  root.updateMatrixWorld(true);
  return findTip(root);
}

async function fetchFirst(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) return url;
    } catch {}
    try {
      const res = await fetch(url);
      if (res.ok) return url;
    } catch {}
  }
  return null;
}

export async function loadTitanGlb(urls = MODEL_URLS) {
  const url = await fetchFirst(urls);
  if (!url) return null;
  const gltf = await new GLTFLoader().loadAsync(url);
  const source = gltf.scene;
  source.updateMatrixWorld(true);
  const tip = fit(source);
  const points = {};
  source.traverse(o => {
    if (!o.name.startsWith('dismantle_point_')) return;
    const p = new THREE.Vector3();
    o.getWorldPosition(p);
    points[o.name.slice(16)] = p;
  });

  const group = new THREE.Group();
  const parts = PART_ORDER.map(name => { const g = new THREE.Group(); g.name = name; group.add(g); return g; });
  const byName = Object.fromEntries(parts.map(p => [p.name, p]));
  let mapped = 0;
  source.traverse(o => {
    if (!o.isMesh) return;
    const part = resolvePart(o) || 'peito';
    byName[part].add(bake(o));
    if (resolvePart(o)) mapped++;
  });
  if (mapped < 8) return null;

  group.userData.source = url;
  group.userData.tip = tip;
  return { group, parts, tip, points };
}
