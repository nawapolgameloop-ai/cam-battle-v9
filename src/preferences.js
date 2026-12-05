export const CONTROL_IDS=['ak','m4','knife','reload','fire','armor','camera','settings','fullscreen','leave'];
export const LABELS={ak:'AK',m4:'M4',knife:'มีด',reload:'รีโหลด',fire:'ยิง',armor:'เกราะ',camera:'กล้อง',settings:'ตั้งค่า',fullscreen:'เต็มจอ',leave:'ออก'};
const point=(x,y,size=1)=>({x,y,size});
export const DEFAULT_LAYOUTS={landscape:{ak:point(9,83),m4:point(18,83),knife:point(27,83),reload:point(79,85),fire:point(91,69,1.35),armor:point(8,60),camera:point(92,34),settings:point(8,34),fullscreen:point(19,34),leave:point(35,83)},portrait:{ak:point(14,88),m4:point(31,88),knife:point(48,88),reload:point(71,88),fire:point(85,71,1.35),armor:point(14,70),camera:point(85,20),settings:point(14,20),fullscreen:point(32,20),leave:point(85,40)}};
export const DEFAULT_PREFS={theme:'neutral',opacity:85,contrast:100,brightness:100,reticle:'white',reticleSize:100,frame:false,labels:true,volume:60,sound:true,vibrate:true,reducedMotion:false,hold:true,quality:'balanced',fps:30,showFps:false,fit:'contain',pinch:false,sensitivity:100,layouts:DEFAULT_LAYOUTS};
export const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const num=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):d;
const opt=(v,d,values)=>values.includes(v)?v:d;
const bool=(v,d)=>typeof v==='boolean'?v:d;
export function normalizePrefs(raw={}){raw=raw&&typeof raw==='object'?raw:{};const p={...DEFAULT_PREFS};for(const [key,min,max] of [['opacity',40,100],['contrast',80,125],['brightness',70,140],['reticleSize',40,250],['volume',0,100],['sensitivity',50,200]])p[key]=num(raw[key],p[key],min,max);for(const key of ['frame','labels','sound','vibrate','reducedMotion','hold','pinch','showFps'])p[key]=bool(raw[key],p[key]);p.theme=opt(raw.theme,p.theme,['neutral','day','night']);p.reticle=opt(raw.reticle,p.reticle,['white','cyan','amber']);p.quality=opt(raw.quality,p.quality,['minimum','battery','balanced','high']);p.fps=opt(raw.fps,p.fps,[30,60,120]);p.fit=opt(raw.fit,p.fit,['cover','contain']);p.layouts={};for(const o of ['landscape','portrait']){p.layouts[o]={};for(const id of CONTROL_IDS){const d=DEFAULT_LAYOUTS[o][id],v=raw.layouts?.[o]?.[id];p.layouts[o][id]={x:num(v?.x,d.x,0,100),y:num(v?.y,d.y,0,100),size:num(v?.size,d.size,.6,2)};}}return p;}
export function loadPrefs(owner){try{return normalizePrefs(JSON.parse((owner?localStorage.getItem('cam-battle-v11-prefs:'+owner):localStorage.getItem('cam-battle-v3-prefs'))||'{}'));}catch{return normalizePrefs();}}
export function hasLocalPrefs(owner){try{return !!owner&&!!localStorage.getItem('cam-battle-v11-prefs:'+owner);}catch{return false;}}
export function savePrefs(p,owner){try{localStorage.setItem(owner?'cam-battle-v11-prefs:'+owner:'cam-battle-v3-prefs',JSON.stringify(normalizePrefs(p)));return true;}catch{return false;}}
export function positionWithin(x,y,w,h,bw,bh){const mx=Math.min(50,Math.max(0,bw/w*50)),my=Math.min(50,Math.max(0,bh/h*50));return {x:clamp(x,mx,100-mx),y:clamp(y,my,100-my)};}
export function layoutPreset(o,left=false){const p=structuredClone(DEFAULT_LAYOUTS[o]);if(left)for(const id of CONTROL_IDS)p[id].x=100-p[id].x;return p;}
export function zoomFromGesture(start,ratio,sensitivity){return clamp(start+(ratio-1)*sensitivity/100,1,1.4);}

export function mergeCloudPrefs(local,remote,existing=false){if(!remote)return normalizePrefs(local);const result=normalizePrefs(remote);if(existing){const d=normalizePrefs(local);for(const k of ['quality','fps','layouts','fit','showFps'])result[k]=d[k];}return result;}
