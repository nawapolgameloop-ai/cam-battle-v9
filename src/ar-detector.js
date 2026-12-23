import {createWorkerDetector} from './ar-worker-detector.js';
// On-device person detection (MediaPipe Tasks Vision, EfficientDet-Lite0). Frames never leave the phone.
// The library comes from VITE_AR_VISION_BASE (self-hosted, see V25-AR-GUIDE.md) or the jsDelivr CDN. The model file is
// downloaded once and kept in the browser's Cache Storage, so later launches start fast and work with a weak connection.
const VERSION='0.10.14';
const BASE=(import.meta.env?.VITE_AR_VISION_BASE||'').replace(/\/$/,'');
const CDN={bundle:`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/vision_bundle.mjs`,wasm:`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`,model:'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite'};
const hosted=base=>({bundle:`${base}/vision_bundle.mjs`,wasm:`${base}/wasm`,model:`${base}/efficientdet_lite0.tflite`});
// Our own site first (scripts/fetch-vision.mjs fills public/vision at build time), public CDN only if that is missing.
const SOURCES=[hosted(BASE||`/vision/${VERSION}`),CDN];
const CACHE='faceshooter-vision-v1';
const withTimeout=(p,ms,msg)=>{let t;return Promise.race([p,new Promise((_,rej)=>{t=setTimeout(()=>rej(new Error(msg)),ms);})]).finally(()=>clearTimeout(t));};
// Model bytes: Cache Storage first, then the network (and store for next time). Falls back to a plain URL if caching is unavailable.
export async function loadModelBytes(url=CDN.model,cacheApi=globalThis.caches,fetchFn=globalThis.fetch?.bind(globalThis)){
 let cache=null;try{cache=await cacheApi?.open(CACHE);}catch{}
 try{const hit=await cache?.match(url);if(hit){const b=new Uint8Array(await hit.arrayBuffer());if(b.length>100000)return b;}}catch{}
 const res=await fetchFn(url);if(!res.ok)throw new Error('โหลดโมเดลตรวจจับไม่สำเร็จ');
 const copy=res.clone(),bytes=new Uint8Array(await res.arrayBuffer());
 if(bytes.length<100000)throw new Error('ไฟล์โมเดลไม่สมบูรณ์');
 try{await cache?.put(url,copy);}catch{}
 return bytes;
}
async function build({bundle:BUNDLE,wasm:WASM,model:MODEL},useWorker){
 // Smoothest path first: run in a worker. Phones that cannot do that use the main-thread detector below.
 if(useWorker&&typeof Worker!=='undefined'&&typeof createImageBitmap==='function'){
  try{const model=await withTimeout(loadModelBytes(MODEL),45000,'timeout');return await createWorkerDetector({bundle:BUNDLE,wasm:WASM,model});}catch{}
 }
 const [vision,bytes]=await withTimeout(Promise.all([import(/* @vite-ignore */BUNDLE),loadModelBytes(MODEL)]),60000,'โหลดตัวตรวจจับไม่ทัน (ตรวจอินเทอร์เน็ต)');
 const files=await withTimeout(vision.FilesetResolver.forVisionTasks(WASM),45000,'โหลดตัวตรวจจับไม่ทัน (ตรวจอินเทอร์เน็ต)');
 const make=delegate=>withTimeout(vision.ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetBuffer:new Uint8Array(bytes),delegate},runningMode:'VIDEO',scoreThreshold:.3,maxResults:8,categoryAllowlist:['person']}),45000,'เริ่มตัวตรวจจับไม่สำเร็จ');
 // iPhone/iPad: the GPU delegate can hang for ever while starting, so go straight to CPU there.
 const nav=globalThis.navigator,ios=/iPhone|iPad|iPod/.test(nav?.userAgent||'')||(/Macintosh/.test(nav?.userAgent||'')&&nav.maxTouchPoints>1);
 let delegate=ios?'CPU':'GPU',detector;try{detector=await make(delegate);}catch(e){if(delegate==='CPU')throw e;delegate='CPU';detector=await make('CPU');}
 let last=0,fails=0,swapping=false;
 // Some phones accept the GPU delegate but then throw (or never return boxes). After 3 failed frames in a row switch to CPU.
 async function toCpu(){if(swapping||delegate==='CPU')return;swapping=true;try{const next=await make('CPU');try{detector.close();}catch{}detector=next;delegate='CPU';fails=0;}catch{}finally{swapping=false;}}
 return {
  get delegate(){return delegate;},
  detect(video){
   if(video.readyState<2||!video.videoWidth||swapping)return [];
   const ts=Math.max(performance.now(),last+1);last=ts;
   let out;try{out=detector.detectForVideo(video,ts);fails=0;}catch(e){if(++fails>=3)toCpu();throw e;}
   return (out?.detections||[]).filter(d=>d.boundingBox).map(d=>({x:d.boundingBox.originX,y:d.boundingBox.originY,w:d.boundingBox.width,h:d.boundingBox.height,score:d.categories?.[0]?.score??0}));
  },
  close(){try{detector.close();}catch{}}
 };
}
export async function createPersonDetector({worker=true}={}){
 let error;
 for(const source of SOURCES){try{return await build(source,worker);}catch(e){error=e;}}
 throw error;
}
// One detector for the whole app. It starts loading in the waiting room, so a round does not begin without it.
let shared=null,sharedWorker=true;
export function getPersonDetector(){
 if(!shared){const p=createPersonDetector({worker:sharedWorker}).catch(e=>{if(shared===p)shared=null;throw e;});shared=p;}
 return shared;
}
export const preloadPersonDetector=()=>{getPersonDetector().catch(()=>{});};
// Called after repeated frame errors: throw the instance away; worker:false moves to the main thread.
export function resetPersonDetector({worker=true}={}){const old=shared;shared=null;sharedWorker=worker;old?.then(d=>d.close()).catch(()=>{});}
