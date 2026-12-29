import { reflections } from './detail.js';
import { horizon } from './horizon.js';
import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createRobot } from './robot.js';
import { createSound } from './audio.js';
import { createParticles } from './effects.js';
import { createRig, TOOLS } from './tools.js';
import { createSky } from './sky.js';
import { createBots, MAX_BOTS } from './bots.js';
import { createWorkshop, WORKSHOP } from './workshop.js';
import { createDismantle } from './dismantle.js';
import { createCity } from './city.js';

const VERSION = '0.15.0', TEST = window.TITAN_TESTE, KEY = TEST ? `titan-salvage:teste-${TEST}` : 'titan-salvage:p01';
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
scene.environment = reflections();

const terrain = createTerrain(scene);
const landscape = horizon(scene,terrain);
const robot = createRobot(scene);
const workshop=createWorkshop(scene);
const particles = createParticles(scene, terrain.heightAt, terrain.colorAt);
const sound = createSound();
const options = $('options');
$('menu').onclick = () => {
  clearInput(); sound.motor(0); sound.vacuum(false); sound.blower(false);
  options.showModal();
};
$('close').onclick = () => options.close();
options.onclose = () => { armed = 0; $('reset').textContent = 'Recomeçar'; $('menu').blur(); };
if (!coarse) $('hint').textContent = 'Clique para cavar · Arraste para olhar · WASD para andar';
const glyphs = {
  hand:'M7 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-12 5l-5-7q0-3 3-1l2 2Z',
  shovel:'M5 12l7 7q-3 4-10 3 0-7 3-10Zm4 3L19 5m-2-2 4 4 1-5Z',
  vacuum:'M3 19h12l-3-4H6Zm6-4V7a5 5 0 0 1 10 0v10h2',
  blower:'M2 9h12a3 3 0 1 0-3-3M4 13h15a2 2 0 1 0-2-2M2 17h10a2 2 0 1 1-2 2',
  excavator:'M4 16h11a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6ZM4 16V8h6v8m0-6 6-7 4 9m2 1h-5l4-4',
  kit:'M13 8a6 6 0 0 1 7-6l-4 4 3 3 4-4a6 6 0 0 1-8 7L6 21a2.5 2.5 0 0 1-4-4Z'
};

const START = { x: 0, z: 18.55, yaw: 0, pitch: -.24 }, WORLD = 3; // versão do terreno salvo
const player = { ...START };
const state = { credits: 0, step: 0, bots: 0 };
let kickAmount = 0, revealed = 0, collected = 0;
function showGain() {
  if(collected >= 1 && !sound.gentle) {
    const el=$('gain');
    el.textContent='+'+Math.floor(collected);
    el.animate([{opacity:0,transform:'translateY(0)'},{opacity:1,offset:.18},{opacity:0,transform:'translateY(-26px)'}],{duration:950});
  }
  collected=0;
}

