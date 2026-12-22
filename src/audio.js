let ctx;let enabled=true;let volume=.6;export function setVolume(v){volume=Math.max(0,Math.min(1,v/100));}export function setSound(v){enabled=v;}export function unlockAudio(){try{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
export function sound(type){if(!enabled||volume===0)return;unlockAudio();if(!ctx)return;const t=ctx.currentTime;const g=ctx.createGain();g.connect(ctx.destination);if(['ak','m4','knife'].includes(type)){const d=type==='knife'?.14:.11;const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*d),ctx.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3);const src=ctx.createBufferSource();src.buffer=b;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=type==='ak'?1700:type==='m4'?2900:4500;src.connect(f);f.connect(g);g.gain.value=.8*volume;if(type!=='knife'){const o=ctx.createOscillator(),k=ctx.createGain();o.frequency.setValueAtTime(type==='ak'?150:200,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);k.gain.setValueAtTime(Math.max(.001,.7*volume),t);k.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(k);k.connect(ctx.destination);o.start(t);o.stop(t+.15);}src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};src.start(t);}else{const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(type==='hit'?850:type==='reload'?280:180,t);o.frequency.exponentialRampToValueAtTime(type==='hit'?1200:90,t+.12);o.connect(g);g.gain.setValueAtTime(Math.max(.001,.13*volume),t);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+.18);}}

// Locally bundled spoken countdown, no speech service or microphone needed.
const countdownBuffers=new Map();let countdownLoading;
export function prepareCountdownAudio(){
 if(countdownLoading)return countdownLoading;
 unlockAudio();if(!ctx)return Promise.resolve();
 countdownLoading=Promise.all([...Array.from({length:10},(_,i)=>String(i+1)),'start'].map(async key=>{
  try{const r=await fetch(`${import.meta.env.BASE_URL}audio/count-${key}.wav`);if(!r.ok)throw Error('audio');countdownBuffers.set(key,await ctx.decodeAudioData(await r.arrayBuffer()));}catch{}
 }));return countdownLoading;
}
export function playCountdownAudio(step){
 if(!enabled||volume===0||!ctx||ctx.state!=='running')return;
 const key=String(step).toLowerCase(),buf=countdownBuffers.get(key),gain=ctx.createGain();gain.connect(ctx.destination);gain.gain.value=volume*.85;
 if(buf){const src=ctx.createBufferSource();src.buffer=buf;src.connect(gain);src.onended=()=>{src.disconnect();gain.disconnect();};src.start();}
 else{const t=ctx.currentTime,o=ctx.createOscillator();o.frequency.value=key==='start'?880:440;o.connect(gain);gain.gain.setValueAtTime(Math.max(.001,volume*.15),t);gain.gain.exponentialRampToValueAtTime(.001,t+.14);o.onended=()=>{o.disconnect();gain.disconnect();};o.start(t);o.stop(t+.15);}
}

// V28 UI sounds: tiny synthesized cues (no files, no network). Respect the same sound switch and volume as in-game audio.
const UI_NOTES={tap:[[620,.04,'triangle',.05]],tab:[[520,.045,'triangle',.05],[780,.05,'triangle',.05]],accept:[[523,.09,'square',.06],[784,.14,'square',.06]],decline:[[330,.1,'sawtooth',.045],[220,.14,'sawtooth',.045]],join:[[440,.08,'triangle',.07],[660,.08,'triangle',.07],[880,.16,'triangle',.07]],error:[[200,.16,'square',.05]],ready:[[660,.07,'square',.05],[990,.12,'square',.05]],invite:[[784,.11,'triangle',.09],[988,.11,'triangle',.09],[1175,.2,'triangle',.09]]};
export function uiSound(type){
 if(!enabled||volume===0)return;const notes=UI_NOTES[type];if(!notes)return;
 try{unlockAudio();if(!ctx||ctx.state!=='running')return;let t=ctx.currentTime;
  for(const [freq,dur,wave,level] of notes){const o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,t);o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.001,level*volume*1.6),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+dur+.02);t+=dur*.82;}
 }catch{}
}
