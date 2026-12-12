// Pure helpers: map detector boxes (video pixels) to the screen when the <video> uses object-fit:cover,
// and decide whether the centre crosshair is on (or close enough to) a detected person.
export function coverTransform(vw,vh,W,H){const s=Math.max(W/vw,H/vh);return {s,ox:(W-vw*s)/2,oy:(H-vh*s)/2};}
export function boxToScreen(b,vw,vh,W,H){const {s,ox,oy}=coverTransform(vw,vh,W,H);return {...b,x:b.x*s+ox,y:b.y*s+oy,w:b.w*s,h:b.h*s,score:b.score};}
export const NO_AIM=Object.freeze({locked:false,partial:false,zone:'body',conf:0,box:null,boxes:[]});
// V32: no more "COVER" rule. A person who only shows head/shoulders over a wall IS lockable the moment they peek out
// (the detector simply sees nothing while they are fully hidden, so nothing can be hit through a wall).
// Tunables: minimum detector score, minimum size (fraction of screen height), how stale a tracked box may be (ms),
// aim-assist radius (fraction of screen height) around a box.
export const MIN_SCORE=.3,MIN_BOX_H=.025,MAX_AGE_MS=520,ASSIST=.11;
// boxes: [{x,y,w,h,score,age?}] in video px. Returns the person under (or nearest to) the crosshair.
export function aimAt(boxes,vw,vh,W,H,{cx=W/2,cy=H/2,assist=ASSIST,maxAge=MAX_AGE_MS}={}){
 if(!boxes?.length||!(vw>0&&vh>0&&W>0&&H>0))return NO_AIM;
 const screen=boxes.map(b=>boxToScreen(b,vw,vh,W,H));
 const snap=Math.max(10,H*assist);let best=null;
 for(const b of screen){
  if((b.age||0)>maxAge||(b.score??0)<MIN_SCORE||b.h<H*MIN_BOX_H)continue;
  // distance from the crosshair to the box rectangle (0 when inside)
  const dx=Math.max(b.x-cx,0,cx-(b.x+b.w)),dy=Math.max(b.y-cy,0,cy-(b.y+b.h)),d=Math.hypot(dx,dy);
  if(d>snap)continue;
  const c=Math.abs(cx-(b.x+b.w/2))+d*4;
  if(!best||c<best.c)best={b,c};
 }
 if(!best)return {...NO_AIM,boxes:screen};
 const b=best.b,partial=b.h/Math.max(1,b.w)<1.15;       // short & wide = head/shoulders peeking out
 const rel=Math.min(1,Math.max(0,(cy-b.y)/b.h)),headFrac=partial?.5:.26;
 return {locked:true,partial,zone:rel<headFrac?'head':'body',conf:Math.max(.5,b.score??0),box:b,boxes:screen};
}
