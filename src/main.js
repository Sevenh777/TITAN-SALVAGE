import { reflections } from './detail.js';
import { horizon } from './horizon.js';
import * as THREE from 'three';
import { createTerrain, FINGER } from './terrain.js';
import { createRobot } from './robot.js';
import { createElevator } from './elevator.js';
import { createSound } from './audio.js';
import { createParticles } from './effects.js';
import { createRig, TOOLS } from './tools.js';
import { createSky } from './sky.js';
import { createBots, MAX_BOTS } from './bots.js';
import { createWorkshop, WORKSHOP } from './workshop.js';
import { createDismantle, KITS } from './dismantle.js';
import { createCity } from './city.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VERSION = '0.18.0', TEST = window.TITAN_TESTE, KEY = TEST ? `titan-salvage:teste-${TEST}` : 'titan-salvage:p01';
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
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, .05, 800);
camera.rotation.order = 'YXZ';
scene.add(camera);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), coarse ? .22 : .34, .42, .82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const sky = createSky(scene, { shadowSize: coarse ? 1024 : 2048 });
// Reflexo simples do céu para o metal.
scene.environment = reflections();

const terrain = createTerrain(scene);
const landscape = horizon(scene,terrain);
const robot = await createRobot(scene);
if (robot.tip) terrain.aimClue(robot.tip.x, robot.tip.z);
const elevator = createElevator(scene, terrain);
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

const START = { x: FINGER.x, z: FINGER.z + 7.3, yaw: 0, pitch: -.28 }, WORLD = 4; // versão do terreno salvo
const player = { ...START };
const state = { credits: 0, step: 0, bots: 0 };
let kickAmount = 0, revealed = 0, collected = 0;
const found = new Set();
function noteDiscoveries() {
  for (const text of robot.discoveries(terrain.heightAt)) {
    if (found.has(text)) continue;
    found.add(text); hint(text);
  }
}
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
  onDone: () => { showGain(); revealed = robot.revealed(terrain.heightAt); hud(); noteDiscoveries(); save(); },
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
const browsing = () => nearShop() && Math.cos(player.yaw)<-.12 && player.z<32;
const affordable = () => (STEPS[state.step + 1] && state.credits >= STEPS[state.step + 1].price) ||
  (state.step >= VACUUM_STEP && state.bots < MAX_BOTS && state.credits >= botPrice(state.bots));
