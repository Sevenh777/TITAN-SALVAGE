import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createRobot } from './robot.js';
import { createParticles, createSound } from './effects.js';
import { createRig, TOOLS } from './tools.js';

const VERSION = '0.1.0', KEY = 'titan-salvage:p01', PRICE = 30;
const $ = id => document.getElementById(id);
const coarse = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const horizon = new THREE.Color('#f2c48d');
scene.fog = new THREE.Fog(horizon, 35, 190);
const camera = new THREE.PerspectiveCamera(70, 1, .05, 800);
camera.rotation.order = 'YXZ';
scene.add(camera);

const sunDir = new THREE.Vector3(-.55, .62, .35).normalize();
scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sun: { value: sunDir }, low: { value: horizon }, high: { value: new THREE.Color('#4f86c0') } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 sun,low,high;varying vec3 d;void main(){vec3 c=mix(low,high,pow(clamp(d.y,0.,1.),.55));float s=max(dot(d,sun),0.);c+=vec3(1.,.82,.55)*(pow(s,900.)*4.+pow(s,8.)*.18);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
})));
scene.add(new THREE.HemisphereLight('#bcd6ff', '#8a5a34', 1.15));
const sun = new THREE.DirectionalLight('#ffe0b0', 2.6);
sun.position.copy(sunDir).multiplyScalar(40); sun.castShadow = true;
sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 5, far: 90 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
scene.add(sun);
// Reflexo simples do céu para o metal.
const env = new THREE.Scene(); env.background = new THREE.Color('#c9b7a0');
env.add(new THREE.HemisphereLight('#9fc4ff', '#7a4a28', 3));
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;
scene.environmentIntensity = .55;

const terrain = createTerrain(scene);
const robot = createRobot(scene);
const particles = createParticles(scene, terrain.heightAt);
const sound = createSound();

const player = { x: 0, z: 3, yaw: 0, pitch: -.52 };
const state = { credits: 0, shovel: false };
let kickAmount = 0, revealed = 0;

const rig = createRig(scene, camera, {
  terrain, particles, sound,
  kick: a => kickAmount = a,
  onRemoved: v => { state.credits += v * 10; hud(); },
  onDone: () => { revealed = robot.revealed(terrain.heightAt); hud(); save(); },
});

function hud() {
  $('credits').textContent = Math.floor(state.credits);
  $('tool').textContent = TOOLS[rig.tool].name;
  $('pct').textContent = Math.round(revealed * 100) + '%';
  $('buy').disabled = state.shovel || state.credits < PRICE;
  $('buy').textContent = state.shovel ? 'Pá comprada' : `Comprar pá · ${PRICE}`;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state, player, sand: terrain.serialize() })); } catch {}
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v !== 1) return;
    terrain.load(d.sand); state.credits = d.credits; state.shovel = d.shovel; Object.assign(player, d.player);
    if (state.shovel) rig.setTool('shovel');
  } catch {}
}

let hintTimer;
function hint(text) {
  const el = $('hint'); el.textContent = text; el.style.opacity = 1;
  clearTimeout(hintTimer); hintTimer = setTimeout(() => el.style.opacity = 0, 3000);
}

const ray = new THREE.Raycaster();
let lastClank = 0;
function digAt(cx, cy) {
  if (rig.busy) return;
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), camera);
  const sandHit = terrain.raycast(ray.ray), metalHit = robot.raycast(ray.ray);
  if (metalHit && (!sandHit || metalHit.distance < sandHit.distance)) {
    if (performance.now() - lastClank > 700) { lastClank = performance.now(); sound.clank(); hint('Metal! Cave a areia em volta.'); }
    return;
  }
  if (!sandHit) return;
  if (sandHit.point.distanceTo(camera.position) > TOOLS[rig.tool].reach) return hint('Chegue mais perto');
  rig.start(sandHit.point);
}

