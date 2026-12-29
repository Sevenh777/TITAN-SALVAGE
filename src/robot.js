// Parte superior de um robô colossal, feita só com geometria procedural.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createRobot(scene) {
  const group = new THREE.Group(); scene.add(group);
  const metal = (color, roughness = .48) => new THREE.MeshStandardMaterial({ color, roughness, metalness: .65 });
  const blue = metal('#3f6478'), dark = metal('#2a2f34', .6), pale = metal('#a7b4b8', .4), orange = metal('#c4622d', .55);
  const glow = new THREE.MeshStandardMaterial({ color: '#0a2a30', emissive: '#4ff0ff', emissiveIntensity: 1.6 });
  const meshes = [];
  function add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = group) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
    parent.add(m); meshes.push(m); return m;
  }
  const box = (w, h, d, r = .12) => new RoundedBoxGeometry(w, h, d, 2, r);
  const cyl = (r, h, s = 20) => new THREE.CylinderGeometry(r, r, h, s);

  // Cabeça (centro em z = -4). A crista fica para fora: é a pista.
  const head = new THREE.Group(); head.position.set(0, -1.85, -4); head.rotation.set(.08, 0, -.07); group.add(head);
  add(box(2.8, 2.4, 2.8, .5), blue, 0, 0, 0, 0, 0, 0, head);
  add(box(2.2, .5, .5), dark, 0, .25, 1.35, 0, 0, 0, head);
  add(box(1.8, .2, .12, .05), glow, 0, .27, 1.62, 0, 0, 0, head);
  add(box(.24, 1.1, 2.0, .08), orange, 0, 1.55, -.1, -.12, 0, 0, head);
  add(box(1.9, .18, 1.9, .07), pale, 0, 1.22, 0, 0, 0, 0, head);
  for (const s of [-1, 1]) {
    add(cyl(.55, .35), dark, s * 1.5, 0, 0, 0, 0, Math.PI / 2, head);
    add(cyl(.25, .45), pale, s * 1.55, 0, 0, 0, 0, Math.PI / 2, head);
    for (let i = 0; i < 3; i++) add(box(.5, .1, .16, .03), dark, s * .7, -.35 - i * .24, 1.42, 0, 0, 0, head);
  }
  // Ombros, peito e braços.
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(2, 28, 16), blue, s * 4.6, -3.1, -4.3).scale.set(1.15, .85, 1);
    add(new THREE.TorusGeometry(1.75, .16, 10, 40), orange, s * 4.6, -2.45, -4.3, Math.PI / 2);
    add(cyl(.8, .5), dark, s * 4.6, -1.45, -4.3);
    add(cyl(.45, .65), pale, s * 4.6, -1.4, -4.3);
    add(box(1.6, 1.3, 4.6, .3), pale, s * 5.4, -3.6, -.9, .12, s * .12, 0);
    add(cyl(.22, 3.6), dark, s * 3.6, -3.1, -1.8, Math.PI / 2 - .2, 0, s * -.25);
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(.11, 10, 8), pale, s * (1.1 + i * .42), -2.55, -2.35);
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(.42, .12, 8, 24), dark, s * (1.75 + i * .25), -2.75, -4.1, 0, Math.PI / 2);
  }
  add(box(6.4, 2.2, 3.8, .45), blue, 0, -3.75, -3.4);
  add(box(3.4, .3, 2.6, .12), pale, 0, -2.66, -2.6);
  add(cyl(.75, .3, 32), dark, 0, -2.5, -2.3);
  add(new THREE.TorusGeometry(.55, .09, 10, 36), glow, 0, -2.33, -2.3, Math.PI / 2);
  for (let i = -3; i <= 3; i++) add(box(.22, .28, 1.5, .06), dark, i * .42, -2.55, -.7);
  group.updateMatrixWorld(true);

  // Pontos do topo da armadura, usados para medir o quanto já apareceu.
  const down = new THREE.Raycaster(); const dir = new THREE.Vector3(0, -1, 0), samples = [];
  function topAt(x, z) {
    down.set(new THREE.Vector3(x, 6, z), dir);
    const hit = down.intersectObjects(meshes, false)[0];
    return hit ? hit.point.y : -Infinity;
  }
  for (let x = -6.2; x <= 6.2; x += .4) for (let z = -6; z <= 1.4; z += .4) {
    const y = topAt(x, z); if (y > -3.9) samples.push([x, y, z]);
  }
  const revealed = heightAt => samples.filter(([x, y, z]) => heightAt(x, z) < y).length / samples.length;
  const raycast = ray => { down.ray.copy(ray); return down.intersectObjects(meshes, false)[0] || null; };
  return { revealed, raycast, topAt };
}
