import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createRobot } from './robot.js';
import { createParticles, createSound } from './effects.js';
import { createRig, TOOLS } from './tools.js';
import { createSky } from './sky.js';
import { createBots, MAX_BOTS } from './bots.js';
import { createWorkshop, WORKSHOP } from './workshop.js';
import { createDismantle } from './dismantle.js';
import { createCity } from './city.js';

const VERSION = '0.12.0', TEST = window.TITAN_TESTE, KEY = TEST ? `titan-salvage:teste-${TEST}` : 'titan-salvage:p01';
// Escada de compras. Cada preço é o que a ferramenta anterior junta no tempo pensado para aquela etapa.
const step = (tool, lv, price) => ({ tool, lv, price });
const STEPS = [step('hand', 1, 0), step('hand', 2, 60),
  ...[200, 480, 730, 1050, 1400].map((p, i) => step('shovel', i + 1, p)),
  ...[1950, 2250, 2700, 3200].map((p, i) => step('vacuum', i + 1, p)),
  ...[3600, 4200, 4800].map((p, i) => step('blower', i + 1, p)),
  ...[5000, 6000, 7500, 9000].map((p, i) => step('excavator', i + 1, p))];
const VACUUM_STEP = STEPS.findIndex(s => s.tool === 'vacuum');
// Saves da 0.8.0 não tinham o soprador: quem já estava na escavadeira continua nela.
const LADDER = 2, BLOWER_STEP = STEPS.findIndex(s => s.tool === 'blower');
const botPrice = n => Math.round(800 * 1.8 ** n);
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
createWorkshop(scene);
const particles = createParticles(scene, terrain.heightAt, terrain.colorAt);
const sound = createSound();

const START = { x: 0, z: 16.5, yaw: 0, pitch: -.45 }, WORLD = 3; // versão do terreno salvo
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

// Desmontagem: só começa com o robô descoberto.
const UNLOCK = .98;
let dismantling = false;
const dismantle = createDismantle(scene, camera, { terrain, robot, sound, hint,
  onProgress: () => save(),
  onPiece: (stage, removed) => {
    state.credits += stage.reward;
    hint(dismantle.finished ? 'Projeto do TITAN obtido!' : removed ? `${stage.label} no depósito · +${stage.reward}` : `${stage.label}: próxima camada · +${stage.reward}`);
    hud(); save();
  },
});
const city = createCity(renderer, robot.parts, sound, () => { document.body.classList.remove('city'); rig.stow(false); hud(); });
function goCity(assemble) {
  if (dismantling) setMode(false);
  rig.stow(true); sound.motor(0);
  document.body.classList.add('city'); fingers.clear(); city.enter(assemble);
}
function setMode(on) {
  dismantling = on; rig.stow(on); dismantle.setActive(on); hud();
}
const distance = () => Math.hypot(WORKSHOP.x - player.x, WORKSHOP.z - player.z);
const nearShop = () => distance() < 7;
const affordable = () => (STEPS[state.step + 1] && state.credits >= STEPS[state.step + 1].price) ||
  (state.step >= VACUUM_STEP && state.bots < MAX_BOTS && state.credits >= botPrice(state.bots));
let couldBuy = false;
// Seta e distância até a oficina; a loja só abre lá.
function guide() {
  const near = nearShop(), dx = WORKSHOP.x - player.x, dz = WORKSHOP.z - player.z, sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  $('shop').hidden = !near;
  $('arrow').style.transform = `rotate(${Math.atan2(dx * cos - dz * sin, -dx * sin - dz * cos)}rad)`;
  $('arrow').hidden = near;
  $('dist').textContent = near ? 'Você está na oficina' : `Oficina a ${Math.round(distance())} m` + (affordable() ? ' · dá para melhorar!' : '');
  // Desmontando com a ferramenta certa, a seta aponta a peça da vez.
  const t = dismantling && dismantle.ready && dismantle.nearest(player.x, player.z);
  if (t) {
    const tx = t.pos.x - player.x, tz = t.pos.z - player.z;
    $('arrow').hidden = false; $('arrow').style.transform = `rotate(${Math.atan2(tx * cos - tz * sin, -tx * sin - tz * cos)}rad)`;
    $('dist').textContent = `${t.label} a ${Math.round(t.distance)} m`;
  }
}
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
  const open = revealed >= UNLOCK && !dismantle.finished;
  $('mode').hidden = !open && !dismantling;
  $('mode').textContent = dismantling ? 'Voltar a escavar' : 'Desmontar o robô';
  $('final').hidden = !dismantle.finished;
  if (dismantling) $('tool').textContent = dismantle.kitName;
  const kit = dismantle.nextKit;
  $('kit').hidden = !kit || (revealed < UNLOCK && !dismantling);
  if (kit) { $('kit').disabled = state.credits < kit.price; $('kit').textContent = `Comprar ${kit.name.toLowerCase()} · ${kit.price}`; }
  const can = !!affordable();
  if (can && !couldBuy && !nearShop()) hint('Créditos para melhorar: vá até a oficina');
  couldBuy = can;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, world: WORLD, ladder: LADDER, ...state, player, time: sky.time, desm: dismantle.save(), sand: terrain.serialize() })); } catch {}
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v !== 1) return;
    // Outro terreno (0.8.0): o jogo recomeça e o save anterior fica guardado numa cópia.
    if (d.world !== WORLD) { localStorage.setItem(`${KEY}:mundo${d.world ?? 1}`, JSON.stringify(d)); return; }
    terrain.load(d.sand); Object.assign(player, d.player);
    state.credits = d.credits; state.step = d.ladder !== LADDER && d.step >= BLOWER_STEP ? d.step + 3 : d.step; state.bots = d.bots; sky.setTime(d.time); dismantle.load(d.desm);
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
  if (dismantling) return dismantle.tap();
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
    if (city.active) city.look((ev.clientX - f.x) * .0045);
    player.yaw -= city.active ? 0 : (ev.clientX - f.x) * .0045;
    player.pitch = Math.min(1.2, Math.max(-1.35, player.pitch - (ev.clientY - f.y) * .0045));
  }
  f.x = ev.clientX; f.y = ev.clientY;
});
const release = ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  fingers.delete(ev.pointerId);
  if (ev.type === 'pointerup' && !city.active && !f.moved && !f.digging && performance.now() - f.at < 450) digAim();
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
  if (!next || !nearShop() || state.credits < next.price || rig.busy) return;
  state.credits -= next.price; state.step++; rig.setTool(next.tool, next.lv); hud(); save();
  hint(next.lv > 1 ? `Nível ${next.lv}: leva mais areia` : { shovel: 'Segure para cavar sem parar', vacuum: 'Segure para aspirar', blower: 'Segure para soprar a areia para longe', excavator: 'Mire e toque: a escavadeira cava' }[next.tool] || 'Nova ferramenta');
});
$('mode').addEventListener('click', () => { setMode(!dismantling); hint(dismantling ? 'Mire num ponto azul e segure' : 'Ferramenta de escavar de volta'); });
$('kit').addEventListener('click', () => {
  const kit = dismantle.nextKit;
  if (!kit || !nearShop() || state.credits < kit.price) return;
  state.credits -= kit.price; dismantle.upgrade(); hud(); save(); hint(`${kit.name} comprada`);
});
$('final').addEventListener('click', () => goCity(true));
$('bot').addEventListener('click', () => {
  if (!nearShop() || state.bots >= MAX_BOTS || state.credits < botPrice(state.bots)) return;
  state.credits -= botPrice(state.bots); state.bots++; bots.setCount(state.bots); hud(); save(); hint('O robô cava sozinho');
});
let armed = 0;
$('reset').addEventListener('click', () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); $('reset').textContent = 'Toque de novo para apagar'; setTimeout(() => $('reset').textContent = 'Recomeçar', 3000); return; }
  setMode(false); dismantle.load(); terrain.reset(); Object.assign(state, { credits: 0, step: 0, bots: 0 }); bots.setCount(0); Object.assign(player, START);
  rig.setTool('hand'); sky.setTime(.36); revealed = robot.revealed(terrain.heightAt); hud(); save(); armed = 0; $('reset').textContent = 'Recomeçar';
});

