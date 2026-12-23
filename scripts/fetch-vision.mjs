// Copies the person detector into public/vision so phones load it from our own site.
// If a download fails the build still succeeds and the app falls back to the public CDN.
import {mkdir,writeFile,rm,rename,access} from 'node:fs/promises';
const VERSION='0.10.14';
const npm=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const files={
 'vision_bundle.mjs':`${npm}/vision_bundle.mjs`,
 'wasm/vision_wasm_internal.js':`${npm}/wasm/vision_wasm_internal.js`,
 'wasm/vision_wasm_internal.wasm':`${npm}/wasm/vision_wasm_internal.wasm`,
 'wasm/vision_wasm_nosimd_internal.js':`${npm}/wasm/vision_wasm_nosimd_internal.js`,
 'wasm/vision_wasm_nosimd_internal.wasm':`${npm}/wasm/vision_wasm_nosimd_internal.wasm`,
 'efficientdet_lite0.tflite':'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite'
};
const out=`public/vision/${VERSION}`,tmp=`${out}.tmp`;
try{
 try{await access(`${out}/efficientdet_lite0.tflite`);console.log('vision: already present');process.exit(0);}catch{}
 await mkdir(`${tmp}/wasm`,{recursive:true});
 for(const [name,url] of Object.entries(files)){
  const res=await fetch(url,{signal:AbortSignal.timeout(120000)});
  if(!res.ok)throw Error(`${res.status} ${url}`);
  await writeFile(`${tmp}/${name}`,new Uint8Array(await res.arrayBuffer()));
  console.log('vision: saved',name);
 }
 await rm(out,{recursive:true,force:true});await rename(tmp,out);
}catch(e){await rm(tmp,{recursive:true,force:true});console.warn('vision: skipped, app will use the CDN -',e.message);}
