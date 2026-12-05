// On-device person detection (MediaPipe Tasks Vision, EfficientDet-Lite0). Frames never leave the phone.
// By default the library and model are fetched from public CDNs at runtime. To self-host (recommended for production),
// copy `@mediapipe/tasks-vision` (vision_bundle.mjs + wasm/) and efficientdet_lite0.tflite to a folder you serve and set
// VITE_AR_VISION_BASE=/vision  (see V25-AR-GUIDE.md).
const VERSION='0.10.14';
const BASE=(import.meta.env?.VITE_AR_VISION_BASE||'').replace(/\/$/,'');
const BUNDLE=BASE?`${BASE}/vision_bundle.mjs`:`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/vision_bundle.mjs`;
const WASM=BASE?`${BASE}/wasm`:`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL=BASE?`${BASE}/efficientdet_lite0.tflite`:'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite';
export async function createPersonDetector(){
 const vision=await import(/* @vite-ignore */BUNDLE);
 const files=await vision.FilesetResolver.forVisionTasks(WASM);
 const make=delegate=>vision.ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',scoreThreshold:.45,maxResults:5,categoryAllowlist:['person']});
 let detector;try{detector=await make('GPU');}catch{detector=await make('CPU');}
 let last=0;
 return {
  detect(video){
   if(video.readyState<2||!video.videoWidth)return [];
   const ts=Math.max(performance.now(),last+1);last=ts;
   const out=detector.detectForVideo(video,ts);
   return (out?.detections||[]).filter(d=>d.boundingBox).map(d=>({x:d.boundingBox.originX,y:d.boundingBox.originY,w:d.boundingBox.width,h:d.boundingBox.height,score:d.categories?.[0]?.score??0}));
  },
  close(){try{detector.close();}catch{}}
 };
}
