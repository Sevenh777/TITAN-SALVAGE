export const SIZE=64, N=128, STEP=SIZE/N, MIN=-44.0;
export const TOOLS=[
 {name:'Colher',icon:'🥄',description:'Uma pequena porção por vez',radius:.7,rate:.2,cost:0,reach:5.2,stroke:.65},
 {name:'Pá',icon:'⛏',description:'Mais terra em cada movimento',radius:1.4,rate:.82,cost:25,reach:5.0,stroke:.72},
 {name:'Pá reforçada',icon:'▰',description:'Abre espaços maiores',radius:2.5,rate:2.0,cost:500,reach:6.5,stroke:.8},
 {name:'Coletor portátil',icon:'◉',description:'Escavação de alto rendimento',radius:4.3,rate:3.4,cost:5000,reach:8,stroke:.55},
 {name:'Coletor industrial',icon:'▣',description:'Remoção em grande escala',radius:6.0,rate:5.0,cost:35000,reach:10,stroke:.5}
];
export const CREDIT_RATE=13;
export const index=(x,z)=>z*(N+1)+x;
export const world=i=>(i-N/2)*STEP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function initialTerrain(){
 const h=new Float32Array((N+1)**2);
 for(let z=0;z<=N;z++)for(let x=0;x<=N;x++){
   const X=world(x),Z=world(z);
   const reveal=Math.exp(-((X-7.8)**2+(Z-.45)**2)/2.4)*.62;
   const edge=Math.min(1,(SIZE/2-Math.max(Math.abs(X),Math.abs(Z)))/2.0);
   h[index(x,z)]=.65+edge*(.32+.15*Math.sin(X*.36+Z*.17)+.11*Math.cos(Z*.58-X*.2)+.04*Math.sin(X*1.7+Z*1.2)-reveal);
 }
 return h;
}
export function dig(h,x,z,tool,dt){
 if(![x,z,dt].every(Number.isFinite)||dt<=0)return {volume:0,changed:[]};
 const r=tool.radius, amount=tool.rate*Math.min(dt,.45);
 const xa=clamp(Math.floor((x-r)/STEP+N/2),1,N-1),xb=clamp(Math.ceil((x+r)/STEP+N/2),1,N-1);
 const za=clamp(Math.floor((z-r)/STEP+N/2),1,N-1),zb=clamp(Math.ceil((z+r)/STEP+N/2),1,N-1);
 const changed=[];let volume=0;
 for(let j=za;j<=zb;j++)for(let i=xa;i<=xb;i++){
  const a=Math.hypot(world(i)-x,world(j)-z)/r;
  if(a>=1)continue;const k=index(i,j),old=h[k],weight=(1-a*a)**2;
  h[k]=Math.max(MIN,old-amount*weight);const delta=old-h[k];if(delta>1e-6){volume+=delta*STEP*STEP;changed.push(k)}
 }return {volume,changed};
}
export function revelation(h,targets){
 if(!targets.length)return 0;let sum=0;
 for(const t of targets)sum+=clamp((t.initial-h[t.k])/Math.max(.08,t.initial-t.roof+.25),0,1);
 return sum/targets.length;
}
export function createState(){return {height:initialTerrain(),credits:0,tool:0,volume:0,celebrated:false,player:{x:9,z:3.5,yaw:-.29,pitch:-.66},unlocked:[]}}
export const storageKey='titan.salvage.prototype.v2';
export function encode(s){return JSON.stringify({version:2,height:Array.from(s.height,v=>+v.toFixed(4)),credits:s.credits,tool:s.tool,volume:s.volume,celebrated:s.celebrated,player:s.player,unlocked:s.unlocked})}
export function decode(raw){
 const fallback=createState();try{
  const d=JSON.parse(raw);if(d?.version!==2||!Array.isArray(d.height)||d.height.length!==fallback.height.length||!d.height.every(v=>Number.isFinite(v)&&v>=MIN-.001&&v<=2))return fallback;
  if(!Number.isInteger(d.tool)||d.tool<0||d.tool>=TOOLS.length||!Number.isFinite(d.credits)||d.credits<0||!Number.isFinite(d.volume)||d.volume<0)return fallback;
  return {height:Float32Array.from(d.height),credits:d.credits,tool:d.tool,volume:d.volume,celebrated:!!d.celebrated,player:validPlayer(d.player)?d.player:fallback.player,unlocked:Array.isArray(d.unlocked)?d.unlocked.filter(v=>Number.isInteger(v)&&v>=0&&v<6):[]};
 }catch{return fallback}
}
export function upgrade(state){
 const next=TOOLS[state.tool+1];if(!next||state.credits<next.cost)return false;
 state.credits-=next.cost;state.tool++;return true;
}

function validPlayer(p){return p&&[p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)&&Math.abs(p.x)<SIZE/2&&Math.abs(p.z)<SIZE/2&&Math.abs(p.pitch)<=1.5}
export function heightAt(h,x,z){
 const fx=clamp(x/STEP+N/2,0,N-.00001),fz=clamp(z/STEP+N/2,0,N-.00001),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
 const a=h[index(i,j)],b=h[index(i+1,j)],c=h[index(i,j+1)],d=h[index(i+1,j+1)];
 // Matches PlaneGeometry's two triangles, not a smooth bilinear surface.
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
}
export const MILESTONES=[
 {name:'Ponta do dedo',x:7.8,z:.45,level:-.3},
 {name:'Mão e antebraço',x:7.5,z:.25,level:-5.7},
 {name:'Cabeça e ombro',x:0,z:.7,level:-13.2},
 {name:'Tórax',x:0,z:.6,level:-21.0},
 {name:'Pernas',x:2.1,z:.6,level:-34.0},
 {name:'Pés',x:2.3,z:1.2,level:-43.9}
];
export function revealedMilestones(h){return MILESTONES.map((m,i)=>heightAt(h,m.x,m.z)<=m.level?i:-1).filter(i=>i>=0)}
