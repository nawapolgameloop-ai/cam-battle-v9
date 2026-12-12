// UI admission policy only. Not an authentication or hardware identity mechanism.
export const TERMS_VERSION='2026-12-05-v25';
export const CONSENT_KEY='faceshooter.install.consent';
export const isMobileDevice=({userAgent='',platform='',maxTouchPoints=0,mobile=false}={})=>Boolean(mobile||/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(userAgent)||(platform==='MacIntel'&&maxTouchPoints>1));
export const isStandalone=({standalone=false,displayMode=false}={})=>standalone===true||displayMode===true;
export function isSecureOrigin(protocol,hostname,secure){return secure===true&&(protocol==='https:'||(protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(hostname)));}
export function readConsent(storage){try{const entry=JSON.parse(storage.getItem(CONSENT_KEY)||'null');return entry?.version===TERMS_VERSION&&entry?.accepted===true;}catch{return false;}}
export function saveConsent(storage){try{storage.setItem(CONSENT_KEY,JSON.stringify({version:TERMS_VERSION,accepted:true,at:new Date().toISOString()}));return true;}catch{return false;}}
// Remembered device check. Written only after camera + GPS were verified once on this device.
// Bump PERMISSION_VERSION in a game update that really needs the permissions asked again.
export const PERMISSION_KEY='faceshooter.install.permissions';
export const PERMISSION_VERSION='2026-12-12-v26';
export function readPermissionCheck(storage){try{const e=JSON.parse(storage.getItem(PERMISSION_KEY)||'null');return e?.version===PERMISSION_VERSION&&e?.camera===true&&e?.gps===true;}catch{return false;}}
export function savePermissionCheck(storage){try{storage.setItem(PERMISSION_KEY,JSON.stringify({version:PERMISSION_VERSION,camera:true,gps:true,at:new Date().toISOString()}));return true;}catch{return false;}}
export function clearPermissionCheck(storage){try{storage.removeItem(PERMISSION_KEY);}catch{}}
export function canEnter({secure,mobile,installed,accepted,camera,gps}){return secure===true&&accepted===true&&(!mobile||(installed===true&&camera===true&&gps===true));}
// Never persist the actual device position or camera frames during this test.
export async function testCamera(mediaDevices,timeoutMs=18000){
 if(!mediaDevices?.getUserMedia)throw new Error('เบราว์เซอร์นี้ไม่รองรับกล้อง');
 let timer;let expired=false;
 const open=Promise.resolve().then(()=>mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:640},height:{ideal:480}},audio:false})).then(stream=>{
  const tracks=stream.getTracks();const valid=stream.getVideoTracks().some(t=>t.readyState==='live');
  for(const t of tracks)t.stop();
  if(expired)throw new Error('หมดเวลาทดสอบกล้อง');
  if(!valid)throw new Error('กล้องยังไม่พร้อม');return true;
 });
 try{return await Promise.race([open,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('หมดเวลาทดสอบกล้อง กรุณาลองใหม่'));},timeoutMs);})]);}finally{clearTimeout(timer);}
}
export function testLocation(geolocation){return new Promise((resolve,reject)=>{if(!geolocation?.getCurrentPosition){reject(new Error('เบราว์เซอร์นี้ไม่รองรับ GPS'));return;}let timer;let done=false;const finish=(fn,value)=>{if(done)return;done=true;clearTimeout(timer);fn(value);};timer=setTimeout(()=>finish(reject,Object.assign(new Error('หมดเวลาทดสอบตำแหน่ง'),{code:3})),23000);try{geolocation.getCurrentPosition(pos=>{const accuracy=pos?.coords?.accuracy;const valid=Number.isFinite(pos?.coords?.latitude)&&Number.isFinite(pos?.coords?.longitude)&&Number.isFinite(accuracy)&&accuracy>=0;finish(valid?resolve:reject,valid?{accuracy:Math.round(accuracy)}:new Error('ข้อมูลตำแหน่งไม่สมบูรณ์'));},error=>finish(reject,error),{enableHighAccuracy:true,maximumAge:0,timeout:20000});}catch(e){finish(reject,e);}});}