const rig = createRig(scene, camera, {
  terrain, robot, particles, sound,
  kick: a => kickAmount = a,
  onRemoved: v => {
    if (v <= 0) return;
    const gain = v * rig.creditsPerVolume;
    collected += Math.floor(state.credits + gain) - Math.floor(state.credits);
    state.credits += gain;
    hud();
  },
  onDone: () => { showGain(); revealed = robot.revealed(terrain.heightAt); hud(); save(); },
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
const city = createCity(renderer, scene.environment, robot.parts, sound, () => { document.body.classList.remove('city'); rig.stow(false); hud(); });
function goCity(assemble) {
  if (dismantling) setMode(false);
  rig.stow(true); sound.motor(0);
  document.body.classList.add('city'); clearInput(); city.enter(assemble);
}
function setMode(on) {
  clearDig();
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
  if(near && $('shop').hidden)hint('Toque nos produtos para consultar os preços');
  $('shop').hidden = !near;
  $('arrow').style.transform = `rotate(${Math.atan2(dx * cos - dz * sin, -dx * sin - dz * cos)}rad)`;
  $('arrow').hidden = near;
  $('nav').classList.toggle('available', !!affordable() && !dismantling);
  let destination = near ? 'Na oficina' : `Oficina · ${Math.round(distance())} m`;
  // Desmontando com a ferramenta certa, a seta aponta a peça da vez.
  const t = dismantling && dismantle.ready && dismantle.nearest(player.x, player.z);
  if (t) {
    const tx = t.pos.x - player.x, tz = t.pos.z - player.z;
    $('arrow').hidden = false; $('arrow').style.transform = `rotate(${Math.atan2(tx * cos - tz * sin, -tx * sin - tz * cos)}rad)`;
    destination = `${t.label} a ${Math.round(t.distance)} m`;
  }
  if ($('dist').textContent !== destination) $('dist').textContent = destination;
}
function hud() {
  const balance = Math.floor(state.credits).toLocaleString('pt-BR');
  if ($('credits').textContent !== balance) {
    $('credits').textContent = balance;
    if (!sound.gentle && !$('credits').getAnimations().length)
      $('credits').animate([{color:'#ffcb78',transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:330});
  }
  $('glyph').setAttribute('d', glyphs[dismantling ? 'kit' : rig.tool]);
  $('fill').style.width = 100 * revealed + '%';
  $('tool').textContent = TOOLS[rig.tool].name + (rig.tool !== 'hand' || state.step > 0 ? ` · nível ${STEPS[state.step].lv}` : '');
  $('pct').textContent = Math.round(revealed * 100) + '%';
  const next = STEPS[state.step + 1];
  $('buy').hidden = !next;
  if (next) {
    const name = next.tool === 'hand' ? 'luva' : TOOLS[next.tool].name.toLowerCase();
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
  // Etiquetas e botões leem a mesma ordem de compra.
  const items={};
  for(const tool of Object.keys(TOOLS)){
    const sale=STEPS.find((s,i)=>s.tool===tool && i>state.step);
    const name=tool==='hand'?'Luva':TOOLS[tool].name;
    items[tool]={name:name+(sale?' N'+sale.lv:''),price:sale?.price,
      status:!sale?'Adquirido':sale===next?'À venda':'Bloqueado'};
  }
  items.bot={name:'Robô aspirador',price:state.bots<MAX_BOTS?botPrice(state.bots):0,
    status:state.bots>=MAX_BOTS?'Máximo':$('bot').hidden?'Bloqueado':'À venda'};
  items.kit={name:kit?.name||'Desmontagem',price:kit?.price,status:!kit?'Completo':$('kit').hidden?'Bloqueado':'À venda'};
  workshop.refresh(items);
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
  if (ev.button !== 0) return;
  sound.unlock();
  fingers.set(ev.pointerId, { type: ev.pointerType, x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, moved: false, digging: false, at: performance.now() });
  try { canvas.setPointerCapture(ev.pointerId); } catch {}
});
canvas.addEventListener('pointermove', ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  if (!(ev.buttons & 1)) { fingers.delete(ev.pointerId); return; }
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
  if (ev.type === 'pointerup' && !city.active && !f.moved && !f.digging && performance.now() - f.at < 450) {
    if(nearShop()){
      ray.setFromCamera(new THREE.Vector2(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2),camera);
      const detail=workshop.inspect(ray.ray);
      if(detail)return hint(detail);
    }
    digAim();
  }
};
// A soltura pode chegar fora do canvas ou sobre um botão da oficina.
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  window.addEventListener(type, release, true);
canvas.addEventListener('pointerleave', ev => {
  if (!canvas.hasPointerCapture(ev.pointerId)) fingers.delete(ev.pointerId);
});
function clearDig() {
  fingers.clear();
  keys.Space = false;
}
function clearInput() {
  clearDig();
  stopStick();
  for (const k in keys) keys[k] = false;
}
for (const type of ['blur','pagehide']) window.addEventListener(type, clearInput);
document.addEventListener('visibilitychange', clearInput);
for (const type of ['touchend','touchcancel']) window.addEventListener(type, ev => {
  if (!ev.touches.length) for (const [id,f] of fingers)
    if (f.type === 'touch') fingers.delete(id);
}, {capture:true, passive:true});

function heldPointer() {
  for (const [id,f] of fingers) {
    // Só repetir enquanto o navegador confirma a captura desse contato.
    if (!canvas.hasPointerCapture(id)) continue;
    if (f.digging || (!f.moved && performance.now() - f.at > 250)) return f;
  }
}

const keys = {};
addEventListener('keydown', e => {
  if (options.open) return;
  if (e.code === 'Escape') return $('menu').click();
  if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; }
  keys[e.code] = true;
});
addEventListener('keyup', e => keys[e.code] = false);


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
  clearDig();
  sound.release(1); state.credits -= next.price; state.step++; rig.setTool(next.tool, next.lv); hud(); save();
  hint(next.lv > 1 ? `Nível ${next.lv}: leva mais areia` : { shovel: 'Toque para uma pá ou segure para repetir', vacuum: 'Segure para aspirar', blower: 'Segure para soprar a areia para longe', excavator: 'Mire e toque: a escavadeira cava' }[next.tool] || 'Nova ferramenta');
});
$('mode').addEventListener('click', () => { setMode(!dismantling); hint(dismantling ? 'Mire num ponto azul e segure' : 'Ferramenta de escavar de volta'); });
$('kit').addEventListener('click', () => {
  const kit = dismantle.nextKit;
  if (!kit || !nearShop() || state.credits < kit.price) return;
  sound.release(1); state.credits -= kit.price; dismantle.upgrade(); hud(); save(); hint(`${kit.name} comprada`);
});
$('final').addEventListener('click', () => goCity(true));
$('bot').addEventListener('click', () => {
  if (!nearShop() || state.bots >= MAX_BOTS || state.credits < botPrice(state.bots)) return;
  sound.release(1); state.credits -= botPrice(state.bots); state.bots++; bots.setCount(state.bots); hud(); save(); hint('O robô cava sozinho');
});
let armed = 0;
$('reset').addEventListener('click', () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); $('reset').textContent = 'Toque de novo para apagar'; setTimeout(() => $('reset').textContent = 'Recomeçar', 3000); return; }
  options.close(); collected=0; setMode(false); dismantle.load(); terrain.reset(); Object.assign(state, { credits: 0, step: 0, bots: 0 }); bots.setCount(0); Object.assign(player, START);
  rig.setTool('hand'); sky.setTime(.319); revealed = robot.revealed(terrain.heightAt); hud(); save(); armed = 0; $('reset').textContent = 'Recomeçar';
});