function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 78 : 68; camera.updateProjectionMatrix();
  particles.resize(renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
}
addEventListener('resize', resize); resize();
city.resize(); addEventListener('resize', () => city.resize());

// Link de teste: começa direto numa ferramenta, com save separado do jogo.
if (TEST && STEPS.some(s => s.tool === TEST)) { state.step = STEPS.findIndex(s => s.tool === TEST); rig.setTool(TEST, 1); Object.assign(player, { x: 0, z: 18, yaw: 0, pitch: -.5 }); }
if (TEST === 'desmonte') { terrain.expose(); Object.assign(player, { x: .5, z: 13.1, yaw: .2, pitch: -.6 }); }
load();
revealed = robot.revealed(terrain.heightAt);
hud(); if (TEST === 'final') goCity(true);
if (TEST === 'desmonte') { setMode(true); hint('Mire num ponto azul e segure · a oficina fica atrás da cabeça'); }
hintTimer = setTimeout(() => $('hint').style.opacity = 0, 6000);

let eye = terrain.heightAt(player.x, player.z) + 1.65, walk = 0;
const clock = new THREE.Clock();
function frame(dt) {
  if (city.active) {
    const mf = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
    const ms = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    return city.update(dt, mf, ms);
  }
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  const speed = 3.2 * dt / Math.max(1, Math.hypot(f, s));
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  player.x = Math.min(22, Math.max(-22, player.x + (-sin * f + cos * s) * speed));
  player.z = Math.min(36, Math.max(-22, player.z + (-cos * f - sin * s) * speed));
  if (f || s) walk += dt * 9;
  let ground = Math.max(terrain.heightAt(player.x, player.z), robot.topAt(player.x, player.z));
  // Na desmontagem, um andaime imaginário põe a visão acima da peça da vez.
  const t = dismantling && dismantle.nearest(player.x, player.z);
  if (t && t.distance < 3.5) ground = Math.max(ground, t.pos.y - .1);
  eye += (ground + 1.65 - eye) * Math.min(1, dt * 8);
  kickAmount *= Math.exp(-dt * 9);
  camera.position.set(player.x, eye + Math.sin(walk) * .025 - kickAmount * .035, player.z);
  camera.rotation.set(player.pitch - kickAmount * .012, player.yaw, 0);
  camera.updateMatrixWorld();
  guide();
  const held = [...fingers.values()].find(g => g.digging || (!g.moved && performance.now() - g.at > 250));
  if (dismantling) { if (held) held.digging = true; }
  else {
    if (held && TOOLS[rig.tool].hold) { held.digging = true; digAim(); }
    if (keys.Space) digAim();
  }
  sky.update(dt); sky.follow(player.x, player.z); particles.tint(sky.daylight);
  rig.update(dt); dismantle.update(dt, !!held || !!keys.Space); bots.update(dt); terrain.update(); terrain.animate(dt); particles.update(dt);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => frame(Math.min(clock.getDelta(), .05)));
addEventListener('pagehide', save);
window.__game = { camera, city, goCity, dismantle, setMode, version: VERSION, bots, hud, sky, state, player, rig, terrain, robot, digAt, frame, stop: () => renderer.setAnimationLoop(null), revealed: () => revealed };