let couldBuy = false, atWorkshop = false;
// Seta e distância até a oficina; a loja só abre lá.
function guide() {
  const near = nearShop(), dx = WORKSHOP.x - player.x, dz = WORKSHOP.z - player.z, sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  if (near && !atWorkshop) hint('Toque no produto ou no preço para comprar');
  atWorkshop = near;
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
  const open = revealed >= UNLOCK && !dismantle.finished;
  $('mode').hidden = !open && !dismantling;
  $('mode').textContent = dismantling ? 'Voltar a escavar' : 'Desmontar o robô';
  $('final').hidden = !dismantle.finished;
  if (dismantling) $('tool').textContent = dismantle.kitName;
  workshop.refresh(offers());
  const can = !!affordable();
  if (can && !couldBuy && !nearShop()) hint('Créditos para melhorar: vá até a oficina');
  couldBuy = can;
}
const BACKUP = `${KEY}:backup`;
let holdSave = false, saveWarned = false, pendingAlert = '';
const snapshot = () => ({ v: 1, world: WORLD, ladder: LADDER, credits: state.credits, step: state.step, bots: state.bots, player: { ...player }, time: sky.time, desm: dismantle.save(), sand: terrain.serialize() });
function save() {
  if (holdSave) return false;
  try { localStorage.setItem(KEY, JSON.stringify(snapshot())); saveWarned = false; return true; }
  catch { if (!saveWarned) { saveWarned = true; hint('Não foi possível salvar o progresso.'); } return false; }
}
function readSave(raw) {
  const d = JSON.parse(raw); if (d?.v !== 1) return { kind: 'invalid' };
  // Outro terreno (0.8.0): o jogo recomeça e o save anterior fica guardado numa cópia.
  const step = d.ladder !== LADDER && d.step >= BLOWER_STEP ? d.step + 3 : d.step;
  const bots = Math.min(MAX_BOTS, d.bots ?? 0);
  if (!Number.isFinite(d.credits) || d.credits < 0) return { kind: 'invalid' };
  if (!Number.isInteger(step) || !STEPS[step]) return { kind: 'invalid' };
  if (!Number.isInteger(d.bots ?? 0) || (d.bots ?? 0) < 0) return { kind: 'invalid' };
  if (d.player != null && !['x', 'z', 'yaw', 'pitch'].every(k => Number.isFinite(d.player[k]))) return { kind: 'invalid' };
  if (d.time != null && !Number.isFinite(d.time)) return { kind: 'invalid' };
  if (d.desm != null) {
    if (typeof d.desm !== 'object' || Array.isArray(d.desm)) return { kind: 'invalid' };
    if (d.desm.kit != null && (!Number.isInteger(d.desm.kit) || d.desm.kit < 0 || d.desm.kit >= KITS.length)) return { kind: 'invalid' };
    if (d.desm.done != null && !Array.isArray(d.desm.done)) return { kind: 'invalid' };
  }
  // Titã deitado (mundo 3): a mina muda, mas créditos, ferramentas e desmontagem seguem.
  if (d.world === 3) return { kind: 'migrate', data: { ...d, step, bots } };
  if (d.world !== WORLD) return { kind: 'world', data: d };
  if (!terrain.accepts(d.sand)) return { kind: 'invalid' };
  return { kind: 'ok', data: { ...d, step, bots } };
}
function applySave(d) {
  if (!terrain.load(d.sand)) throw new Error('sand');
  if (d.player) Object.assign(player, d.player);
  state.credits = d.credits; state.step = d.step; state.bots = d.bots;
  if (d.time != null) sky.setTime(d.time);
  dismantle.load(d.desm);
  rig.setTool(STEPS[state.step].tool, STEPS[state.step].lv); bots.setCount(state.bots);
}
function applyMigrated(d) {
  terrain.reset();
  Object.assign(player, START);
  state.credits = d.credits; state.step = d.step; state.bots = d.bots;
  if (d.time != null) sky.setTime(d.time);
  dismantle.load(d.desm);
  // Quem já tinha aberto a desmontagem continua no ato seguinte, com o Titã à vista.
  if (d.desm && ((d.desm.done && d.desm.done.length) || d.desm.kit)) terrain.expose();
  rig.setTool(STEPS[state.step].tool, STEPS[state.step].lv); bots.setCount(state.bots);
}
function keepBroken(raw) {
  try { localStorage.setItem(BACKUP, raw); } catch {}
  holdSave = true;
  pendingAlert = 'Não foi possível carregar o progresso. O save original foi preservado.';
}
function load() {
  let raw;
  try { raw = localStorage.getItem(KEY); } catch { pendingAlert = 'Não foi possível ler o save deste navegador.'; holdSave = true; return; }
  if (!raw) return;
  let parsed;
  try { parsed = readSave(raw); } catch { parsed = { kind: 'invalid' }; }
  if (parsed.kind === 'world') { try { localStorage.setItem(`${KEY}:mundo${parsed.data.world ?? 1}`, raw); } catch {} return; }
  if (parsed.kind === 'migrate') {
    try { localStorage.setItem(BACKUP, raw); localStorage.setItem(`${KEY}:mundo3`, raw); } catch {}
    try {
      applyMigrated(parsed.data);
      holdSave = true;
      pendingAlert = 'O deserto foi refeito com o Titã em pé. Créditos e ferramentas foram mantidos. O save anterior ficou guardado.';
    } catch { keepBroken(raw); }
    return;
  }
  if (parsed.kind !== 'ok') return keepBroken(raw);
  try { applySave(parsed.data); } catch { keepBroken(raw); }
}
function downloadSave(raw, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function showSaveAlert(text) {
  $('saveAlertText').textContent = text; $('saveAlert').hidden = false;
}

let hintTimer;
function hint(text) {
  const el = $('hint'); el.textContent = text; el.style.opacity = 1;
  clearTimeout(hintTimer); hintTimer = setTimeout(() => el.style.opacity = 0, 3000);
}

// Coordenadas lógicas da tela em paisagem, inclusive com rotação por CSS.
const viewport={width:0,height:0,rotated:false};
function point(ev) {
  return viewport.rotated ? {x:ev.clientY,y:viewport.height-ev.clientX} : {x:ev.clientX,y:ev.clientY};
}
const ray = new THREE.Raycaster();
function productAt(x,y) {
  if (!nearShop() || city.active) return null;
  ray.setFromCamera(new THREE.Vector2(x/viewport.width*2-1,1-y/viewport.height*2),camera);
  return workshop.pick(ray);
}
let lastClank = 0;
function digAt(cx, cy) {
  if (browsing()) return;
  if (dismantling) return dismantle.tap();
  if (rig.busy) return;
  ray.setFromCamera(new THREE.Vector2(cx / viewport.width * 2 - 1, 1 - cy / viewport.height * 2), camera);
  const sandHit = terrain.raycast(ray.ray), metalHit = robot.raycast(ray.ray);
  if (elevator.near(player.x, player.z) && elevator.label(player)) { elevator.use(player); hint(elevator.label(player) || 'Elevador'); return; }
  if (metalHit && (!sandHit || metalHit.distance < sandHit.distance)) {
    if (performance.now() - lastClank > 700) { lastClank = performance.now(); sound.clank(); hint('Metal! Cave a areia em volta.'); }
    return;
  }
  if (!sandHit) return;
  if (sandHit.point.distanceTo(camera.position) > TOOLS[rig.tool].reach) return hint('Chegue mais perto');
  rig.start(sandHit.point);
}

// A ferramenta age sempre onde a mira (centro da tela) aponta.
const digAim = () => digAt(viewport.width / 2, viewport.height / 2);

// Toque/mouse: toque curto em qualquer lugar cava, arrastar olha, segurar repete.
// Cada dedo é acompanhado separadamente: um toque "perdido" nunca bloqueia os próximos.
const fingers = new Map();
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', ev => {
  if (ev.button !== 0) return;
  sound.unlock();
  const {x,y}=point(ev);
  fingers.set(ev.pointerId, { type:ev.pointerType, x,y,sx:x,sy:y,product:productAt(x,y),
    moved:false,digging:false,at:performance.now() });
  try { canvas.setPointerCapture(ev.pointerId); } catch {}
});
canvas.addEventListener('pointermove', ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  if (!(ev.buttons & 1)) { fingers.delete(ev.pointerId); return; }
  const {x,y}=point(ev);
  if (Math.hypot(x-f.sx,y-f.sy)>10) f.moved=true;
  if (f.moved) {
    if (city.active) city.look((x-f.x)*.0045);
    else player.yaw-=(x-f.x)*.0045;
    player.pitch=Math.min(1.2,Math.max(-1.35,player.pitch-(y-f.y)*.0045));
  }
  f.x=x; f.y=y;
});
const release = ev => {
  const f = fingers.get(ev.pointerId); if (!f) return;
  fingers.delete(ev.pointerId);
  if (ev.type !== 'pointerup' || city.active || f.moved || f.digging || performance.now()-f.at>=450) return;
  const {x,y}=point(ev);
  if (Math.hypot(x-f.sx,y-f.sy)>10) return;
  if (f.product) {
    if (productAt(x,y)===f.product) purchase(f.product);
    return;
  }
  if (!productAt(x,y)) digAim();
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
document.addEventListener('visibilitychange', () => { clearInput(); if (document.hidden) save(); });
for (const type of ['touchend','touchcancel']) window.addEventListener(type, ev => {
  if (!ev.touches.length) for (const [id,f] of fingers)
    if (f.type === 'touch') fingers.delete(id);
}, {capture:true, passive:true});

function heldPointer() {
  for (const [id,f] of fingers) {
    // Só repetir enquanto o navegador confirma a captura desse contato.
    if (f.product || !canvas.hasPointerCapture(id)) continue;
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
  const dx=(ev.clientX-r.left-r.width/2)/45, dy=(ev.clientY-r.top-r.height/2)/45;
  let x=viewport.rotated?dy:dx, y=viewport.rotated?-dx:dy;
  const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l;
  $('knob').style.transform = `translate(${stick.x * 33}px,${stick.y * 33}px)`;
}
$('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); moveStick(e); });
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
const stopStick = () => { stick.id = null; stick.x = stick.y = 0; $('knob').style.transform = ''; };
$('stick').addEventListener('pointerup', stopStick); $('stick').addEventListener('pointercancel', stopStick);

// Etiquetas e compras usam o mesmo catálogo, recalculado no instante do toque.
function offers() {
  const next=STEPS[state.step+1], items={};
  for(const tool of Object.keys(TOOLS)){
    const sale=STEPS.find((s,i)=>s.tool===tool && i>state.step);
    const name=tool==='hand'?'Luva':TOOLS[tool].name;
    items[tool]={name:name+(sale?' N'+sale.lv:''),price:sale?.price,
      status:!sale?'Adquirido':sale===next?'À venda':'Bloqueado'};
  }
  items.bot={name:'Robô aspirador',price:state.bots<MAX_BOTS?botPrice(state.bots):0,
    status:state.bots>=MAX_BOTS?'Máximo':state.step<VACUUM_STEP?'Bloqueado':'À venda'};
  const kit=dismantle.nextKit;
  items.kit={name:kit?.name||'Desmontagem',price:kit?.price,
    status:!kit?'Completo':revealed<UNLOCK && !dismantling?'Bloqueado':'À venda'};
  return items;
}
let lastPurchase=-Infinity;
function purchase(id) {
  if (!nearShop() || performance.now()-lastPurchase<480) return;
  if (id.startsWith('kit') && id!=='kit') {
    const kit=KITS[Number(id.slice(3))];
    if (kit!==dismantle.nextKit) {
      const owned=KITS.indexOf(kit)<=KITS.findIndex(k=>k.name===dismantle.kitName);
      return hint(kit.name+' · '+(owned?'Já adquirida':'Bloqueada'));
    }
    id='kit';
  }
  const item=offers()[id];
  if (!item) return;
  if (item.status!=='À venda') {
    if (item.status!=='Bloqueado') return hint(item.name+' · '+item.status);
    if (id==='bot') return hint('Compre o aspirador para liberar o robô');
    if (id==='kit') return hint('Revele 98% do TITAN para liberar a desmontagem');
    const next=STEPS[state.step+1];
    return hint('Primeiro compre '+offers()[next.tool].name);
  }
  if (rig.busy) return hint('Aguarde o fim da escavação');
  if (state.credits<item.price) {
    const missing=Math.ceil(item.price-state.credits);
    return hint(item.name+' · '+(missing===1?'Falta 1':('Faltam '+missing.toLocaleString('pt-BR')))+' CR');
  }
  clearDig();
  lastPurchase=performance.now();
  state.credits-=item.price;
  if (id==='kit') dismantle.upgrade();
  else if (id==='bot') bots.setCount(++state.bots);
  else {
    const next=STEPS[++state.step];
    rig.setTool(next.tool,next.lv);
  }
  hud(); save(); sound.release(1);
  hint('✓ '+item.name+' · −'+item.price.toLocaleString('pt-BR')+' CR');
}
$('lift').addEventListener('click', () => { if (elevator.use(player)) hint('Elevador'); });
$('mode').addEventListener('click', () => { setMode(!dismantling); hint(dismantling ? 'Mire num ponto azul e segure' : 'Ferramenta de escavar de volta'); });
$('final').addEventListener('click', () => goCity(true));
let armed = 0;
$('reset').addEventListener('click', () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); $('reset').textContent = 'Toque de novo para apagar'; setTimeout(() => $('reset').textContent = 'Recomeçar', 3000); return; }
  options.close(); collected=0; setMode(false); dismantle.load(); terrain.reset(); Object.assign(state, { credits: 0, step: 0, bots: 0 }); bots.setCount(0); Object.assign(player, START);
  rig.setTool('hand'); sky.setTime(.319); revealed = robot.revealed(terrain.heightAt); found.clear(); hud(); noteDiscoveries(); holdSave = false; $('saveAlert').hidden = true; save(); armed = 0; $('reset').textContent = 'Recomeçar';
});
$('exportSave').onclick = () => downloadSave(JSON.stringify(snapshot()), 'titan-salvage-save.json');
$('importSaveBtn').onclick = () => $('importSave').click();
$('importSave').onchange = async () => {
  const file = $('importSave').files[0]; $('importSave').value = '';
  if (!file) return;
  try {
    const raw = await file.text();
    const parsed = readSave(raw);
    if (parsed.kind === 'migrate') {
      try { localStorage.setItem(BACKUP, raw); localStorage.setItem(`${KEY}:mundo3`, raw); } catch {}
      setMode(false); applyMigrated(parsed.data); holdSave = true;
      showSaveAlert('Save antigo com o Titã deitado. Créditos e ferramentas foram mantidos. O arquivo original pode ser baixado.');
      revealed = robot.revealed(terrain.heightAt); hud(); hint('Progresso antigo adaptado.');
      return;
    }
    if (parsed.kind !== 'ok') return hint('Este arquivo de save não é válido.');
    setMode(false); applySave(parsed.data); holdSave = false; $('saveAlert').hidden = true;
    revealed = robot.revealed(terrain.heightAt); hud(); save(); hint('Progresso importado.');
  } catch { hint('Este arquivo de save não é válido.'); }
};
$('saveKeep').onclick = () => { holdSave = false; $('saveAlert').hidden = true; save(); hint('O save anterior continua guardado.'); };
$('saveDownload').onclick = () => {
  let raw = null;
  try { raw = localStorage.getItem(BACKUP) || localStorage.getItem(KEY); } catch {}
  if (raw) downloadSave(raw, 'titan-salvage-save-original.json');
  else hint('Não foi possível baixar o save original.');
};

