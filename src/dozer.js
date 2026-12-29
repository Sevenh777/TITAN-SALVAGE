// Trator de lâmina: você dirige sentado nele e a lâmina leva a areia à frente.
import * as THREE from 'three';

const BLADE = 2.5; // distância do banco até a lâmina

export function createDozer(scene, { terrain, robot, particles, sound, onRemoved }) {
  const std = (color, roughness = .6, metalness = .4) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const paint = std('#e0a52b'), dark = std('#24282c', .75), steel = std('#8d979b', .4, .75), sandMat = std('#c99255', 1, 0);
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.visible = false; scene.add(root);
  function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, s = 16) => new THREE.CylinderGeometry(r, r, h, s);
  for (const s of [-1, 1]) {
    add(root, box(.45, .55, 2.8), dark, s * .95, .32, -.2);
    for (const z of [-1.6, -.2, 1.2]) add(root, cyl(.3, .52), steel, s * .95, .32, z, 0, 0, Math.PI / 2);
  }
  add(root, box(1.45, .5, 2.4), paint, 0, .75, -.1);
  add(root, box(1, .45, 1.1), paint, 0, 1.2, -.85);
  for (let i = 0; i < 5; i++) add(root, box(.8, .03, .08), dark, 0, 1.43, -1.25 + i * .17);
  add(root, cyl(.05, .45), dark, .42, 1.62, -1.25); add(root, cyl(.07, .07), steel, .42, 1.86, -1.25);
  add(root, box(.9, .22, .12), dark, 0, 1.3, -.22);
  for (const s of [-1, 1]) add(root, cyl(.025, .4, 8), steel, s * .22, 1.52, -.16, .4);
  // Lâmina e braços; a largura cresce com o nível.
  const blade = new THREE.Group(); blade.position.z = -BLADE; root.add(blade);
  add(blade, box(2.3, .8, .12), paint, 0, .5, 0, -.12);
  add(blade, box(2.3, .1, .2), steel, 0, .08, -.05);
  for (const s of [-1, 1]) { add(blade, box(.1, .85, .45), paint, s * 1.17, .5, -.12); add(root, box(.14, .16, 1.5), dark, s * .75, .6, -1.85); }
  const heap = add(blade, new THREE.IcosahedronGeometry(1, 2), sandMat, 0, .12, -.55);

  let power = { width: 2.3, cut: .3, rate: 1.3, speed: 2.2, color: '#e0a52b' }, load = 0, noise = 0;
  function upgrade(up) { power = up; paint.color.set(up.color); blade.scale.x = up.width / 2.3; }
  const ground = (x, z) => Math.max(terrain.heightAt(x, z), robot.topAt(x, z));

  // y = chão sob o trator (já suavizado); pushing = andando para a frente.
  function update(dt, at, y, yaw, pushing) {
    if (!root.visible) return;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    const nose = ground(at.x + fx * BLADE, at.z + fz * BLADE);
    root.position.set(at.x, y, at.z);
    root.rotation.set(Math.atan2(nose - y, BLADE) * .5, yaw, 0);
    let vol = 0;
    if (pushing && dt > 0) {
      const bx = at.x + fx * (BLADE + .35), bz = at.z + fz * (BLADE + .35);
      vol = terrain.blade(bx, bz, yaw, power.width, 1, Math.min(y, nose) - power.cut, power.rate * dt);
      if (vol > 0) {
        onRemoved(vol);
        const top = terrain.heightAt(bx, bz) + .2;
        for (const s of [-1, 1]) particles.emit(new THREE.Vector3(bx + rx * s * power.width / 2, top, bz + rz * s * power.width / 2),
          new THREE.Vector3(rx * s * 1.4 + fx, .9, rz * s * 1.4 + fz), .8, 2);
        noise -= dt;
        if (noise <= 0) { noise = .3; sound.sand(.35, 380, .16); }
      }
    }
    load += ((vol > 0 ? 1 : 0) - load) * Math.min(1, dt * (vol > 0 ? 1.6 : 3));
    heap.visible = load > .04; heap.scale.set(power.width / blade.scale.x * .45 * load, .95 * load, .6 * load);
  }
  return { update, upgrade, setActive: on => { root.visible = on; load = 0; }, root };
}
