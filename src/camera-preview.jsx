import React,{useEffect,useRef,useState} from 'react';
import {openCamera,monitorCamera,GRAPHICS} from './performance';
export function PerformanceStats({prefs,stats}){
 const q=GRAPHICS[prefs.quality];
 return <div className="perf-stats" aria-live="polite"><div><span>ค่าที่เลือก</span><strong>{q.height}p · {prefs.fps} FPS</strong></div><div><span>ความละเอียดจริง</span><strong>{stats?.width&&stats?.height?`${stats.width} × ${stats.height}`:'—'}</strong></div><div><span>FPS ที่กล้องตั้งได้</span><strong>{stats?.configured!=null?`${Math.round(stats.configured)} FPS`:'—'}</strong></div><div><span>FPS ภาพที่วัดได้ (ประมาณ)</span><strong>{stats?.measured!=null?`${stats.measured} FPS`:'—'}</strong></div>{stats?.configured!=null&&stats.configured<prefs.fps-1&&<p>อุปกรณ์ให้ FPS ต่ำกว่าที่ขอ ระบบใช้ค่าที่รองรับจริง</p>}{stats?.fallback&&<p>อุปกรณ์ไม่รองรับข้อจำกัดเดิม จึงเปิดกล้องแบบค่าที่ใกล้เคียง (อาจเกิน FPS ที่เลือก)</p>}</div>;
}
export function CameraPreview({prefs}){
 const video=useRef(null),[enabled,setEnabled]=useState(false),[stats,setStats]=useState(null),[status,setStatus]=useState('');
 useEffect(()=>{if(!enabled)return;let live=true,stream,stop;setStats(null);setStatus('กำลังเปิดกล้อง…');
 (async()=>{try{const result=await openCamera(navigator.mediaDevices,prefs.quality,prefs.fps,true);stream=result.stream;if(!live){stream.getTracks().forEach(t=>t.stop());return;}const track=stream.getVideoTracks()[0];track.onended=()=>{if(live){setEnabled(false);setStatus('กล้องหยุดทำงาน');}};video.current.srcObject=stream;await video.current.play();if(!live)return;setStatus('กล้องพร้อม');stop=monitorCamera(video.current,track,s=>{if(live)setStats(s);},result.fallback);}catch(e){stream?.getTracks().forEach(t=>t.stop());if(live){setStatus(e.message);setEnabled(false);}}})();
 const hide=()=>{if(document.hidden||window.innerHeight>window.innerWidth)setEnabled(false);};document.addEventListener('visibilitychange',hide);window.addEventListener('resize',hide);
 return()=>{live=false;stop?.();stream?.getTracks().forEach(t=>t.stop());document.removeEventListener('visibilitychange',hide);window.removeEventListener('resize',hide);};},[enabled,prefs.quality,prefs.fps]);
 return <section className="perf-preview"><button type="button" className="perf-test" onClick={()=>{setStats(null);setStatus('');setEnabled(v=>!v);}}>{enabled?'หยุดทดสอบกล้อง':'ทดสอบกล้องหลังและ FPS'}</button>{enabled&&<video ref={video} muted autoPlay playsInline style={{filter:`brightness(${prefs.brightness}%) contrast(${prefs.contrast}%)`}}/>}{status&&<small>{status}</small>}<PerformanceStats prefs={prefs} stats={enabled?stats:null}/><small>ทดสอบในเครื่องเท่านั้น ไม่อัปโหลดภาพ และปิดกล้องเมื่อออกจากหน้าตั้งค่า</small></section>;
}
