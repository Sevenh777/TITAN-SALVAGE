// Elevador de mineração: liga a superfície à profundidade já alcançada.
import * as THREE from 'three';
import { ELEVATOR, FLOOR } from './terrain.js';

export function createElevator(scene, terrain) {
  const root = new THREE.Group(); scene.add(root);
  const std = (color, metalness = .45, roughness = .5) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const iron = std('#4d565e', .7, .42), dark = std('#1c2126', .55, .5), yellow = std('#e0a52b', .35, .48), glow = new THREE.MeshBasicMaterial({ color: '#7ff4ff' });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; root.add(m); return m; };

  const mast = add(new THREE.BoxGeometry(.38, 14, .38), iron, ELEVATOR.x, 6.2, ELEVATOR.z);
  add(new THREE.BoxGeometry(2.6, .22, 2.6), dark, ELEVATOR.x, .18, ELEVATOR.z);
  add(new THREE.BoxGeometry(2.8, .16, .18), yellow, ELEVATOR.x, 12.6, ELEVATOR.z);
  add(new THREE.BoxGeometry(.18, .16, 2.8), yellow, ELEVATOR.x, 12.6, ELEVATOR.z);
  const lamp = add(new THREE.SphereGeometry(.12, 10, 8), glow, ELEVATOR.x, 12.9, ELEVATOR.z);

  const cage = new THREE.Group(); root.add(cage);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.15, .12, 2.15), std('#c4b49a', .2, .7));
  pad.position.y = .06; pad.receiveShadow = true; cage.add(pad);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.3, .08), iron);
    post.position.set(x, 1.2, z); cage.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.15, .08, .08), yellow);
  rail.position.set(0, 2.2, -1); cage.add(rail);

  let ride = null, destY = 0;
  const surfaceY = () => terrain.heightAt(ELEVATOR.x, ELEVATOR.z);
  const pitY = () => Math.max(FLOOR + .5, terrain.lowestNear(0, 0, 10));
  function place(y) { cage.position.set(ELEVATOR.x, y, ELEVATOR.z); }
  place(surfaceY());

  const near = (x, z) => Math.hypot(x - ELEVATOR.x, z - ELEVATOR.z) < 2.3;
  const deep = y => y < surfaceY() - 2.4;

  function label(player) {
    if (ride) return 'Elevador em movimento';
    if (near(player.x, player.z) && deep(terrain.heightAt(player.x, player.z))) return 'Toque no elevador para subir';
    if (near(player.x, player.z)) return pitY() < surfaceY() - 2.4 ? 'Toque no elevador para descer à mina' : 'Elevador da mina';
    if (deep(terrain.heightAt(player.x, player.z))) return 'Elevador · suba para a oficina';
    return '';
  }

  function use(player) {
    if (ride) return false;
    const here = terrain.heightAt(player.x, player.z);
    const up = deep(here);
    destY = up ? surfaceY() : pitY();
    const from = { x: player.x, y: here, z: player.z };
    const to = up ? { x: ELEVATOR.x, y: destY, z: ELEVATOR.z } : { x: 10.5, y: destY, z: 4.2 };
    ride = { t: 0, from, to, up };
    return true;
  }

  function update(dt, player) {
    lamp.material.color.setHSL(.5, .8, .55 + .12 * Math.sin(performance.now() * .004));
    mast.position.y = 6.2;
    if (!ride) {
      const y = near(player.x, player.z) ? terrain.heightAt(player.x, player.z) : surfaceY();
      place(THREE.MathUtils.lerp(cage.position.y, y, Math.min(1, dt * 4)));
      return false;
    }
    ride.t = Math.min(1, ride.t + dt / 2.4);
    const k = ride.t * ride.t * (3 - 2 * ride.t);
    const y = ride.from.y + (ride.to.y - ride.from.y) * k;
    player.x = ride.from.x + (ride.to.x - ride.from.x) * k;
    player.z = ride.from.z + (ride.to.z - ride.from.z) * k;
    place(y);
    player.rideY = y + 1.65;
    if (ride.t >= 1) { player.rideY = null; ride = null; }
    return true;
  }

  return { near, use, update, label, get riding() { return !!ride; }, cage, ELEVATOR };
}