function resize() {
  const rotated=innerHeight>innerWidth;
  if (viewport.width && (rotated!==viewport.rotated || viewport.width!==Math.max(innerWidth,innerHeight))) clearInput();
  viewport.rotated=rotated;
  viewport.width=Math.max(innerWidth,innerHeight);
  viewport.height=Math.min(innerWidth,innerHeight);
  renderer.setSize(viewport.width,viewport.height);
  composer.setSize(viewport.width,viewport.height);
  camera.aspect=viewport.width/viewport.height;
  camera.fov=76; camera.updateProjectionMatrix();
  city.resize(camera.aspect);
  particles.resize(renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
}
addEventListener('resize',resize); resize();
// Em telas que não permitem o bloqueio nativo, o CSS já dispõe o jogo em paisagem.
if (coarse && screen.orientation?.lock) {
  const lock=async()=>{try { await screen.orientation.lock('landscape'); } catch {}};
  lock();
  document.addEventListener('fullscreenchange',()=>{ if(document.fullscreenElement) lock(); });
}

// Link de teste: começa direto numa ferramenta, com save separado do jogo.
if (TEST && STEPS.some(s => s.tool === TEST)) { state.step = STEPS.findIndex(s => s.tool === TEST); rig.setTool(TEST, 1); Object.assign(player, { x: FINGER.x, z: 8.4, yaw: 0, pitch: -.45 }); }
if (TEST === 'desmonte') { terrain.expose(); Object.assign(player, { x: .4, z: 5.4, yaw: 0, pitch: -.15 }); }
if (TEST === 'revelado') { terrain.expose(); Object.assign(player, { x: 11, z: 14, yaw: -.4, pitch: -.18 }); }
load();
revealed = robot.revealed(terrain.heightAt);
hud(); noteDiscoveries(); if (TEST === 'final') goCity(true);
if (TEST === 'desmonte') { setMode(true); hint('Mire num ponto azul e segure · a oficina fica atrás da cabeça'); }
function ready() {
  const loading=$('loading');
  if(!loading || loading.classList.contains('ready')) return;
  loading.classList.add('ready');
  setTimeout(()=>loading.remove(),500);
  if (!hintTimer) hintTimer=setTimeout(()=>$('hint').style.opacity=0,6000);
  if (pendingAlert) { showSaveAlert(pendingAlert); pendingAlert = ''; }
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
  const riding = elevator.update(dt, player);
  const f = riding ? 0 : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
  const s = riding ? 0 : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  const speed = 3.2 * dt / Math.max(1, Math.hypot(f, s));
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const feet = terrain.heightAt(player.x, player.z);
  const nx = Math.min(30, Math.max(-30, player.x + (-sin * f + cos * s) * speed));
  const nz = Math.min(40, Math.max(-30, player.z + (-cos * f - sin * s) * speed));
  if (!robot.blocked(nx, player.z, feet)) player.x = nx;
  if (!robot.blocked(player.x, nz, feet)) player.z = nz;
  const floor=workshop.walk(player);
  workshop.update(player,dt);
  if (f || s) walk += dt * 9;
  const sand = terrain.heightAt(player.x, player.z), steel = robot.topAt(player.x, player.z);
  let ground = sand;
  if (steel > sand && steel <= Math.max(sand, feet) + 1.2) ground = steel;
  if (floor) ground = Math.max(ground, floor);
  sound.walk(dt, !!(f || s), steel > sand && steel <= sand + 1.2);
  // Na desmontagem, um andaime imaginário põe a visão acima da peça da vez.
  const t = dismantling && dismantle.nearest(player.x, player.z);
  if (t && t.distance < 3.5) ground = Math.max(ground, t.pos.y - .1);
  if (player.rideY != null) eye = player.rideY;
  else eye += (ground + 1.65 - eye) * Math.min(1, dt * 8);
  kickAmount = sound.gentle ? 0 : kickAmount * Math.exp(-dt * 9);
  camera.position.set(player.x, eye + (sound.gentle ? 0 : Math.sin(walk) * .025) - kickAmount * .035, player.z);
  camera.rotation.set(player.pitch - kickAmount * .012, player.yaw, 0);
  camera.updateMatrixWorld();
  guide();
  const shopping=browsing();
  if(!rig.busy) rig.stow(dismantling || shopping);
  const held = heldPointer();
  if (dismantling) { if (held) held.digging = true; }
  else {
    if (held && TOOLS[rig.tool].hold) { held.digging = true; digAim(); }
    if (keys.Space) digAim();
  }
  landscape(sound.gentle ? 0 : dt); robot.signal(dt, terrain.heightAt); sky.update(dt); sky.follow(player.x, player.z, Math.max(0, eye - 1.65)); particles.tint(sky.daylight);
  const lift = elevator.label(player);
  $('lift').hidden = !lift || dismantling || city.active;
  if (lift && $('lift').textContent !== (elevator.near(player.x, player.z) ? 'Elevador' : 'Subir')) $('lift').textContent = elevator.near(player.x, player.z) ? 'Elevador' : 'Subir';
  rig.update(dt); dismantle.update(dt, !!held || !!keys.Space, shopping); bots.update(dt);
  closeSlide=false;
  const sliding=terrain.update(dt,slideGrains);
  if (sliding>0) settling = true;
  if (settling && !terrain.settling) {
    settling = false;
    revealed = robot.revealed(terrain.heightAt); hud(); noteDiscoveries();
    if (!rig.busy) save();
  }
  if(closeSlide && sliding>.006) sound.sand('sand','slide',Math.min(1,sliding*35));
  terrain.animate(dt); particles.update(dt);
  composer.render();
}
renderer.setAnimationLoop(() => { frame(Math.min(clock.getDelta(), .05)); ready(); });
addEventListener('pagehide', save);
window.__game = { camera, city, goCity, dismantle, setMode, version: VERSION, bots, hud, sky, state, player, rig, terrain, robot, elevator, digAt, frame, stop: () => renderer.setAnimationLoop(null), revealed: () => revealed };
