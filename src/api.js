// Frontend origin can differ from backend. Never put database secrets in VITE_*.
let transport=null;
const configured=(import.meta.env?.VITE_API_URL||'').trim();
export const API_ORIGIN=configured?new URL(configured).origin:'';
const key='faceshooter.session.v18.'+API_ORIGIN;
let token=null;
try{token=sessionStorage.getItem(key);}catch{}
if(!token)try{token=localStorage.getItem(key);}catch{}
export const SESSION_REPLACED_TEXT='บัญชีนี้เข้าสู่ระบบจากเครื่องอื่นแล้ว กรุณาเข้าสู่ระบบใหม่';
export function rememberedName(){try{return localStorage.getItem(key+'.name')||'';}catch{return '';}}
function rememberName(name){try{if(name)localStorage.setItem(key+'.name',name);else localStorage.removeItem(key+'.name');}catch{}}
export function notifyAuthLost(message){globalThis.dispatchEvent?.(new CustomEvent('fs-auth-lost',{detail:message}));}
export function getToken(){return token;}
export function setToken(value,remember=false){const previous=token;token=value||null;try{if(token)sessionStorage.setItem(key,token);else sessionStorage.removeItem(key);}catch{}try{if(token&&remember)localStorage.setItem(key,token);else if(localStorage.getItem(key)===previous)localStorage.removeItem(key);}catch{}}
export function setTransport(value){transport=value;}
export function endpoint(path){return API_ORIGIN+'/api/'+path;}
export function websocketEndpoint(){const url=new URL('/ws',API_ORIGIN||location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';return url;}
export async function authenticatedFetch(path,options={}){const headers=new Headers(options.headers),sentToken=token;if(API_ORIGIN&&sentToken)headers.set('Authorization','Bearer '+sentToken);const controller=options.signal?null:new AbortController();const timer=controller?setTimeout(()=>controller.abort(),15000):null;try{const response=await fetch(endpoint(path),{...options,headers,credentials:API_ORIGIN?'omit':'same-origin',cache:'no-store',signal:options.signal||controller.signal});if(response.status===401&&token===sentToken){setToken(null);if(path!=='login'&&path!=='register'&&(sentToken||!API_ORIGIN)){let reason;try{reason=(await response.clone().json()).code;}catch{}notifyAuthLost(reason==='SESSION_REPLACED'?SESSION_REPLACED_TEXT:'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');}}return response;}finally{clearTimeout(timer);}}
export async function httpApi(path,data){let res;try{res=await authenticatedFetch(path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});}catch(e){throw Object.assign(Error(e.name==='AbortError'?'Backend ตอบช้า · ตรวจสถานะก่อนส่งคำขอซ้ำ':'เชื่อมต่อ Backend ไม่ได้ · ตรวจ URL และ FRONTEND_ORIGIN'),{cause:e});}let result;try{result=await res.json();}catch{throw Error('Backend ไม่ได้ส่ง JSON · ตรวจ VITE_API_URL');}if(!res.ok)throw Object.assign(new Error(result.message||'เกิดข้อผิดพลาด'),{status:res.status,code:result.code});if(path==='login'||path==='register'){if(API_ORIGIN&&!/^[a-f0-9]{64}$/.test(result.authToken||''))throw Error('Backend ไม่ได้เปิดโหมดแยก Frontend (FRONTEND_ORIGIN)');if(result.authToken)setToken(result.authToken,data?.remember===true);rememberName(data?.remember===true?result.me?.name||data.name:'');delete result.authToken;}if(path==='logout')setToken(null);return result;}
export function api(path,data){if(transport&&path==='team-command'&&data?.op==='collect')return transport.request(path,data);if(!transport||['login','register','logout','location','location-off','team-state','team-stats','team-command'].includes(path))return httpApi(path,data);return transport.request(path,data);}
