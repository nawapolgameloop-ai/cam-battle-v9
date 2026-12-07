// Pure helpers: map detector boxes (video pixels) to the screen when the <video> uses object-fit:cover,
// and decide whether the centre crosshair is on a detected person.
export function coverTransform(vw,vh,W,H){const s=Math.max(W/vw,H/vh);return {s,ox:(W-vw*s)/2,oy:(H-vh*s)/2};}
export function boxToScreen(b,vw,vh,W,H){const {s,ox,oy}=coverTransform(vw,vh,W,H);return {x:b.x*s+ox,y:b.y*s+oy,w:b.w*s,h:b.h*s,score:b.score};}
export const NO_AIM=Object.freeze({locked:false,cover:false,zone:'body',conf:0,box:null,boxes:[]});
// A person standing behind a wall/obstacle shows up as a short, wide box (head+shoulders only). A fully exposed person is clearly taller than wide,
// so boxes with height/width below COVER_ASPECT, or that are tiny, count as COVER: the shot cannot lock. Tunable.
export const COVER_ASPECT=1.2,MIN_BOX_H=.04,MIN_SCORE=.5;
// boxes: [{x,y,w,h,score}] in video px. Returns the person under the crosshair (if any).
export function aimAt(boxes,vw,vh,W,H,{cx=W/2,cy=H/2,pad=.02,headFrac=.26,coverAspect=COVER_ASPECT}={}){
 if(!boxes?.length||!(vw>0&&vh>0&&W>0&&H>0))return NO_AIM;
 const screen=boxes.map(b=>boxToScreen(b,vw,vh,W,H));
 let best=null;
 for(const b of screen){
  const px=b.w*pad,py=b.h*pad;
  if(cx<b.x-px||cx>b.x+b.w+px||cy<b.y-py||cy>b.y+b.h+py)continue;
  const d=Math.abs(cx-(b.x+b.w/2));
  if(!best||d<best.d)best={b,d};
 }
 if(!best)return {...NO_AIM,boxes:screen};
 // Under the crosshair, but is the person actually exposed?
 const exposed=best.b.h/Math.max(1,best.b.w)>=coverAspect&&best.b.h>=H*MIN_BOX_H&&(best.b.score??0)>=MIN_SCORE;
 if(!exposed){best.b.cover=true;return {...NO_AIM,cover:true,boxes:screen};}
 const rel=(cy-best.b.y)/best.b.h;
 return {locked:true,cover:false,zone:rel<headFrac?'head':'body',conf:best.b.score??0,box:best.b,boxes:screen};
}
