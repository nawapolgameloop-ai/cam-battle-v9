import {VirtualControls} from './virtual-controls.jsx';
import {iconSafeTargetPosition} from './hud-layout.js';
import {LiveFrame,DroneBadge,LoadoutThumb,VirtualShield} from './live-hud.jsx';
import {Network} from './v8.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {Camera,SwitchCamera,Maximize,LogOut,Shield,Settings2} from 'lucide-react';
import {openFacingCamera,monitorCamera} from './performance.js';
import {waitForCameraFrame} from './preflight.js';
import {enterLandscape,leaveFullscreen} from './landscape.jsx';
import {teamCameraAllowed} from './team-camera-state.js';

// Local-only camera preview. No frame analysis, recognition, recording or network upload.
export function useTeamCamera({prefs,allowed}){
 const video=useRef(null),[enabled,setEnabled]=useState(false),[facing,setFacing]=useState('environment'),[ready,setReady]=useState(false),[status,setStatus]=useState('เปิดกล้องเพื่อเตรียมตัว'),[stats,setStats]=useState(null),[attempt,retry]=useState(0);
 const stopCamera=()=>{setReady(false);setEnabled(false);setStats(null);};
 function open(){setReady(false);setStatus('กำลังขอสิทธิ์กล้อง…');setEnabled(true);retry(n=>n+1);}
 function flip(){setReady(false);setStats(null);setFacing(f=>f==='environment'?'user':'environment');}
 useEffect(()=>{if(!allowed){stopCamera();return;}const hide=()=>{if(document.hidden){stopCamera();setStatus('กล้องหยุดเมื่อสลับแอป · เปิดใหม่ได้');}};const rotate=()=>{if(window.innerHeight>window.innerWidth){stopCamera();setStatus('หมุนเป็นแนวนอนแล้วเปิดกล้องใหม่');}};document.addEventListener('visibilitychange',hide);window.addEventListener('resize',rotate);return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('resize',rotate);};},[allowed]);
 useEffect(()=>{if(!allowed||!enabled)return;let live=true,stream,monitor,track;const abort=new AbortController(),v=video.current;setReady(false);setStats(null);setStatus('กำลังเปิดกล้อง…');function ended(){if(live){stopCamera();setStatus('กล้องหยุดทำงาน · ลองเปิดใหม่');}}
 (async()=>{try{const result=await openFacingCamera(navigator.mediaDevices,prefs?.quality||'balanced',prefs?.fps||30,facing);stream=result.stream;if(!live){stream.getTracks().forEach(t=>t.stop());return;}track=stream.getVideoTracks()[0];track.addEventListener('ended',ended);if(!v)throw Error('ไม่พบหน้าจอกล้อง');v.srcObject=stream;await v.play();await waitForCameraFrame(v,{signal:abort.signal});if(!live)return;setReady(true);setStatus(facing==='user'?'กล้องหน้าพร้อม':'กล้องหลังพร้อม');monitor=monitorCamera(v,track,s=>{if(live)setStats(s)},result.fallback);}catch(e){stream?.getTracks().forEach(t=>t.stop());if(live){stopCamera();setStatus(e.name==='NotAllowedError'?'ไม่ได้รับสิทธิ์กล้อง · ตรวจสอบสิทธิ์เว็บไซต์':e.message||'เปิดกล้องไม่สำเร็จ');}}})();
 return()=>{live=false;abort.abort();monitor?.();track?.removeEventListener('ended',ended);stream?.getTracks().forEach(t=>t.stop());if(v&&v.srcObject===stream)v.srcObject=null;};},[allowed,enabled,facing,prefs?.quality,prefs?.fps,attempt]);
 return {video,enabled,facing,ready,status,stats,open,flip,stop:stopCamera};
}
const timer=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
export function TeamCameraStage({cam,r,me,now,connected,working,settingsOpen,run,metrics,onSettings,prefs}){
 const [marked,setMarked]=useState(null);const lobby=r.status==='lobby',active=r.status==='active',full=!lobby,latest=r.rounds.at(-1),dead=r.rule==='shield'&&r.shields?.[me.team]===0&&!active;
 useEffect(()=>{if(!full)return;document.body.classList.add('team-camera-full');return()=>{document.body.classList.remove('team-camera-full');leaveFullscreen();};},[full]);
 const ownShield=r.shields?.[me.team],previousShield=useRef(ownShield),[pulse,setPulse]=useState(false);useEffect(()=>{const prior=previousShield.current;previousShield.current=ownShield;if(typeof prior!=='number'||typeof ownShield!=='number'||ownShield>=prior){setPulse(false);return;}setPulse(true);const t=setTimeout(()=>setPulse(false),260);return()=>clearTimeout(t);},[ownShield]);
 const canCollect=teamCameraAllowed({cameraReady:cam.ready,connected,working,settingsOpen,active,hidden:typeof document!=='undefined'&&document.hidden});
 return <section className={'team-camera-stage '+(lobby?'team-camera-preview':'team-camera-match fs-live-team')} aria-label="ภาพกล้องจริงในเครื่อง">
 {pulse&&full&&<div className="team-shield-pulse" aria-hidden="true"/>}<video ref={cam.video} className="team-live-video" muted autoPlay playsInline aria-label="ภาพสดจากกล้อง" style={{visibility:cam.ready?'visible':'hidden'}}/>
 {full&&<LiveFrame/>}{full&&<header className="team-camera-score"><div className="alpha"><b>ALPHA · {r.wins[0]}</b><span>{r.rule==='shield'?`VIRTUAL HP ${r.shields[0]}/100`:`${r.scores[0]} PTS`}</span>{r.rule==='shield'&&<progress value={r.shields[0]} max={100}/>}</div><div><b>{active?timer(r.endAt-now):r.status==='countdown'?timer(r.startAt-now):timer(r.nextAt-now)}</b><span>FACESHOOTER · R{r.round}/{r.best} · {r.size}v{r.size}</span></div><div className="bravo"><b>{r.wins[1]} · BRAVO</b><span>{r.rule==='shield'?`VIRTUAL HP ${r.shields[1]}/100`:`${r.scores[1]} PTS`}</span>{r.rule==='shield'&&<progress value={r.shields[1]} max={100}/>}</div></header>}
 {full&&cam.ready&&active&&r.target&&<button key={r.target.id} className={"team-camera-token"+(marked===r.target.id?" is-marked":"")} aria-pressed={marked===r.target.id} style={iconSafeTargetPosition(r.target)} disabled={!canCollect} onClick={()=>setMarked(r.target.id)} aria-label="โดรนเสมือน +10"><DroneBadge points={10}/></button>}
 {full&&cam.ready&&active&&r.target&&<div className="fs-target-help">{marked===r.target.id?"กดไอคอนโดรนเพื่อยืนยัน":"แตะโดรนเสมือนเพื่อเลือก"}</div>}{full&&r.status!=='active'&&<div className={'team-camera-transition '+(dead?'depleted':'')} role="status"><strong>{dead?'YOU DEAD':r.status==='break'?'ROUND COMPLETE':'GET READY'}</strong><span>{r.status==='break'?`รอบก่อน: ${latest?.winner===null?'เสมอ':latest?.winner===0?'ALPHA':'BRAVO'}`:'รอเริ่มรอบ'}</span><b>{Math.max(0,Math.ceil(((r.status==='break'?r.nextAt:r.startAt)-now)/1000))}</b>{dead&&<small>เกราะเสมือนของทีมหมด · รอรอบต่อไป</small>}</div>}
 {!cam.ready&&<div className="team-camera-status" role="status"><span>{cam.status}</span><button className="primary" onClick={cam.open}>{cam.enabled?'ลองเปิดใหม่':'อนุญาต / เปิดกล้อง'}</button></div>}
 {!full?<div className="team-camera-controls"><span>{cam.ready?'LIVE CAMERA':'CAMERA OFF'}</span><button className="secondary" onClick={cam.enabled?cam.stop:cam.open}><Camera size={16}/>{cam.enabled?'ปิด':'เปิด'}กล้อง</button><button className="secondary" disabled={!cam.enabled} onClick={cam.flip}><SwitchCamera size={16}/> สลับหน้า/หลัง</button></div>:<><div className="fs-hud-network"><Network connected={connected} metrics={metrics}/></div><VirtualControls prefs={prefs} controls={{action:{label:'ยืนยันโดรนเสมือนที่เลือก',disabled:!canCollect||!r.target||marked!==r.target.id,onClick:()=>{if(canCollect&&r.target&&marked===r.target.id){setMarked(null);run('collect',{target:r.target.id});}}},camera:{off:!cam.enabled,label:cam.enabled?'ปิดกล้อง':'เปิดกล้อง',onClick:cam.enabled?cam.stop:cam.open},switchCamera:{disabled:!cam.enabled,onClick:cam.flip},settings:{onClick:onSettings,disabled:!onSettings},fullscreen:{onClick:enterLandscape},leave:{disabled:working,onClick:()=>{if(confirm('ออกจากการแข่งขัน?'))run('leave');}}}}/></>}
 {full&&<div className="team-camera-own"><div className="fs-team-kit"><LoadoutThumb item={me.weapon}/></div>{r.rule==='shield'?<VirtualShield value={ownShield??100}/>:<b>{me.score} PTS</b>}<small>{me.name} · {me.team===0?'ALPHA':'BRAVO'} · โดรนเสมือน</small></div>}
 </section>;
}
