// Browser permission diagnostics only. Does not transmit location or change game rules.
export const LOCATION_OPTIONS = {enableHighAccuracy:true,maximumAge:0,timeout:20000};
export function locationError(error){
 switch(error?.code){
  case 1: return 'ไม่อนุญาตตำแหน่ง: เปิดสิทธิ์ Location ของเบราว์เซอร์และเว็บไซต์ แล้วกดเปิด GPS ใหม่';
  case 2: return 'อุปกรณ์ยังหาตำแหน่งไม่ได้: ตรวจว่าเปิดบริการตำแหน่งของโทรศัพท์แล้ว';
  case 3: return 'หมดเวลารอตำแหน่ง: ตรวจบริการตำแหน่ง แล้วลองใหม่';
  default: return error?.message||'ไม่สามารถขอตำแหน่งได้';
 }
}
export function requestLocationPermission({secure,geolocation,policy,onGranted,onError}){
 if(!secure){onError({message:'ต้องเปิดหน้าเว็บไซต์ผ่าน HTTPS เพื่อใช้ GPS'});return;}
 if(policy?.allowsFeature && !policy.allowsFeature('geolocation')){onError({message:'เว็บไซต์ถูกบล็อก GPS ด้วย Permissions-Policy: ตรวจ Headers ของ Static Site'});return;}
 if(!geolocation?.getCurrentPosition){onError({message:'เบราว์เซอร์นี้ไม่รองรับตำแหน่ง: เปิด URL โดยตรงใน Safari หรือ Chrome'});return;}
 try{geolocation.getCurrentPosition(onGranted,onError,LOCATION_OPTIONS);}catch(error){onError(error);}
}
