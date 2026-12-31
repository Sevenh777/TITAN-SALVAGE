// Céu, luzes e ciclo de dia e noite.
import * as THREE from 'three';

export const DAY_SECONDS = 240; // um dia completo

// Cores conforme a altura do sol (de -1 a 1).
const STOPS = [
  // altura, horizonte, topo, céu (luz), chão (luz), força da luz ambiente
  [-.3, '#465283', '#0d193e', '#6faaff', '#685d7d', 1.55],
  [-.06, '#6a4668', '#182350', '#a9a2ee', '#57404e', 1.4],
  [.06, '#ff8a4a', '#465a98', '#ffb892', '#6a4030', .85],
  [.22, '#ffbc80', '#397fa8', '#d2dfff', '#ac5e45', 1.28],
  [.55, '#ffdeb0', '#2786ae', '#b9dfff', '#ad654e', 1.38],
].map(([e, ...v]) => [e, ...v.map(c => typeof c === 'string' ? new THREE.Color(c) : c)]);

const smooth = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createSky(scene, { shadowSize }) {
  const horizon = new THREE.Color(), high = new THREE.Color();
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  scene.fog = new THREE.Fog(horizon, 24, 153);
  scene.fog.color = horizon;
  const uniforms = { sun: { value: sunDir }, moon: { value: moonDir }, low: { value: horizon }, high: { value: high }, night: { value: 0 }, spin: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sun,moon,low,high;uniform float night,spin;varying vec3 d;
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float mist(vec2 st){
  vec2 a=floor(st),f=fract(st);f=f*f*(3.-2.*f);
  return mix(mix(hash(vec3(a,0)),hash(vec3(a+vec2(1,0),0)),f.x),
             mix(hash(vec3(a+vec2(0,1),0)),hash(vec3(a+1.,0)),f.x),f.y);
}
void main(){
  vec3 v=normalize(d);
  vec3 c=mix(low,high,smoothstep(.025,.42,v.y));
  float s=max(dot(v,sun),0.);
  if(v.y>.02){
    vec2 uv=v.xz/(v.y+.09)*vec2(1.2,3.5)+vec2(sin(spin)*1.5,cos(spin));
    float w=mist(uv)*.57+mist(uv*2.3)*.29+mist(uv*5.2)*.14;
    c=mix(c,mix(low,vec3(1.5,1.1,.85),.54),smoothstep(.49,.79,w)*.38*smoothstep(.03,.25,v.y)*(1.-night));
  }
  c+=vec3(1.,.64,.31)*(smoothstep(.9983,.9986,s)*7.+pow(s,94.)*.83+pow(s,13.)*.3)*smoothstep(-.12,.05,sun.y);
  float cs=cos(spin),sn=sin(spin);
  vec3 r=vec3(cs*v.x-sn*v.y,sn*v.x+cs*v.y,v.z)*210.;
  vec3 cell=floor(r);
  float star=step(.985,hash(cell))*(1.-smoothstep(.1,.45,length(fract(r)-.5)));
  c+=vec3(.9,.93,1.)*star*night*smoothstep(0.,.18,v.y)*(.5+hash(cell+7.));
  float m=dot(v,moon);
  c+=(vec3(.85,.9,1.)*smoothstep(.99950,.99965,m)+vec3(.25,.35,.6)*pow(max(m,0.),300.)*.5)*night;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }));
  scene.add(dome);

  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  // Uma única luz com sombra: é o sol de dia e a lua à noite.
  const light = new THREE.DirectionalLight();
  light.castShadow = true; light.shadow.mapSize.setScalar(shadowSize);
  Object.assign(light.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 2, far: 140 });
  light.shadow.bias = -.0005; light.shadow.normalBias = .04;
  scene.add(light);
  const sunLow = new THREE.Color('#ff8b45'), sunHigh = new THREE.Color('#ffe0b0'), moonColor = new THREE.Color('#7eacff');
  const daylight = new THREE.Color();

  const center = new THREE.Vector3(); scene.add(light.target);
  // A área de sombra acompanha o jogador (o robô é maior que ela).
  function follow(x, z, y = 0) { center.set(x, y, z - 4); light.target.position.copy(center); apply(); }
  let time = .319; // 0 = meia-noite, .5 = meio-dia
  function apply() {
    const a = (time - .25) * Math.PI * 2;
    sunDir.set(-Math.cos(a)*.39, Math.sin(a)*.62, -.83).normalize();
    moonDir.set(Math.cos(a)*.39, -Math.sin(a)*.62, -.83).normalize();
    const e = sunDir.y;
    let i = 0; while (i < STOPS.length - 2 && e > STOPS[i + 1][0]) i++;
    const A = STOPS[i], B = STOPS[i + 1], k = smooth(e, A[0], B[0]);
    horizon.lerpColors(A[1], B[1], k); high.lerpColors(A[2], B[2], k);
    hemi.color.lerpColors(A[3], B[3], k); hemi.groundColor.lerpColors(A[4], B[4], k);
    hemi.intensity = A[5] + (B[5] - A[5]) * k;
    uniforms.night.value = 1 - smooth(e, -.2, .02);
    uniforms.spin.value = time * Math.PI * 2;
    // Na troca entre sol e lua a força passa por zero, sem salto nas sombras.
    const sunPower = smooth(e, -.02, .3), moonPower = smooth(-e, .02, .3);
    if (e > 0 || sunPower > 0) {
      light.color.lerpColors(sunLow, sunHigh, smooth(e, .05, .45)); light.intensity = 3.05 * sunPower;
      light.position.copy(sunDir).multiplyScalar(40).add(center);
    } else {
      light.color.copy(moonColor); light.intensity = .9 * moonPower;
      light.position.copy(moonDir).multiplyScalar(40).add(center);
    }
    const day = smooth(e, -.15, .35);
    scene.environmentIntensity = .12 + .43 * day;
    daylight.setRGB(.22, .26, .4).lerp(new THREE.Color(1, 1, 1), day); // tom da poeira
  }
  function update(dt) { time = (time + dt / DAY_SECONDS) % 1; apply(); }
  apply();
  return {
    update, follow, daylight,
    get time() { return time; },
    setTime(t) { if (Number.isFinite(t)) { time = ((t % 1) + 1) % 1; apply(); } },
  };
}
