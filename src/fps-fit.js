// Pure math for the first-person viewmodel (kept free of three.js so it can be unit-tested).
// Samples are xyz triples in "view-oriented" space: camera at the origin looking down -Z, +Y up.
const pct=(sorted,p)=>sorted[Math.min(sorted.length-1,Math.max(0,Math.round(p*(sorted.length-1))))];
export function ndcBox(samples,{fov=52,aspect=1.8,minDepth=.03,tx=0,ty=0,tz=0,s=1}={}){
 const tanH=Math.tan(fov*Math.PI/360),xs=[],ys=[];let dsum=0,n=0;
 for(let i=0;i<samples.length;i+=3){const z=samples[i+2]*s+tz,d=-z;if(!(d>minDepth))continue;xs.push((samples[i]*s+tx)/(d*tanH*aspect));ys.push((samples[i+1]*s+ty)/(d*tanH));dsum+=d;n++;}
 if(n<8)return null;xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
 return {x0:pct(xs,.01),x1:pct(xs,.99),y0:pct(ys,.01),y1:pct(ys,.99),depth:dsum/n,n};
}
// Scale about the camera (depth-preserving) then slide in the view plane so the weapon fills the lower-right corner like a real FPS view.
export function solveFit(samples,{fov=52,aspect=1.8,width=.95,maxHeight=1.25,right=1.04,bottom=-1.1}={}){
 const b=ndcBox(samples,{fov,aspect});if(!b)return {s:1,tx:0,ty:0,tz:0};
 const curW=Math.max(b.x1-b.x0,.05),curH=Math.max(b.y1-b.y0,.05);
 const s=Math.min(3,Math.max(.3,Math.min(width/curW,maxHeight/curH)));
 const tz=b.depth*(s-1); // keeps the mean depth unchanged after scaling (view depth is -z)
 const tanH=Math.tan(fov*Math.PI/360);let tx=0,ty=0;
 for(let k=0;k<6;k++){const b2=ndcBox(samples,{fov,aspect,s,tz,tx,ty});if(!b2)break;tx+=(right-b2.x1)*b2.depth*tanH*aspect;ty+=(bottom-b2.y0)*b2.depth*tanH;}
 return {s,tz,tx,ty};
}
// Barrel tip = centroid of the gun vertices that are farthest from the camera.
export function muzzleOf(gun,band=.04){
 let dmin=Infinity,dmax=-Infinity;for(let i=0;i<gun.length;i+=3){const d=-gun[i+2];if(d<dmin)dmin=d;if(d>dmax)dmax=d;}
 if(!(dmax>dmin))return null;const lim=dmax-(dmax-dmin)*band;let x=0,y=0,z=0,n=0;
 for(let i=0;i<gun.length;i+=3){if(-gun[i+2]>=lim){x+=gun[i];y+=gun[i+1];z+=gun[i+2];n++;}}
 return {x:x/n,y:y/n,z:z/n,length:dmax-dmin};
}
// Reload clip speed so the animation ends when the server reload does.
export const reloadSpeed=(clipSeconds,remainingMs)=>Math.min(3.5,Math.max(.5,clipSeconds/Math.max(.3,remainingMs/1000)));
