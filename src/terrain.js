export const SIZE=32, N=80, STEP=SIZE/N, MIN=-3.15;
export const TOOLS=[
 {name:'Colher',icon:'🥄',description:'Escavação manual',radius:.95,rate:1.25,cost:0},
 {name:'Pá',icon:'⛏',description:'Cava mais fundo e mais longe',radius:1.8,rate:2.2,cost:24},
 {name:'Pá larga',icon:'▰',description:'Remove grandes porções',radius:3.1,rate:3.2,cost:92}
];
export const index=(x,z)=>z*(N+1)+x;
export const world=i=>(i-N/2)*STEP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function initialTerrain(){
 const h=new Float32Array((N+1)**2);
 for(let z=0;z<=N;z++)for(let x=0;x<=N;x++){
   const X=world(x),Z=world(z);
   const reveal=Math.exp(-((X-6.85)**2+(Z-2.4)**2)/2.4)*1.75;
   const edge=Math.min(1,(16-Math.max(Math.abs(X),Math.abs(Z)))/2.0);
   h[index(x,z)]=.65+edge*(.32+.15*Math.sin(X*.36+Z*.17)+.11*Math.cos(Z*.58-X*.2)+.04*Math.sin(X*1.7+Z*1.2)-reveal);
 }
 return h;
}
export function dig(h,x,z,tool,dt){
 if(![x,z,dt].every(Number.isFinite)||dt<=0)return {volume:0,changed:[]};
 const r=tool.radius, amount=tool.rate*Math.min(dt,.15);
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
export function createState(){return {height:initialTerrain(),credits:0,tool:0,volume:0,celebrated:false}}
export const storageKey='titan.salvage.prototype.v1';
export function encode(s){return JSON.stringify({version:1,height:Array.from(s.height,v=>+v.toFixed(4)),credits:s.credits,tool:s.tool,volume:s.volume,celebrated:s.celebrated})}
export function decode(raw){
 const fallback=createState();try{
  const d=JSON.parse(raw);if(d?.version!==1||!Array.isArray(d.height)||d.height.length!==fallback.height.length||!d.height.every(v=>Number.isFinite(v)&&v>=MIN-.001&&v<=2))return fallback;
  if(!Number.isInteger(d.tool)||d.tool<0||d.tool>=TOOLS.length||!Number.isFinite(d.credits)||d.credits<0||!Number.isFinite(d.volume)||d.volume<0)return fallback;
  return {height:Float32Array.from(d.height),credits:d.credits,tool:d.tool,volume:d.volume,celebrated:!!d.celebrated};
 }catch{return fallback}
}
export function upgrade(state){
 const next=TOOLS[state.tool+1];if(!next||state.credits<next.cost)return false;
 state.credits-=next.cost;state.tool++;return true;
}
