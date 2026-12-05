import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Settings2,LogOut,RefreshCw,Camera,Crosshair,ShieldAlert,Radar} from 'lucide-react';
import {api} from './api.js';
import {sound,unlockAudio} from './audio.js';
import {useTeamCamera} from './team-camera.jsx';
import {LoadoutThumb} from './live-hud.jsx';
import {createPersonDetector} from './ar-detector.js';
import {aimAt,NO_AIM} from './ar-geometry.js';
import {enterLandscape,leaveFullscreen} from './landscape.jsx';
import './ar-duel.css';
const clock=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
const REASON={'opponent-camera-off':'กล้องของคู่ต่อสู้ยังไม่พร้อม','range':'ไกลเกินระยะ','gps':'GPS ยังไม่พร้อม','bad-target':'เป้าหมายไม่ถูกต้อง'};
function Bar({value,max=100,enemy}){return <div className={'ar-bar'+(enemy?' enemy':'')}><i style={{width:`${Math.max(0,Math.min(100,value/max*100))}%`}}/></div>;}

export function ArDuel({r,me,now,connected,metrics,settingsOpen,onSettings,onLeave,prefs}){
 const [ack,setAck]=useState(false);
 const cam=useTeamCamera({prefs,allowed:ack});
 const wrap=useRef(null),seq=useRef(0),hold=useRef(null),aimRef=useRef(NO_AIM);
 const [aim,setAim]=useState(NO_AIM),[det,setDet]=useState('idle'),[sel,setSel]=useState(null),[mark,setMark]=useState(null),[note,setNote]=useState(''),[flash,setFlash]=useState(false);
 const mine=me.ar||{hp:100,ammo:0,mag:30,reloadUntil:0},alive=mine.hp>0,active=r.status==='active',fighting=['countdown','active'].includes(r.status);
 const enemies=r.players.filter(p=>p.team!==me.team),live=enemies.filter(p=>p.ar?.hp>0);
 const nearOf=id=>r.near?.find(n=>n.id===id)?.m;
 const target=live.find(p=>p.id===sel)||[...live].sort((a,b)=>(nearOf(a.id)??1e9)-(nearOf(b.id)??1e9))[0]||enemies[0];
 const canFire=ack&&cam.ready&&active&&alive&&!settingsOpen&&!document.hidden;
 const ctx=useRef({});ctx.current={r,target,canFire,weapon:me.weapon,reloading:!!mine.reloadUntil};
 const runDetect=useRef(false);runDetect.current=cam.ready&&fighting&&alive&&!settingsOpen;

 // Fullscreen landscape + hide app chrome while in a match.
 useEffect(()=>{document.body.classList.add('team-camera-full');return()=>{document.body.classList.remove('team-camera-full');leaveFullscreen();};},[]);
 useEffect(()=>{if(ack)cam.open();},[ack]);

 // On-device person detection (no frames are uploaded).
 useEffect(()=>{
  if(!cam.ready)return;let live=true,detector,timer,lockedAt=0;setDet('loading');
  const loop=()=>{if(!live)return;const v=cam.video.current,el=wrap.current;
   if(detector&&v&&el&&!document.hidden&&runDetect.current){try{
    let a=aimAt(detector.detect(v),v.videoWidth,v.videoHeight,el.clientWidth,el.clientHeight);const t=performance.now();
    if(a.locked)lockedAt=t;else if(aimRef.current.locked&&t-lockedAt<220)a={...aimRef.current,boxes:a.boxes};
    aimRef.current=a;setAim(a);}catch{}}
   timer=setTimeout(loop,100);};
  createPersonDetector().then(d=>{if(!live){d.close();return;}detector=d;setDet('ready');}).catch(()=>{if(live)setDet('error');});
  loop();
  return()=>{live=false;clearTimeout(timer);detector?.close();aimRef.current=NO_AIM;setAim(NO_AIM);};
 },[cam.ready]);

 // Tell the server our camera is live (so opponents' shots at us count). Only a tiny JSON heartbeat, no video.
 useEffect(()=>{
  if(!cam.ready||!fighting)return;
  const beat=()=>{if(!document.hidden)api('team-command',{op:'ar-ping',round:r.round,matchKey:r.matchKey,cam:true}).catch(()=>{});};
  beat();const t=setInterval(beat,1500);return()=>clearInterval(t);
 },[cam.ready,fighting,r.round,r.matchKey]);

 // Damage feedback when the server says we were hit.
 const dmg=mine.damage??0,prevDmg=useRef(dmg);
 useEffect(()=>{if(dmg>prevDmg.current){setFlash(true);try{navigator.vibrate?.([120,40,80]);}catch{}sound('hit');const t=setTimeout(()=>setFlash(false),520);prevDmg.current=dmg;return()=>clearTimeout(t);}prevDmg.current=dmg;},[dmg]);
 useEffect(()=>{if(!note)return;const t=setTimeout(()=>setNote(''),1400);return()=>clearTimeout(t);},[note]);
 useEffect(()=>{if(!mark)return;const t=setTimeout(()=>setMark(null),650);return()=>clearTimeout(t);},[mark]);

 const send=useCallback((reload=false)=>{
  const c=ctx.current;if(!c.canFire)return;if(!reload&&c.reloading)return;
  const a=aimRef.current,body={op:'ar-fire',round:c.r.round,matchKey:c.r.matchKey,seq:++seq.current};
  if(reload)body.reload=true;else{sound(c.weapon==='m4'?'m4':'ak');if(a.locked&&c.target)Object.assign(body,{target:c.target.id,zone:a.zone,conf:a.conf});}
  api('team-command',body).then(res=>{const x=res?.ar;if(!x||reload)return;
   if(x.hit){sound('hit');setMark({k:seq.current,dmg:x.damage,head:x.zone==='head',kill:x.killed});}
   else if(REASON[x.reason])setNote(REASON[x.reason]);
  }).catch(e=>setNote(e.message||'ส่งคำสั่งไม่สำเร็จ'));
  if(reload)sound('reload');
 },[]);
 const down=e=>{e.preventDefault();unlockAudio();send();clearInterval(hold.current);hold.current=setInterval(()=>send(),360);};
 const up=()=>{clearInterval(hold.current);hold.current=null;};
 useEffect(()=>()=>clearInterval(hold.current),[]);
 useEffect(()=>{if(!canFire)up();},[canFire]);

 const near=nearOf(target?.id),latest=r.rounds.at(-1);
 const banner=!target?'':!target.ar?.live?`กล้องของ ${target.name} ยังไม่พร้อม`:near==null?`กำลังหาตำแหน่ง ${target.name}…`:`Opponent Nearby (≈ ${near} m)`;
 const timer=active?r.endAt-now:r.status==='countdown'?r.startAt-now:r.nextAt-now;
 const detText=det==='ready'?'TARGET AI · ON-DEVICE':det==='loading'?'กำลังโหลดตัวตรวจจับคน…':det==='error'?'โหลดตัวตรวจจับไม่สำเร็จ · ต้องมีอินเทอร์เน็ต':'';

 if(!ack)return <div className="ar-screen ar-safety" ref={wrap} role="dialog" aria-modal="true" aria-label="ความปลอดภัยก่อนเล่น"><div className="ar-safety-card"><ShieldAlert size={34}/><h2>AR DUEL · อ่านก่อนเล่น</h2><ul><li>เล่นเฉพาะกับ<b>ผู้เล่นที่อยู่ในห้องและยินยอม</b>เท่านั้น ห้ามเล็งหรือถ่ายคนที่ไม่ได้เล่น</li><li>ปืนและการยิงเป็นกราฟิกบนหน้าจอเท่านั้น · ภาพกล้องประมวลผลในเครื่อง <b>ไม่ถูกอัปโหลด</b></li><li>มองทางจริงเสมอ ห้ามเล่นขณะเดินข้ามถนน ขับรถ หรือในที่คับคั่ง/ที่ห้ามถ่ายภาพ</li><li>ในที่สาธารณะ ให้แจ้งคนรอบข้างหรือเจ้าของสถานที่ว่ากำลังเล่นเกมผ่านกล้อง</li></ul><button className="primary" onClick={()=>{unlockAudio();enterLandscape();setAck(true);}}><Camera size={18}/> เข้าใจแล้ว · เปิดกล้อง</button><button className="secondary" onClick={onLeave}>ออกจากห้อง</button></div></div>;

 return <div className={'ar-screen'+(flash?' is-hit':'')} ref={wrap}>
  <video ref={cam.video} className="ar-video" muted autoPlay playsInline aria-label="ภาพสดจากกล้อง" style={{visibility:cam.ready?'visible':'hidden'}}/>
  <div className="ar-vignette" aria-hidden="true"/><div className={'ar-damage'+(flash?' on':'')} aria-hidden="true"/>
  {aim.boxes.map((b,i)=>{const locked=aim.locked&&aim.box===b;return <div key={i} className={'ar-box'+(locked?' locked':'')} style={{left:b.x,top:b.y,width:b.w,height:b.h}}>{locked&&<span>{target?.name||'TARGET'} · {aim.zone==='head'?'HEAD':'BODY'}</span>}</div>;})}
  <div className={'ar-cross'+(aim.locked?' locked':'')} aria-hidden="true"><i/><b/></div>
  {mark&&<div key={mark.k} className={'ar-hitmark'+(mark.head?' head':'')} aria-live="polite">{mark.kill?'ELIMINATED':mark.head?'HEADSHOT':'HIT'} −{mark.dmg}</div>}
  {note&&<div className="ar-note" role="status">{note}</div>}

  <header className="ar-top">
   <div className="ar-side you"><b>{me.name}</b><span>HP {mine.hp}/100</span><Bar value={mine.hp}/></div>
   <div className="ar-mid"><small>ROUND {r.round} / {r.best} · {r.wins[me.team]}–{r.wins[1-me.team]}</small><strong>{clock(timer)}</strong></div>
   <div className="ar-side foe"><b>{target?.name||'—'}</b><span>HP {target?.ar?.hp??'—'}/100</span><Bar value={target?.ar?.hp??0} enemy/>
    {live.length>1&&<div className="ar-chips">{live.map(p=><button key={p.id} className={p.id===target?.id?'on':''} onClick={()=>setSel(p.id)}>{p.name} · {p.ar.hp}</button>)}</div>}</div>
  </header>
  {banner&&<div className={'ar-banner'+(target?.ar?.live&&near!=null?'':' warn')}><Radar size={16}/> {banner}</div>}

  <footer className="ar-bottom">
   <div className="ar-weapon"><LoadoutThumb item={me.weapon}/></div>
   <div className="ar-ammo"><b>{mine.reloadUntil?'···':mine.ammo}</b><span>/{mine.mag||30}</span>{mine.reloadUntil?<small>RELOADING</small>:null}</div>
   <div className="ar-hp"><span>HP {mine.hp}/100</span><Bar value={mine.hp}/></div>
   <div className="ar-tools"><button aria-label="ตั้งค่า" onClick={onSettings} disabled={!onSettings}><Settings2 size={18}/></button><button aria-label="ออกจากแมตช์" onClick={()=>{if(confirm('ออกจากการแข่งขัน? รอบนี้จะถูกยกเลิก'))onLeave();}}><LogOut size={18}/></button></div>
  </footer>
  <button className="ar-reload" aria-label="รีโหลด" disabled={!canFire||mine.ammo===mine.mag||!!mine.reloadUntil} onClick={()=>{unlockAudio();send(true);}}><RefreshCw size={22}/></button>
  <button className="ar-fire" aria-label="ยิง" disabled={!canFire} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={e=>e.preventDefault()}><Crosshair size={34}/><span>FIRE</span></button>
  <div className="ar-status"><span className={connected?'ok':'bad'}>{connected?'● LIVE':'RECONNECTING'}{metrics?.ping!=null?` · ${Math.round(metrics.ping)} ms`:''}</span>{detText&&<span className={det==='error'?'bad':''}>{detText}</span>}</div>

  {!cam.ready&&<div className="ar-overlay" role="status"><span>{cam.status}</span><button className="primary" onClick={cam.open}><Camera size={17}/>{cam.enabled?'ลองเปิดใหม่':'เปิดกล้อง'}</button></div>}
  {cam.ready&&r.status==='countdown'&&<div className="ar-overlay"><strong>GET READY</strong><b>{Math.max(0,Math.ceil((r.startAt-now)/1000))}</b><span>หาที่ยืนให้เห็นคู่ต่อสู้ · เล็งให้วงกลางอยู่บนตัวผู้เล่น</span></div>}
  {r.status==='break'&&<div className="ar-overlay"><strong>ROUND COMPLETE</strong><span>รอบก่อน: {latest?.winner===null?'เสมอ':latest?.winner===me.team?'คุณชนะ':'คุณแพ้'}</span><b>{Math.max(0,Math.ceil((r.nextAt-now)/1000))}</b></div>}
  {active&&!alive&&<div className="ar-overlay dead"><strong>YOU'RE OUT</strong><span>HP หมด · รอรอบถัดไป</span></div>}
 </div>;
}
