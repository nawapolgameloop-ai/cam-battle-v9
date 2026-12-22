import {FireArt} from './fire-art.jsx';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Settings2,LogOut,RefreshCw,Camera,Radar,User,Shield,Bot} from 'lucide-react';
import {sound,unlockAudio} from './audio.js';
import {useTeamCamera} from './team-camera.jsx';
import {enterLandscape,leaveFullscreen} from './landscape.jsx';
import {PRACTICE,spawnDrone,stepDrone,spawnWorldDrone,stepWorldDrone,droneGeo,droneUnderCrosshair,applyPlayerDamage} from './ar-practice-logic.js';
import {rotationMatrix,forward,azimuthOf,wrapPi,projectWorld,screenAngle,needsSensorPermission,requestSensors} from './ar-orient.js';
import {FpsViewmodel} from './fps-viewmodel.jsx';import {HELD_GUN} from './features.js';
import {CATALOG} from '../server/catalog.mjs';
import './ar-duel.css';
import './ar-practice.css';

// PRACTICE MODE — same HUD and controls as AR DUEL, but the targets are virtual drones.
// Aim the centre crosshair at a drone, then press the FIRE button. (No tapping on the drone itself.)
// Everything runs on the device; the camera image is only shown, never analysed or uploaded.
const clock=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
const Bullet=({size=28})=><svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d="M14.5 3.5c3 .8 5.2 3 6 6l-8.6 8.6-5.4-5.4zM9.2 14.7l1.6 1.6-3.7 3.7a1.5 1.5 0 0 1-2.1 0 1.5 1.5 0 0 1 0-2.1z" opacity=".9"/></svg>;
const gunSrc=w=>w==='ak'?'/armory/ak.webp':'/armory/m16.webp';
const Bar=({value,max=100,enemy,armor})=><div className={'ar-bar'+(enemy?' enemy':'')+(armor?' armor':'')}><i style={{width:`${Math.max(0,Math.min(100,value/max*100))}%`}}/></div>;
const ACK_KEY='fs-practice-ack';
const seenAck=()=>{try{return localStorage.getItem(ACK_KEY)==='1';}catch{return false;}};
const rememberAck=()=>{try{localStorage.setItem(ACK_KEY,'1');}catch{}};

