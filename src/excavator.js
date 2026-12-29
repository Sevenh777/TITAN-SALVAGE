import { batchParts } from './detail.js';
// Escavadeira parada ao lado do jogador: gira, estende o braço e morde a areia onde a mira apontou.
import * as THREE from 'three';

const BOOM = 4.6, STICK = 4.2, PIVOT = 1.7, CYCLE = 2.5;
const smooth = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));

export function createExcavator(scene, camera, { terrain, robot, particles, sound, onRemoved, onDone, kick }) {
  const std = (color, roughness = .55, metalness = .45) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const yellow = std('#e0a52b'), dark = std('#24282c', .7), steel = std('#8d979b', .4, .75), glass = std('#20404c', .15, .8);
  function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  // Esteiras
  for (const s of [-1, 1]) {
    add(root, box(.5, .55, 2.9), dark, s * .85, .32, 0);
    for (const z of [-1.45, 0, 1.45]) add(root, new THREE.CylinderGeometry(.3, .3, .56, 16), steel, s * .85, .32, z, 0, 0, Math.PI / 2);
  }
  // Cabine giratória (frente em -Z)
  const cab = new THREE.Group(); cab.position.y = .65; root.add(cab);
  add(cab, box(1.9, .7, 2.3), yellow, 0, .4, .3);
  add(cab, box(.85, 1.05, 1), yellow, -.52, 1.25, -.1);
  add(cab, box(.87, .6, .8), glass, -.52, 1.38, -.2);
  add(cab, box(1.9, .5, .5), dark, 0, .4, 1.55);
  add(cab, new THREE.CylinderGeometry(.09, .09, .9, 10), dark, .55, 1.1, .8);
  // Braço: cada segmento se estende para -Z a partir da própria articulação.
  const boom = new THREE.Group(); boom.position.set(.3, PIVOT - .65, -.6); cab.add(boom);
  add(boom, box(.36, .46, BOOM), yellow, 0, 0, -BOOM / 2);
  add(boom, new THREE.CylinderGeometry(.09, .09, BOOM * .55, 10), steel, 0, -.36, -BOOM * .36, Math.PI / 2 - .08);
  const stick = new THREE.Group(); stick.position.z = -BOOM; boom.add(stick);
  add(stick, box(.28, .34, STICK), yellow, 0, 0, -STICK / 2);
  add(stick, new THREE.CylinderGeometry(.07, .07, STICK * .6, 10), steel, 0, .3, -STICK * .35, Math.PI / 2 + .07);
  for (const g of [boom, stick]) add(g, new THREE.CylinderGeometry(.24, .24, .55, 16), dark, 0, 0, 0, 0, 0, Math.PI / 2);
  const bucket = new THREE.Group(); bucket.position.z = -STICK; stick.add(bucket);
  add(bucket, box(1.25, .1, .9), dark, 0, -.62, .1);
  add(bucket, box(1.25, .75, .1), dark, 0, -.3, -.34, .25);
  for (const s of [-1, 1]) add(bucket, box(.08, .65, .85), dark, s * .62, -.34, .08);
  for (let i = -2; i <= 2; i++) add(bucket, new THREE.ConeGeometry(.07, .28, 6), steel, i * .24, -.64, .66, Math.PI / 2);
  const light=new THREE.MeshStandardMaterial({color:'#fff3bb',emissive:'#ffa957',emissiveIntensity:1.4});
  add(cab,box(1,.095,1.22),dark,-.52,1.825,-.1);
  add(cab,box(.79,.64,.05),glass,-.52,1.38,-.623,-.06);
  for(const side of [-1,1]) {
    add(cab,box(.19,.12,.11),light,side*.73,.54,-.87);
    for(let i=-5;i<=5;i++) add(root,box(.56,.075,.21),dark,side*.85,.607,i*.26);
    for(let i=-2;i<=2;i++) add(root,new THREE.CylinderGeometry(.216,.216,.06,12),steel,side*1.108,.31,i*.58,0,0,Math.PI/2);
    for(const seg of [boom,stick]) {
      add(seg,new THREE.CylinderGeometry(.145,.145,.08,12),steel,side*.284,0,0,0,0,Math.PI/2);
      add(seg,box(.04,.086,2.6),dark,side*(seg===boom?.18:.14),0,-2.28);
      add(seg,box(.045,.09,.53),light,side*(seg===boom?.18:.14),0,-1.55);
    }
    add(bucket,new THREE.CylinderGeometry(.155,.155,.09,12),yellow,side*.64,-.2,-.14,0,0,Math.PI/2);
  }
  for(let i=0;i<6;i++) add(cab,box(.04,.39,.085),dark,.955,.41,.5+i*.15);
  for(const g of [root,cab,boom,stick,bucket]) batchParts(g);
  const load = add(bucket, new THREE.IcosahedronGeometry(.55, 2), std('#c99255', 1, 0), 0, -.35, .1);

  const ground = (x, z) => Math.max(terrain.heightAt(x, z), robot.topAt(x, z));
  // Posição do braço em coordenadas cilíndricas: giro, distância, altura e curvatura da caçamba.
  const REST = { r: 4.2, y: 2.2, curl: -.5 };
  const arm = { yaw: 0, ...REST };
  let act = null;
  // Nível: mordida maior, caçamba maior e outra cor.
  let power = { radius: 2.1, depth: .9, size: 1 };
  function upgrade(up) { power = up; bucket.scale.setScalar(up.size); yellow.color.set(up.color); }

  function pose() {
    cab.rotation.y = arm.yaw - root.rotation.y;
    const r = Math.max(1.2, arm.r - .6), y = arm.y - PIVOT;
    const d = Math.min(BOOM + STICK - .05, Math.max(Math.abs(BOOM - STICK) + .3, Math.hypot(r, y)));
    const base = Math.atan2(y, r);
    const a = base + Math.acos(clamp01((BOOM * BOOM + d * d - STICK * STICK) / (2 * BOOM * d)));
    const elbow = Math.acos(Math.max(-1, Math.min(1, (BOOM * BOOM + STICK * STICK - d * d) / (2 * BOOM * STICK))));
    boom.rotation.x = a;
    stick.rotation.x = -(Math.PI - elbow);
    bucket.rotation.x = -(a - (Math.PI - elbow)) + arm.curl;
  }

  function spot() {
    const yaw = camera.rotation.y;
    const x = camera.position.x + Math.cos(yaw) * 5.8 - Math.sin(yaw) * 3.2;
    const z = camera.position.z - Math.sin(yaw) * 5.8 - Math.cos(yaw) * 3.2;
    return { x, z, yaw };
  }
  function place(x, z) { root.position.set(x, ground(x, z), z); }

  function setActive(on) {
    if (on && !root.visible) { const s = spot(); place(s.x, s.z); root.rotation.y = arm.yaw = s.yaw; Object.assign(arm, REST); }
    root.visible = on; act = null;
  }

  function start(target) {
    if (act) return false;
    const p = root.position, dx = target.x - p.x, dz = target.z - p.z;
    let yaw = Math.atan2(-dx, -dz);
    yaw = arm.yaw + Math.atan2(Math.sin(yaw - arm.yaw), Math.cos(yaw - arm.yaw)); // gira pelo lado mais curto
    // O braço sai .3 à direita do centro da cabine; compensa para a caçamba cair na mira.
    const dist = Math.hypot(dx, dz), r = Math.max(2.2, dist);
    yaw += Math.asin(Math.min(.9, .3 / r));
    const y = target.y - p.y + .5;
    sound.hydraulic();
    act = { t: 0, target, removed: 0, volume: 0, flags: {}, keys: [
      [0, { ...arm }],
      // curl positivo aponta os dentes para baixo (crava ou despeja); negativo recolhe a concha e segura a areia.
      [.28, { yaw, r: r + .8, y: y + 1.6, curl: .6 }],
      [.4, { yaw, r: r + .5, y: y - .25, curl: 1.05 }],
      [.62, { yaw, r: Math.max(2.2, r - 1.1), y: y - .15, curl: -.35 }],
      [.72, { yaw, r: r - .9, y: y + 2.1, curl: -.6 }],
      [.82, { yaw: yaw - 1.15, r: r - .3, y: y + 2.1, curl: -.6 }],
      [.92, { yaw: yaw - 1.15, r: r - .2, y: y + 2, curl: 1.35 }],
      [1, { yaw: yaw - .4, ...REST }],
    ] };
    return true;
  }

  function update(dt) {
    if (!root.visible) return;
    let fill = 0;
    if (!act) {
      // Parada, ela acompanha o jogador quando ele se afasta.
      const s = spot(), dx = s.x - root.position.x, dz = s.z - root.position.z, d = Math.hypot(dx, dz);
      let x = root.position.x, z = root.position.z;
      if (d > 2.5) { const step = Math.min(d - 2.5, 2.8 * dt); x += dx / d * step; z += dz / d * step; }
      place(x, z);
      const k = 1 - Math.exp(-dt * 2);
      arm.yaw += Math.atan2(Math.sin(s.yaw - arm.yaw), Math.cos(s.yaw - arm.yaw)) * k;
      for (const key in REST) arm[key] += (REST[key] - arm[key]) * k;
    } else {
      const before = act.t; act.t = Math.min(1, act.t + dt / CYCLE); const t = act.t, K = act.keys;
      let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
      const u = smooth(clamp01((t - K[i][0]) / (K[i + 1][0] - K[i][0])));
      for (const key in arm) arm[key] = K[i][1][key] + (K[i + 1][1][key] - K[i][1][key]) * u;
      if (!act.flags.hit && t >= .38) {
        act.flags.hit = true; sound.sand('excavator','cut'); particles.dust(act.target, power.radius * 1.15); kick(1.4);
        terrain.colorAt(act.target.x,act.target.z,load.material.color);
      }
      const k = smooth(clamp01((t - .4) / .22)), step = k - act.removed;
      if (step > 0) {
        act.removed = k;
        const v = terrain.dig(act.target.x, act.target.z, power.radius, power.depth * step);
        onRemoved(v); act.volume += v;
        if (v>0) particles.scrape(act.target,power.radius,step,new THREE.Vector3(),720);
      }
      const amount = Math.min(1,act.volume/(Math.PI*.5*power.radius**2*power.depth));
      fill = Math.cbrt(amount*(1-clamp01((t-.84)/.11)));
      if (amount>0 && t > .84 && before < .95) {
        pose();
        const lip=load.getWorldPosition(new THREE.Vector3());
        particles.pour(act.lip||lip,lip,new THREE.Vector3(0,-1,0),.82,Math.round(1640*amount*(Math.min(.95,t)-Math.max(.84,before))/.11));
        act.lip=lip;
      }
      if (amount>0 && !act.flags.dump && t >= .84) { act.flags.dump = true; sound.sand('excavator','spill',1.22); }
      if (t >= 1) { act = null; onDone(); }
    }
    pose();
    load.visible = fill > .03; load.scale.set(fill, fill * .6, fill * .8);
  }
  return { setActive, start, update, upgrade, get busy() { return !!act; }, root, bucket };
}
