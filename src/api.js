// Frontend origin can differ from backend. Never put database secrets in VITE_*.
let transport=null;
const configured=(import.meta.env?.VITE_API_URL||'').trim();
// A VITE_API_URL that points at the page's own origin means "all-in-one" hosting: use plain same-origin cookies.
const sameAsPage=(()=>{try{return !!configured&&new URL(configured).origin===globalThis.location?.origin;}catch{return false;}})();
export let API_ORIGIN=configured&&!sameAsPage?new URL(configured).origin:'';
const key='faceshooter.session.v18.'+API_ORIGIN;
let token=null,authEpoch=0;
try{token=sessionStorage.getItem(key);}catch{}
if(!token)try{token=localStorage.getItem(key);}catch{}
export const SESSION_REPLACED_TEXT='บัญชีนี้เข้าสู่ระบบจากเครื่องอื่นแล้ว กรุณาเข้าสู่ระบบใหม่';
export function rememberedName(){try{return localStorage.getItem(key+'.name')||'';}catch{return '';}}
function rememberName(name){try{if(name)localStorage.setItem(key+'.name',name);else localStorage.removeItem(key+'.name');}catch{}}
export function notifyAuthLost(message){globalThis.dispatchEvent?.(new CustomEvent('fs-auth-lost',{detail:message}));}
export function getToken(){return token;}
export function setToken(value,remember=false){const previous=token;token=value||null;if(previous!==token)authEpoch++;try{if(token)sessionStorage.setItem(key,token);else sessionStorage.removeItem(key);}catch{}try{if(token&&remember)localStorage.setItem(key,token);else if(localStorage.getItem(key)===previous)localStorage.removeItem(key);}catch{}}
export function setTransport(value){transport=value;}
export function endpoint(path){return API_ORIGIN+'/api/'+path;}
export function websocketEndpoint(){const url=new URL('/ws',API_ORIGIN||location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';return url;}
export async function authenticatedFetch(path,options={}){const headers=new Headers(options.headers),sentToken=token;if(API_ORIGIN&&sentToken)headers.set('Authorization','Bearer '+sentToken);const controller=options.signal?null:new AbortController();const timer=controller?setTimeout(()=>controller.abort(),15000):null;try{const response=await fetch(endpoint(path),{...options,headers,credentials:API_ORIGIN?'omit':'same-origin',cache:'no-store',signal:options.signal||controller.signal});if(response.status===401&&token===sentToken){setToken(null);if(path!=='login'&&path!=='register'&&(sentToken||!API_ORIGIN)){let reason;try{reason=(await response.clone().json()).code;}catch{}notifyAuthLost(reason==='SESSION_REPLACED'?SESSION_REPLACED_TEXT:'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');}}return response;}finally{clearTimeout(timer);}}
async function httpRequest(path,data){let res;try{res=await authenticatedFetch(path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});}catch(e){throw Object.assign(Error(e.name==='AbortError'?'Backend ตอบช้า · ตรวจสถานะก่อนส่งคำขอซ้ำ':'เชื่อมต่อ Backend ไม่ได้ · ตรวจ URL และ FRONTEND_ORIGIN'),{cause:e});}let result;try{result=await res.json();}catch{throw Error('Backend ไม่ได้ส่ง JSON · ตรวจ VITE_API_URL');}if(!res.ok)throw Object.assign(new Error(result.message||'เกิดข้อผิดพลาด'),{status:res.status,code:result.code});if(path==='login'&&result.admin&&/^[a-f0-9]{64}$/.test(result.adminToken||'')){location.assign((API_ORIGIN||'')+'/admin#t='+result.adminToken);return new Promise(()=>{});}if(path==='login'||path==='register'){if(API_ORIGIN&&!/^[a-f0-9]{64}$/.test(result.authToken||'')){/* Backend is in all-in-one mode but this build was made with VITE_API_URL: fall back to same-origin cookies and retry once. */if(!data?.__retried&&API_ORIGIN===(globalThis.location?.origin||'')){}else if(!data?.__retried&&globalThis.location&&location.port===new URL(API_ORIGIN).port&&location.hostname===new URL(API_ORIGIN).hostname){API_ORIGIN='';return httpRequest(path,{...data,__retried:true});}throw Error('Backend ไม่ได้เปิดโหมดแยก Frontend (FRONTEND_ORIGIN) · ถ้าเปิดเกมจากเซิร์ฟเวอร์เดียวกัน ให้ลบ VITE_API_URL แล้ว npm run build ใหม่');}if(result.authToken)setToken(result.authToken,data?.remember===true);else authEpoch++;rememberName(data?.remember===true?result.me?.name||data.name:'');delete result.authToken;}if(path==='logout'){if(!API_ORIGIN)authEpoch++;setToken(null);}return result;}
const readInFlight=new Map(),settingsWrites=new Map();
const shareReads=new Set(['state','team-state','team-stats','cloud-settings']);
export function httpApi(path,data){
 if(path==='cloud-settings'&&data!==undefined){
  const epoch=authEpoch,body=JSON.stringify(data),prior=settingsWrites.get(epoch);
  if(prior?.body===body)return prior.promise;
  const promise=(prior?prior.promise.catch(()=>{}):Promise.resolve()).then(()=>{if(authEpoch!==epoch)throw Error('บัญชีเปลี่ยนแล้ว · ไม่บันทึกการตั้งค่าเก่า');return httpRequest(path,JSON.parse(body));}).finally(()=>{if(settingsWrites.get(epoch)?.promise===promise)settingsWrites.delete(epoch);});
  settingsWrites.set(epoch,{body,promise});return promise;
 }
 if(data!==undefined||!shareReads.has(path))return httpRequest(path,data);
 const scope=authEpoch+'|'+path;
 if(readInFlight.has(scope))return readInFlight.get(scope);
 const promise=httpRequest(path,data).finally(()=>{if(readInFlight.get(scope)===promise)readInFlight.delete(scope);});
 readInFlight.set(scope,promise);return promise;
}
export function api(path,data){if(transport&&path==='team-command'&&['collect','pvp-input','ar-fire','ar-use','ar-ping'].includes(data?.op))return transport.request(path,data);if(!transport||['login','register','logout','location','location-off','team-state','team-stats','team-command'].includes(path))return httpApi(path,data);return transport.request(path,data);}
