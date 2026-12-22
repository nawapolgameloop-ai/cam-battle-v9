// Background music: one looping <audio>, quiet by default, player can switch it off (remembered on this device).
// Starts on the first tap/key after the player is inside the game (browsers block autoplay before a gesture).
export const MUSIC_KEY='faceshooter.music';
export const MUSIC_BASE_VOLUME=.2;
export const parseMusicPref=v=>v!=='off';
export const musicVolume=(level=100)=>Math.max(0,Math.min(1,MUSIC_BASE_VOLUME*Math.max(0,Math.min(100,Number(level)||0))/100));
let el=null,wanted=true,allowed=true,level=100,started=false,installed=false;
const listeners=new Set();
try{wanted=parseMusicPref(globalThis.localStorage?.getItem(MUSIC_KEY));}catch{}
const emit=()=>listeners.forEach(f=>f(wanted));
function audio(){
 if(el)return el;
 el=new Audio(`${import.meta.env?.BASE_URL||'/'}audio/theme.mp3`);
 el.loop=true;el.preload='auto';el.volume=musicVolume(level);el.setAttribute('playsinline','');
 return el;
}
let inGame=false;
export function setInGame(v){inGame=v;if(v)el?.pause();else play();}
const shouldPlay=()=>!inGame&&wanted&&allowed&&!document.hidden;
function play(){if(!shouldPlay())return Promise.resolve(false);try{return audio().play().then(()=>{started=true;return true;},()=>false);}catch{return Promise.resolve(false);}}
export const musicOn=()=>wanted;
export function subscribeMusic(f){listeners.add(f);return()=>listeners.delete(f);}
export function setMusic(on){wanted=!!on;try{localStorage.setItem(MUSIC_KEY,wanted?'on':'off');}catch{}if(wanted)play();else el?.pause();emit();}
export const toggleMusic=()=>setMusic(!wanted);
// Follows the game's own "sound" switch and volume slider (0-100) without changing the saved music choice.
export function setMusicAllowed(v){allowed=v!==false;if(!allowed)el?.pause();else play();}
export function setMusicLevel(v){level=v;if(el)el.volume=musicVolume(level);}
export function installMusic(){
 if(installed)return()=>{};installed=true;
 const gesture=()=>{if(!wanted)return;play().then(ok=>{if(ok)for(const n of EVENTS)window.removeEventListener(n,gesture,true);});};
 const EVENTS=['pointerdown','touchend','keydown'];
 for(const n of EVENTS)window.addEventListener(n,gesture,true);
 const vis=()=>{if(document.hidden)el?.pause();else if(started||wanted)play();};
 document.addEventListener('visibilitychange',vis);
 return()=>{installed=false;for(const n of EVENTS)window.removeEventListener(n,gesture,true);document.removeEventListener('visibilitychange',vis);};
}
