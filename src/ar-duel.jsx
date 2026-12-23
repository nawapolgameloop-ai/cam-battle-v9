import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Settings2,LogOut,RefreshCw,Camera,ShieldAlert,User,Shield,ScanLine,Crosshair as FireIcon,Heart,RotateCw,Maximize} from 'lucide-react';
import {api} from './api.js';
import {sound,unlockAudio} from './audio.js';
import {Crosshair} from './fix-v10.jsx';
import {signature,resolveTarget,SAMPLES} from './ar-identity.js';
import {setInGame} from './music.js';
import {useTeamCamera} from './team-camera.jsx';
import {getPersonDetector,resetPersonDetector} from './ar-detector.js';
import {aimAt,NO_AIM} from './ar-geometry.js';
import {createTracker} from './ar-track.js';
import {enterLandscape,leaveFullscreen} from './landscape.jsx';
import {useOrientation} from './settings';
import {MusicButton} from './music.jsx';
import {pingBars} from './ar-hud-logic.js';
import {FpsViewmodel} from './fps-viewmodel.jsx';import {HELD_GUN} from './features.js';
import {CATALOG} from '../server/catalog.mjs';
import './ar-duel.css';
import './ar-team.css';
// Lock only when the crosshair is really on the body: almost no aim assist, fresh boxes, confident detections.
const AIM={assist:.025,maxAge:220},MIN_LOCK=.35,profiles=new Map();let profileMatch='';
const clock=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
const REASON={'no-lock':'เล็งยังไม่โดนตัวคู่ต่อสู้','opponent-camera-off':'กล้องของคู่ต่อสู้ยังไม่พร้อม','range':'ไกลเกินระยะ','gps':'GPS ยังไม่พร้อม','bad-target':'เป้าหมายไม่ถูกต้อง','no-ammo':'กระสุนสำรองหมด','none':'ไอเท็มหมดแล้ว','full':'HP เต็มอยู่แล้ว','busy':'รอสักครู่ก่อนใช้อีกครั้ง'};
const MAX_ARMOR=50;
// Inline icons (no extra icon-pack dependency).
const Medkit=()=><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 10.5v6M9 13.5h6"/></svg>;
const Grenade=()=><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="3" width="6" height="4" rx="1"/><path d="M13 5h4l2 2M8 7c-3 1-4 4-4 7a7 7 0 0 0 14 0c0-3-2-6-5-7"/><path d="M8 12h8"/></svg>;
const Bullet=({size=28})=><svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d="M14.5 3.5c3 .8 5.2 3 6 6l-8.6 8.6-5.4-5.4zM9.2 14.7l1.6 1.6-3.7 3.7a1.5 1.5 0 0 1-2.1 0 1.5 1.5 0 0 1 0-2.1z" opacity=".9"/></svg>;
const gunSrc=w=>w==='ak'?'/armory/ak.webp':'/armory/m16.webp';
function Bar({value,max=100,enemy,armor}){return <div className={'ar-bar'+(enemy?' enemy':'')+(armor?' armor':'')}><i style={{width:`${Math.max(0,Math.min(100,value/max*100))}%`}}/></div>;}

