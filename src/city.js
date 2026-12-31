// Ato final: o gigante é montado, desperta e anda por uma cidade que pode ser destruída.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ASSEMBLY = 9; // segundos

function texture(w,h,paint) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return t;
}

function windows(wall,style) {
  return texture(128,256,g=>{
    g.fillStyle=wall;g.fillRect(0,0,128,256);
    for(let y=12;y<239;y+=19){
      g.fillStyle='#263648';g.fillRect(5,y,118,15);
      for(let x=7;x<117;x+=15){
        g.fillStyle=Math.random()<.22?'#ffc88a':y<85?'#7992a1':'#40546b';
        g.fillRect(x,y+1,13,10);
        if(style%2){g.fillStyle=wall;g.fillRect(x+12,y,3,16);}
      }
    }
    g.fillStyle='#162435';g.fillRect(0,0,128,7);g.fillRect(0,239,128,17);
    g.fillStyle=style%2?'#ffd491':'#9be7ff';g.fillRect(0,5,128,2);
    for(let i=0;i<5;i++)g.fillRect(6+i*24,243,16,10);
  });
}

function avenue() {
  const map=texture(512,512,g=>{
    g.fillStyle='#384457';g.fillRect(0,0,512,512);
    g.fillStyle='#a99f91';g.fillRect(80,80,352,352);
    g.fillStyle='#726e70';g.fillRect(91,91,330,330);
    g.fillStyle='#485162';g.fillRect(107,107,298,298);
    for(let i=0;i<4;i++){
      g.fillStyle='#e7c68b';g.fillRect(0,86,3,340);
      g.fillStyle='#d6d6c9';g.fillRect(67,86,3,340);
      for(let j=0;j<6;j++)g.fillRect(34,112+j*53,3,24);
      for(let j=0;j<9;j++)g.fillRect(j*16-67,91,9,25);
      g.translate(512,0);g.rotate(Math.PI/2);
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(33,33);return map;
}

function backpack(chest) {
  const armor=new THREE.MeshStandardMaterial({color:'#487285',metalness:.66,roughness:.38});
  const energy=new THREE.MeshBasicMaterial({color:'#54faff'});
  const copper=new THREE.MeshStandardMaterial({color:'#ee7739',metalness:.34});
  const box=new THREE.Box3().setFromObject(chest), c=box.getCenter(new THREE.Vector3());
  const back=box.min.z-.2;
  function attach(geo,mat,x,y,z) {
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);chest.add(m);return m;
  }
  for(const side of [-1,1]){
    attach(new THREE.BoxGeometry(1.4,3.4,.7),armor,c.x+side*2,c.y,back);
    for(let i=0;i<4;i++)attach(new THREE.BoxGeometry(.93,.14,.16),i===0?energy:copper,c.x+side*2,c.y+1.2-i*.58,back-.2);
  }
  attach(new THREE.CylinderGeometry(1.32,1.32,.44,12),armor,c.x,c.y,back).rotation.x=Math.PI/2;
  for(const r of [.54,1])attach(new THREE.TorusGeometry(r,.11,8,32),energy,c.x,c.y,back-.22);
  attach(new THREE.CylinderGeometry(.31,.31,.14,8),copper,c.x,c.y,back-.28).rotation.x=Math.PI/2;
}

export function createCity(renderer, environment, parts, sound, onLeave) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#efb692'); scene.fog = new THREE.Fog('#efb692', 60, 220);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(450,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;void main(){
      vec3 d=normalize(dir);float a=max(0.,dot(d,normalize(vec3(-.46,.15,-1.))));
      vec3 c=mix(vec3(.87,.45,.27),vec3(.095,.17,.43),smoothstep(-.03,.32,d.y));
      c+=vec3(1.,.78,.43)*(3.*smoothstep(.996,.9965,a)+pow(a,30.)*.55);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
  scene.add(dome);
  const camera = new THREE.PerspectiveCamera(62, 1, .5, 600);
  scene.add(new THREE.HemisphereLight('#b5cbff', '#977675', 1.72));
  const sun = new THREE.DirectionalLight('#ffc192', 2.45); sun.position.set(-68,80,-65);scene.add(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-68,right:68,top:68,bottom:-68,far:254});
  sun.shadow.normalBias=.14;sun.shadow.bias=-.0004;scene.add(sun.target);
  // Reflexo do céu, para o metal não ficar preto.
  scene.environment = environment;
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const flat = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  flat(new THREE.PlaneGeometry(528,528).rotateX(-Math.PI/2),std('#ffffff',{map:avenue()}),0,0,0).receiveShadow=true;
  // Anéis da plataforma e sinalização de pouso.
  const landing=texture(512,512,g=>{
    g.fillStyle='#485263';g.fillRect(0,0,512,512);g.translate(256,256);
    for(const r of [64,110,118,195,220,248]){
      g.strokeStyle=r===195?'#f3b169':'#849099';g.lineWidth=r===195?6:2;
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
    }
    for(let i=0;i<48;i++){
      g.fillStyle=i%6?'#96a4ad':'#a0eeee';g.fillRect(-2,221,4,i%6?10:24);
      g.rotate(Math.PI/24);
    }
  });
  flat(new THREE.CircleGeometry(21,64).rotateX(-Math.PI/2),std('#fff',{map:landing}),0,.045,0).receiveShadow=true;

  // Cada conjunto de fachadas compartilha a geometria e o material.
  const skins=['#b7a58e','#7794a2','#ac6451','#d8caba','#558184'].map((wall,i)=>{
    const map=windows(wall,i);
    const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),
      std('#ffffff',{map,emissive:'#ffd9b2',emissiveMap:map,emissiveIntensity:.32}),144);
    batch.count=0;batch.castShadow=batch.receiveShadow=true;batch.frustumCulled=false;scene.add(batch);
    return batch;
  });
  function blocks(count,color) {
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),std(color),count);
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh;
  }
  const buildings=[],roof=blocks(144,'#343e50'),vents=blocks(144,'#8a8f98'),aux=new THREE.Matrix4();
  function place(b) {
    const {m,batch,slot,id}=b;
    m.updateMatrix();batch.setMatrixAt(slot,m.matrix);batch.instanceMatrix.needsUpdate=true;
    roof.setMatrixAt(id,aux.makeScale(1.04,.043,1.04).setPosition(0,1,0).premultiply(m.matrix));
    vents.setMatrixAt(id,aux.makeScale(.47,.092,.44).setPosition(.1,1.064,-.08).premultiply(m.matrix));
    roof.instanceMatrix.needsUpdate=vents.instanceMatrix.needsUpdate=true;
  }
  for(let x=-96;x<=96;x+=16)for(let z=-96;z<=96;z+=16){
    if(Math.abs(x)<40 && Math.abs(z)<40) continue;
    const m=new THREE.Object3D(),batch=skins[Math.random()*skins.length|0];
    m.scale.set(6+Math.random()*4,5+Math.random()**2*18,6+Math.random()*4);m.position.set(x,0,z);
    buildings.push({m,batch,slot:batch.count++,id:buildings.length,height:m.scale.y,fall:0});
  }
  const skyline=blocks(166,'#697286');
  skyline.castShadow=false;
  for(let i=0;i<skyline.count;i++){
    const a=i*2.4,r=175+Math.random()*53,h=12+Math.random()**2*45;
    skyline.setMatrixAt(i,aux.makeScale(8+Math.random()*14,h,13).setPosition(r*Math.cos(a),h/2,r*Math.sin(a)));
  }

  // Gigante: cópia das peças já em pé, com braços e pernas articulados.
  const titan = new THREE.Group(), body = new THREE.Group(); scene.add(titan); titan.add(body);
  body.rotation.y = Math.PI;
  const limbs = {}, flying = [];
  function pivot(name, at) {
    const p = new THREE.Group(), inner = new THREE.Group(); p.position.copy(at); inner.position.copy(at).negate(); p.add(inner); body.add(p);
    limbs[name] = p; return inner;
  }
  const holders = {};
  let built = false;
  function jointAt(part, fallback) {
    if (!part || !part.children.length) return fallback;
    const box = new THREE.Box3().setFromObject(part);
    return box.isEmpty() ? fallback : new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  }
  function build() {
    if (built) return; built = true;
    const by = n => parts.find(p => p.name === n);
    for (const [s, lado] of [[-1, 'esquerdo'], [1, 'direito']]) {
      const thigh = by('coxa ' + lado), arm = by('braço ' + lado);
      const leg = pivot('leg' + s, jointAt(thigh, V(s * 1.85, -17.7, .15)));
      const armP = pivot('arm' + s, jointAt(arm, V(s * 5.15, -7.55, .55)));
      holders['coxa ' + lado] = holders['perna ' + lado] = holders['pé ' + lado] = leg;
      holders['braço ' + lado] = holders['antebraço ' + lado] = holders['mão ' + lado] = armP;
    }
    for (const part of parts) {
      const c = part.clone(); if(part.name==="peito")backpack(c); c.visible = true; (holders[part.name] || body).add(c);
      const home = c.position.clone(), a = flying.length * 2.4;
      flying.push({ c, home, from: home.clone().add(V(Math.cos(a) * 45, 20 + (flying.length % 5) * 8, Math.sin(a) * 30)), landed: false });
    }
    body.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(body);
    if (!box.isEmpty()) body.position.y -= box.min.y;
  }

  // Raio do reator.
  const beamMat = new THREE.MeshBasicMaterial({ color: '#7ff4ff', transparent: true, opacity: .85 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 90, 12).rotateX(Math.PI / 2).translate(0, 0, -45), beamMat); beam.visible = false; scene.add(beam);

  const core=new THREE.Mesh(beam.geometry,new THREE.MeshBasicMaterial({color:'#efffff'}));core.scale.set(.39,.39,1);beam.add(core);
  const burst=new THREE.Mesh(new THREE.RingGeometry(.9,1,56), new THREE.MeshBasicMaterial({color:'#94f6ff',transparent:true,depthWrite:false}));
  burst.rotation.x=-Math.PI/2;burst.visible=false;scene.add(burst);
  let wave=1;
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
    if(document.querySelector('dialog[open]'))return;
    if(kind==='beam')sound.beam();
    if(kind==='jump')sound.hydraulic();
    act = { kind, t: 0, hit: false };
  }
  for (const btn of document.querySelectorAll('#acts button')) btn.addEventListener('pointerdown', () => { sound.unlock(); attack(btn.dataset.act); });
  document.getElementById('leave').addEventListener('click', () => { active = false; onLeave(); });
  addEventListener('keydown', e => { if (e.code === 'KeyJ') attack('punch'); if (e.code === 'KeyK') attack('jump'); if (e.code === 'KeyL') attack('beam'); });

  function reset() {
    for (const b of buildings) { b.fall = 0; b.m.position.y = 0; b.m.rotation.set(0, 0, 0); b.m.scale.y = b.height; b.m.visible = true; place(b); }
    wrecked = 0; wreck.textContent = '0%'; pos.set(0, 0, 0); yaw = 0; act = null; gait = 0; wave=1; moving=shake=0;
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
        if (k >= 1) { wave=0;burst.position.set(pos.x,.2,pos.z); around(pos.x, pos.z, 24); sound.boom(1); shake = 2; for (let i = 0; i < 12; i++) puff(pos.x + Math.cos(i / 2) * 14, 1, pos.z + Math.sin(i / 2) * 14, 7); act = null; }
      } else {
        beam.visible = act.t > .35; beam.position.set(pos.x + d.x * 3, 18 + lift, pos.z + d.z * 3); beam.rotation.set(-.2, yaw, 0, 'YXZ');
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
      place(b);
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
    wave=Math.min(1,wave+dt*1.4);
    burst.visible=wave<1;burst.scale.setScalar(2+wave*28);burst.material.opacity=.67*(1-wave);
    shake = sound.gentle ? 0 : shake*Math.exp(-dt*6);
    sun.target.position.copy(pos);sun.position.set(pos.x-68,80,pos.z-65);
    const d = ahead(), j = () => (Math.random() - .5) * shake;
    if (intro > 0) { const a = -.7 + (ASSEMBLY - intro) * .12; camera.position.set(Math.sin(a) * 46, 30, -Math.cos(a) * 46); }
    // um pouco para o lado, para o gigante não tampar o que está à frente
    else camera.position.set(pos.x - d.x * 38 - d.z * 9 + j(), 28 + lift * .5 + j(), pos.z - d.z * 38 + d.x * 9 + j());
    camera.lookAt(pos.x + d.x * 10, 18 + lift * .5, pos.z + d.z * 10);
    dome.position.copy(camera.position);renderer.render(scene, camera);
  }

  return {
    update, attack,
    look(dx) { if (intro <= 0) yaw += dx; },
    enter(assemble) {
      build(); reset(); active = true; intro = assemble ? ASSEMBLY : 0; pilot.classList.toggle('waking', !!assemble);
      flying.forEach(f => { f.landed = false; f.c.position.copy(f.home); f.c.visible = true; });
    },
    resize(aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); },
    get active() { return active; },
    get destroyed() { return wrecked / buildings.length; },
    get waking() { return intro > 0; },
  };
}
