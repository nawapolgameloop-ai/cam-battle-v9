import {useEffect,useRef,useState} from 'react';
import {api} from './api.js';
import './flag.css';
const NAMES='ABCDE',COLOR=['#ff3b4e','#d8d8de'],TEAM=['ทีมแดง','ทีมเทา'];
const offset=(me,s)=>({x:(s.lon-me.lon)*111320*Math.cos(me.lat*Math.PI/180),y:(s.lat-me.lat)*111320});

function useGps(){
 const [pos,setPos]=useState(null),[error,setError]=useState(''),[rejected,setRejected]=useState('');const latest=useRef(null);
 useEffect(()=>{if(!navigator.geolocation){setError('เครื่องนี้ไม่มี GPS');return;}
  const id=navigator.geolocation.watchPosition(g=>{const p={lat:g.coords.latitude,lon:g.coords.longitude,accuracy:g.coords.accuracy};latest.current=p;setPos(p);setError('');},()=>setError('เปิดสิทธิ์ตำแหน่งก่อน'),{enableHighAccuracy:true,maximumAge:1000});
  // Resend while standing still so the server keeps counting the capture.
  const send=setInterval(()=>{if(latest.current&&!document.hidden)api('location',{...latest.current,timestamp:Date.now()}).then(()=>setRejected('')).catch(e=>setRejected(e.message));},2500);
  return()=>{navigator.geolocation.clearWatch(id);clearInterval(send);};},[]);
 return {pos,error,rejected};
}