// Toque/mouse: toque curto cava, arrastar olha, segurar repete (com a pá).
let look = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', ev => {
  sound.unlock(); if (look) return;
  look = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, moved: false, at: performance.now() };
  canvas.setPointerCapture(ev.pointerId);
});
canvas.addEventListener('pointermove', ev => {
  if (look?.id !== ev.pointerId) return;
  if (Math.hypot(ev.clientX - look.sx, ev.clientY - look.sy) > 10) look.moved = true;
  if (look.moved) {
    player.yaw += (ev.clientX - look.x) * .0045;
    player.pitch = Math.min(1.2, Math.max(-1.35, player.pitch + (ev.clientY - look.y) * .0045));
  }
  look.x = ev.clientX; look.y = ev.clientY;
});
const release = ev => {
  if (look?.id !== ev.pointerId) return;
  if (ev.type === 'pointerup' && !look.moved && performance.now() - look.at < 450) digAt(ev.clientX, ev.clientY);
  look = null;
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

const keys = {};
addEventListener('keydown', e => keys[e.code] = true);
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

const stick = { id: null, x: 0, y: 0 };
function moveStick(ev) {
  const r = $('stick').getBoundingClientRect();
  let x = (ev.clientX - r.left - r.width / 2) / 45, y = (ev.clientY - r.top - r.height / 2) / 45;
  const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l;
  $('knob').style.transform = `translate(${stick.x * 33}px,${stick.y * 33}px)`;
}
$('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); moveStick(e); });
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
const stopStick = () => { stick.id = null; stick.x = stick.y = 0; $('knob').style.transform = ''; };
$('stick').addEventListener('pointerup', stopStick); $('stick').addEventListener('pointercancel', stopStick);

$('buy').addEventListener('click', () => {
  if (state.shovel || state.credits < PRICE || rig.busy) return;
  state.credits -= PRICE; state.shovel = true; rig.setTool('shovel'); hud(); save(); hint('Agora segure para cavar sem parar');
});
let armed = 0;
$('reset').addEventListener('click', () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); $('reset').textContent = 'Toque de novo para apagar'; setTimeout(() => $('reset').textContent = 'Recomeçar', 3000); return; }
  terrain.reset(); Object.assign(state, { credits: 0, shovel: false }); Object.assign(player, { x: 0, z: 3, yaw: 0, pitch: -.52 });
  rig.setTool('hand'); revealed = robot.revealed(terrain.heightAt); hud(); save(); armed = 0; $('reset').textContent = 'Recomeçar';
});

function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 78 : 68; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

load();
revealed = robot.revealed(terrain.heightAt);
hud(); hintTimer = setTimeout(() => $('hint').style.opacity = 0, 6000);

let eye = terrain.heightAt(player.x, player.z) + 1.65, walk = 0;
const clock = new THREE.Clock();
function frame(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  const speed = 3.2 * dt / Math.max(1, Math.hypot(f, s));
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  player.x = Math.min(13, Math.max(-13, player.x + (-sin * f + cos * s) * speed));
  player.z = Math.min(13, Math.max(-13, player.z + (-cos * f - sin * s) * speed));
  if (f || s) walk += dt * 9;
  const ground = Math.max(terrain.heightAt(player.x, player.z), robot.topAt(player.x, player.z));
  eye += (ground + 1.65 - eye) * Math.min(1, dt * 8);
  kickAmount *= Math.exp(-dt * 9);
  camera.position.set(player.x, eye + Math.sin(walk) * .025 - kickAmount * .035, player.z);
  camera.rotation.set(player.pitch - kickAmount * .012, player.yaw, 0);
  camera.updateMatrixWorld();
  if (look && !look.moved && state.shovel && performance.now() - look.at > 300) digAt(look.x, look.y);
  if (keys.Space) digAt(innerWidth / 2, innerHeight / 2);
  rig.update(dt); terrain.update(); particles.update(dt);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => frame(Math.min(clock.getDelta(), .05)));
window.__game = { version: VERSION, state, player, rig, terrain, robot, digAt, frame, stop: () => renderer.setAnimationLoop(null), revealed: () => revealed };