export function ArPractice({me,prefs,onSettings,settingsOpen,onClose}){
 const [ack,setAck]=useState(()=>seenAck()&&!needsSensorPermission());   // iOS needs a tap every session to allow motion sensors
 const sens=useRef({R:null,at:0});
 const cam=useTeamCamera({prefs,allowed:ack});
 const wrap=useRef(null),hold=useRef(null);
 const [weapon,setWeapon]=useState('m4'),[shootBack,setShootBack]=useState(true);
 const [ui,setUi]=useState(0);               // bump to re-render from the game loop
 const [flash,setFlash]=useState(false),[kick,setKick]=useState(0),[gun3d,setGun3d]=useState(false),[mark,setMark]=useState(null),[note,setNote]=useState('');
 // Mutable game state lives in a ref so the loop and the FIRE handler always see the latest values.
 const g=useRef(null);
 const fresh=()=>({phase:'ready',startAt:0,endAt:0,hp:PRACTICE.hp,armor:PRACTICE.armor,ammo:PRACTICE.mag,reserve:PRACTICE.reserve,reloadUntil:0,nextFire:0,
  drones:[],nextSpawn:0,id:0,shots:0,hits:0,kills:0,score:0,damageTaken:0,lastHurt:0,world:false,hint:null});
 if(!g.current)g.current=fresh();
 const G=g.current;
 const opt=useRef({weapon,shootBack});opt.current={weapon,shootBack};

 useEffect(()=>{document.body.classList.add('team-camera-full');return()=>{document.body.classList.remove('team-camera-full');leaveFullscreen();};},[]);
 useEffect(()=>{if(ack)cam.open();},[ack]);
 // Phone orientation → drones stay fixed in the real world; turn the phone to find them.
 useEffect(()=>{if(!ack)return;const h=e=>{if(e.alpha==null||e.beta==null||e.gamma==null)return;sens.current={R:rotationMatrix(e.alpha,e.beta,e.gamma),at:Date.now()};};window.addEventListener('deviceorientation',h);return()=>window.removeEventListener('deviceorientation',h);},[ack]);

 // Start a 3 s countdown as soon as the camera is ready.
 useEffect(()=>{if(cam.ready&&G.phase==='ready'){G.phase='countdown';G.startAt=Date.now()+3000;setUi(n=>n+1);}},[cam.ready]);

 // Game loop (~30 fps): move drones, spawn, drone fire, reload, timer.
 useEffect(()=>{
  let raf=0,last=performance.now();
  const loop=t=>{
   raf=requestAnimationFrame(loop);
   const dt=Math.min(.1,(t-last)/1000);last=t;const now=Date.now();
   if(G.phase==='countdown'&&now>=G.startAt){G.phase='active';G.endAt=now+PRACTICE.roundMs;G.nextSpawn=now;G.world=!!sens.current.R&&now-sens.current.at<1500;}
   if(G.phase==='active'&&!settingsOpen&&!document.hidden){
    if(now>=G.endAt||G.hp<=0){G.phase='over';clearInterval(hold.current);}
    if(G.reloadUntil&&now>=G.reloadUntil){const take=Math.min(PRACTICE.mag-G.ammo,G.reserve);G.ammo+=take;G.reserve-=take;G.reloadUntil=0;}
    const R=G.world&&now-sens.current.at<1500?sens.current.R:null,fwdAz=R?azimuthOf(forward(R)):0;
    if(G.drones.filter(d=>!d.dead).length<PRACTICE.maxDrones&&now>=G.nextSpawn&&(!G.world||R)){G.drones.push(G.world?spawnWorldDrone(++G.id,now,fwdAz):spawnDrone(++G.id,now));G.nextSpawn=now+PRACTICE.spawnGapMs;}
    const el=wrap.current,W=el?.clientWidth||0,H=el?.clientHeight||0,ang=screenAngle();let visible=false,nearest=null;
    for(const d of G.drones){
     if(d.world)stepWorldDrone(d,dt,now);else stepDrone(d,dt,now);
     if(W&&H){if(d.world){if(R){const q=projectWorld(R,d.az,d.el,ang,W,H);d.vis=q.vis;d.px=q.x;d.py=q.y;d.pr=Math.max(14,Math.tan(d.ang*Math.PI/360)*q.fpx/q.f);}else d.vis=false;}else{d.vis=true;d.px=d.x*W;d.py=d.y*H;d.pr=d.size*H/2;}}
     if(!d.dead){if(d.vis&&d.px>-d.pr&&d.px<W+d.pr&&d.py>-d.pr&&d.py<H+d.pr)visible=true;else if(d.world&&R){const dl=wrapPi(d.az-fwdAz);if(!nearest||Math.abs(dl)<Math.abs(nearest.dl))nearest={dl};}}
     if(opt.current.shootBack&&d.aim&&now>=d.fireAt&&!d.dead&&d.vis!==false){ // telegraphed shot: d.aim was set .6 s earlier
      d.fireAt=now+PRACTICE.droneFireGapMs+Math.random()*1500;d.aim=false;
      const lost=applyPlayerDamage(G,PRACTICE.droneDamage);if(lost>0){G.lastHurt=now;setFlash(true);try{navigator.vibrate?.([90,30,60]);}catch{}sound('damage');setTimeout(()=>setFlash(false),480);}
     }else if(opt.current.shootBack&&!d.aim&&!d.dead&&d.vis!==false&&now>=d.fireAt-PRACTICE.telegraphMs){d.aim=true;}
    }
    G.drones=G.drones.filter(d=>!(d.dead&&now-d.diedAt>500));
    G.hint=!visible&&nearest?(nearest.dl>0?'left':'right'):null;
   }
   setUi(n=>(n+1)%1e6);
  };
  raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf);
 },[settingsOpen]);

 useEffect(()=>{if(!note)return;const t=setTimeout(()=>setNote(''),1300);return()=>clearTimeout(t);},[note]);
 useEffect(()=>{if(!mark)return;const t=setTimeout(()=>setMark(null),650);return()=>clearTimeout(t);},[mark]);

 const canFire=ack&&cam.ready&&G.phase==='active'&&G.hp>0&&!settingsOpen&&!document.hidden;
 const reloadNow=useCallback(()=>{const now=Date.now();if(G.reloadUntil||G.ammo>=PRACTICE.mag||G.reserve<=0)return;G.reloadUntil=now+PRACTICE.reloadMs;sound('reload');},[]);
 const fire=useCallback(()=>{
  const now=Date.now();if(G.phase!=='active'||G.hp<=0||document.hidden)return;
  if(G.reloadUntil)return;
  if(G.ammo<=0){if(G.reserve>0)reloadNow();else setNote('กระสุนหมด');return;}
  if(now<G.nextFire)return;
  G.ammo--;G.shots++;G.nextFire=now+(opt.current.weapon==='ak'?PRACTICE.fireGapMs.ak:PRACTICE.fireGapMs.m4);
  setKick(k=>k+1);sound(opt.current.weapon);
  if(G.ammo===0&&G.reserve>0)reloadNow();
  const el=wrap.current;if(!el)return;
  // The crosshair is the screen centre: no touch position is used, so fire = "shoot where I'm aiming".
  const hit=droneUnderCrosshair(G.drones,el.clientWidth,el.clientHeight);
  if(!hit)return;
  const {drone,zone}=hit,dmg=zone==='core'?PRACTICE.core:PRACTICE.body;
  drone.hp-=dmg;drone.hitAt=now;G.hits++;sound('hit');
  if(drone.hp<=0){drone.dead=true;drone.diedAt=now;G.kills++;G.score+=PRACTICE.killScore+(zone==='core'?PRACTICE.coreBonus:0);setMark({k:now,text:'DRONE DOWN',pts:PRACTICE.killScore+(zone==='core'?PRACTICE.coreBonus:0)});}
  else{G.score+=zone==='core'?15:8;setMark({k:now,text:zone==='core'?'CRITICAL':'HIT',pts:zone==='core'?15:8});}
 },[]);
 const down=e=>{e.preventDefault();unlockAudio();fire();clearInterval(hold.current);hold.current=setInterval(fire,170);};
 const up=()=>{clearInterval(hold.current);hold.current=null;};
 useEffect(()=>()=>clearInterval(hold.current),[]);
 useEffect(()=>{if(!canFire)up();},[canFire]);
 const restart=()=>{Object.assign(G,fresh());G.phase='countdown';G.startAt=Date.now()+3000;setUi(n=>n+1);};
 const switchWeapon=w=>{if(w===weapon)return;G.nextFire=Math.max(G.nextFire,Date.now()+PRACTICE.switchMs);setWeapon(w);sound('reload');};

 if(!ack)return <div className="ar-screen ar-safety" role="dialog" aria-modal="true" aria-label="โหมดซ้อม"><div className="ar-safety-card"><Bot size={34}/><h2>PRACTICE MODE · ซ้อมยิงโดรน</h2><ul><li>เปิดกล้องหลัง แล้วจะมี<b>โดรนเสมือน</b>บินอยู่รอบตัวคุณ — <b>หันตัว/หมุนมือถือเพื่อหาโดรน</b> (ต้องอนุญาตเซ็นเซอร์การเคลื่อนไหว)</li><li>หันมือถือให้<b>วงกลางจอ</b>ตรงโดรน แล้วกดปุ่ม <b>FIRE</b> ด้านขวา (ไม่ต้องแตะที่ตัวโดรน)</li><li>โดรนยิงกลับได้ — เลือดจะลดและมีเลือดแดงที่ขอบจอ · ปิด “โดรนยิงกลับ” ได้ในเกม</li><li>ภาพกล้องแสดงในเครื่องเท่านั้น ไม่อัปโหลด · มองทางจริงเสมอ ห้ามเล่นขณะเดิน/ใกล้ถนน</li></ul><button className="primary" onClick={async()=>{unlockAudio();enterLandscape();rememberAck();await requestSensors();setAck(true);}}><Camera size={18}/> เริ่มซ้อม · เปิดกล้อง</button><button className="secondary" onClick={onClose}>ย้อนกลับ</button></div></div>;

 const now=Date.now(),active=G.phase==='active',over=G.phase==='over';
 const hurt=Math.max(0,Math.min(1,1-G.hp/PRACTICE.hp));
 const reloading=!!G.reloadUntil,noAmmo=G.ammo===0&&G.reserve===0;if(reloading&&hold.current){clearInterval(hold.current);hold.current=null;}
 const left=active?G.endAt-now:PRACTICE.roundMs;
 const el=wrap.current,under=active&&el?droneUnderCrosshair(G.drones,el.clientWidth,el.clientHeight):null;
 const acc=G.shots?Math.round(G.hits/G.shots*100):0;
 return <div className={'ar-screen ar-practice'+(flash?' is-hit':'')} ref={wrap} style={{'--hurt':hurt}}>
  <video ref={cam.video} className="ar-video" muted autoPlay playsInline aria-label="ภาพสดจากกล้อง" style={{visibility:cam.ready?'visible':'hidden'}}/>
  <div className={'ar-damage'+(flash?' on':'')} aria-hidden="true"/>
  {G.drones.filter(d=>d.vis!==false).map(d=>{const gm=droneGeo(d,wrap.current?.clientWidth||0,wrap.current?.clientHeight||0);return <div key={d.id} className={'pr-drone'+(d.dead?' dead':'')+(d.aim&&shootBack?' aiming':'')+(under?.drone===d?' locked':'')+(now-d.hitAt<140?' hit':'')} style={{left:gm.x,top:gm.y,width:gm.r*2,height:gm.r*2}}>
   <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="pr-ring" cx="50" cy="50" r="46"/><path className="pr-arms" d="M14 38 32 46M86 38 68 46M14 62 32 54M86 62 68 54"/><circle className="pr-rotor" cx="12" cy="36" r="8"/><circle className="pr-rotor" cx="88" cy="36" r="8"/><circle className="pr-rotor" cx="12" cy="64" r="8"/><circle className="pr-rotor" cx="88" cy="64" r="8"/><rect className="pr-body" x="30" y="36" width="40" height="28" rx="10"/><circle className="pr-core" cx="50" cy="50" r="9"/></svg>
   {!d.dead&&<span className="ar-tag"><b>DRONE-{String(d.id).padStart(2,'0')}</b><i><u style={{width:`${Math.max(0,d.hp/PRACTICE.droneHp*100)}%`}}/></i></span>}
  </div>;})}
  {G.hint&&active&&<div className={'pr-hint '+G.hint} aria-live="polite">{G.hint==='left'?'◀ โดรนอยู่ทางซ้าย':'โดรนอยู่ทางขวา ▶'}</div>}
  <div className={'ar-cross'+(under?' locked':'')} aria-hidden="true"><i/><b/></div>
  {mark&&<div key={mark.k} className="ar-hitmark" aria-live="polite">{mark.text} +{mark.pts}</div>}
  {note&&<div className="ar-note" role="status">{note}</div>}

  {HELD_GUN&&<FpsViewmodel weapon={weapon} shot={kick} reloadUntil={G.reloadUntil} now={Date.now()} empty={G.ammo===0} skin={CATALOG.find(c=>c.id===me?.cosmetics?.loadouts?.[weapon]?.skin&&c.id!=='classic')?.color} paused={!!settingsOpen} gapMs={weapon==='ak'?PRACTICE.fireGapMs.ak:PRACTICE.fireGapMs.m4} onReady={setGun3d}/>}
  {HELD_GUN&&!gun3d&&<div className={'ar-gun '+(weapon==='ak'?'is-ak':'is-m4')+(reloading?' reloading':'')} aria-hidden="true"><div key={kick} className={'ar-gun-in'+(kick?' kick':'')}><img src={gunSrc(weapon)} alt="" draggable="false"/>{kick>0&&<i key={'f'+kick} className="ar-muzzle"/>}</div></div>}

  <header className="ar-top">
   <div className="ar-side you"><span className="ar-avatar"><User size={22}/></span><div className="ar-who"><b>{me?.name||'You'}</b><span>HP {G.hp}/100</span><Bar value={G.hp}/></div></div>
   <div className="ar-mid"><em className="ar-logo">CamStrike</em><small className="pr-badge">PRACTICE MODE · โหมดกำลังซ้อม</small><strong>{clock(left)}</strong></div>
   <div className="ar-side foe"><div className="ar-who"><b>DRONES</b><span>DOWN {G.kills} · SCORE {G.score}</span><Bar value={G.drones.filter(d=>!d.dead).length} max={PRACTICE.maxDrones} enemy/></div><span className="ar-avatar foe"><Bot size={22}/></span></div>
  </header>
  <div className="ar-banner"><Radar size={16}/> {active?(G.drones.some(d=>!d.dead)?'เล็งวงกลางที่โดรน แล้วกด FIRE':'กำลังเรียกโดรน…'):'PRACTICE MODE · ซ้อมยิงโดรน'}{active&&!G.world&&<small> · ไม่พบเซ็นเซอร์ โดรนลอยบนจอ</small>}</div>

  <footer className="ar-bottom">
   <div className="ar-slots" role="toolbar" aria-label="อาวุธ">
    <button className={'ar-slot wpn'+(weapon==='ak'?' on':'')} aria-label="AK" aria-pressed={weapon==='ak'} onClick={()=>switchWeapon('ak')}><img src="/armory/ak.webp" alt="" draggable="false"/><span>AK</span></button>
    <button className={'ar-slot wpn'+(weapon==='m4'?' on':'')} aria-label="M4" aria-pressed={weapon==='m4'} onClick={()=>switchWeapon('m4')}><img src="/armory/m16.webp" alt="" draggable="false"/><span>M4</span></button>
    <button className={'ar-slot item'+(shootBack?' ready':'')} aria-pressed={shootBack} aria-label="โดรนยิงกลับ" onClick={()=>setShootBack(v=>!v)}><Bot size={24}/><small className="pr-sb">{shootBack?'ON':'OFF'}</small></button>
    <div className={'ar-ammo'+(noAmmo?' empty':'')}><Bullet size={22}/><b>{reloading?'···':G.ammo}</b><span>/{G.reserve}</span>{reloading?<small>RELOADING</small>:noAmmo?<small>NO AMMO</small>:null}</div>
   </div>
   <div className="ar-vitals">
    <div className="ar-vit hp"><span>HP</span><b>{G.hp}/100</b><Bar value={G.hp}/></div>
    <div className="ar-vit armor"><Shield size={14}/><span>ARMOR</span><b>{G.armor}/{PRACTICE.armor}</b><Bar value={G.armor} max={PRACTICE.armor} armor/></div>
   </div>
  </footer>
  <div className="ar-tools"><button aria-label="ตั้งค่า" onClick={onSettings} disabled={!onSettings}><Settings2 size={18}/></button><button aria-label="ออกจากโหมดซ้อม" onClick={onClose}><LogOut size={18}/></button></div>
  <button className="ar-reload" aria-label="รีโหลด" disabled={!canFire||G.ammo===PRACTICE.mag||G.reserve<=0||reloading} onClick={()=>{unlockAudio();reloadNow();}}><RefreshCw size={22}/></button>
  <button className="ar-fire" aria-label="ยิง" disabled={!canFire||reloading||noAmmo} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={e=>e.preventDefault()}><FireArt kick={G.shots||0} reloading={reloading}/></button>
  <div className="ar-status"><span className="ok">● PRACTICE · ON-DEVICE</span></div>

  {!cam.ready&&<div className="ar-overlay" role="status"><span>{cam.status}</span><button className="primary" onClick={cam.open}><Camera size={17}/>{cam.enabled?'ลองเปิดใหม่':'เปิดกล้อง'}</button></div>}
  {cam.ready&&G.phase==='countdown'&&<div className="ar-overlay"><strong>GET READY</strong><b>{Math.max(1,Math.ceil((G.startAt-now)/1000))}</b><span>PRACTICE MODE · เล็งวงกลางที่โดรนแล้วกด FIRE</span></div>}
  {over&&<div className="ar-overlay"><strong>{G.hp<=0?'YOU\'RE DOWN':'PRACTICE COMPLETE'}</strong><span>โดรนที่ล้ม {G.kills} · คะแนน {G.score} · แม่นยำ {acc}% ({G.hits}/{G.shots})</span><div className="pr-result"><button className="primary" onClick={restart}>ซ้อมอีกครั้ง</button><button className="secondary" onClick={onClose}>กลับ Lobby</button></div></div>}
 </div>;
}
