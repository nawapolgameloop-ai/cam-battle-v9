// Tells the real opponent apart from bystanders with no printed marker: the shooter scans the opponent once,
// and a shot only counts when the clothing colours in the locked box match that scan. Stays on the phone.
export const MATCH_MIN=.5,MATCH_MARGIN=.05,SAMPLES=3;
const BINS=28; // 12 hues x 2 saturation levels + 4 greys
export function histogram(data){
 const h=new Array(BINS).fill(0);let n=0;
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2],max=Math.max(r,g,b),c=max-Math.min(r,g,b),s=max?c/max:0;
  if(max<50||s<.22)h[24+Math.min(3,max>>6)]++;
  else{const hue=(60*(max===r?(g-b)/c:max===g?(b-r)/c+2:(r-g)/c+4)+360)%360;h[Math.min(11,hue/30|0)*2+(s>.55?1:0)]++;}
  n++;
 }
 return h.map(v=>v/(n||1));
}
export const similarity=(a,b)=>a.reduce((s,v,i)=>s+Math.min(v,b[i]),0);
export const score=(sig,samples)=>samples?.length?Math.max(...samples.map(s=>similarity(sig,s))):0;
// The one scanned opponent this signature belongs to, or null (bystander / two opponents look alike).
export function identify(sig,enemies,profiles){
 if(!sig)return null;
 const v=enemies.map(e=>({e,s:score(sig,profiles.get(e.id))})).sort((a,b)=>b.s-a.s);
 if(!v[0]||v[0].s<MATCH_MIN||(v[1]&&v[0].s-v[1].s<MATCH_MARGIN))return null;
 return v[0].e;
}
// Which opponent a locked box counts as. With exactly one living opponent no scan is needed (1v1).
// Once that opponent has been scanned, the clothing check applies again so bystanders are not counted.
export function resolveTarget(sig,foes,profiles){
 if(foes.length===1&&!profiles.has(foes[0].id))return foes[0];
 return identify(sig,foes,profiles);
}
let canvas;
// box is in screen px; the <video> is shown with object-fit:cover.
export function signature(video,box,W,H){
 if(!video?.videoWidth||!box)return null;
 const vw=video.videoWidth,vh=video.videoHeight,k=Math.max(W/vw,H/vh),ox=(W-vw*k)/2,oy=(H-vh*k)/2;
 const partial=box.h/Math.max(1,box.w)<1.15,top=partial?.55:.24,bottom=partial?.98:.68;
 const x0=Math.max(0,(box.x+box.w*.28-ox)/k),x1=Math.min(vw,(box.x+box.w*.72-ox)/k),y0=Math.max(0,(box.y+box.h*top-oy)/k),y1=Math.min(vh,(box.y+box.h*bottom-oy)/k);
 if(x1-x0<4||y1-y0<4)return null;
 canvas??=document.createElement('canvas');canvas.width=canvas.height=32;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(video,x0,y0,x1-x0,y1-y0,0,0,32,32);
 return histogram(g.getImageData(0,0,32,32).data);
}
