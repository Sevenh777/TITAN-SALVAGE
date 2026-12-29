// Grãos, poeira e sons.
import * as THREE from 'three';

export function createParticles(scene, heightAt) {
  const MAX = 900;
  const grains = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.035), new THREE.MeshStandardMaterial({ color: '#d9a362', roughness: 1 }), MAX);
  grains.frustumCulled = false; scene.add(grains);
  const P = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 1 }));
  const dummy = new THREE.Object3D(); let next = 0;
  dummy.scale.setScalar(0); dummy.updateMatrix();
  for (let i = 0; i < MAX; i++) grains.setMatrixAt(i, dummy.matrix);
  function emit(at, vel, spread, count) {
    for (let n = 0; n < count; n++) {
      const g = P[next = (next + 1) % MAX], r = () => (Math.random() - .5);
      g.p.set(at.x + r() * .25, at.y + r() * .1, at.z + r() * .25);
      g.v.set(vel.x + r() * spread, vel.y + Math.random() * spread * .7, vel.z + r() * spread);
      g.life = .7 + Math.random() * .7; g.s = .4 + Math.random() * 1.6;
    }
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
    P.forEach((g, i) => {
      if (g.life <= 0) return;
      g.life -= dt; g.v.y -= 9 * dt; g.p.addScaledVector(g.v, dt);
      const floor = heightAt(g.p.x, g.p.z);
      if (g.p.y < floor) { g.p.y = floor; g.v.set(0, 0, 0); g.life = Math.min(g.life, .25); }
      dummy.position.copy(g.p); dummy.rotation.set(g.life * 7, i, g.life * 5);
      dummy.scale.setScalar(g.life > 0 ? g.s * Math.min(1, g.life * 4) : 0);
      dummy.updateMatrix(); grains.setMatrixAt(i, dummy.matrix);
    });
    grains.instanceMatrix.needsUpdate = true;
    for (const d of puffs) {
      if (d.life <= 0) continue;
      d.life -= dt * 1.3; d.s.scale.setScalar(d.size * (1.6 - d.life)); d.s.position.y += dt * .25;
      d.s.material.opacity = Math.max(0, d.life) * .6; d.s.visible = d.life > 0;
    }
  }
  const tint = color => { for (const d of puffs) d.s.material.color.copy(color); };
  return { emit, dust, update, tint };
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
  return { unlock, sand, clank };
}
