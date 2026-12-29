// Trator de lâmina: você dirige sentado nele e a lâmina leva a areia à frente.
import * as THREE from 'three';

const BLADE = 2.5; // distância do banco até a lâmina

export function createDozer(scene, { terrain, robot, particles, sound, onRemoved, kick }) {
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
  add(blade, box(2.3, .65, .12), paint, 0, .42, 0, -.12);
  add(blade, box(2.3, .1, .2), steel, 0, .08, -.05);
  for (const s of [-1, 1]) { add(blade, box(.1, .7, .45), paint, s * 1.17, .42, -.12); add(root, box(.14, .16, 1.5), dark, s * .75, .6, -1.85); }
  // Monte de areia solta, de superfície irregular, que se revira à frente da lâmina.
  const lumps = new THREE.IcosahedronGeometry(1, 12), lp = lumps.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < lp.count; i++) {
    v.fromBufferAttribute(lp, i);
    v.multiplyScalar(1 + .13 * Math.sin(v.x * 9 + v.y * 4) * Math.sin(v.z * 8) + .07 * Math.sin((v.x - v.z) * 21 + v.y * 17));
    lp.setXYZ(i, v.x, v.y, v.z);
  }
  lumps.computeVertexNormals();
  const heap = add(blade, lumps, sandMat, 0, .1, -.6);

  let power = { width: 2.3, cut: .3, rate: 1.3, speed: 2.2, color: '#e0a52b' }, load = 0, noise = 0, roll = 0;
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
        // 40% fica em leiras dos lados (a vala aparece); o resto é levado embora e vira crédito.
        const side = power.width / 2 + .7;
        for (const s of [-1, 1]) terrain.pile(bx + rx * s * side - fx * .3, bz + rz * s * side - fz * .3, .8, vol * .2);
        onRemoved(vol * .6);
        const front = (lateral, ahead) => new THREE.Vector3(bx + rx * lateral + fx * ahead, y + .5, bz + rz * lateral + fz * ahead);
        for (let n = 0; n < 4; n++) particles.emit(front((Math.random() - .5) * power.width, .35), new THREE.Vector3(fx * .8, 1.7, fz * .8), 1, 3);
        for (const s of [-1, 1]) particles.emit(front(s * power.width / 2, 0), new THREE.Vector3(rx * s * 2 + fx * .5, 1.8, rz * s * 2 + fz * .5), 1, 7);
        noise -= dt;
        if (noise <= 0) { noise = .22; sound.sand(.4, 340, .24); kick(.35); }
      }
    }
    load += ((vol > 0 ? 1 : 0) - load) * Math.min(1, dt * (vol > 0 ? 1.6 : 3));
    roll += dt * (vol > 0 ? 9 : 0);
    heap.visible = load > .04; heap.scale.set(power.width / blade.scale.x * .5 * load, (1.05 + .07 * Math.sin(roll)) * load, (.8 + .05 * Math.cos(roll * 1.3)) * load);
    heap.rotation.y = Math.sin(roll * .7) * .08;
  }
  return { update, upgrade, setActive: on => { root.visible = on; load = 0; }, root };
}
