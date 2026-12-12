// Tiny multi-person tracker (video px). Smooths the detector's jitter, predicts a few ms ahead (so the box sits on a moving player),
// and keeps a person for a short moment after a missed frame, so the lock does not flicker.
// Everything runs on the phone; no frames or boxes are uploaded.
export function createTracker({hold=560,alpha=.7,lead=70,match=.9}={}){
 let tracks=[],next=1;
 const cx=b=>b.x+b.w/2,cy=b=>b.y+b.h/2;
 function update(boxes,t){
  const used=new Set();
  // greedy nearest-centre association
  for(const tr of tracks){
   let best=-1,bd=Infinity;const lim=match*Math.max(tr.h,tr.w);
   boxes.forEach((b,i)=>{if(used.has(i))return;const d=Math.hypot(cx(b)-cx(tr),cy(b)-cy(tr));if(d<bd&&d<lim){bd=d;best=i;}});
   if(best<0){tr.miss=true;continue;}
   used.add(best);const b=boxes[best],dt=Math.max(.016,(t-tr.t)/1000),px=cx(tr),py=cy(tr);
   tr.x+=(b.x-tr.x)*alpha;tr.y+=(b.y-tr.y)*alpha;tr.w+=(b.w-tr.w)*alpha;tr.h+=(b.h-tr.h)*alpha;
   tr.vx=tr.vx*.5+((cx(tr)-px)/dt)*.5;tr.vy=tr.vy*.5+((cy(tr)-py)/dt)*.5;
   tr.score=Math.max(b.score,tr.score*.85);tr.t=t;tr.miss=false;tr.hits++;
  }
  boxes.forEach((b,i)=>{if(!used.has(i))tracks.push({id:next++,x:b.x,y:b.y,w:b.w,h:b.h,vx:0,vy:0,score:b.score,t,hits:1,miss:false});});
  tracks=tracks.filter(tr=>t-tr.t<=hold);
  return tracks.map(tr=>{
   const age=t-tr.t,ahead=(lead+age)/1000,dx=Math.max(-tr.w,Math.min(tr.w,tr.vx*ahead)),dy=Math.max(-tr.h*.5,Math.min(tr.h*.5,tr.vy*ahead));
   return {id:tr.id,x:tr.x+dx,y:tr.y+dy,w:tr.w,h:tr.h,score:tr.score,age,lost:age>0};
  });
 }
 return {update,reset(){tracks=[];},get size(){return tracks.length;}};
}
