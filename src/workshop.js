import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batchParts } from './detail.js';
import { botModel } from './bots.js';

export const WORKSHOP = { x: 0, z: 31 };
const pi = Math.PI, V = T.Vector3;

function canvas(w,h,draw) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
function stripes(c,x,y,w,h,step) {
  c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
  c.fillStyle='#292727'; c.fillRect(x,y,w,h); c.fillStyle='#ffbd33';
  for(let i=x-h;i<x+w;i+=step*2){
    c.beginPath();c.moveTo(i,y+h);c.lineTo(i+step,y+h);c.lineTo(i+h+step,y);c.lineTo(i+h,y);c.fill();
  }
  c.restore();
}

// Eixo X para a direita de quem olha da duna, Z para a entrada.
export function createWorkshop(scene) {
  const shop=new T.Group(), g=new T.Group(), fine=new T.Group();
  shop.rotation.y=pi; shop.position.set(WORKSHOP.x,.115,WORKSHOP.z);
  scene.add(shop); shop.add(g,fine);
  let layer=g, seed=387;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const mat=(color,metalness=.1,map=null)=>new T.MeshStandardMaterial({color,metalness,map,roughness:metalness>.3?.42:.81});
  const ink=mat('#262831'), rubber=mat('#171b24'), iron=mat('#515967',.5), steel=mat('#adb8be',.55),
    pale=mat('#ead5ac'), yellow=mat('#f4a325'), orange=mat('#e66027'), red=mat('#b83d2c'), teal=mat('#386273'),
    timber=mat('#805035',0), edge=mat('#543424',0), honey=mat('#bc8552',0);
  const light=new T.MeshBasicMaterial({color:0xffedbb,toneMapped:false});
  const led=new T.MeshBasicMaterial({color:0x9fffff,toneMapped:false});
  function put(geo,m,x,y,z,a=0,b=0,c=0) {
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(a,b,c);
    o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial;layer.add(o);return o;
  }
  const box=(m,x,y,z,w,h,d,...r)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,...r);
  const soft=(m,x,y,z,w,h,d,r=.04)=>put(new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z);
  const cyl=(m,x,y,z,r,h,a=0,b=0,c=0,n=16)=>put(new T.CylinderGeometry(r,r,h,n),m,x,y,z,a,b,c);
  const ring=(m,x,y,z,r,s,a=0)=>put(new T.TorusGeometry(r,s,6,22),m,x,y,z,a);
  const plane=(m,x,y,z,w,h,...r)=>put(new T.PlaneGeometry(w,h),m,x,y,z,...r);
  function bar(m,a,b,s,d) {
    const v=new V(...a), end=new V(...b), mid=v.clone().lerp(end,.5), len=v.distanceTo(end);
    const o=d?box(m,...mid.toArray(),s,len,d):cyl(m,...mid.toArray(),s,len,0,0,0,8);
    o.quaternion.setFromUnitVectors(new V(0,1,0),end.sub(v).normalize());
  }
  function cable(m,r,...p) {
    put(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new V(...v))),p.length*4,r,7,false),m,0,0,0);
  }
  const boards=['#835536','#98633f','#ae794d','#b68458'].map(color=>mat(color,0,canvas(128,384,c=>{
    c.fillStyle='#fff'; c.fillRect(0,0,128,384);
    for(let i=0;i<400;i++){
      c.fillStyle='rgba(65,28,14,'+rnd()*.19+')';c.fillRect(rnd()*128,rnd()*440-70,.3+rnd()*1.7,10+rnd()*108);
    }
  })));
  const wood=()=>boards[Math.floor(rnd()*4)];
  // Lajes, juntas e marcas de uso. As manchas escuras dão contato mesmo ao anoitecer.
  const floor=mat('#ffffff',0,canvas(1536,1024,(c,w,h)=>{
    c.fillStyle='#786858';c.fillRect(0,0,w,h);
    for(let i=0;i<9;i++)for(let j=0;j<6;j++){
      c.fillStyle=['#baa991','#c7b69e','#c4b49d','#b9ac99'][Math.floor(rnd()*4)];
      c.fillRect(i*w/9+1,j*h/6+1,w/9-2,h/6-2);
    }
    for(let i=0;i<19000;i++){c.fillStyle='rgba(62,43,31,.14)';c.fillRect(rnd()*w,rnd()*h,rnd()*4,rnd()*3);}
    for(let i=0;i<145;i++){
      c.fillStyle='rgba(74,49,22,.085)';c.beginPath();c.ellipse(rnd()*w,rnd()*h,3+rnd()*21,2+rnd()*13,rnd(),0,pi*2);c.fill();
    }
    stripes(c,0,0,w,29,32);stripes(c,0,h-29,w,29,32);c.rotate(pi/2);
    stripes(c,0,-w,h,29,32);stripes(c,0,-29,h,29,32);
  }));
  box(mat('#95856e'),0,-.10,.4,9.6,.195,6.4);
  plane(floor,0,0,.4,9.6,6.4,-pi/2);
  const shadow=new T.MeshBasicMaterial({map:canvas(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#210e06b0');grad.addColorStop(.55,'#20100b77');grad.addColorStop(1,'#20100b00');
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  }),transparent:true,depthWrite:false});
  const shade=(x,z,w,d)=>{const s=plane(shadow,x,.008,z,w,d,-pi/2);s.castShadow=s.receiveShadow=false;};
  shade(-.5,-.65,8,5.2);
  // Estrutura de madeira, oitões e contraventamento.
  for(let i=0;i<23;i++) box(wood(),-3.08+i*.23,1.59,-2.4,.225,3.18,.11);
  for(const x of [-3.12,1.96]){
    for(let j=0;j<16;j++){
      const z=-2.29+j*.24, h=4.57-Math.abs(z+.49)*.66;
      box(wood(),x,h/2,z,.12,h,.235);
    }
    for(const z of [-2.36,1.36]){
      box(timber,x,1.6,z,.205,3.2,.205);box(edge,x,.11,z,.23,.22,.23);
      bar(timber,[x,2.38,z],[x+(x<0?.78:-.78),3.13,z],.13,.155);
      bar(timber,[x,2.38,z],[x,3.13,z+(z>0?-.78:.78)],.13,.155);
      shade(x,z,.8,.8);
    }
    box(edge,x,3.2,-.5,.19,.21,4.18);
    for(const side of [-1,1]) bar(edge,[x,4.53,-.5],[x,3.1,-.5+2.16*side],.16,.17);
    box(iron,x+Math.sign(x)*.09,3.79,-.5,.09,.52,.43);
    for(let i=0;i<6;i++)box(ink,x+Math.sign(x)*.145,3.61+i*.07,-.5,.022,.035,.34);
  }
  for(const z of [1.36,-2.36]) box(edge,-.58,3.13,z,5.37,.2,.2);
  const zinc=['#909195','#717984','#a19383','#a05938','#797578'].map(color=>mat(color,.38));
  const slope=Math.atan(.66);
  for(const s of [-1,1]){
    for(let i=0;i<35;i++){
      const x=-3.43+i*.168, m=zinc[rnd()<.085?3:Math.floor(rnd()*3)];
      box(m,x,3.902,-.5+s*1.12,.1679,.052,2.70,s*slope);
      box(m,x+.06,3.942,-.5+s*1.12,.045,.065,2.7,s*slope);
    }
    for(const x of [-3.51,2.38])box(steel,x,3.9,-.5+s*1.12,.07,.115,2.75,s*slope);
  }
  box(timber,-.565,4.69,-.5,5.96,.13,.2);
  // Anexo aberto à direita.
  for(const z of [-2.33,1.39]){
    box(timber,4.21,1.36,z,.18,2.72,.18);
    bar(timber,[4.21,2.02,z],[3.5,2.75,z],.12,.13);
    bar(timber,[4.21,2.02,z],[4.21,2.67,z+(z<0?.68:-.68)],.13,.13);
    box(edge,3.16,2.79,z,2.59,.15,.15,0,0,-.135);
  }
  for(let i=0;i<12;i++)box(wood(),2.14+i*.211,3.015-i*.029,-.47,.208,.1,4.27,0,0,-.135);
  box(timber,4.21,2.61,-.47,.16,.13,4.11);
  for(let i=0;i<7;i++)box(zinc[i%2],3.24,2.95,-1.77+i*.13,2.17,.045,.132,0,0,-.137);
  // Gerador solar e cabos.
  box(steel,1.22,4.36,.26,1.39,.084,1.34,slope);
  const solar=canvas(512,512,c=>{
    c.fillStyle='#aeb1b8';c.fillRect(0,0,512,512);
    for(let i=0;i<8;i++)for(let j=0;j<6;j++){
      c.fillStyle=(i+j)%3?'#203352':'#2e4165';c.fillRect(i*64+2,j*85+2,61,82);
      c.fillStyle='#8591ac';c.fillRect(i*64+31,j*85+2,1,82);
    }
  });
  plane(mat('white',.16,solar),1.22,4.398,.29,1.32,1.29,slope-pi/2);
  for(const dx of [0,.055])cable(dx?red:rubber,.019,[1.25+dx,4.01,.79],[1.08+dx,3.96,.99],[.62+dx,3.89,1.1],[.39+dx,3.75,1.18]);
  // Placa com relevo pintado e refletores nos cantos.
  const sign=canvas(1536,320,(c,w,h)=>{
    c.fillStyle='#52473c';c.fillRect(0,0,w,h);
    for(const x of [15,w-227])stripes(c,x,13,212,h-26,51);
    c.textAlign='center';c.font='900 249px sans-serif';
    for(let i=12;i>=0;i--){c.fillStyle=i?'#271f19':'#ffbe32';c.fillText('OFICINA',768+i,245+i,965);}
    for(let i=0;i<4500;i++){c.fillStyle='#44281840';c.fillRect(rnd()*w,rnd()*h,rnd()*6,rnd()*4);}
  });
  box(iron,-.61,3.88,1.72,4.23,.92,.15);
  plane(new T.MeshBasicMaterial({map:sign,toneMapped:false}),-.61,3.88,1.8,4.14,.84);
  for(const x of [-2.43,1.21]){
    box(ink,x,3.38,1.57,.09,.48,.1);
    bar(iron,[x,4.15,1.78],[x,4.22,2.12],.028);
    put(new T.CylinderGeometry(.05,.155,.145,14),iron,x,4.13,2.12,.54);
    cyl(light,x,4.065,2.08,.129,.021,.54);
  }
  const lamp=new T.PointLight('#ffcf89',10,7,1.6);lamp.position.set(-.52,2.56,.27);shop.add(lamp);
  for(const x of [-2, .84]){
    box(ink,x,2.87,.29,1.38,.1,.19);box(light,x,2.81,.29,1.29,.055,.13);
    cable(rubber,.018,[x-.6,3.06,1.32],[x-.25,2.86,.92],[x+.43,3.06,1.32]);
  }
  bar(iron,[-3.16,2.72,1.43],[-3.67,2.72,1.43],.035);
  bar(iron,[-3.16,2.36,1.43],[-3.56,2.71,1.43],.028);
  cyl(ink,-3.64,2.63,1.43,.121,.151);cyl(light,-3.64,2.4,1.43,.087,.32);
  for(let i=0;i<3;i++)ring(iron,-3.64,2.24+i*.15,1.43,.099,.013,pi/2);
  for(const x of [-3.73,-3.55])bar(iron,[x,2.56,1.49],[x,2.22,1.49],.011);
  // Bancadas, prateleiras, morsas e painéis perfurados.
  const peg=mat('white',0,canvas(512,256,c=>{
    c.fillStyle='#bb8049';c.fillRect(0,0,512,256);
    c.fillStyle='#553318';for(let i=8;i<512;i+=16)for(let j=8;j<256;j+=16){c.beginPath();c.arc(i,j,2.25,0,7);c.fill();}
  }));
  function bench(x,z,w) {
    box(honey,x,.93,z,w,.11,.81);
    box(edge,x,.84,z,w,.09,.77);
    for(const a of [-1,1])for(const b of [-1,1])box(iron,x+a*(w/2-.06),.42,z+b*.33,.095,.84,.095);
    box(timber,x,.18,z,w,.07,.72);shade(x,z,w*1.52,1.56);
  }
  function vise(x,z) {
    cyl(iron,x,1.02,z,.153,.077);box(teal,x,1.13,z,.21,.16,.28);
    for(const d of [-.12,.1]){box(iron,x,1.205,z+d,.25,.17,.077);box(steel,x,1.29,z+d,.26,.031,.079);}
    cyl(steel,x,1.12,z+.23,.04,.2,pi/2);box(steel,x,1.09,z+.31,.021,.33,.021,0,0,.21);
  }
  function chest(x,z){
    soft(red,x,1.16,z,.6,.346,.34);box(edge,x,1.23,z+.17,.57,.024,.021);
    for(const a of [-.19,.19])box(steel,x+a,1.233,z+.178,.054,.088,.02);
    cable(ink,.021,[x-.11,1.33,z],[x-.08,1.4,z],[x+.08,1.4,z],[x+.11,1.33,z]);
  }
  bench(-1.97,-1.84,1.99);bench(.92,-1.84,1.81);
  bench(-2.011,.67,1.968);bench(.79,1.04,2.08);
  for(const x of [-1.97,.92]){
    box(edge,x,1.88,-2.28,1.91,1.43,.12);box(peg,x,1.88,-2.21,1.8,1.31,.047);
    box(iron,x,.5,-1.77,1.61,.74,.64);
    for(let i=0;i<4;i++){
      box(teal,x,.295+i*.157,-1.442,1.53,.14,.04);
      box(steel,x,.31+i*.157,-1.41,.5,.026,.04);
    }
  }
  chest(-2.45,.61);chest(-1.36,-1.84);vise(-1.72,.88);vise(1.52,-1.71);
  for(const side of [-.5,.5])for(const z of [-2.27,-1.54])box(iron,-.49+side,.137e1,z,.058,2.74,.058);
  for(let j=0;j<5;j++)box(wood(),-.49,.2+j*.568,-1.91,1.06,.063,.76);
  for(let j=0;j<4;j++){
    for(let i=0;i<2;i++){
      const x=-.72+i*.46,y=.416+j*.568;
      box([honey,teal,edge,orange][(i+j)%4],x,y,-1.914,.424,.36,.59);
      box(pale,x,y+.033,-1.613,.19,.079,.017);
    }
  }
  layer=fine;
  for(const x of [-1.97,.92]){
    for(let i=0;i<4;i++){
      const xx=x-.71+i*.193, l=.51-i*.062;
      box(steel,xx,2.32-l/2,-2.14,.056,l,.046);
      ring(steel,xx,2.32-l,-2.14,.048,.019);
      box(steel,xx,2.32,-2.14,.134,.048,.042);
      for(const dx of [-.055,.055])box(steel,xx+dx,2.36,-2.14,.031,.086,.042);
      box(i%2?yellow:red,xx,1.56,-2.102,.071,.235,.068);
      cyl(steel,xx,1.35,-2.102,.015,.212);
    }
    box(edge,x-.43,1.46,-2.06,.885,.051,.05);
    for(let i=0;i<2;i++){
      const xx=x+.2+i*.368;
      box(i?red:honey,xx,2.018,-2.14,.067,.716,.068,0,0,.1);
      box(iron,xx-.031,2.351,-2.14,.323,.127,.102);
    }
    for(let i=0;i<4;i++){
      const xx=x-.63+i*.156;
      cyl([orange,iron,pale,teal][i],xx,1.142,-1.92,.068,.311);
      cyl(steel,xx,1.31,-1.92,.063,.034);cyl(pale,xx,1.155,-1.92,.07,.073);
    }
  }
  for(let i=0;i<2;i++){
    box(i?red:timber,-2.55+.64*i,.381,.65,.559,.329,.536);
    box(steel,-2.55+.64*i,.39,.923,.165,.05,.014);
  }
  for(let j=0;j<5;j++){
    ring(rubber,3.09,.14+.246*j,-1.69,.383,.132,pi/2);
    cyl(ink,3.09,.14+.246*j,-1.69,.508,.157);
  }
  shade(3.1,-1.69,1.6,1.6);
  for(let i=0;i<2;i++){
    const x=2.44+.423*i;
    soft(i?teal:red,x,.362,-.54,.4,.717,.503);
    cable(ink,.032,[x-.13,.702,-.54],[x-.09,.802,-.54],[x+.13,.802,-.54],[x+.159,.702,-.54]);
    for(const s of [-1,1])box(edge,x,.346,-.28,.037,.49,.023,0,0,s*.604);
  }
  box(wood(),3.94,.361,-1.13,.725,.721,.726);
  for(const d of [-.31,.31]){
    box(honey,3.94+d,.36,-.745,.08,.72,.05);box(honey,3.94,.36+d,-.745,.72,.08,.05);
  }
  box(timber,3.94,.36,-.743,.096,.812,.055,0,0,-pi/4);
  // Painel lateral, fiação e ferramentas de serviço.
  const panel=new T.Group();shop.add(panel);layer=panel;
  panel.position.set(-3.04,1.84,-.11);panel.rotation.y=pi/2;
  box(edge,0,0,0,1.978,1.43,.093);box(peg,0,0,.064,1.879,1.313,.049);
  for(let i=0;i<5;i++){
    const x=-.79+.195*i,h=.44-.049*i;
    ring(steel,x,.445,.129,.061,.022);
    box(steel,x,.406-h/2,.129,.054,h,.049);
    ring(steel,x,.384-h,.129,.048,.016);
    box(i%2?red:ink,x,-.288,.129,.057,.18,.066);
    cyl(steel,x,-.47,.129,.014,.192);
  }
  box(honey,-.414,-.35,.157,1,.049,.09);
  for(let i=0;i<3;i++){
    box([honey,red,yellow][i],.248+i*.257,.115,.142,.073,.724,.074,0,0,-.08);
    box(iron,.279+i*.257,.482,.142,.214,.125,.108);
  }
  box(light,0,.833,.142,1.57,.048,.093);
  box(iron,-1.19,.137,.063,.244,.481,.175);
  for(const y of [.09,.238])cyl(y>.1?red:ink,-1.19,y,.173,.044,.083,pi/2);
  cable(rubber,.02,[-1.19,.377,.091],[-1.19,1.05,.091],[-.96,1.17,.091],[-.04,.882,.091]);
  for(const mesh of [...panel.children]){panel.updateMatrix();mesh.applyMatrix4(panel.matrix);fine.add(mesh);}
  shop.remove(panel);layer=fine;
  for(const x of [-2.46,-1.92,-1.325]){
    box(iron,x,.77,1.089,.452,.091,.054);
    box(steel,x,.77,1.122,.27,.029,.025);
  }
  // Bateria sob o balcão, peças soltas e cabos sobre a bancada.
  for(let i=0;i<2;i++){
    const x=.025+i*.421;
    box(i?steel:ink,x,.143,1.911,.389,.284,.266);
    box(rubber,x,.277,1.911,.407,.049,.277);
    box(i?pale:yellow,x,.138,2.048,.224,.093,.015);
    for(const dx of [-.136,.136])cyl(dx>0?red:steel,x+dx,.325,1.91,.028,.056);
    shade(x,1.93,.839,.527);
  }
  for(let i=0;i<6;i++){
    const x=-2.675+i*.107,z=.883+.049*Math.sin(i*2);
    cyl(iron,x,1.012,z,.039,.054,0,0,0,6);
    cyl(ink,x,1.04,z,.018,.005,0,0,0,8);
  }
  box(steel,1.385,.998,1.298,.388,.023,.047,0,-.284);
  box(red,1.521,1.006,1.34,.181,.041,.064,0,-.284);
  ring(steel,1.202,1.001,1.244,.046,.016,pi/2);
  for(const [x,z,w,d] of [[-.5,-1.64,5.95,2.6],[.83,1.11,3.25,1.61],[3.32,2.47,2.32,2.35],[2.1,2.47,1.98,2.08],[3.08,.55,2.83,2.26],[-1.42,.619,1.61,1.71]])shade(x,z,w,d);
  const halo=new T.SpriteMaterial({map:canvas(96,96,c=>{
    const gr=c.createRadialGradient(48,48,0,48,48,48);gr.addColorStop(0,'#ffe7b4bc');gr.addColorStop(.27,'#ffd17845');gr.addColorStop(1,'#ffac4b00');c.fillStyle=gr;c.fillRect(0,0,96,96);
  }),blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  for(const [x,y,z,w,h] of [[-2.43,4.05,2.22,.77,.71],[1.21,4.05,2.22,.77,.71],[-3.64,2.397,1.566,1.04,1.12],[-2,2.79,.398,2.34,.54],[.84,2.79,.398,2.34,.54]]){
    const glow=new T.Sprite(halo);glow.position.set(x,y,z);glow.scale.set(w,h,1);fine.add(glow);
  }
  // Atendente com visor luminoso.
  const head=new T.Group();head.position.set(.69,1.76,.58);shop.add(head);
  soft(pale,.69,1.268,.58,.497,.536,.39,.085);
  box(ink,.69,1.32,.788,.31,.17,.044);box(orange,.68,1.32,.816,.17,.078,.019);
  cyl(iron,.69,1.546,.58,.106,.17);
  for(const sign of [-1,1]){
    const a=[.69+sign*.307,1.4,.59],b=[.69+sign*.437,1.13,.71],d=[.69+sign*.328,1.06,1.046];
    bar(ink,a,b,.069);bar(pale,b,d,.092);
    for(const p of [a,b,d])cyl(iron,...p,.105,.124,0,0,pi/2);
    for(let j=-1;j<2;j++)soft(ink,d[0]+j*.06,1.033,1.16,.05,.065,.159);
  }
  layer=head;
  soft(pale,0,0,0,.562,.408,.454,.082);soft(ink,0,0,.201,.496,.29,.106,.047);
  for(const s of [-1,1]){cyl(led,s*.113,.003,.259,.044,.012,pi/2);cyl(iron,s*.278,0,0,.087,.057,0,0,pi/2);}
  layer=fine;
  // Os produtos compartilham a mesma textura de etiquetas, atualizada nas compras.
  const slots=[], products=[null];
  let firstPart=0;
  function startDisplay(){ firstPart=fine.children.length; }
  function markProduct(id) {
    const code=products.push(id)-1;
    for (const part of fine.children.slice(firstPart)) {
      if (part.isMesh && !part.material.transparent) part.userData.code=code;
    }
  }
  function tag(id,x,y,z,w) {
    if (id!=='kit') markProduct(id);
    const index=slots.length;
    const geo=new T.PlaneGeometry(w,w*.34),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,(7-index+uv.getY(i))/8);
    slots.push({id,index,geo,x,y,z});
    startDisplay();
    box(edge,x,y,z-.035,w+.043,w*.34+.04,.057);
    markProduct(id);startDisplay();
  }
  // Expositor de pás e sopradores.
  for(const x of [-4.37,-2.56]){
    box(timber,x,1,1.99,.105,2,.113);
    bar(timber,[x,.049,1.38],[x,1.51,1.95],.087,.104);
    box(edge,x,.047,1.88,.151,.094,1.26);
  }
  for(let i=0;i<8;i++)box(wood(),-3.46,.257+i*.241,2.016,1.92,.229,.101);
  for(const y of [.55,1.45])box(iron,-3.46,y,2.102,1.89,.039,.044);
  shade(-3.46,2.01,2.65,1.45);
  startDisplay();
  for(let i=0;i<3;i++){
    const x=-4.212+i*.303,m=[ink,red,yellow][i];
    cyl(i===0?timber:iron,x,.995,2.202,.031,1.134);
    cyl(steel,x,.521,2.202,.048,.223);
    const blade=new T.Shape();
    blade.moveTo(-.135,.45);blade.lineTo(.135,.45);blade.lineTo(.135,.219);blade.quadraticCurveTo(.124,.158,0,.071);blade.quadraticCurveTo(-.124,.158,-.135,.219);
    put(new T.ExtrudeGeometry(blade,{depth:.031,bevelSegments:1,bevelSize:.009,bevelThickness:.01}),i===2?iron:steel,x,0,2.19);
    for(const s of [-1,1])bar(m,[x,1.544,2.202],[x+s*.106,1.749,2.202],.025);
    bar(m,[x-.106,1.749,2.202],[x+.106,1.749,2.202],.032);
  }
  tag('shovel',-3.929,2.074,2.206,.79);
  for(let i=0;i<2;i++){
    const x=-2.776,y=1.61-i*.45;
    cyl(i?red:orange,x,y,2.245,.188,.291,pi/2);cyl(ink,x,y,2.396,.134,.032,pi/2);
    for(let j=-2;j<=2;j++)box(iron,x+.04*j,y,2.418,.015,.195,.012);
    cable(ink,.023,[x-.13,y+.112,2.26],[x-.06,y+.248,2.26],[x+.13,y+.232,2.26],[x+.122,y+.12,2.26]);
    bar(ink,[x-.081,y,2.245],[x-.62,y-.238,2.245],.077);
    bar(iron,[x-.55,y-.207,2.245],[x-.66,y-.257,2.245],.057);
  }
  tag('blower',-2.908,2.074,2.206,.822);
  // Aspirador industrial com mangueira e bocal.
  function vacuum(x,z,m,floor) {
    shade(x,z,1.27,1);
    cyl(ink,x,floor+.157,z,.292,.128);cyl(m,x,floor+.454,z,.26,.531);
    cyl(ink,x,floor+.714,z,.276,.135);soft(iron,x,floor+.8,z,.365,.139,.318);
    for(const s of [-1,1])cyl(rubber,x+s*.25,floor+.116,z+.059,.115,.114,0,0,pi/2);
    cyl(iron,x,floor+.517,z+.245,.093,.127,pi/2);
    cable(ink,.047,[x,floor+.52,z+.294],[x-.333,floor+.655,z+.32],[x-.428,floor+1.32,z],[x-.62,floor+1.187,z],[x-.641,floor+.737,z+.21]);
    bar(steel,[x-.64,floor+.755,z+.206],[x-.716,floor+.088,z+.399],.04);
    box(ink,x-.716,floor+.051,z+.425,.385,.091,.167);
  }
  vacuum(-2.677,2.432,yellow,0);
  tag('vacuum',-2.71,.17,2.831,.738);
  box(iron,3.384,.098,2.418,1.38,.192,1.264);vacuum(3.676,2.33,red,.195);
  tag('vacuum',3.358,.174,3.088,.851);
  // Mesmo modelo do robô que trabalha na duna.
  box(iron,2.102,.098,2.41,1.061,.192,1.275);cyl(ink,2.102,.214,2.426,.503,.052);
  ring(led,2.102,.243,2.426,.447,.014,pi/2);
  const bot=botModel();bot.rotation.y=pi;bot.position.set(2.102,.244,2.426);bot.updateMatrix();
  for(const p of [...bot.children]){p.applyMatrix4(bot.matrix);fine.add(p);}
  tag('bot',2.098,.17,3.089,.942);
  // Ferramentas de desmontagem no balcão.
  box(peg,.795,.511,1.443,1.945,.668,.074);
  for(let i=0;i<4;i++){
    startDisplay();
    const x=.042+i*.489,m=[yellow,orange,red,teal][i];
    box(ink,x,.505,1.59,.087,.241,.089,0,0,-.19);
    soft(m,x,.678,1.59,.264,.164,.132);
    cyl(iron,x-.159,.679,1.59,.053,.092,0,0,pi/2);
    if(i===2)cyl(steel,x-.127,.603,1.678,.122,.028,pi/2);
    else bar(i===3?led:steel,[x-.191,.679,1.59],[x-.294,.679,1.59],.014);
    box(m,x-.017,.379,1.59,.159,.074,.115);
    markProduct("kit"+(i+1));
  }
  tag('kit',1.239,.185,1.716,.957);
  // Luva reforçada na ponta da bancada.
  box(ink,-1.328,1.062,.789,.475,.156,.437);
  soft(teal,-1.328,1.347,.79,.275,.321,.157);
  for(let i=0;i<4;i++)soft(timber,-1.428+i*.067,1.565,.79,.063,.218-Math.abs(i-1)*.034,.11);
  soft(timber,-1.49,1.398,.781,.079,.191,.122).rotation.z=.463;
  box(yellow,-1.328,1.206,.79,.279,.078,.181);
  for(let i=0;i<3;i++)box(led,-1.381+.053*i,1.363,.87,.029,.078,.017);
  tag('hand',-1.349,.91,1.164,.663);
  // Maquete da escavadeira sobre o estrado do anexo.
  box(timber,3.064,.273,.573,1.64,.543,1.202);box(edge,3.064,.552,.573,1.698,.071,1.254);
  for(const z of [.354,.79]){
    soft(rubber,3.277,.719,z,1.04,.256,.203,.094);
    for(let i=0;i<5;i++)cyl(iron,2.909+i*.183,.72,z+.104,.077,.025,pi/2);
  }
  box(yellow,3.327,.918,.573,.904,.211,.648);
  box(ink,3.321,1.217,.607,.513,.47,.488);
  box(teal,3.319,1.251,.852,.414,.313,.018);box(teal,3.06,1.251,.607,.02,.313,.404);
  box(yellow,3.32,1.471,.607,.556,.069,.543);
  bar(yellow,[3.13,.959,.913],[2.787,1.679,.913],.128,.129);
  bar(yellow,[2.787,1.679,.913],[2.431,.968,.913],.091,.106);
  for(const [x,y] of [[2.787,1.679],[3.13,.959],[2.431,.968]])cyl(iron,x,y,.917,.079,.161,pi/2);
  bar(steel,[2.911,1.499,.991],[2.992,.947,.991],.023);
  box(iron,2.489,.847,.916,.261,.259,.344,0,0,.502);
  for(const x of [2.667,3.459])cyl(iron,x,2.512,1.444,.016,.509);
  tag('excavator',3.063,2.116,1.469,1.23);
  const atlas=canvas(512,1408,()=>{}),ctx=atlas.image.getContext('2d');
  const labels=new T.MeshBasicMaterial({map:atlas,toneMapped:false});
  for(const s of slots) {
    startDisplay(); put(s.geo,labels,s.x,s.y,s.z); markProduct(s.id);
  }
  // Mantém a identidade do produto em cada triângulo após agrupar por material.
  for(const part of fine.children) {
    if (!part.isMesh || part.material.transparent) continue;
    const codes=new Uint8Array(part.geometry.attributes.position.count);
    codes.fill(part.userData.code||0);
    part.geometry.setAttribute('product',new T.BufferAttribute(codes,1));
  }
  let last='';
  function refresh(items){
    const key=JSON.stringify(items);if(key===last)return;
    last=key;
    for(const {id,index} of slots){
      const {name,price,status,ready}=items[id],y=index*176;
      const locked=status==='Bloqueado';
      ctx.fillStyle=ready?'#76ffda':locked?'#49392d':'#1d3740';
      ctx.fillRect(0,y,512,176);
      ctx.fillStyle=ready?'#072d30':'#fff4d8';
      ctx.textAlign='center';ctx.font='bold 59px sans-serif';
      ctx.fillText(name,256,y+59,476);
      ctx.fillStyle=ready?'#103634':locked?'#ffedcb':'#ffcf77';
      ctx.fillRect(5,y+70,502,101);
      ctx.fillStyle=ready?'#98ffdf':'#211d16';
      ctx.font='900 91px sans-serif';
      ctx.fillText(price?price.toLocaleString('pt-BR')+' CR':status,price?287:256,y+154,price?399:469);
      if(!price) continue;
      ctx.save();ctx.translate(48,y+121);
      if(locked) {
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=8;
        ctx.beginPath();ctx.arc(0,-6,14,Math.PI,2*Math.PI);ctx.stroke();
        ctx.fillRect(-22,-6,44,33);
      } else {
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=10;
        ctx.beginPath();ctx.moveTo(-23,3);ctx.lineTo(0,-20);ctx.lineTo(23,3);
        ctx.moveTo(0,-18);ctx.lineTo(0,26);ctx.stroke();
      }
      ctx.restore();
    }
    atlas.needsUpdate=true;
  }

  // Pontos junto aos modelos, em coordenadas locais. Cada ferramenta do balcão
  // tem um ponto próprio, mesmo dividindo a placa com os outros níveis.
  const targets={
    shovel:[-4.19,1.49,2.25], blower:[-2.56,1.54,2.34], hand:[-1.34,1.68,.84],
    vacuum:[3.65,1.13,2.45], bot:[2.1,.52,2.52], excavator:[3.58,1.27,.82]
  };
  for(let i=0;i<4;i++)targets['kit'+(i+1)]=[.042+i*.489,.784,1.66];
  function anchor(id,out) {
    const point=targets[id];
    if (!point) return null;
    return shop.localToWorld(out.fromArray(point));
  }
  // Alvos de toque só para peças estreitas. Ficam junto dos modelos e
  // continuam sujeitos à oclusão de paredes, pilares e produtos à frente.
  const pads=[];
  function pad(id,x,y,z,w,h,d) {
    const bounds=new T.Box3().setFromCenterAndSize(new V(x,y,z),new V(w,h,d));
    pads.push({id,bounds});
  }
  for (let i=0;i<3;i++) pad('shovel',-4.212+i*.303,1.019,2.21,.26,1.53,.113);
  for (let i=0;i<4;i++) pad('kit'+(i+1),-.013+i*.489,.543,1.587,.424,.472,.166);
  pad('hand',-1.35,1.409,.79,.459,.623,.211);
  const localRay=new T.Ray(), inverse=new T.Matrix4(), point=new V();
  function pick(raycaster) {
    shop.updateWorldMatrix(true,true);
    // Só a primeira superfície opaca pode vender. Paredes e bancadas bloqueiam o toque.
    const hit=raycaster.intersectObjects(surfaces,false)[0];
    const code=hit?.object.geometry.attributes.product?.getX(hit.face.a);
    if (code) return products[code];
    localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(shop.matrixWorld).invert());
    let nearest=hit?.distance ?? Infinity, product=null;
    for(const {id,bounds} of pads) {
      if(!localRay.intersectBox(bounds,point)) continue;
      const distance=point.distanceTo(localRay.origin);
      if(distance<nearest) { nearest=distance; product=id; }
    }
    return product;
  }
  // Volumes fixos deixam livres a entrada e o corredor entre as bancadas.
  const blocks=[
    [-3.2,2.05,-2.48,-1.34],[-3.22,-3,-1.5,1.48],[1.85,2.06,-1.5,1.47],
    [-3.06,-1.02,.21,1.12],[-.26,1.86,.59,1.68],[-.179,.67,1.67,2.053],
    [-4.48,-2.3,1.77,2.82],[1.53,4.11,1.77,3.09],[2.16,4.14,-.12,1.25],
    [2.17,4.34,-2.46,-.3],[4.09,4.32,1.26,1.51]
  ];
  function walk(player){
    let x=WORKSHOP.x-player.x,z=WORKSHOP.z-player.z;
    if(Math.abs(x)>5||Math.abs(z)>4)return 0;
    for(const [a,b,c,d] of blocks){
      const gaps=[x-a+.17,b-x+.17,z-c+.17,d-z+.17],min=Math.min(...gaps);
      if(min<=0)continue;
      const side=gaps.indexOf(min);
      if(side<2)x=side?b+.17:a-.17;else z=side===3?d+.17:c-.17;
    }
    player.x=WORKSHOP.x-x;player.z=WORKSHOP.z-z;
    return Math.abs(x)<4.8&&Math.abs(z-.4)<3.2?.115:0;
  }
  for(const layer of [g,fine,head])batchParts(layer);
  const shadows=[...g.children,...fine.children].filter(o=>o.material===shadow);
  const group=new T.Group();group.add(...shadows);shadow.transparent=false;batchParts(group);shadow.transparent=true;g.add(group);
  function update(player,dt){
    const x=WORKSHOP.x-player.x,z=WORKSHOP.z-player.z;
    fine.visible=head.visible=x*x+z*z<24*24;
    const goal=z>1?T.MathUtils.clamp(Math.atan2(x-.69,z-.58),-.68,.68):0;
    head.rotation.y+=(goal-head.rotation.y)*(1-Math.exp(-4*dt));
  }
  const surfaces=[];
  shop.traverse(o=>{if(o.isMesh && !o.material.transparent) surfaces.push(o);});
  return {refresh,pick,walk,update,anchor};
}
