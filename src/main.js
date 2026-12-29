import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createRobot } from './robot.js';
import { createParticles, createSound } from './effects.js';
import { createRig, TOOLS } from './tools.js';
import { createSky } from './sky.js';
import { createBots, MAX_BOTS } from './bots.js';

const VERSION = '0.7.1', KEY = 'titan-salvage:p01';
// Escada de compras (preços provisórios).
const step = (tool, lv, price) => ({ tool, lv, price });
const STEPS = [step('hand', 1, 0),
  ...[30, 60, 100, 160, 240].map((p, i) => step('shovel', i + 1, p)),
  ...[350, 500, 700].map((p, i) => step('vacuum', i + 1, p)),
  ...[1000, 1600, 2500].map((p, i) => step('excavator', i + 1, p))];
const VACUUM_STEP = STEPS.findIndex(s => s.tool === 'vacuum');
// Saves antigos: mão, pá, pá grande, aspirador, escavadeira.
const OLD_LEVELS = [0, 1, 3, VACUUM_STEP, STEPS.findIndex(s => s.tool === 'excavator')];
const botPrice = n => Math.round(500 * 1.6 ** n);
const $ = id => document.getElementById(id);
const coarse = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, .05, 800);
camera.rotation.order = 'YXZ';
scene.add(camera);
const sky = createSky(scene, { shadowSize: coarse ? 1024 : 2048 });
// Reflexo simples do céu para o metal.
const env = new THREE.Scene(); env.background = new THREE.Color('#c9b7a0');
env.add(new THREE.HemisphereLight('#9fc4ff', '#7a4a28', 3));
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;

const terrain = createTerrain(scene);
const robot = createRobot(scene);
const particles = createParticles(scene, terrain.heightAt);
const sound = createSound();

const START = { x: 0, z: 16.5, yaw: 0, pitch: -.45 }, WORLD = 2; // versão do terreno salvo
const player = { ...START };
const state = { credits: 0, step: 0, bots: 0 };
let kickAmount = 0, revealed = 0;

const rig = createRig(scene, camera, {
  terrain, robot, particles, sound,
  kick: a => kickAmount = a,
  onRemoved: v => { state.credits += v * 10; hud(); },
  onDone: () => { revealed = robot.revealed(terrain.heightAt); hud(); save(); },
});
let botDug = false;
const bots = createBots(scene, { terrain, robot, particles, onRemoved: v => { if (v > 0) { state.credits += v * 10; botDug = true; hud(); } } });
setInterval(() => { if (botDug) { botDug = false; revealed = robot.revealed(terrain.heightAt); hud(); save(); } }, 4000);

function hud() {
  $('credits').textContent = Math.floor(state.credits);
  $('tool').textContent = TOOLS[rig.tool].name + (rig.tool !== 'hand' ? ` · nível ${STEPS[state.step].lv}` : '');
  $('pct').textContent = Math.round(revealed * 100) + '%';
  const next = STEPS[state.step + 1];
  $('buy').hidden = !next;
  if (next) {
    const name = TOOLS[next.tool].name.toLowerCase();
    $('buy').disabled = state.credits < next.price;
    $('buy').textContent = next.lv > 1 ? `Melhorar ${name} (nível ${next.lv}) · ${next.price}` : `Comprar ${name} · ${next.price}`;
  }
  $('bot').hidden = state.step < VACUUM_STEP;
  $('bot').disabled = state.bots >= MAX_BOTS || state.credits < botPrice(state.bots);
  $('bot').textContent = state.bots >= MAX_BOTS ? `Robôs: ${state.bots} (máximo)` : `Robô aspirador (${state.bots}) · ${botPrice(state.bots)}`;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, world: WORLD, ...state, player, time: sky.time, sand: terrain.serialize() })); } catch {}
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v !== 1) return;
    if (d.world === WORLD) { terrain.load(d.sand); Object.assign(player, d.player); }
    state.credits = d.credits; state.step = d.step ?? OLD_LEVELS[d.level ?? (d.shovel ? 1 : 0)] ?? 0; state.bots = d.bots ?? 0; sky.setTime(d.time);
    rig.setTool(STEPS[state.step].tool, STEPS[state.step].lv); bots.setCount(state.bots);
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

