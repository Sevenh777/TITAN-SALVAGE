// Grãos, poeira e sons.
import * as THREE from 'three';

export function createParticles(scene, heightAt, colorAt) {
  // Milhares de grãos pequenos desenhados como pontos redondos.
  const MAX = 14000;
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), size = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  const attr = (name, arr, n) => { const a = new THREE.BufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const aPos = attr('position', pos, 3), aCol = attr('color', col, 3), aSize = attr('size', size, 1);
  const uniforms = { light: { value: new THREE.Color(1, 1, 1) }, scale: { value: 600 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'attribute float size;attribute vec3 color;uniform float scale;varying vec3 c;void main(){c=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=size>0.?max(1.5,size*scale/-mv.z):0.;}',
    fragmentShader: 'uniform vec3 light;varying vec3 c;void main(){vec2 p=gl_PointCoord-.5;if(dot(p,p)>.25)discard;gl_FragColor=vec4(c*light*(1.1-p.y*.5),1.);\n#include <colorspace_fragment>\n}',
  }));
  points.frustumCulled = false; scene.add(points);
  const palette = ['#f0c488', '#d9a362', '#b97f45', '#fbe0b0', '#8f5c30'].map(c => new THREE.Color(c));
  const P = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 0, to: null }));
  let next = 0;
  const rnd = () => Math.random() - .5;
  function spawn() {
    const i = next = (next + 1) % MAX, g = P[i], c = palette[Math.random() * palette.length | 0];
    col.set([c.r, c.g, c.b], i * 3); g.s = .009 + Math.random() * Math.random() * .022; g.to = null; g.wind = null;
    return g;
  }
  function emit(at, vel, spread, count) {
    for (let n = 0; n < count * 7; n++) {
      const g = spawn();
      g.p.set(at.x + rnd() * .22, at.y + rnd() * .12, at.z + rnd() * .22);
      g.v.set(vel.x + rnd() * spread, vel.y + Math.random() * spread * .7, vel.z + rnd() * spread);
      g.life = .7 + Math.random() * .8;
    }
  }
  // Grãos puxados para um bocal; "to" é o vetor do bocal, que pode se mover.
  function suck(from, radius, to, count) {
    for (let n = 0; n < count; n++) {
      const g = spawn(), a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
      const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
      g.p.set(x, heightAt(x, z) + .02, z); g.v.set(-Math.sin(a), .6, Math.cos(a)); g.to = to; g.life = 1.2;
    }
  }
  // Sopro: riscos curtos (vento e grãos velozes) e nuvens de areia que rolam para a frente.
  const LINES = 2600;
  const lpos = new Float32Array(LINES * 6), lcol = new Float32Array(LINES * 8);
  const lgeo = new THREE.BufferGeometry();
  const aLp = new THREE.BufferAttribute(lpos, 3), aLc = new THREE.BufferAttribute(lcol, 4);
  aLp.setUsage(THREE.DynamicDrawUsage); aLc.setUsage(THREE.DynamicDrawUsage); lgeo.setAttribute('position', aLp); lgeo.setAttribute('color', aLc);
  const lines = new THREE.LineSegments(lgeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  lines.frustumCulled = false; scene.add(lines);
  let nl = 0;
  function line(a, b, c, alpha) {
    if (nl >= LINES) return;
    lpos.set([a.x, a.y, a.z, b.x, b.y, b.z], nl * 6);
    const k = uniforms.light.value;
    lcol.set([c.r * k.r, c.g * k.g, c.b * k.b, alpha, c.r * k.r, c.g * k.g, c.b * k.b, 0], nl * 8); nl++;
  }
  const air = new THREE.Color('#fffaf0'), tail = new THREE.Vector3(), head = new THREE.Vector3();
  // Riscos de ar retos, todos nascendo na ponta do bico e abrindo em cone.
  const gusts = Array.from({ length: 170 }, () => ({ t: Math.random(), a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()) }));
  const jet = { on: false, from: new THREE.Vector3(), to: new THREE.Vector3(), radius: 1 };
  // Chamado a cada quadro enquanto sopra.
  function wind(from, to, radius) { jet.on = true; jet.from.copy(from); jet.to.copy(to); jet.radius = radius; }
  const sideA = new THREE.Vector3(), sideB = new THREE.Vector3(), along = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dusty = new THREE.Color('#ffe6bd');
  function gustPoint(out, g, t) {
    const spread = .04 + t * jet.radius * g.r;
    return out.copy(jet.from).addScaledVector(along, t).addScaledVector(sideA, Math.cos(g.a) * spread).addScaledVector(sideB, Math.sin(g.a) * spread * .55);
  }
  function updateGusts(dt) {
    if (!jet.on) return;
    jet.on = false; along.copy(jet.to).sub(jet.from);
    sideA.crossVectors(along, up).normalize(); sideB.crossVectors(sideA, along).normalize();
    for (const g of gusts) {
      g.t += dt * (3.2 + g.r);
      if (g.t > 1) { g.t = Math.random() * .15; g.a = Math.random() * Math.PI * 2; g.r = Math.sqrt(Math.random()); }
      line(gustPoint(head, g, g.t), gustPoint(tail, g, Math.max(0, g.t - .1)), g.r > .5 ? dusty : air, .38 * (1 - g.t * .7));
    }
  }
  // Grãos soprados: pedrinhas 3D com a cor do chão de onde saíram e a mesma luz e material da duna.
  const BITS = 7000;
  const bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: false }), BITS);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bits.frustumCulled = false; bits.receiveShadow = true; scene.add(bits);
  const B = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), push: new THREE.Vector3(), life: 0, s: 0 }));
  const mtx = new THREE.Matrix4(), tone = new THREE.Color();
  for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, mtx.makeScale(0, 0, 0)); bits.setColorAt(i, tone); }
  let nb = 0, live = 0;
  function blow(at, vel, push) {
    const i = nb = (nb + 1) % BITS, g = B[i], r = Math.random();
    g.p.copy(at); g.p.y = heightAt(at.x, at.z) + .004; g.v.copy(vel); g.push.copy(push);
    g.life = .8 + Math.random() * 1.1;
    g.s = r > .993 ? .03 + Math.random() * .02 : .008 + r * r * .014; // alguns torrões entre muitos grãos finos
    bits.setColorAt(i, colorAt(at.x, at.z, tone).multiplyScalar(.9 + Math.random() * .22));
    bits.instanceColor.needsUpdate = true; live = 3;
  }
  // Poeira fina que sai da ponta junto com o ar.
  function spray(from, vel, life) {
    const i = nb = (nb + 1) % BITS, g = B[i];
    g.p.copy(from); g.v.copy(vel); g.push.set(0, 8, 0); g.life = life; g.s = .004 + Math.random() * .006;
    bits.setColorAt(i, colorAt(from.x + vel.x * life, from.z + vel.z * life, tone).multiplyScalar(.9 + Math.random() * .3));
    bits.instanceColor.needsUpdate = true; live = 3;
  }
  function updateBits(dt) {
    if (live <= 0) return;
    live -= dt;
    for (let i = 0; i < BITS; i++) {
      const g = B[i];
      if (g.life <= 0) continue;
      g.life -= dt;
      const floor = heightAt(g.p.x, g.p.z) + g.s * .4, flying = g.p.y > floor + .02 || g.v.y > .3;
      if (flying) {
        g.v.addScaledVector(g.push, dt); g.v.y -= 8 * dt;
        g.v.x += Math.sin(g.life * 23 + i) * dt * 3; g.v.z += Math.cos(g.life * 19 + i) * dt * 3;
        g.v.multiplyScalar(Math.exp(-dt * .9));
      } else g.v.multiplyScalar(Math.exp(-dt * 7)); // pousou: escorrega e fica no chão
      g.p.addScaledVector(g.v, dt);
      const under = heightAt(g.p.x, g.p.z) + g.s * .4;
      if (g.p.y < under) { g.p.y = under; g.v.y = g.v.y < -1.6 ? -g.v.y * .3 : 0; g.v.x *= .8; g.v.z *= .8; }
      const k = g.life > 0 ? g.s * Math.min(1, g.life * 2.5) : 0, a = i + g.life * (flying ? 9 : 0), c = Math.cos(a), n = Math.sin(a);
      mtx.set(k * c, -k * n, 0, g.p.x, k * n, k * c, 0, g.p.y, 0, 0, k, g.p.z, 0, 0, 0, 1);
      bits.setMatrixAt(i, mtx);
    }
    bits.instanceMatrix.needsUpdate = true;
  }
  const clouds = Array.from({ length: 48 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), life: 0, size: 1 };
  });
  let nc = 0;
  function cloud(at, vel, size) {
    const c = clouds[nc = (nc + 1) % clouds.length];
    colorAt(at.x, at.z, c.s.material.color).multiplyScalar(1.3).multiply(uniforms.light.value);
    c.s.position.copy(at); c.v.copy(vel); c.size = size; c.life = 1; c.s.material.rotation = Math.random() * 6.3; c.s.visible = true;
  }

  const d = new THREE.Vector3();
  function updateGrains(dt) {
    for (let i = 0; i < MAX; i++) {
      const g = P[i];
      if (g.life <= 0) { size[i] = 0; continue; }
      g.life -= dt;
      if (g.to) {
        d.copy(g.to).sub(g.p); const l = d.length();
        if (l < .12) { g.life = 0; size[i] = 0; continue; }
        g.v.multiplyScalar(Math.exp(-dt * 4)).addScaledVector(d, dt * 22 / Math.max(.4, l));
        g.p.addScaledVector(g.v, dt);
      } else if (g.wind) {
        g.v.addScaledVector(g.wind, dt); g.v.y -= 8 * dt;
        g.v.x += Math.sin(g.life * 23 + i) * dt * 4; g.v.z += Math.cos(g.life * 19 + i) * dt * 4;
        g.v.multiplyScalar(Math.exp(-dt * .9)); g.p.addScaledVector(g.v, dt);
        const floor = heightAt(g.p.x, g.p.z) + .008;
        if (g.p.y < floor) { g.p.y = floor; g.v.y = Math.abs(g.v.y) * .4; g.v.x *= .75; g.v.z *= .75; }
        if (!(i % 3) && g.life > 0) line(g.p, tail.copy(g.p).addScaledVector(g.v, -.045), streak, .95 * Math.min(1, g.life * 3));
      } else {
        g.v.y -= 9 * dt; g.p.addScaledVector(g.v, dt);
        const floor = heightAt(g.p.x, g.p.z) + .008;
        if (g.p.y < floor) { g.p.y = floor; g.v.multiplyScalar(.3); g.v.y = 0; g.life = Math.min(g.life, .35); }
      }
      pos[i * 3] = g.p.x; pos[i * 3 + 1] = g.p.y; pos[i * 3 + 2] = g.p.z;
      size[i] = g.life > 0 ? g.s * Math.min(1, g.life * 4) : 0;
    }
    aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = true;
  }
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,225,180,.8)'); gr.addColorStop(1, 'rgba(255,225,180,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  // Nuvem mais escura e granulada que a poeira das outras ferramentas.
  const cc = document.createElement('canvas'); cc.width = cc.height = 128;
  const cx = cc.getContext('2d');
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * 46, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, s = 6 + Math.random() * 14;
    const g = cx.createRadialGradient(px, py, 0, px, py, s);
    g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(px - s, py - s, s * 2, s * 2);
  }
  const sandTex = new THREE.CanvasTexture(cc); sandTex.colorSpace = THREE.SRGBColorSpace;
  for (const c of clouds) c.s.material.map = sandTex;
  const puffs = Array.from({ length: 30 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.visible = false; scene.add(s); return { s, life: 0 };
  });
  let np = 0;
  function dust(at, size) {
    for (let i = 0; i < 4; i++) {
      const d = puffs[np = (np + 1) % puffs.length];
      d.s.position.set(at.x + (Math.random() - .5) * size, at.y + .1, at.z + (Math.random() - .5) * size);
      d.life = 1; d.size = size * (.6 + Math.random() * .6); d.s.visible = true;
    }
  }
  function update(dt) {
    nl = 0; updateGusts(dt); updateGrains(dt); updateBits(dt);
    lgeo.setDrawRange(0, nl * 2); aLp.needsUpdate = aLc.needsUpdate = true;
    for (const c of clouds) {
      if (c.life <= 0) continue;
      c.life -= dt * .95; c.v.multiplyScalar(Math.exp(-dt * 1.8)); c.s.position.addScaledVector(c.v, dt);
      const age = 1 - c.life;
      c.s.scale.setScalar(c.size * (.45 + age * 1.9)); c.s.material.opacity = Math.max(0, Math.min(1, age * 7) * c.life) * .7; c.s.visible = c.life > 0;
    }
    for (const d of puffs) {
      if (d.life <= 0) continue;
      d.life -= dt * 1.3; d.s.scale.setScalar(d.size * (1.6 - d.life)); d.s.position.y += dt * .25;
      d.s.material.opacity = Math.max(0, d.life) * .6; d.s.visible = d.life > 0;
    }
  }
  const tint = color => { uniforms.light.value.copy(color); for (const d of puffs) d.s.material.color.copy(color); };
  const resize = h => uniforms.scale.value = h;
  return { emit, suck, blow, spray, wind, cloud, dust, update, tint, resize };
}