function useFps(on){const [fps,setF]=useState(0);useEffect(()=>{if(!on)return;let n=0,t0=performance.now(),id;const tick=t=>{n++;if(t-t0>=1000){setF(Math.round(n*1000/(t-t0)));n=0;t0=t;}id=requestAnimationFrame(tick);};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);},[on]);return fps;}
const ACK_KEY='fs-ar-ack';
const seenAck=()=>{try{return localStorage.getItem(ACK_KEY)==='1';}catch{return false;}};
const rememberAck=()=>{try{localStorage.setItem(ACK_KEY,'1');}catch{}};
export function ArDuel({r,me,now,connected,metrics,settingsOpen,onSettings,onLeave,prefs,loadouts}){
 const [ack,setAck]=useState(seenAck);
 const portrait=useOrientation()==='portrait',fps=useFps(ack&&!portrait);
 const camPrefs=useMemo(()=>({...prefs,fps:30,quality:prefs.quality==='minimum'?'minimum':'battery'}),[prefs]);
 const cam=useTeamCamera({prefs:camPrefs,allowed:ack});
 const wrap=useRef(null),seq=useRef(Date.now()),hold=useRef(null),aimRef=useRef(NO_AIM),scanNow=useRef(null),lastLock=useRef(null),aimPrev=useRef(false),[detTry,setDetTry]=useState(0);
 const [aim,setAim]=useState(NO_AIM),[det,setDet]=useState('idle'),[sel,setSel]=useState(null),[mark,setMark]=useState(null),[note,setNote]=useState(''),[flash,setFlash]=useState(false),[kick,setKick]=useState(0),[gun3d,setGun3d]=useState(false),[,setScanned]=useState(0),[scanning,setScanning]=useState(false);
 if(profileMatch!==r.matchKey){profileMatch=r.matchKey;profiles.clear();}
 const mine=me.ar||{hp:100,ammo:0,mag:30,reloadUntil:0},alive=mine.hp>0,active=r.status==='active',fighting=['countdown','active'].includes(r.status);
 const enemies=r.players.filter(p=>p.team!==me.team),live=enemies.filter(p=>p.ar?.hp>0);
 const nearOf=id=>r.near?.find(n=>n.id===id)?.m;
 const target=live.find(p=>p.id===sel)||[...live].sort((a,b)=>(nearOf(a.id)??1e9)-(nearOf(b.id)??1e9))[0]||enemies[0];
 const canFire=ack&&!portrait&&cam.ready&&active&&alive&&!settingsOpen&&!document.hidden;
 const ctx=useRef({});ctx.current={r,target,me,det,canFire,weapon:me.weapon,reloading:!!mine.reloadUntil,ammo:mine.ammo};
 const runDetect=useRef(false);runDetect.current=cam.ready&&fighting&&alive&&!settingsOpen&&!portrait;

 // Fullscreen landscape + hide app chrome while in a match.
 useEffect(()=>{setInGame(true);return()=>setInGame(false);},[]);
 useEffect(()=>{document.body.classList.add('team-camera-full');return()=>{document.body.classList.remove('team-camera-full');leaveFullscreen();};},[]);
 useEffect(()=>{if(ack)cam.open();},[ack]);

 // On-device person detection (no frames are uploaded).
 useEffect(()=>{
  if(!cam.ready)return;let live=true,detector,timer,lastAt=0,lastSig='',lastSet=0,errs=0;setDet('loading');
  const tracker=createTracker();
  // One detection pass on the newest frame -> smooth/track -> work out what the crosshair is on.
  const scan=async()=>{const v=cam.video.current,el=wrap.current;if(!detector||!v||!el||document.hidden)return;
   try{const found=await detector.detect(v);if(!live||!runDetect.current)return;
    const t=performance.now(),boxes=tracker.update(found,t);lastAt=t;errs=0;
    const a={...aimAt(boxes.filter(b=>b.score>=MIN_LOCK),v.videoWidth,v.videoHeight,el.clientWidth,el.clientHeight,AIM)};a.who=a.locked?whoIs(a.box)?.id??null:null;a.at=t;aimRef.current=a;if(a.locked)lastLock.current={a,at:t};
    const sig=a.boxes.map(b=>`${Math.round(b.x/8)},${Math.round(b.y/8)},${Math.round(b.w/8)},${Math.round(b.h/8)}`).join('|')+(a.locked?`L${a.zone}${a.who}`:'');
    if(sig!==lastSig&&(t-lastSet>90||!!a.locked!==aimPrev.current)){lastSig=sig;lastSet=t;aimPrev.current=!!a.locked;setAim(a);}
   }catch{if(++errs>=8&&live){errs=0;const broken=detector;detector=null;setDet('loading');resetPersonDetector({worker:broken?.delegate!=='worker'});if(detTry<3)setDetTry(n=>n+1);else setDet('error');}}};
  // Never returns a result older than 450 ms, so a stalled detector cannot score a hit.
  scanNow.current=()=>runDetect.current&&performance.now()-lastAt<450?aimRef.current:NO_AIM;
  // At most ~12 passes a second, and always a pause between passes to keep the phone cool.
  const loop=async()=>{if(!live)return;const t0=performance.now();
   if(runDetect.current)await scan();else if(lastSig){lastSig='';tracker.reset();aimRef.current=NO_AIM;lastLock.current=null;aimPrev.current=false;setAim(NO_AIM);}
   if(live)timer=setTimeout(loop,Math.max(35,85-(performance.now()-t0),detector?.delegate==='worker'?0:(performance.now()-t0)*1.5));};
  getPersonDetector().then(d=>{if(!live)return;detector=d;setDet('ready');}).catch(()=>{if(!live)return;if(detTry<2)setDetTry(n=>n+1);else setDet('error');});
  loop();
  return()=>{live=false;clearTimeout(timer);scanNow.current=null;aimRef.current=NO_AIM;lastLock.current=null;setAim(NO_AIM);};
 },[cam.ready,detTry]);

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


 function whoIs(box){const c=ctx.current,el=wrap.current;if(!el)return null;
  const foes=c.r.players.filter(p=>p.team!==c.me.team&&p.ar?.hp>0);
  return resolveTarget(signature(cam.video.current,box,el.clientWidth,el.clientHeight),foes,profiles);}
 // Take several samples of the person under the crosshair and remember them as the selected opponent.
 async function scanTarget(){const id=target?.id;if(!id||scanning)return;setScanning(true);const got=[];
  const end=performance.now()+1500;let seenAt=0;
  while(got.length<SAMPLES&&performance.now()<end){const a=scanNow.current?.(),el=wrap.current;
   if(a?.locked&&el&&a.at!==seenAt){seenAt=a.at;const s=signature(cam.video.current,a.box,el.clientWidth,el.clientHeight);if(s)got.push(s);}
   await new Promise(res=>setTimeout(res,30));}
  if(got.length>=SAMPLES){profiles.set(id,got);setScanned(n=>n+1);setNote('สแกนสำเร็จ พร้อมยิง');}else setNote('สแกนไม่สำเร็จ เล็งให้เห็นลำตัวแล้วลองใหม่');
  setScanning(false);}

 const send=useCallback((reload=false)=>{
  const c=ctx.current;if(!c.canFire)return;if(!reload&&c.reloading)return;
  const fresh=reload?aimRef.current:(scanNow.current?.()||aimRef.current),grace=lastLock.current,a=!reload&&!fresh.locked&&grace&&performance.now()-grace.at<250?grace.a:fresh,body={op:'ar-fire',round:c.r.round,matchKey:c.r.matchKey,seq:++seq.current};
  const seen=!reload&&a.locked?whoIs(a.box):null;
  if(reload)body.reload=true;else{if(c.ammo>0)setKick(k=>k+1);sound(c.weapon==='m4'?'m4':'ak');if(a.locked&&seen)Object.assign(body,{target:seen.id,zone:a.zone,conf:a.conf});else setNote(c.det!=='ready'?'ตัวตรวจจับคนยังไม่พร้อม ยิงยังไม่เข้า':!a.locked?'ยิงพลาด':profiles.size?'ไม่ใช่คู่ต่อสู้ ไม่นับ':'สแกนคู่ต่อสู้ก่อนยิง');}
  api('team-command',body).then(res=>{const x=res?.ar;if(!x||reload)return;
   if(x.hit){sound('hit');setMark({k:seq.current,dmg:x.damage,head:x.zone==='head',kill:x.killed});}
   else if(REASON[x.reason])setNote(REASON[x.reason]);
  }).catch(e=>setNote(e.message||'ส่งคำสั่งไม่สำเร็จ'));
  if(reload)sound('reload');
 },[]);
 const useItem=useCallback((item,extra={})=>{
  const c=ctx.current;if(!c.canFire)return;unlockAudio();
  const a=(item==='grenade'&&scanNow.current?.())||aimRef.current,body={op:'ar-use',round:c.r.round,matchKey:c.r.matchKey,seq:++seq.current,item,...extra};
  if(item==='grenade'){const seen=a.locked?whoIs(a.box):null;if(!(a.locked&&seen)){setNote('เล็งวงกลางให้ตรงตัวคู่ต่อสู้ก่อนขว้างระเบิด');return;}Object.assign(body,{target:seen.id,conf:a.conf});}
  api('team-command',body).then(res=>{const x=res?.ar;if(!x)return;
   if(x.item==='grenade'){sound('m4');if(x.hit){sound('hit');setMark({k:seq.current,dmg:x.damage,grenade:true,kill:x.killed});}else if(REASON[x.reason])setNote(REASON[x.reason]);}
   else if(x.used){sound('reload');}
   else if(REASON[x.reason])setNote(REASON[x.reason]);
  }).catch(e=>setNote(e.message||'ส่งคำสั่งไม่สำเร็จ'));
 },[]);
 const down=e=>{e.preventDefault();unlockAudio();send();clearInterval(hold.current);hold.current=setInterval(()=>send(),360);};
 const up=()=>{clearInterval(hold.current);hold.current=null;};
 useEffect(()=>()=>clearInterval(hold.current),[]);
 useEffect(()=>{if(!canFire)up();},[canFire]);

 const near=nearOf(target?.id),latest=r.rounds.at(-1);
 const timer=active?r.endAt-now:r.status==='countdown'?r.startAt-now:r.nextAt-now;
 const detText=det==='loading'?'กำลังโหลดตัวตรวจจับคน… ยังยิงไม่เข้า':det==='error'?'โหลดตัวตรวจจับไม่สำเร็จ · ต้องมีอินเทอร์เน็ต':'';
 // Team 0 is blue and team 1 is red on every phone. In free-for-all you are blue and rivals are red.
 const myTone=r.ffa||me.team===0?'blue':'red',foeTone=myTone==='blue'?'red':'blue';

 const rotateGate=portrait&&<div className="ar-rotate" role="alertdialog" aria-modal="true" aria-label="หมุนเป็นแนวนอน"><RotateCw size={58}/><h2>หมุนมือถือเป็นแนวนอน</h2><p>CamStrike เล่นได้เฉพาะแนวนอนเท่านั้น</p><button className="primary" onClick={enterLandscape}><Maximize size={18}/> เปิดเต็มจอ / ล็อกแนวนอน</button><small>ถ้าหมุนไม่ได้ ให้ปลดล็อกการหมุนหน้าจอของเครื่องก่อน</small></div>;
 if(!ack)return <div className="ar-screen ar-safety" ref={wrap} role="dialog" aria-modal="true" aria-label="ความปลอดภัยก่อนเล่น"><div className="ar-safety-card"><ShieldAlert size={34}/><h2>AR DUEL · อ่านก่อนเล่น</h2><ul><li>เล่นเฉพาะกับ<b>ผู้เล่นที่อยู่ในห้องและยินยอม</b>เท่านั้น ห้ามเล็งหรือถ่ายคนที่ไม่ได้เล่น</li><li>ปืนและการยิงเป็นกราฟิกบนหน้าจอเท่านั้น · ภาพกล้องประมวลผลในเครื่อง <b>ไม่ถูกอัปโหลด</b></li><li>มองทางจริงเสมอ ห้ามเล่นขณะเดินข้ามถนน ขับรถ หรือในที่คับคั่ง/ที่ห้ามถ่ายภาพ</li><li>ในที่สาธารณะ ให้แจ้งคนรอบข้างหรือเจ้าของสถานที่ว่ากำลังเล่นเกมผ่านกล้อง</li></ul><button className="primary" onClick={()=>{unlockAudio();enterLandscape();rememberAck();setAck(true);}}><Camera size={18}/> เข้าใจแล้ว · เปิดกล้อง</button><button className="secondary" onClick={onLeave}>ออกจากห้อง</button></div>{rotateGate}</div>;

 const hp=mine.hp,armor=mine.armor??0,reserve=mine.reserve??0,reloading=!!mine.reloadUntil,noAmmo=mine.ammo===0&&reserve===0;if(reloading&&hold.current){clearInterval(hold.current);hold.current=null;}
 const ms=metrics?.ping,bars=pingBars(ms),theirWins=Math.max(...r.wins.filter((_,i)=>i!==me.team)),hasScan=!!target&&profiles.has(target.id);
 const skinColor=CATALOG.find(c=>c.id===loadouts?.[me.weapon]?.skin&&c.id!=='classic')?.color;
 const hurt=Math.max(0,Math.min(1,1-(hp+armor*.4)/(100+MAX_ARMOR*.4)));
 return <div className={'ar-screen me-'+myTone+' foe-'+foeTone+(flash?' is-hit':'')+(hp<=30&&alive?' low':'')} ref={wrap} style={{'--hurt':hurt}}>
  <video ref={cam.video} className="ar-video" muted autoPlay playsInline aria-label="ภาพสดจากกล้อง" style={{visibility:cam.ready?'visible':'hidden'}}/>
  <div className={'ar-damage'+(flash?' on':'')} aria-hidden="true"/>
  {!aim.locked&&aim.boxes.map((b,i)=><div key={i} className="ar-seen" style={{transform:`translate(${b.x}px,${b.y}px)`,width:b.w,height:b.h}}/>)}
  {aim.locked&&aim.box&&(()=>{const b=aim.box,foe=enemies.find(p=>p.id===aim.who);return <div className={'ar-box locked'+(foe?' foe':' other')} style={{transform:`translate(${b.x}px,${b.y}px)`,width:b.w,height:b.h}}><i className="c tl"/><i className="c tr"/><i className="c bl"/><i className="c br"/><span className="ar-tag">{foe?`${foe.name} · ${aim.zone==='head'?'หัว':'ตัว'}`:profiles.size||live.length>1?'ไม่นับ':'ล็อกเป้า'}</span></div>;})()}
  <div className={'ar-cross'+(aim.locked?' locked':'')} aria-hidden="true"><i/><b/></div>
  {mark&&<div key={mark.k} className={'ar-hitmark'+(mark.head?' head':'')} aria-live="polite">{mark.kill?'ELIMINATED':mark.grenade?'GRENADE':mark.head?'HEADSHOT':'HIT'} −{mark.dmg}</div>}
  {note&&<div className="ar-note" role="status">{note}</div>}

  {HELD_GUN&&<FpsViewmodel weapon={me.weapon==='ak'?'ak':'m4'} shot={kick} reloadUntil={mine.reloadUntil} now={now} empty={mine.ammo===0} skin={skinColor} paused={!!settingsOpen} gapMs={340} onReady={setGun3d}/>}
  {HELD_GUN&&!gun3d&&<div className={'ar-gun '+(me.weapon==='ak'?'is-ak':'is-m4')+(reloading?' reloading':'')} aria-hidden="true"><div key={kick} className={'ar-gun-in'+(kick?' kick':'')}><img src={gunSrc(me.weapon)} alt="" draggable="false"/>{kick>0&&<i key={'f'+kick} className="ar-muzzle"/>}</div></div>}

  <div className="ar-row1">
   <span className={'ar-chip ping'+(connected?'':' bad')}><span className="ar-bars" data-n={bars} aria-hidden="true"><i/><i/><i/><i/></span>{connected?`${ms!=null?Math.round(ms):'--'} ms · ${fps||'--'} FPS`:'กำลังเชื่อมต่อใหม่'}</span>
   <div className="ar-chips-r"><MusicButton/><button className="ar-gear" aria-label="ตั้งค่า" onClick={onSettings} disabled={!onSettings}><Settings2 size={18}/></button><button className="ar-gear" aria-label="ออกจากแมตช์" onClick={()=>{if(confirm('ออกจากการแข่งขัน? รอบนี้จะถูกยกเลิก'))onLeave();}}><LogOut size={16}/></button></div>
  </div>
  <header className="ar-top">
   <div className="ar-side you"><span className="ar-avatar"><User size={20}/></span><div className="ar-who"><b>{me.name}</b><Bar value={hp}/><span>HP {hp}</span></div></div>
   <div className="ar-mid"><strong>{clock(timer)}</strong><small><em className="mine">{r.wins[me.team]}</em> รอบ {r.round}{r.best?`/${r.best}`:''} <em className="theirs">{theirWins}</em></small></div>
   <div className="ar-side foe"><div className="ar-who"><b>{target?.name||'—'}</b><Bar value={target?.ar?.hp??0} enemy/><span>HP {target?.ar?.hp??'—'}{near!=null?` · ≈ ${near} ม.`:''}{target&&!target.ar?.live?' · กล้องยังไม่พร้อม':''}</span>
    {live.length>1&&<div className="ar-chips">{live.map(p=><button key={p.id} className={p.id===target?.id?'on':''} onClick={()=>setSel(p.id)}>{p.name} · {p.ar.hp}{profiles.has(p.id)?' ✓':''}</button>)}</div>}</div><span className="ar-avatar foe"><User size={20}/></span></div>
  </header>
  {cam.ready&&fighting&&alive&&target&&<button className={'ar-scan'+(hasScan?' done':'')} onClick={scanTarget} disabled={scanning||det!=='ready'}><ScanLine size={16}/>{scanning?'กำลังสแกน… เล็งค้างไว้':hasScan?'สแกนใหม่':live.length>1?`เล็งที่ ${target.name} แล้วแตะเพื่อสแกน`:'สแกน (ไม่บังคับ) กันยิงโดนคนอื่น'}</button>}

  <footer className="ar-bottom">
   <div className="ar-slots" role="toolbar" aria-label="อุปกรณ์">
    <button className="ar-slot item" aria-label={`ชุดปฐมพยาบาล เหลือ ${mine.medkits??0}`} disabled={!canFire||!(mine.medkits>0)||hp>=100} onClick={()=>useItem('medkit')}><Medkit/><b>{mine.medkits??0}</b></button>
    <button className={'ar-slot wpn'+(me.weapon==='ak'?' on':'')} aria-label="AK" aria-pressed={me.weapon==='ak'} disabled={!canFire} onClick={()=>me.weapon!=='ak'&&useItem('weapon',{weapon:'ak'})}><img src="/armory/ak.webp" alt="" draggable="false"/><span>AK</span></button>
    <button className={'ar-slot wpn'+(me.weapon==='m4'?' on':'')} aria-label="M4" aria-pressed={me.weapon==='m4'} disabled={!canFire} onClick={()=>me.weapon!=='m4'&&useItem('weapon',{weapon:'m4'})}><img src="/armory/m16.webp" alt="" draggable="false"/><span>M4</span></button>
    <button className={'ar-slot item'+(aim.locked?' ready':'')} aria-label={`ระเบิด เหลือ ${mine.grenades??0}`} disabled={!canFire||!(mine.grenades>0)} onClick={()=>useItem('grenade')}><Grenade/><b>{mine.grenades??0}</b></button>
    <div className={'ar-ammo'+(noAmmo?' empty':'')}><Bullet size={22}/><b>{reloading?'···':mine.ammo}</b><span>/{reserve}</span>{reloading?<small>RELOADING</small>:noAmmo?<small>NO AMMO</small>:null}</div>
   </div>
   <div className="ar-vitals">
    <div className="ar-vit hp"><Heart size={15}/><span>HP</span><b>{hp}/100</b><Bar value={hp}/></div>
    <div className="ar-vit armor"><Shield size={14}/><span>ARMOR</span><b>{armor}/{MAX_ARMOR}</b><Bar value={armor} max={MAX_ARMOR} armor/></div>
   </div>
  </footer>
  <Crosshair/>
  <div className="ar-rail"><button className="ar-rbtn" aria-label="รีโหลด" disabled={!canFire||mine.ammo===mine.mag||reserve<=0||reloading} onClick={()=>{unlockAudio();send(true);}}><RefreshCw size={22}/></button></div>
  <button className="ar-fire" aria-label="ยิง" disabled={!canFire||reloading||noAmmo} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={e=>e.preventDefault()}><FireIcon size={40}/></button>
  <div className="ar-status">{detText&&<span className={det==='error'?'bad':''}>{detText}</span>}{det==='error'&&<button className="ar-retry" onClick={()=>{resetPersonDetector();setDet('loading');setDetTry(n=>n+1);}}>ลองใหม่</button>}</div>

  {!cam.ready&&<div className="ar-overlay" role="status"><span>{cam.status}</span><button className="primary" onClick={cam.open}><Camera size={17}/>{cam.enabled?'ลองเปิดใหม่':'เปิดกล้อง'}</button></div>}
  {cam.ready&&r.status==='countdown'&&<div className="ar-overlay"><strong>GET READY</strong><b>{Math.max(0,Math.ceil((r.startAt-now)/1000))}</b><span>เล็งให้กรอบขึ้นที่คู่ต่อสู้แล้วกดยิง</span></div>}
  {r.status==='break'&&<div className="ar-overlay"><strong>ROUND COMPLETE</strong><span>รอบก่อน: {latest?.winner===null?'เสมอ':latest?.winner===me.team?'คุณชนะ':'คุณแพ้'}</span><b>{Math.max(0,Math.ceil((r.nextAt-now)/1000))}</b></div>}
  {active&&!alive&&<div className="ar-overlay dead"><strong>YOU'RE OUT</strong><span>HP หมด · รอรอบถัดไป</span></div>}
  {rotateGate}
 </div>;
}
