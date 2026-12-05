// Serialize position updates, reject weak fixes before network I/O, and stop sharing on cleanup.
export const GPS_MAX_ACCURACY=100, GPS_REFRESH_MS=10000, GPS_MAX_AGE_MS=20000;
export function positionPayload(pos,now=Date.now()){
 const c=pos?.coords, timestamp=pos?.timestamp;
 if(!c||![c.latitude,c.longitude,c.accuracy,timestamp].every(Number.isFinite)||Math.abs(c.latitude)>90||Math.abs(c.longitude)>180||c.accuracy<=0||c.accuracy>GPS_MAX_ACCURACY||timestamp>now+5000||now-timestamp>GPS_MAX_AGE_MS)return null;
 return {lat:c.latitude,lon:c.longitude,accuracy:c.accuracy,timestamp};
}
// All writes and revocations from the same app run in order, including across GPS restarts.
export function locationQueue(){let tail=Promise.resolve();return task=>{const next=tail.then(task);tail=next.catch(()=>{});return next;};}
export function createLocationSession({geolocation,send,off,enqueue=locationQueue(),onStatus=()=>{},onAccepted=()=>{},onDenied=()=>{},now=Date.now,isHidden=()=>false,options={enableHighAccuracy:true,maximumAge:0,timeout:20000}}){
 let active=true,paused=false,watch=null,refreshTimer=null,last=null,lastSent=-Infinity,inflight=false,requesting=false,generation=0;
 const visible=()=>active&&!paused&&!isHidden();
 function update(pos){if(!visible())return;const fix=positionPayload(pos,now());if(!fix){onStatus('กำลังหาตำแหน่งแม่นยำ · ค่าคลาดเคลื่อน '+(Number.isFinite(pos?.coords?.accuracy)?Math.round(pos.coords.accuracy)+' ม.':'ไม่ทราบ')+' (ต้องไม่เกิน 100 ม.)');return;}
 if(last&&fix.timestamp<last.timestamp)return;last=fix;submit();}
 function submit(){if(!visible()||!last||inflight||now()-last.timestamp>GPS_MAX_AGE_MS||now()-lastSent<2500)return;const fix=last,g=generation;inflight=true;lastSent=now();enqueue(()=>visible()&&g===generation?send(fix):null).then(r=>{if(visible()&&g===generation&&r){onAccepted(r);onStatus(r.gps?.ready===false?'ตำแหน่งหมดอายุ · กำลังตรวจใหม่':'GPS พร้อม · คลาดเคลื่อนประมาณ '+Math.round(r.gps?.accuracy??fix.accuracy)+' ม.');}}).catch(e=>{if(visible()&&g===generation)onStatus('เซิร์ฟเวอร์ยังไม่รับ GPS · '+e.message);}).finally(()=>{inflight=false;if(g!==generation)submit();});}
 function error(e){if(!visible())return;if(e?.code===1){onStatus('ไม่ได้รับสิทธิ์ตำแหน่ง · เปิด Location ของโทรศัพท์และเว็บไซต์');onDenied();}else onStatus(e?.code===3?'กำลังหาตำแหน่งใหม่ · ลองอยู่ในพื้นที่โล่งและปลอดภัย':'ยังหาตำแหน่งไม่ได้ · ตรวจบริการตำแหน่ง');}
 function refresh(){if(!visible()||requesting)return;requesting=true;const g=generation;try{geolocation.getCurrentPosition(p=>{if(g!==generation)return;requesting=false;update(p);},e=>{if(g!==generation)return;requesting=false;error(e);},options);}catch(e){requesting=false;error(e);}}
 function start(initial){if(initial)update(initial);if(!visible())return;try{watch=geolocation.watchPosition(update,error,options);}catch(e){error(e);}refresh();refreshTimer=setInterval(refresh,GPS_REFRESH_MS);}
 function halt(){generation++;requesting=false;last=null;lastSent=-Infinity;clearInterval(refreshTimer);if(watch!==null)geolocation.clearWatch(watch);watch=null;return enqueue(off).catch(()=>{});}
 return {start,refresh,pause(){if(!active||paused)return;paused=true;halt();},resume(){if(!active||!paused)return;paused=false;start();},stop(){if(!active)return;active=false;return halt();}};
}