export function createSound() {
  let ctx, buf;
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function sand(dur = .35, freq = 1400, vol = .18) {
    if (!ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .5, t + dur);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random() * .5, dur);
  }
  function clank() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const f of [420, 1130, 1870]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .5);
    }
  }
  // Ruído contínuo do aspirador.
  let hum;
  function vacuum(on) {
    if (!ctx) return;
    if (!hum) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1100; g.gain.value = 0;
      s.connect(f).connect(g).connect(ctx.destination); s.start(); hum = g;
    }
    hum.gain.setTargetAtTime(on ? .12 : 0, ctx.currentTime, .08);
  }
  // Soprador: vento mais agudo e forte que o aspirador.
  let wind;
  function blower(on) {
    if (!ctx) return;
    if (!wind) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; g.gain.value = 0;
      s.connect(f).connect(g).connect(ctx.destination); s.start(); wind = g;
    }
    wind.gain.setTargetAtTime(on ? .28 : 0, ctx.currentTime, .12);
  }
  // Motor das ferramentas elétricas: tom e volume por ferramenta.
  let drive;
  function motor(freq) {
    if (!ctx) return;
    if (!drive) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0;
      o.connect(f).connect(g).connect(ctx.destination); o.start(); drive = { o, g };
    }
    if (freq) drive.o.frequency.setTargetAtTime(freq * (.97 + Math.random() * .06), ctx.currentTime, .03);
    drive.g.gain.setTargetAtTime(freq ? .05 : 0, ctx.currentTime, .05);
  }
  // Estrondo grave: passos, golpes e prédios caindo.
  function boom(power = 1) {
    if (!ctx) return;
    const len = ctx.sampleRate * .7 | 0, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = 180 + 200 * power; g.gain.value = .5 * power;
    s.connect(f).connect(g).connect(ctx.destination); s.start();
  }
  return { unlock, sand, clank, vacuum, blower, motor, boom };
}