function Radar({me,flag,range,onPick,label=NAMES}){
 const pick=e=>{if(!onPick||!me)return;const b=e.currentTarget.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*2-1)*range,y=(1-(e.clientY-b.top)/b.height*2)*range;onPick({lat:me.lat+y/111320,lon:me.lon+x/(111320*Math.cos(me.lat*Math.PI/180))});};
 const k=100/range,list=flag.state.length?flag.state:flag.spots;
 return <svg className="fg-radar" viewBox="-110 -110 220 220" onClick={pick} role="img" aria-label="แผนที่ธง ทิศเหนืออยู่ด้านบน">
  <rect x="-100" y="-100" width="200" height="200" fill="#161618"/>
  {[33,66,100].map(n=><circle key={n} r={n} fill="none" stroke="#3a3a40"/>)}<path d="M-100 0H100M0-100V100" stroke="#2c2c31"/>
  <text y="-90" fill="#aaa" fontSize="9" textAnchor="middle">N · {range} ม.</text>
  {me&&list.map((f,i)=>{const o=offset(me,f),x=o.x*k,y=-o.y*k,c=f.owner==null?'#77777f':COLOR[f.owner];
   return <g key={i} transform={`translate(${Math.max(-95,Math.min(95,x))} ${Math.max(-95,Math.min(95,y))})`}>
    <circle r={Math.max(9,flag.radius*k)} fill={c} fillOpacity=".25" stroke={f.by==null?c:COLOR[f.by]} strokeWidth="2"/>
    <text fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle" y="4">{label[i]}</text></g>;})}
  {me&&!flag.state.length&&label===NAMES&&(flag.spawns||[]).map((s,t)=>{if(!s)return null;const o=offset(me,s);return <rect key={t} x={o.x*k-6} y={-o.y*k-6} width="12" height="12" fill={COLOR[t]}/>;})}
  <circle r="4" fill="#3dff8b" stroke="#fff"/>
 </svg>;
}

export function FlagLayer({r,myId,call}){
 const {pos,error,rejected}=useGps(),[open,setOpen]=useState(true),[note,setNote]=useState(''),[kind,setKind]=useState('flag'),[corner,setCorner]=useState(0);
 const flag=r.flag,me=r.players.find(p=>p.id===myId),host=r.host===myId,lobby=r.status==='lobby';
 const run=(op,body={})=>api('team-command',{op,...body}).then(()=>setNote('')).catch(e=>setNote(e.message));
 if(['ended','cancelled'].includes(r.status))return null;
 const near=pos?(flag.state.length?flag.state:flag.spots).map((f,i)=>{const o=offset(pos,f);return {f,i,m:Math.hypot(o.x,o.y)};}).sort((a,b)=>a.m-b.m)[0]:null;
 const dead=!lobby&&me?.ar?.hp<=0,home=flag.spawns[me?.team],homeM=pos&&home?Math.hypot(offset(pos,home).x,offset(pos,home).y):null;
 useEffect(()=>{if(dead)navigator.vibrate?.([200,100,200]);},[dead]);
 const place=p=>run('flag-add',{...p,spawn:kind==='flag'?undefined:Number(kind)});
 const inZone=near&&near.m<=flag.radius,weak=pos&&pos.accuracy>30;
 const spawnList={...flag,state:[],spots:home?[home]:[]};
 if(dead)return <div className="fg-screen fg-dead" role="alertdialog" aria-label="คุณถูกกำจัด"><header><b>คุณถูกกำจัด! กลับไปจุดเกิด{TEAM[me.team]}</b></header>
  <Radar me={pos} flag={spawnList} range={Math.max(50,Math.ceil((homeM||0)*1.5))} label={['เกิด']}/>
  <aside aria-live="assertive"><strong>{homeM===null?'กำลังหา GPS…':homeM<=flag.radius?'อยู่จุดเกิดแล้ว ยืนค้างไว้':`ยังไม่ถึงจุดเกิด อีก ${Math.round(homeM-flag.radius)} ม.`}</strong>
   <p>ต้องอยู่ในจุดเกิด {flag.respawn} วินาที จึงจะกลับมาเล่นได้</p><p className={weak?'fg-warn':''}>{error||rejected||(pos&&`GPS ±${Math.round(pos.accuracy)} ม.`)}</p></aside></div>;
 if(!lobby)return <div className={'fg-mini fg-c'+corner}><button onClick={()=>setCorner((corner+1)%3)}>ย้ายแผนที่</button>
  <b><span style={{color:COLOR[0]}}>แดง {flag.score[0]}</span> · <span style={{color:COLOR[1]}}>เทา {flag.score[1]}</span></b>
  <Radar me={pos} flag={flag} range={Math.max(50,Math.ceil((near?.m||0)*1.5))}/>
  {near&&<span>ธง {NAMES[near.i]} · {inZone?'ยืนค้างไว้':`อีก ${Math.round(near.m-flag.radius)} ม.`}</span>}
  {inZone&&near.f.by!=null&&<progress max={flag.hold} value={near.f.prog}/>}
  {(weak||error||rejected)&&<span className="fg-warn">{error||rejected||'GPS อ่อน'}</span>}
 </div>;
 if(lobby&&!open)return <button className="fg-open" onClick={()=>setOpen(true)}>แผนที่ธง ({flag.spots.length})</button>;
 return <div className="fg-screen">
  <header>{lobby?<><b>แผนที่ธง {flag.spots.length}/5</b><button onClick={()=>setOpen(false)}>ไปหน้าห้อง</button></>
   :<>{[0,1].map(t=><div key={t} style={{color:COLOR[t]}}><b>{TEAM[t]}{me?.team===t?' (คุณ)':''} {flag.score[t]}</b><progress max={flag.goal} value={flag.score[t]}/></div>)}<button onClick={()=>{if(window.confirm('ออกจากการแข่งขัน?'))run('leave');}}>ออก</button></>}</header>
  <Radar me={pos} flag={flag} range={lobby?100:Math.max(50,Math.ceil((near?.m||0)*1.5))} onPick={lobby&&host?place:null}/>
  <aside aria-live="polite">
   {r.status==='countdown'&&<strong>เตรียมตัว…</strong>}{r.status==='break'&&<strong>จบรอบ {r.round}</strong>}
   {lobby?<><p>{host?'แตะบนแผนที่ หรือเดินไปที่จุดแล้วกดปักธง':'รอหัวห้องปักธง'}</p><p>จุดเกิด: แดง {flag.spawns[0]?'✓':'ยังไม่ปัก'} · เทา {flag.spawns[1]?'✓':'ยังไม่ปัก'}</p>
     {host&&<><select value={kind} onChange={e=>setKind(e.target.value)} aria-label="สิ่งที่จะปัก"><option value="flag">ธง</option><option value="0">จุดเกิดทีมแดง</option><option value="1">จุดเกิดทีมเทา</option></select><button className="fg-main" disabled={!pos} onClick={()=>place(pos)}>ปักตรงที่ยืน</button><button onClick={()=>run('flag-clear')}>ล้างแผนที่</button></>}</>
    :near&&<><strong>ธง {NAMES[near.i]} · {inZone?'ยืนค้างไว้':`วิ่งไปอีก ${Math.round(near.m-flag.radius)} ม.`}</strong>
     {inZone&&near.f.by!=null&&<progress max={flag.hold} value={near.f.prog}/>}
     {inZone&&near.f.owner===me?.team&&<p>ยึดแล้ว ช่วยกันป้องกัน</p>}</>}
   <p className={weak?'fg-warn':''}>{error||rejected||note||(pos?`GPS ±${Math.round(pos.accuracy)} ม.${weak?' · สัญญาณอ่อน ยังยึดไม่ได้':''}`:'กำลังหา GPS…')}</p>
   {host&&lobby&&[['radius','รัศมีธง (ม.)',[8,12,18,25]],['hold','เวลายึด (วิ)',[5,8,12]],['respawn','เวลาเกิดใหม่ (วิ)',[3,5,10]]].map(([key,label,list])=><label key={key}>{label} <select value={flag[key]} onChange={e=>run('flag-config',{key,value:Number(e.target.value)})}>{list.map(v=><option key={v}>{v}</option>)}</select></label>)}
   <small>เล่นในที่โล่งและปลอดภัย ห้ามปักธงบนถนน</small>
  </aside>
 </div>;
}
