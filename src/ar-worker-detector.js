// Person detection inside a Web Worker, so camera and buttons never stall while the model runs.
// A classic (blob) worker is used on purpose: MediaPipe's WASM loader needs importScripts.
const SRC=`let det,last=0;
onmessage=async e=>{const m=e.data;
 try{
  if(m.init){const v=await import(m.bundle),files=await v.FilesetResolver.forVisionTasks(m.wasm);
   det=await v.ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetBuffer:m.model,delegate:'CPU'},runningMode:'VIDEO',scoreThreshold:.3,maxResults:8,categoryAllowlist:['person']});
   const test=new OffscreenCanvas(64,64);test.getContext('2d').fillRect(0,0,64,64);det.detectForVideo(test,last=performance.now());
   postMessage({ready:true});return;}
  last=Math.max(performance.now(),last+1);
  const out=det.detectForVideo(m.frame,last);m.frame.close();
  postMessage({id:m.id,boxes:(out.detections||[]).filter(d=>d.boundingBox).map(d=>({x:d.boundingBox.originX,y:d.boundingBox.originY,w:d.boundingBox.width,h:d.boundingBox.height,score:d.categories?.[0]?.score??0}))});
 }catch(err){m.frame?.close();postMessage({id:m.id,error:String(err?.message||err)});}
};`;
export function createWorkerDetector({bundle,wasm,model,width=384}){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([SRC],{type:'text/javascript'})),w=new Worker(url),waiting=new Map();let id=0;
  const end=()=>{clearTimeout(timer);w.terminate();URL.revokeObjectURL(url);for(const p of waiting.values())p.reject(Error('closed'));waiting.clear();};
  const fail=msg=>{end();reject(Error(msg));},timer=setTimeout(()=>fail('worker timeout'),60000);
  w.onerror=()=>fail('worker error');
  w.onmessage=({data:m})=>{
   if(m.ready){clearTimeout(timer);resolve({delegate:'worker',close:end,async detect(video){
     if(video.readyState<2||!video.videoWidth)return [];
     const vw=video.videoWidth,frame=await createImageBitmap(video,{resizeWidth:width,resizeHeight:Math.round(video.videoHeight*width/vw),resizeQuality:'low'}),k=vw/frame.width,n=++id;
     const boxes=await new Promise((res,rej)=>{const t=setTimeout(()=>{waiting.delete(n);rej(Error('slow'));},3000);waiting.set(n,{resolve:b=>{clearTimeout(t);res(b);},reject:e=>{clearTimeout(t);rej(e);}});w.postMessage({id:n,frame},[frame]);});
     return boxes.map(b=>({...b,x:b.x*k,y:b.y*k,w:b.w*k,h:b.h*k}));}});return;}
   if(m.id==null)return fail(m.error);
   const p=waiting.get(m.id);if(!p)return;waiting.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.boxes);
  };
  w.postMessage({init:true,bundle:new URL(bundle,location.href).href,wasm:new URL(wasm,location.href).href,model},[model.buffer]);
 });
}
