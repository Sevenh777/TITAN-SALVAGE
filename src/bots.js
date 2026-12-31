// Robôs aspiradores autônomos: procuram areia sobre a área enterrada e sugam sozinhos.
import * as THREE from 'three';
import { FLOOR } from './terrain.js';

export const MAX_BOTS = 5;

export function botModel() {
  const g = new THREE.Group();
  const std = (color, m = .6) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: m });
  const add = (geo, mat, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(.34, .4, .2, 24), std('#c4622d'), 0, .24, 0);
  add(new THREE.SphereGeometry(.22, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#a7b4b8'), 0, .34, 0);
  add(new THREE.BoxGeometry(.2, .06, .04), new THREE.MeshStandardMaterial({ color: '#0a2a30', emissive: '#4ff0ff', emissiveIntensity: 2 }), 0, .42, -.2);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.15, .15, .1, 16), std('#22272b'), s * .37, .15, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(.07, .12, .24, 12), std('#22272b'), 0, .16, -.42).rotation.x = .7;
  const band=std('#234552'),ring=std('#e7ce9c');
  add(new THREE.CylinderGeometry(.381,.395,.042,24),band,0,.19,0);
  add(new THREE.CylinderGeometry(.254,.25,.044,20),ring,0,.355,0);
  for (const side of [-1,1]) add(new THREE.CylinderGeometry(.084,.084,.025,12),ring,side*.422,.15,0,Math.PI/2);
  add(new THREE.CylinderGeometry(.012,.012,.26,6),band,.18,.53,.08);
  add(new THREE.SphereGeometry(.033,8,6),new THREE.MeshBasicMaterial({color:'#ffd687'}),.18,.67,.08);
  return g;
}

export function createBots(scene, { terrain, robot, particles, onRemoved }) {
  const bots = [];
  const ground = (x, z) => Math.max(terrain.heightAt(x, z), robot.topAt(x, z));
  // Entre vários pontos sorteados, escolhe o que tem mais areia sobre o metal (e longe dos outros robôs).
  function pickTarget(bot) {
    let best = null, score = -Infinity;
    for (let i = 0; i < 24; i++) {
      const x = -16 + Math.random() * 32, z = -16 + Math.random() * 32, h = terrain.heightAt(x, z);
      if (h < FLOOR + .15 || robot.topAt(x, z) > h - .15) continue;
      const near = bots.some(o => o !== bot && o.target && Math.hypot(o.target.x - x, o.target.z - z) < 2);
      const s = h - (near ? 2 : 0) - Math.hypot(x - bot.g.position.x, z - bot.g.position.z) * .05;
      if (s > score) { score = s; best = new THREE.Vector3(x, 0, z); }
    }
    return best;
  }
  function add() {
    if (bots.length >= MAX_BOTS) return;
    const g = botModel(), x = -4 + bots.length * 2;
    g.position.set(x, terrain.heightAt(x, 14), 14); scene.add(g);
    bots.push({ g, target: null, work: 0, tick: 0, mouth: new THREE.Vector3() });
  }
  function setCount(n) {
    while (bots.length > n) scene.remove(bots.pop().g);
    while (bots.length < Math.min(n, MAX_BOTS)) add();
  }
  function update(dt) {
    for (const b of bots) {
      const p = b.g.position;
      if (!b.target) { b.target = pickTarget(b); b.work = 4; }
      let moving = false;
      if (b.target) {
        const dx = b.target.x - p.x, dz = b.target.z - p.z, d = Math.hypot(dx, dz);
        if (d > .65) {
          moving = true;
          p.x += dx / d * 1.6 * dt; p.z += dz / d * 1.6 * dt;
          b.g.rotation.y = Math.atan2(-dx, -dz);
        } else {
          b.work -= dt; b.tick += dt;
          b.mouth.set(0, .12, -.5).applyQuaternion(b.g.quaternion).add(p);
          particles.suck(b.target, .6, b.mouth, Math.ceil(dt * 220));
          if (b.tick > .2) { onRemoved(terrain.dig(b.target.x, b.target.z, .85, .09 * b.tick)); b.tick = 0; }
          if (b.work <= 0) b.target = null;
        }
      }
      p.y += (ground(p.x, p.z) - p.y) * Math.min(1, dt * 8);
      b.g.position.y += moving ? Math.sin(performance.now() * .02) * .004 : 0;
    }
  }
  return { update, setCount, get count() { return bots.length; }, list: bots };
}