// A ferramenta age sempre onde a mira (centro da tela) aponta.
const digAim = () => digAt(innerWidth / 2, innerHeight / 2);

// Toque/mouse: toque curto em qualquer lugar cava, arrastar olha, segurar repete.
// Cada dedo é acompanhado separadamente: um toque "perdido" nunca bloqueia os próximos.
const fingers = new Map();
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', ev => {
  sound.unlock();
  fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, moved: false, digging: false, at: performance.now() });
  try { canvas.setPointerCapture(ev.pointerId); } catch {}
});
canvas.addEventListener('pointermove', ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  if (Math.hypot(ev.clientX - f.sx, ev.clientY - f.sy) > 10) f.moved = true;
  if (f.moved) {
    player.yaw -= (ev.clientX - f.x) * .0045;
    player.pitch = Math.min(1.2, Math.max(-1.35, player.pitch - (ev.clientY - f.y) * .0045));
  }
  f.x = ev.clientX; f.y = ev.clientY;
});
const release = ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  fingers.delete(ev.pointerId);
  if (ev.type === 'pointerup' && !f.moved && !f.digging && performance.now() - f.at < 450) digAim();
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
addEventListener('blur', () => fingers.clear());
document.addEventListener('visibilitychange', () => fingers.clear());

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
  const next = STEPS[state.step + 1];
  if (!next || state.credits < next.price || rig.busy) return;
  state.credits -= next.price; state.step++; rig.setTool(next.tool, next.lv); hud(); save();
  hint(next.lv > 1 ? `Nível ${next.lv}: leva mais areia` : { vacuum: 'Segure para aspirar', excavator: 'Mire e toque: a escavadeira cava' }[next.tool] || 'Segure para cavar sem parar');
});
$('bot').addEventListener('click', () => {
  if (state.bots >= MAX_BOTS || state.credits < botPrice(state.bots)) return;
  state.credits -= botPrice(state.bots); state.bots++; bots.setCount(state.bots); hud(); save(); hint('O robô cava sozinho');
});
let armed = 0;
$('reset').addEventListener('click', () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); $('reset').textContent = 'Toque de novo para apagar'; setTimeout(() => $('reset').textContent = 'Recomeçar', 3000); return; }
  terrain.reset(); Object.assign(state, { credits: 0, step: 0, bots: 0 }); bots.setCount(0); Object.assign(player, START);
  rig.setTool('hand'); sky.setTime(.36); revealed = robot.revealed(terrain.heightAt); hud(); save(); armed = 0; $('reset').textContent = 'Recomeçar';
});

function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 78 : 68; camera.updateProjectionMatrix();
  particles.resize(renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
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
  player.x = Math.min(22, Math.max(-22, player.x + (-sin * f + cos * s) * speed));
  player.z = Math.min(22, Math.max(-22, player.z + (-cos * f - sin * s) * speed));
  if (f || s) walk += dt * 9;
  const ground = Math.max(terrain.heightAt(player.x, player.z), robot.topAt(player.x, player.z));
  eye += (ground + 1.65 - eye) * Math.min(1, dt * 8);
  kickAmount *= Math.exp(-dt * 9);
  camera.position.set(player.x, eye + Math.sin(walk) * .025 - kickAmount * .035, player.z);
  camera.rotation.set(player.pitch - kickAmount * .012, player.yaw, 0);
  camera.updateMatrixWorld();
  if (TOOLS[rig.tool].hold) for (const g of fingers.values())
    if (g.digging || (!g.moved && performance.now() - g.at > 250)) { g.digging = true; digAim(); break; }
  if (keys.Space) digAim();
  sky.update(dt); sky.follow(player.x, player.z); particles.tint(sky.daylight);
  rig.update(dt); bots.update(dt); terrain.update(); particles.update(dt);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => frame(Math.min(clock.getDelta(), .05)));
addEventListener('pagehide', save);
window.__game = { version: VERSION, bots, hud, sky, state, player, rig, terrain, robot, digAt, frame, stop: () => renderer.setAnimationLoop(null), revealed: () => revealed };
