import {MODELS} from './model-manifest.js';
export const CACHE_NAME='cam-battle-models-v14';
export function resourceKey(asset){return `${asset.url}?v=${asset.sha256.slice(0,16)}`;}
export function formatBytes(n){return `${(n/1048576).toFixed(1)} MB`;}
export function getAsset(id){return MODELS.find(a=>a.id===id);}
async function storage(){try{return await globalThis.caches?.open(CACHE_NAME);}catch{return null;}}
async function verify(buffer,asset){if(buffer.byteLength!==asset.bytes)throw Error('ขนาดไฟล์ไม่ตรง กรุณาลองใหม่');if(globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==asset.sha256)throw Error('ไฟล์ไม่ผ่านการตรวจสอบ SHA-256');}}
export async function getResource(asset,{signal,onProgress=()=>{},fetcher=globalThis.fetch}={}){
 if(!asset)throw Error('ไม่พบทรัพยากร');const key=resourceKey(asset),cache=await storage();let existing=await cache?.match(key);
 if(existing){try{const buffer=await existing.arrayBuffer();await verify(buffer,asset);if(signal?.aborted)throw signal.reason;onProgress({loaded:asset.bytes,total:asset.bytes,cached:true});return {buffer,cached:true};}catch(e){if(signal?.aborted)throw e;await cache.delete(key);}}
 const response=await fetcher(key,{signal,cache:'no-cache'});if(!response.ok)throw Error(`ดาวน์โหลดไม่สำเร็จ (${response.status})`);
 let buffer;if(response.body?.getReader){const reader=response.body.getReader(),chunks=[];let loaded=0;try{while(true){const {done,value}=await reader.read();if(done)break;loaded+=value.byteLength;if(loaded>asset.bytes)throw Error('ขนาดไฟล์เกิน manifest');chunks.push(value);onProgress({loaded,total:asset.bytes,cached:false});}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}const arr=new Uint8Array(loaded);let pos=0;for(const c of chunks){arr.set(c,pos);pos+=c.byteLength;}buffer=arr.buffer;}else buffer=await response.arrayBuffer();
 await verify(buffer,asset);if(signal?.aborted)throw signal.reason;let cached=false;try{if(cache){await cache.put(key,new Response(buffer,{headers:{'Content-Type':'model/gltf-binary'}}));cached=true;}}catch{}onProgress({loaded:asset.bytes,total:asset.bytes,cached});return {buffer,cached};
}
export async function cachedResources(){const cache=await storage();return Object.fromEntries(await Promise.all(MODELS.map(async a=>[a.id,!!(await cache?.match(resourceKey(a)))])));}
export async function clearResources(){return await globalThis.caches?.delete(CACHE_NAME);}
