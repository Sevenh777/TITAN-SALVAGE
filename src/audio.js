// Um contexto por partida. Ganhos independentes e um limitador comum para impactos simultâneos.
export function createSound() {
  const $ = id => document.getElementById(id);
  const key = 'titan-salvage:audio-v1', channels = ['fx','music','air'];
  let ctx, noise, master, lastStep = 0, lastHit = -1, lastBoom = -1;
  const mix = {}, loops = {};
  $('gentle').checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let settings;
  try { settings = JSON.parse(localStorage.getItem(key)); } catch {}
  const controls = [...channels,'mute','gentle'];
  for (const id of controls) {
    const el = $(id), prop = el.type === 'checkbox' ? 'checked' : 'value';
    if (settings?.[id] != null) el[prop] = settings[id];
    el.addEventListener('input', () => {
      unlock(); apply();
      const values = Object.fromEntries(controls.map(k => [k,$(k).type === 'checkbox' ? $(k).checked : $(k).value]));
      try { localStorage.setItem(key,JSON.stringify(values)); } catch {}
    });
  }
  function apply() {
    if (!ctx) return;
    for (const id of channels) mix[id].gain.setTargetAtTime($(id).value/100,ctx.currentTime,.055);
    master.gain.setTargetAtTime($('mute').checked ? 0 : .88,ctx.currentTime,.03);
  }
  function gain(volume, out) {
    const g = ctx.createGain(); g.gain.value = volume; g.connect(out); return g;
  }
  function filter(freq, q) {
    const f = ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q; return f;
  }
  function wind(freq, amplitude, period, pan) {
    const src=ctx.createBufferSource(), f=filter(freq,.68), stereo=ctx.createStereoPanner();
    stereo.pan.value=pan; stereo.connect(mix.air);
    const g=gain(amplitude,stereo), lfo=ctx.createOscillator();
    lfo.frequency.value=1/period;
    lfo.connect(gain(amplitude*.52,g.gain)); lfo.connect(gain(freq*.31,f.frequency)); lfo.start();
    src.buffer=noise; src.loop=true; src.connect(f).connect(g); src.start(0,Math.random()*4);
  }
  async function score() {
    try {
      const file=await fetch(new URL('../audio/horizonte.mp3',import.meta.url));
      if(!file.ok) throw Error(file.status);
      const music=ctx.createBufferSource();
      music.buffer=await ctx.decodeAudioData(await file.arrayBuffer());
      music.loop=true;
      const fade=gain(0,mix.music);
      fade.gain.setTargetAtTime(1,ctx.currentTime,1.9);
      music.connect(fade); music.start();
    } catch { console.warn('Trilha indisponível. Ambiente e efeitos continuam ativos.'); }
  }
  function unlock() {
    if (ctx) { if(ctx.state==='suspended' && !document.hidden) ctx.resume().catch(()=>{}); return; }
    const A=window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try { ctx=new A(); } catch { return; }
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-14; limiter.ratio.value=6; limiter.attack.value=.006; limiter.release.value=.24;
    limiter.connect(ctx.destination); master=gain(0,limiter);
    for(const id of channels) mix[id]=gain(0,master);
    apply();
    noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    wind(280,.09,17,-.6); wind(500,.053,11,.58); wind(1150,.012,8,-.14);
    score();
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  addEventListener('pointerdown',unlock,{passive:true});
  addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{
    if(!ctx) return;
    if(document.hidden) ctx.suspend().catch(()=>{}); else unlock();
  });

  // Envelope curto com ataque arredondado. Cada contato varia um pouco de altura e textura.
  function pulse(freq,end,dur,vol,delay=0,q=0,attack=.008) {
    if(!ctx) return;
    const t=ctx.currentTime+delay, env=gain(0,mix.fx);
    const src=q ? ctx.createBufferSource() : ctx.createOscillator();
    const node=q ? filter(freq,q) : src;
    node.frequency.setValueAtTime(freq,t); node.frequency.exponentialRampToValueAtTime(end,t+dur);
    env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+attack);
    env.gain.exponentialRampToValueAtTime(.00005,t+dur);
    if(q){src.buffer=noise;src.connect(node);src.start(t,Math.random()*4);}
    else src.start(t);
    node.connect(env);src.stop(t+dur+.01);
  }
  const vary=()=>.87+Math.random()*.25;
  function sand(dur=.35,freq=1400,vol=.18) {
    const f=freq*vary();
    pulse(f,f*.44,dur,vol*.89,0,.64,.038);
    pulse(f*.4,f*.7,dur*1.1,vol*.64,dur*.19,.96,dur*.2);
    for(let i=0;i<6;i++) pulse(2600*vary(),950,.04+Math.random()*.07,vol*.18,dur*Math.random()*.76,1.6);
  }
  function click() {
    pulse(1150*vary(),370,.066,.036); pulse(2180,980,.08,.11,.018,1.3);
  }
  function clank() {
    if(!ctx || ctx.currentTime-lastHit<.085) return;
    lastHit=ctx.currentTime;
    const k=vary();click();pulse(255*k,183*k,.31,.085);
    pulse(628*k,606*k,.47,.038);pulse(1400*k,1370*k,.26,.014,.01);
  }
  function release(kit) {
    click();pulse(330+kit*60,176,.14,.075,.044);
    pulse(1700,450,.24,.12,.07,1.4);
    pulse(922,907,.48,.029,.115);
  }
  // O timbre acompanha o esforço. Reutiliza as fontes enquanto o motor está ligado.
  function machine(name,freq,air,level,grit) {
    if(!ctx) return;
    let m=loops[name];
    if(!m && !freq) return;
    if(!m) {
      const out=gain(0,mix.fx), f=filter(air,.85), n=ctx.createBufferSource(), o=ctx.createOscillator();
      o.type='triangle'; n.buffer=noise; n.loop=true;
      n.connect(f).connect(out);o.connect(gain(.22,out));
      const wobble=ctx.createOscillator();wobble.connect(gain(5,o.frequency));wobble.start();
      n.start();o.start();m=loops[name]={out,f,o,wobble,freq:0};
    }
    if(m.freq===freq) return;
    const t=ctx.currentTime;
    if(freq) {
      m.o.frequency.setTargetAtTime(freq,t,.085);m.f.frequency.setTargetAtTime(air,t,.09);
      m.wobble.frequency.value=grit;
    } else m.o.frequency.setTargetAtTime(48,t,.08);
    m.out.gain.setTargetAtTime(freq?level:0,t,freq?.063:.092);m.freq=freq;
  }
  function motor(freq){
    const [air,level,grit]=({190:[670,.14,16],130:[1360,.146,8],75:[920,.18,32],340:[2280,.085,3]})[freq]||[500,0,1];
    machine('drive',freq,air,level,grit);
  }
  function boom(power=1) {
    if(!ctx || ctx.currentTime-lastBoom<.09) return;
    lastBoom=ctx.currentTime;
    pulse(122,44,.56,.19*power);pulse(490,65,1.18,.53*power,0,.73,.022);
    pulse(1450,225,.61,.14*power,.066,1);
  }
  function walk(dt,moving,metal) {
    if(!moving){lastStep=0;return;}
    lastStep-=dt;
    if(lastStep>0)return;
    lastStep=.38;
    pulse(180,84,.22,.042);pulse(metal?700:1250,360,.31,.085,0,.7,.024);
    if(metal)pulse(422,354,.21,.018,.01);
  }
  return {unlock,sand,click,clank,release,boom,walk,motor,
    get gentle(){return $('gentle').checked;},
    vacuum:on=>machine('vacuum',on?116:0,510,.14,2),
    blower:on=>machine('blower',on?85:0,1050,.14,4),
    hydraulic:()=>{pulse(190,78,1.8,.077,0,0,.2);pulse(880,310,1.48,.12,.12,.84,.23);},
    beam:()=>{pulse(84,360,.41,.085,0,0,.24);pulse(1380,175,1.38,.23,.33,.75,.13);}
  };
}
