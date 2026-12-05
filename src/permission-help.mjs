// Permission diagnostics for the install gate. No location or camera data is read here.
export async function queryPermission(permissions,name){try{if(!permissions?.query)return 'unknown';return (await permissions.query({name})).state;}catch{return 'unknown';}}
// Calls cb(state) now and whenever the user changes the permission in browser/OS settings. Returns an unsubscribe fn.
export function watchPermission(permissions,name,cb){
 let status,live=true;
 (async()=>{try{status=await permissions?.query?.({name});if(!live||!status)return;cb(status.state);status.onchange=()=>{if(live)cb(status.state);};}catch{}})();
 return()=>{live=false;if(status)status.onchange=null;};
}
export function permissionHelp({kind,apple}){
 const gps=kind==='geolocation';
 if(apple)return gps?[
  'ตั้งค่า (Settings) → ความเป็นส่วนตัวและความปลอดภัย → บริการตำแหน่ง ต้องเปิดอยู่',
  'เลื่อนหา “เว็บไซต์ Safari” (Safari Websites) หรือชื่อ FaceShooter แล้วเลือก “ขณะใช้แอป”',
  'ถ้ายังไม่ได้: ลบไอคอน FaceShooter ออกจากหน้าจอหลัก แล้วเพิ่มใหม่จาก Safari จากนั้นเปิดจากไอคอนและกด “อนุญาต” ตอนมีหน้าต่างถาม',
  'กลับมาที่เกม แล้วกด “ตรวจใหม่”']:[
  'ตั้งค่า (Settings) → Safari → กล้อง (Camera) → เลือก “ถาม” หรือ “อนุญาต”',
  'ถ้ายังไม่ได้: ลบไอคอน FaceShooter แล้วเพิ่มใหม่ เปิดจากไอคอนแล้วกด “อนุญาต”',
  'กลับมาที่เกม แล้วกด “ตรวจใหม่”'];
 return gps?[
  'ดึงแถบด้านบนลงมา แล้วเปิด “ตำแหน่ง / Location” ของโทรศัพท์',
  'กดค้างไอคอน FaceShooter → ข้อมูลแอป → สิทธิ์ → ตำแหน่ง → เลือก “อนุญาตขณะใช้แอป” และเปิด “ตำแหน่งที่แม่นยำ”',
  'ถ้าเปิดผ่านเบราว์เซอร์: Chrome → ⋮ → การตั้งค่า → การตั้งค่าเว็บไซต์ → ตำแหน่ง → เปิดและอย่าให้เว็บนี้ถูกบล็อก',
  'กลับมาที่เกม แล้วกด “ตรวจใหม่”']:[
  'กดค้างไอคอน FaceShooter → ข้อมูลแอป → สิทธิ์ → กล้อง → เลือก “อนุญาตขณะใช้แอป”',
  'ปิดแอปอื่นที่ใช้กล้องอยู่',
  'กลับมาที่เกม แล้วกด “ตรวจใหม่”'];
}
