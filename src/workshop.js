import { batchParts } from './detail.js';
// Oficina no deserto, fora da duna: é preciso andar até ela para melhorar os equipamentos.
import * as THREE from 'three';

export const WORKSHOP = { x: 0, z: 31 };

export function createWorkshop(scene) {
  const g = new THREE.Group(); g.position.set(WORKSHOP.x, 0, WORKSHOP.z); scene.add(g);
  const std = (color, roughness = .7, metalness = .2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wood = std('#8a5a2e', .85, 0), steel = std('#8d979b', .4, .75), dark = std('#24282c', .7),
    roof = std('#a7563a', .55, .5), teal = std('#3f6478', .5, .5), orange = std('#c4622d', .5, .4), floor = std('#6e6257', .95, 0);
  const lamp = new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: '#ffc766', emissiveIntensity: 2.4 });
  function add(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, s = 14) => new THREE.CylinderGeometry(r, r, h, s);
  // Piso, postes e telhado de chapa ondulada. A frente (-Z) fica aberta para a duna.
  add(box(7.4, .12, 5), floor, 0, .02, 0);
  for (const x of [-3.5, 3.5]) { add(cyl(.1, 2.7), wood, x, 1.35, -2.3); add(cyl(.1, 3.2), wood, x, 1.6, 2.3); }
  const tilt = -Math.atan2(.5, 4.6);
  add(box(7.8, .08, 5.3), roof, 0, 2.98, 0, tilt);
  for (let x = -3.75; x <= 3.76; x += .5) add(cyl(.06, 5.3, 8), roof, x, 3.03, 0, Math.PI / 2 + tilt);
  add(box(7, 2.2, .1), teal, 0, 1.2, 2.35);
  // Bancada com torno de bancada e ferramentas penduradas.
  add(box(3.4, .14, 1), wood, -1.4, .95, 1.6);
  for (const x of [-3, .2]) for (const z of [1.2, 2]) add(box(.12, .9, .12), dark, x, .48, z);
  add(box(.4, .22, .3), steel, -2.5, 1.13, 1.45); add(cyl(.05, .55, 8), dark, -2.5, 1.14, 1.25, 0, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(.26, .07, 8, 22), steel, -1.1, 1.75, 2.26);
  for (let i = 0; i < 4; i++) { add(box(.08, .8, .06), steel, -.3 + i * .3, 1.75, 2.27, 0, 0, .12); add(box(.2, .16, .08), orange, -.34 + i * .3, 2.12, 2.27); }
  // Caixas, tambores e esteira sobressalente.
  for (const [x, y, z, s, r] of [[2.3, .42, 1.5, .8, .2], [2.9, .32, .4, .6, -.4], [2.35, 1.1, 1.5, .55, .7]]) add(box(s, s, s), wood, x, y, z, 0, r, 0);
  for (const [x, z, m] of [[-3, -.4, orange], [-3.1, .5, teal]]) { add(cyl(.38, .95, 20), m, x, .55, z); add(new THREE.TorusGeometry(.385, .03, 8, 24), dark, x, .75, z, Math.PI / 2); }
  add(new THREE.TorusGeometry(.55, .2, 10, 24), dark, 1.3, .65, 2.05);
  // Luzes e mastro com farol, visível por cima da duna.
  for (const x of [-2, 2]) add(new THREE.SphereGeometry(.14, 12, 8), lamp, x, 2.45, -1.4);
  add(cyl(.09, 12), steel, 4.3, 6, 1.5);
  add(box(1.5, .8, .04), orange, 5.1, 11.4, 1.5);
  add(new THREE.SphereGeometry(.32, 16, 10), lamp, 4.3, 12.2, 1.5);
  const light = new THREE.PointLight('#ffc766', 6, 14, 1.6); light.position.set(0, 2.3, -.5); g.add(light);
  // Letreiro pintado, iluminação sob o beiral e armário de peças.
  const sign=document.createElement('canvas');sign.width=768;sign.height=128;
  const paint=sign.getContext('2d');
  paint.fillStyle='#182f3a';paint.fillRect(0,0,768,128);
  paint.fillStyle='#ffba55';
  for(const x of [32,87,142,560,615,670]){
    paint.beginPath();paint.moveTo(x,104);paint.lineTo(x+36,104);paint.lineTo(x+72,24);paint.lineTo(x+36,24);paint.fill();
  }
  paint.fillStyle='#fff0d1';paint.font='bold 72px sans-serif';paint.textAlign='center';paint.fillText('OFICINA',384,90);
  const texture=new THREE.CanvasTexture(sign);texture.colorSpace=THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(4.4,.73),new THREE.MeshBasicMaterial({map:texture}),0,2.98,-2.71,0,Math.PI);
  add(box(4.48,.79,.12),dark,0,2.98,-2.64);
  for(const x of [-3.5,3.5]){
    add(box(.35,.48,.35),dark,x,.26,-2.3);
    for(let k=0;k<3;k++) add(cyl(.116,.1),orange,x,.7+k*.23,-2.3);
    add(box(1.3,.055,.09),lamp,x*.62,2.6,-2.38);
  }
  add(box(1.49,.79,.8),teal,-1.08,.49,1.61);
  for(let i=0;i<4;i++)add(box(1.28,.045,.06),steel,-1.08,.21+.18*i,1.19);
  for(let i=0;i<6;i++)add(box(.46,.012,.09),orange,-2.6+i*1.04,.09,-2.24);
  batchParts(g);
  return g;
}