function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 78 : 76; camera.updateProjectionMatrix();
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
function ready() {
  const loading=$('loading');
  if(!loading || loading.classList.contains('ready')) return;
  loading.classList.add('ready');
  setTimeout(()=>loading.remove(),500);
  if (!hintTimer) hintTimer=setTimeout(()=>$('hint').style.opacity=0,6000);
}

let eye = terrain.heightAt(player.x, player.z) + 1.65, walk = 0;
const clock = new THREE.Clock();
let closeSlide = false, settling = false;
function slideGrains(x,z,dx,dz,amount) {
  if ((x-player.x)**2+(z-player.z)**2>64) return;
  closeSlide = true;
  particles.trickle(x,z,dx,dz,amount);
}
function frame(dt) {
  if (options.open || document.hidden) return;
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
  const floor=workshop.walk(player);
  workshop.update(player,dt);
  if (f || s) walk += dt * 9;
  const sand = terrain.heightAt(player.x, player.z), steel = robot.topAt(player.x, player.z);
  let ground = Math.max(sand, steel, floor);
  sound.walk(dt, !!(f || s), steel > sand);
  // Na desmontagem, um andaime imaginário põe a visão acima da peça da vez.
  const t = dismantling && dismantle.nearest(player.x, player.z);
  if (t && t.distance < 3.5) ground = Math.max(ground, t.pos.y - .1);
  eye += (ground + 1.65 - eye) * Math.min(1, dt * 8);
  kickAmount = sound.gentle ? 0 : kickAmount * Math.exp(-dt * 9);
  camera.position.set(player.x, eye + (sound.gentle ? 0 : Math.sin(walk) * .025) - kickAmount * .035, player.z);
  camera.rotation.set(player.pitch - kickAmount * .012, player.yaw, 0);
  camera.updateMatrixWorld();
  guide();
  if(!rig.busy)rig.stow(dismantling || (nearShop() && cos<-.12 && player.z<32));
  const held = heldPointer();
  if (dismantling) { if (held) held.digging = true; }
  else {
    if (held && TOOLS[rig.tool].hold) { held.digging = true; digAim(); }
    if (keys.Space) digAim();
  }
  landscape(sound.gentle ? 0 : dt); robot.signal(dt, terrain.heightAt); sky.update(dt); sky.follow(player.x, player.z); particles.tint(sky.daylight);
  rig.update(dt); dismantle.update(dt, !!held || !!keys.Space); bots.update(dt);
  closeSlide=false;
  const sliding=terrain.update(dt,slideGrains);
  if (sliding>0) settling = true;
  if (settling && !terrain.settling) {
    settling = false;
    revealed = robot.revealed(terrain.heightAt); hud();
    if (!rig.busy) save();
  }
  if(closeSlide && sliding>.006) sound.sand('sand','slide',Math.min(1,sliding*35));
  terrain.animate(dt); particles.update(dt);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => { frame(Math.min(clock.getDelta(), .05)); ready(); });
addEventListener('pagehide', save);
window.__game = { camera, city, goCity, dismantle, setMode, version: VERSION, bots, hud, sky, state, player, rig, terrain, robot, digAt, frame, stop: () => renderer.setAnimationLoop(null), revealed: () => revealed };
