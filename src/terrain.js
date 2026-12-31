// Estado e malha da areia: um campo de alturas editável.
import * as THREE from 'three';
export const SIZE = 64, N = 256, CELL = SIZE / N, FLOOR = -42;
const V = N + 1, HALF = SIZE / 2;
// Ponta do dedo erguido: primeira pista na superfície.
export const FINGER = { x: 6.15, z: 2.25 };
export const ELEVATOR = { x: 16.4, z: 7.2 };

export const noise = (x, z) => Math.sin(x * .7 + z * .33) * Math.cos(z * .55 - x * .21) + .5 * Math.sin(x * 1.9 - z * 1.3);
// Uma grande duna cobre o Titã em pé. Sobre o dedo há uma baixada rasa, por onde só a ponta aparece.
export const DUNE = 9;
export const baseHeight = (x, z) => {
  const e = Math.max(0, HALF - Math.max(Math.abs(x), Math.abs(z)));
  const hollow = 1.15 * Math.exp(-((x - FINGER.x) ** 2 + (z - FINGER.z) ** 2) / 3.4);
  return Math.max(0, DUNE * Math.min(1, e / 10) - hollow) + noise(x, z) * .06 * Math.min(1, e / 3);
};

function grainTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 225 + Math.random() * 30;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createTerrain(scene) {
  const h = new Float32Array(V * V);
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new THREE.BufferAttribute(new Float32Array(V * V * 3), 3);
  geo.setAttribute('color', col);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 22);

  const dry = new THREE.Color('#edaf78'), damp = new THREE.Color('#ae5942'), tmp = new THREE.Color();
  const map = grainTexture();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 1 });
  // Onde o vento bate, a própria superfície ondula e escorre para a frente.
  const flow = { uBlow: { value: new THREE.Vector4(0, 0, 1, 0) }, uDir: { value: new THREE.Vector2(0, -1) }, uTime: { value: 0 }, uLen: { value: 3 } };
  let blowing = 0;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, flow);
    const head = `uniform vec4 uBlow; uniform vec2 uDir; uniform float uTime; uniform float uLen; varying vec2 vSand;
      float sandHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float sandNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(sandHash(i), sandHash(i + vec2(1, 0)), f.x), mix(sandHash(i + vec2(0, 1)), sandHash(i + vec2(1, 1)), f.x), f.y); }
      // Cone: fino embaixo do bico, abrindo até a mira. (ao longo, atravessado em relação à largura, força)
      vec3 sandWind(vec2 w){ vec2 d = w - uBlow.xy; float a = dot(d, uDir), c = dot(d, vec2(-uDir.y, uDir.x));
        float t = a / uLen, half_ = .05 + uBlow.z * clamp(t, 0., 1.2), q = c / half_;
        return vec3(a, q, uBlow.w * smoothstep(1., .35, abs(q)) * smoothstep(.1, .5, t) * smoothstep(1.3, .9, t)); }
`;
    shader.vertexShader = head + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vSand = position.xz;
      vec3 sw = sandWind(position.xz);
      transformed.y += sw.z * .045 * sin(sw.x * 15. - uTime * 17. + sandNoise(position.xz * 3.) * 6.);`);
    shader.fragmentShader = head + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // Marcas do vento em escala real, atenuadas à distância.
      float drift = vSand.y + .27*vSand.x + .18*sin(vSand.x*1.8+vSand.y*.7) + .37*sin(vSand.x*.61-vSand.y*.34);
      float ridge = sin(drift*24.+1.7*sin(drift*3.4));
      float veil = .5+.5*sin(vSand.x*1.9+vSand.y*1.2);
      float detail = 1.-smoothstep(.035,.18,fwidth(drift));
      diffuseColor.rgb *= 1.+(.055*ridge-.06*max(0.,-ridge)*max(0.,-ridge))*detail*(.32+.68*veil);
      diffuseColor.rgb *= 1.+.044*sin(4.5*drift)+.03*sin(1.35*drift);
      vec3 fw = sandWind(vSand);
      if (fw.z > 0.) {
        float streaks = sandNoise(vec2(fw.y * 9., fw.x * 2.5 - uTime * 11.)) - .5;
        float ripple = sin(fw.x * 15. - uTime * 17. + sandNoise(vSand * 3.) * 6.);
        diffuseColor.rgb *= 1. + fw.z * (streaks * .55 + ripple * .12);
      }`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);

  // Dunas ao redor (só cenário).
  const far = new THREE.PlaneGeometry(400, 400, 200, 200).rotateX(-Math.PI / 2);
  const fp = far.attributes.position, fc = [];
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i), out = Math.max(Math.abs(x), Math.abs(z)) - HALF;
    const rise = Math.min(1, Math.max(0, out / 30));
    let y = rise * (3.5 + 3 * Math.sin(x * .06 + 2 * Math.sin(z * .03)) + 2 * Math.cos(z * .08 - x * .02));
    // Chão plano em volta da oficina.
    if (z > 22) y *= Math.min(1, Math.hypot(Math.max(0, Math.abs(x) - 24), Math.max(0, z - 40)) / 14);
    if (out < -.1) y = FLOOR - 2; // por baixo da mina; na borda, os dois se encontram em y = 0
    fp.setY(i, y);
    tmp.copy(dry).multiplyScalar(1 + .04 * noise(x * .2, z * .2)); fc.push(tmp.r, tmp.g, tmp.b);
  }
  far.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
  far.computeVertexNormals();
  const farMesh = new THREE.Mesh(far, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  farMesh.receiveShadow = true; scene.add(farMesh);

  function blow(from, dir, width, length) { flow.uBlow.value.set(from.x, from.z, width, flow.uBlow.value.w); flow.uDir.value.set(dir.x, dir.z); flow.uLen.value = length; blowing = .12; }
  function animate(dt) {
    blowing -= dt; flow.uTime.value = (flow.uTime.value + dt) % 600;
    const u = flow.uBlow.value; u.w += ((blowing > 0 ? 1 : 0) - u.w) * Math.min(1, dt * 7);
  }
  // Cor da areia num ponto, já com a média da textura de grãos.
  function colorAt(x, z, out) {
    const i = Math.min(N, Math.max(0, Math.round((x + HALF) / CELL))), j = Math.min(N, Math.max(0, Math.round((z + HALF) / CELL)));
    return out.fromBufferAttribute(col, j * V + i).multiplyScalar(.83);
  }

  let dirty = true, box = [0, N, 0, N];
  const mark = (i, j) => { box[0] = Math.min(box[0], i); box[1] = Math.max(box[1], i); box[2] = Math.min(box[2], j); box[3] = Math.max(box[3], j); };
  const clean = () => box = [N, 0, N, 0];
  const xOf = i => -HALF + i * CELL;
  function paint(k, x, z) {
    mark(k % V, (k / V) | 0);
    const depth = Math.min(1, Math.max(0, (baseHeight(x, z) - h[k]) / 16));
    tmp.copy(dry).lerp(damp, depth).multiplyScalar(1 + .05 * noise(x * 3, z * 3 + h[k] * 9));
    col.setXYZ(k, tmp.r, tmp.g, tmp.b);
    pos.setY(k, h[k]);
  }
  function refreshAll() {
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) paint(j * V + i, xOf(i), xOf(j));
    dirty = true;
  }
  function reset() {
    clearSlide();
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) h[j * V + i] = baseHeight(xOf(i), xOf(j));
    original.set(h);
    refreshAll();
  }

  function heightAt(x, z) {
    const fx = Math.min(N - 1e-4, Math.max(0, (x + HALF) / CELL)), fz = Math.min(N - 1e-4, Math.max(0, (z + HALF) / CELL));
    const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * V + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + V] * (1 - a) + h[k + V + 1] * a) * b;
  }

  // Fila local. Uma pá e robôs em cantos opostos não ativam o mapa inteiro.
  const original = new Float32Array(h.length), delta = new Float32Array(h.length);
  const queued = new Uint8Array(h.length), changed = new Uint8Array(h.length);
  const active = [], moved = [];
  const edges = [1, V, V+1, V-1];
  // Cada corte solta seu entorno por até 2,6 s. Uma nova ação distante
  // não prolonga um deslizamento antigo.
  const looseUntil = new Uint32Array(h.length);
  let elapsed = 0, tick = 0;
  function clearSlide() {
    active.length = 0; queued.fill(0); looseUntil.fill(0); elapsed = tick = 0;
  }
  function wake(k) {
    if (!queued[k]) { active.push(k); queued[k] = 1; }
  }
  function wakeAround(k) {
    wake(k);
    for (const step of edges) wake(k-step);
  }
  function move(k, amount) {
    if (!changed[k]) { moved.push(k); changed[k] = 1; }
    delta[k] += amount;
  }

  function dig(x, z, r, depth) {
    let vol = 0;
    const R = Math.ceil(r / CELL), ci = Math.round((x + HALF) / CELL), cj = Math.round((z + HALF) / CELL);
    for (let j = Math.max(1, cj - R); j <= Math.min(N - 1, cj + R); j++)
      for (let i = Math.max(1, ci - R); i <= Math.min(N - 1, ci + R); i++) {
        const dx = xOf(i) - x, dz = xOf(j) - z, q = (dx * dx + dz * dz) / (r * r);
        if (q >= 1) continue;
        const k = j * V + i, nh = Math.max(FLOOR, h[k] - depth * (1 - q) * (1 + .25 * noise(xOf(i) * 7, xOf(j) * 7)));
        if (nh < h[k]) {
          looseUntil[k] = tick+78;
          wakeAround(k);
          vol += (h[k] - nh) * CELL * CELL;
          h[k] = nh; paint(k, xOf(i), xOf(j));
        }
      }
    if (vol > 0) dirty = true;
    return vol;
  }

  // Transporte em oito direções. Cada par é visitado uma vez por passo.
  // Calcula tudo antes de aplicar para evitar que a areia corra mais num eixo.
  function relax(onSlide) {
    tick++;
    let stream = 0, emitted = 0;
    for (const k of active) {
      queued[k] = 0;
      const i = k % V;
      if (k < V || k >= N*V || !i || i === N) continue;
      for (const step of edges) {
        const n = k + step;
        if (n >= N*V || n%V === 0 || n%V === N) continue;
        const deadline = Math.max(looseUntil[k],looseUntil[n]);
        if (deadline<=tick) continue;
        const d = h[k]-h[n], dir = d>0 ? 1 : -1;
        const distance = step===1 || step===V ? CELL : CELL*Math.SQRT2;
        // Preserva taludes naturais já estáveis. A areia solta repousa a ~34 graus.
        const limit = Math.max(distance*.68, (original[k]-original[n])*dir+.018);
        const excess = Math.abs(d)-limit;
        if (excess < .006) continue;
        const mobility = Math.min(1,(deadline-tick)/36);
        const amount = mobility*Math.min(.038, excess*(step===1 || step===V ? .108 : .068));
        looseUntil[k]=looseUntil[n]=deadline;
        move(k,-dir*amount); move(n,dir*amount);
        stream += amount;
        if (onSlide && emitted<42 && Math.random()<amount*27) {
          const from=dir>0?k:n, to=dir>0?n:k;
          onSlide(xOf(from%V),xOf(Math.floor(from/V)),(to%V-from%V)*CELL,
            (Math.floor(to/V)-Math.floor(from/V))*CELL,amount);
          emitted++;
        }
      }
    }
    active.length = 0;
    for (const k of moved) {
      h[k]+=delta[k]; delta[k]=0; changed[k]=0;
      paint(k,xOf(k%V),xOf(Math.floor(k/V)));
      wakeAround(k);
    }
    if (moved.length) dirty=true;
    moved.length=0;
    return stream*CELL*CELL;
  }

  function update(dt=1/60, onSlide) {
    elapsed = active.length ? elapsed+Math.min(dt,.1) : 0;
    let volume = 0;
    while (elapsed >= 1/30) {
      elapsed -= 1/30;
      if (active.length) volume += relax(onSlide);
    }
    if (!dirty) return 0;
    const nor = geo.attributes.normal, [i0, i1, j0, j1] = box;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(N, j1 + 1); j++)
      for (let i = Math.max(0, i0 - 1); i <= Math.min(N, i1 + 1); i++) {
        const k = j * V + i;
        const nx = h[i > 0 ? k - 1 : k] - h[i < N ? k + 1 : k], nz = h[j > 0 ? k - V : k] - h[j < N ? k + V : k];
        const l = Math.hypot(nx, 2 * CELL, nz);
        nor.setXYZ(k, nx / l, 2 * CELL / l, nz / l);
      }
    pos.needsUpdate = col.needsUpdate = nor.needsUpdate = true; clean(); dirty = false;
    return volume;
  }

  // Interseção raio x campo de alturas.
  function raycast(ray, max = 80) {
    const p = new THREE.Vector3();
    let prev = 0;
    for (let t = .2; t < max; t += .08) {
      ray.at(t, p);
      if (Math.abs(p.x) < HALF && Math.abs(p.z) < HALF && p.y <= heightAt(p.x, p.z)) {
        let a = prev, b = t;
        for (let n = 0; n < 8; n++) { const m = (a + b) / 2; ray.at(m, p); if (p.y <= heightAt(p.x, p.z)) b = m; else a = m; }
        return { distance: b, point: ray.at(b, new THREE.Vector3()) };
      }
      prev = t;
    }
    return null;
  }

  function serialize() {
    // 32 bits em milímetros: a mina passa de 32,7 m e o Int16 antigo não cabe.
    const u = new Uint8Array(Int32Array.from(h, v => Math.round(v * 1000)).buffer);
    let out = '';
    for (let i = 0; i < u.length; i += 8192) out += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(out);
  }
  // Confere o tamanho antes de aplicar: um terreno de outra versão não pode entrar pela metade.
  function decode(s) {
    if (typeof s !== 'string' || !s) return null;
    try {
      const raw = atob(s), u = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
      if (u.byteLength !== h.length * 4) return null;
      return new Int32Array(u.buffer);
    } catch { return null; }
  }
  function load(s) {
    const a = decode(s); if (!a) return false;
    clearSlide();
    // A superfície gravada já inclui a areia transferida até aquele instante.
    a.forEach((v,i) => h[i]=v/1000);
    refreshAll();
    return true;
  }

  reset();
  // Só para o link de teste: tira a areia de cima do robô inteiro.
  function aimClue(x, z) {
    FINGER.x = x; FINGER.z = z;
    reset();
  }
  function expose() {
    clearSlide();
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const x = xOf(i), z = xOf(j), t = Math.min(1, Math.max(0, (HALF - Math.max(Math.abs(x), Math.abs(z)) - 3) / 3.5));
      h[j * V + i] = baseHeight(x, z) * (1 - t) + (FLOOR + .45) * t;
    }
    refreshAll();
  }
  function lowestNear(x, z, r = 7) {
    let y = Infinity;
    const R = Math.ceil(r / CELL), ci = Math.round((x + HALF) / CELL), cj = Math.round((z + HALF) / CELL);
    for (let j = Math.max(0, cj - R); j <= Math.min(N, cj + R); j++)
      for (let i = Math.max(0, ci - R); i <= Math.min(N, ci + R); i++) y = Math.min(y, h[j * V + i]);
    return y;
  }
  return { get settling() { return active.length>0; }, expose, aimClue, blow, animate, colorAt, heightAt, dig, raycast, update, reset, serialize, load, accepts: s => !!decode(s), lowestNear, baseHeight };
}
