// Ato final: o gigante é montado, desperta e anda por uma cidade que pode ser destruída.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ASSEMBLY = 9; // segundos

function windows(wall) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = wall; g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 124; y += 12) for (let x = 6; x < 60; x += 14) { g.fillStyle = Math.random() < .25 ? '#ffd48a' : '#26394a'; g.fillRect(x, y, 8, 7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createCity(renderer, parts, sound, onLeave) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fb4d8'); scene.fog = new THREE.Fog('#8fb4d8', 110, 300);
  const camera = new THREE.PerspectiveCamera(62, 1, .5, 600);
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#5a4c40', 1.5));
  const sun = new THREE.DirectionalLight('#ffe6c0', 2.2); sun.position.set(50, 80, 30); scene.add(sun);
  // Reflexo do céu, para o metal não ficar preto.
  const env = new THREE.Scene(); env.background = new THREE.Color('#b9cde2');
  env.add(new THREE.HemisphereLight('#dcebff', '#8a6a4c', 3));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const flat = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  flat(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), std('#6b6f72'), 0, 0, 0);
  for (let i = -112; i <= 112; i += 16) {
    flat(new THREE.PlaneGeometry(5, 232).rotateX(-Math.PI / 2), std('#34373b'), i + 8, .03, 0);
    flat(new THREE.PlaneGeometry(232, 5).rotateX(-Math.PI / 2), std('#34373b'), 0, .04, i + 8);
  }

  // Prédios.
  const skins = ['#b7a58e', '#8d9aa6', '#a4695a', '#c9c2b4', '#6f8a86'].map(w => std('#ffffff', { map: windows(w) }));
  const roof = std('#55585c'), cube = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), buildings = [];
  for (let x = -96; x <= 96; x += 16) for (let z = -96; z <= 96; z += 16) {
    if (Math.abs(x) < 40 && Math.abs(z) < 40) continue; // praça onde o gigante desperta
    const m = new THREE.Mesh(cube, null), skin = skins[Math.random() * skins.length | 0];
    m.material = [skin, skin, roof, roof, skin, skin];
    m.scale.set(6 + Math.random() * 4, 5 + Math.random() ** 2 * 18, 6 + Math.random() * 4); m.position.set(x, 0, z); scene.add(m);
    buildings.push({ m, height: m.scale.y, fall: 0 });
  }

  // Gigante: cópia das peças, de pé, com braços e pernas articulados.
  const titan = new THREE.Group(), body = new THREE.Group(); scene.add(titan); titan.add(body);
  body.rotation.x = -Math.PI / 2; body.position.set(0, 17.8, -3);
  const limbs = {}, flying = [];
  function pivot(name, at) {
    const p = new THREE.Group(), inner = new THREE.Group(); p.position.copy(at); inner.position.copy(at).negate(); p.add(inner); body.add(p);
    limbs[name] = p; return inner;
  }
  const holders = {};
  for (const [s, lado] of [[-1, 'esquerdo'], [1, 'direito']]) {
    const leg = pivot('leg' + s, V(s * 2, -3, -3)), arm = pivot('arm' + s, V(s * 5.3, -2.75, 6));
    for (const n of ['coxa', 'perna', 'pé']) holders[`${n} ${lado}`] = leg;
    for (const n of ['braço', 'antebraço', 'mão']) holders[`${n} ${lado}`] = arm;
  }
  let built = false;
  function build() {
    if (built) return; built = true;
    for (const part of parts) {
      const c = part.clone(); c.visible = true; (holders[part.name] || body).add(c);
      const home = c.position.clone(), a = flying.length * 2.4;
      flying.push({ c, home, from: home.clone().add(V(Math.cos(a) * 45, 20 + (flying.length % 5) * 8, Math.sin(a) * 30)), landed: false });
    }
  }

  // Raio do reator.
  const beamMat = new THREE.MeshBasicMaterial({ color: '#7ff4ff', transparent: true, opacity: .85 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 90, 12).rotateX(Math.PI / 2).translate(0, 0, -45), beamMat); beam.visible = false; scene.add(beam);

  // Entulho e poeira.
  const rubble = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#8b857b'), 500), bits = [], dummy = new THREE.Object3D();
  rubble.frustumCulled = false; scene.add(rubble);
  for (let i = 0; i < 500; i++) { bits.push({ p: V(0, -10, 0), v: V(0, 0, 0), s: .1, live: false }); dummy.scale.setScalar(0); dummy.updateMatrix(); rubble.setMatrixAt(i, dummy.matrix); }
  const puffs = Array.from({ length: 60 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#c9bfb0', transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; scene.add(m); return { m, life: 0, size: 1 };
  });
  let nb = 0, np = 0;
  function debris(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const b = bits[nb = (nb + 1) % bits.length];
      b.p.set(x + Math.random() * 6 - 3, Math.random() * y, z + Math.random() * 6 - 3); b.v.set(Math.random() * 14 - 7, Math.random() * 10, Math.random() * 14 - 7);
      b.s = .4 + Math.random() * 1.3; b.live = true;
    }
  }
  function puff(x, y, z, size) {
    const p = puffs[np = (np + 1) % puffs.length];
    p.m.position.set(x, y, z); p.size = size; p.life = 1; p.m.visible = true;
  }

  let wrecked = 0, shake = 0;
  const wreck = document.getElementById('wreck'), pilot = document.getElementById('pilot');
  function smash(b) {
    if (b.fall) return;
    b.fall = .001; b.tilt = V(Math.random() - .5, 0, Math.random() - .5); wrecked++; shake = Math.max(shake, .8); sound.boom(.8);
    debris(b.m.position.x, b.height, b.m.position.z, 16); puff(b.m.position.x, 2, b.m.position.z, 8);
    wreck.textContent = Math.round(wrecked / buildings.length * 100) + '%' + (wrecked === buildings.length ? ' · tudo no chão!' : '');
  }
  const around = (x, z, r) => { for (const b of buildings) if (Math.hypot(b.m.position.x - x, b.m.position.z - z) < r + b.m.scale.x / 2) smash(b); };

  let active = false, intro = 0, yaw = 0, gait = 0, moving = 0, act = null, clock = 0;
  const pos = V(0, 0, 0), ahead = () => V(-Math.sin(yaw), 0, -Math.cos(yaw));
  function attack(kind) {
    if (!active || intro > 0 || act) return;
    act = { kind, t: 0, hit: false };
  }
  for (const btn of document.querySelectorAll('#acts button')) btn.addEventListener('pointerdown', () => { sound.unlock(); attack(btn.dataset.act); });
  document.getElementById('leave').addEventListener('click', () => { active = false; onLeave(); });
  addEventListener('keydown', e => { if (e.code === 'KeyJ') attack('punch'); if (e.code === 'KeyK') attack('jump'); if (e.code === 'KeyL') attack('beam'); });

  function reset() {
    for (const b of buildings) { b.fall = 0; b.m.position.y = 0; b.m.rotation.set(0, 0, 0); b.m.scale.y = b.height; b.m.visible = true; }
    wrecked = 0; wreck.textContent = '0%'; pos.set(0, 0, 0); yaw = 0; act = null; gait = 0;
  }

  function update(dt, forward, side) {
    clock += dt;
    let lift = 0;
    if (intro > 0) { // as peças voam até o lugar e o gigante acende
      intro -= dt;
      const t = ASSEMBLY - intro;
      flying.forEach((f, i) => {
        const k = Math.min(1, Math.max(0, (t - .5 - i * .25) / 1.4)), e = 1 - (1 - k) ** 3;
        f.c.position.lerpVectors(f.from, f.home, e); f.c.visible = k > 0;
        if (k === 1 && !f.landed) { f.landed = true; sound.clank(); shake = .25; }
      });
      if (intro <= 0) { pilot.classList.remove('waking'); sound.boom(1); shake = 1.2; puff(0, 2, 0, 14); }
    } else {
      yaw -= side * dt * 1.1;
      moving += (Math.min(1, Math.abs(forward)) - moving) * Math.min(1, dt * 4);
      const speed = forward * 9 * dt, d = ahead();
      pos.x = Math.min(105, Math.max(-105, pos.x + d.x * speed)); pos.z = Math.min(105, Math.max(-105, pos.z + d.z * speed));
      const before = Math.sin(gait); gait += dt * 3.2 * moving * Math.sign(forward || 1);
      if (moving > .4 && Math.sign(before) !== Math.sign(Math.sin(gait))) { sound.boom(.5); shake = Math.max(shake, .3); puff(pos.x, 1, pos.z, 5); }
      if (moving > .1) around(pos.x, pos.z, 4);
    }
    const swing = Math.sin(gait) * .45 * moving;
    let punch = 0, crouch = 0;
    beam.visible = false;
    if (act) {
      act.t += dt; const d = ahead();
      if (act.kind === 'punch') {
        punch = Math.sin(Math.min(1, act.t / .7) * Math.PI);
        if (!act.hit && act.t > .35) { act.hit = true; around(pos.x + d.x * 13, pos.z + d.z * 13, 9); sound.boom(.9); }
        if (act.t > .7) act = null;
      } else if (act.kind === 'jump') {
        const k = act.t / 1.3;
        lift = Math.sin(Math.min(1, k) * Math.PI) * 14; crouch = Math.sin(Math.min(1, k) * Math.PI);
        if (k >= 1) { around(pos.x, pos.z, 24); sound.boom(1); shake = 2; for (let i = 0; i < 12; i++) puff(pos.x + Math.cos(i / 2) * 14, 1, pos.z + Math.sin(i / 2) * 14, 7); act = null; }
      } else {
        beam.visible = act.t > .35; beam.position.set(pos.x + d.x * 3, 23 + lift, pos.z + d.z * 3); beam.rotation.set(-.2, yaw, 0, 'YXZ');
        beam.scale.x = beam.scale.y = 1 + Math.sin(clock * 50) * .15;
        if (act.t > .35) for (const b of buildings) {
          const rx = b.m.position.x - pos.x, rz = b.m.position.z - pos.z, along = rx * d.x + rz * d.z;
          if (along > 0 && along < 92 && Math.abs(rx * d.z - rz * d.x) < 2 + b.m.scale.x / 2) smash(b);
        }
        if (act.t > 1.4) act = null;
      }
    }
    for (const s of [-1, 1]) {
      limbs['leg' + s].rotation.x = swing * s + crouch * .5;
      // braço direito dá o soco
      limbs['arm' + s].rotation.x = -swing * s * .7 + (s > 0 ? punch * 1.7 : 0) + crouch * .9;
    }
    titan.position.set(pos.x, lift + Math.abs(Math.cos(gait)) * .6 * moving, pos.z); titan.rotation.y = yaw;

    for (const b of buildings) if (b.fall && b.fall < 1) {
      b.fall = Math.min(1, b.fall + dt * .8);
      const k = b.fall * b.fall;
      b.m.scale.y = b.height * (1 - k * .9); b.m.rotation.set(b.tilt.x * k * .7, 0, b.tilt.z * k * .7);
      if (Math.random() < dt * 8) puff(b.m.position.x + Math.random() * 6 - 3, 1.5, b.m.position.z + Math.random() * 6 - 3, 6);
    }
    bits.forEach((b, i) => {
      if (!b.live) return;
      b.v.y -= 22 * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y < b.s / 2) { b.p.y = b.s / 2; b.v.set(0, 0, 0); b.live = false; }
      dummy.position.copy(b.p); dummy.rotation.set(b.p.x, b.p.z, 0); dummy.scale.setScalar(b.s); dummy.updateMatrix(); rubble.setMatrixAt(i, dummy.matrix);
      rubble.instanceMatrix.needsUpdate = true;
    });
    for (const p of puffs) if (p.life > 0) {
      p.life -= dt * .7; p.m.scale.setScalar(p.size * (1.3 - p.life)); p.m.material.opacity = Math.max(0, p.life) * .55; p.m.visible = p.life > 0;
    }
    shake *= Math.exp(-dt * 5);
    const d = ahead(), j = () => (Math.random() - .5) * shake;
    if (intro > 0) { const a = -.7 + (ASSEMBLY - intro) * .12; camera.position.set(Math.sin(a) * 46, 30, -Math.cos(a) * 46); }
    // um pouco para o lado, para o gigante não tampar o que está à frente
    else camera.position.set(pos.x - d.x * 34 - d.z * 9 + j(), 37 + lift * .5 + j(), pos.z - d.z * 34 + d.x * 9 + j());
    camera.lookAt(pos.x + d.x * 10, 16 + lift * .5, pos.z + d.z * 10);
    renderer.render(scene, camera);
  }

  return {
    update, attack,
    look(dx) { if (intro <= 0) yaw += dx; },
    enter(assemble) {
      build(); reset(); active = true; intro = assemble ? ASSEMBLY : 0; pilot.classList.toggle('waking', !!assemble);
      flying.forEach(f => { f.landed = false; f.c.position.copy(f.home); f.c.visible = true; });
    },
    resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); },
    get active() { return active; },
    get destroyed() { return wrecked / buildings.length; },
    get waking() { return intro > 0; },
  };
}
