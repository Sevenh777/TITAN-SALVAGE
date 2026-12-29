// Grãos, poeira e sons.
import * as THREE from 'three';

export function createParticles(scene, heightAt) {
  // Milhares de grãos pequenos desenhados como pontos redondos.
  const MAX = 9000;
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
    col.set([c.r, c.g, c.b], i * 3); g.s = .009 + Math.random() * Math.random() * .022; g.to = null;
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
    updateGrains(dt);
    for (const d of puffs) {
      if (d.life <= 0) continue;
      d.life -= dt * 1.3; d.s.scale.setScalar(d.size * (1.6 - d.life)); d.s.position.y += dt * .25;
      d.s.material.opacity = Math.max(0, d.life) * .6; d.s.visible = d.life > 0;
    }
  }
  const tint = color => { uniforms.light.value.copy(color); for (const d of puffs) d.s.material.color.copy(color); };
  const resize = h => uniforms.scale.value = h;
  return { emit, suck, dust, update, tint, resize };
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
  return { unlock, sand, clank, vacuum, blower };
}
