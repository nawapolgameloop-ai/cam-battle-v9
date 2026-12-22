import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import './match-extras.css';

export function Missions({list=[]}){
 const [open,setOpen]=useState(false),done=list.filter(m=>m.n>=m.goal).length;
 useEffect(()=>{if(!open)return;const k=e=>e.key==='Escape'&&setOpen(false);addEventListener('keydown',k);return()=>removeEventListener('keydown',k);},[open]);
 return <><button type="button" className="cs-mission-btn" aria-haspopup="dialog" onClick={()=>setOpen(true)}><span>🎯 ภารกิจ</span><b>{done}/{list.length}</b></button>
  {open&&createPortal(<div className="cs-pop" onClick={()=>setOpen(false)}><section role="dialog" aria-modal="true" aria-label="ภารกิจ" onClick={e=>e.stopPropagation()}>
   <header><h3>ภารกิจ · สำเร็จ {done}/{list.length}</h3><button type="button" aria-label="ปิด" onClick={()=>setOpen(false)}>✕</button></header>
   <div className="cs-pop-list">{list.length===0&&<p>ยังไม่มีภารกิจตอนนี้</p>}{list.map(m=><article key={m.id} className={m.n>=m.goal?'done':''}><span>{m.period==='day'?'วันนี้':'สัปดาห์นี้'}: {m.label}</span><b>{m.n>=m.goal?'สำเร็จ ✓':`${m.n}/${m.goal}`} · {m.coins} เหรียญ</b><progress max={m.goal} value={m.n}/></article>)}</div>
  </section></div>,document.body)}</>;
}

let audio;
function beep(freq){try{audio=audio||new AudioContext();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.2);}catch{}}

export function MatchFx({r,myId}){
 const me=r?.players.find(p=>p.id===myId);
 const last=useRef({score:0,at:0,combo:0,best:0,key:''}),[pop,setPop]=useState(null),[closed,setClosed]=useState('');
 useEffect(()=>{if(!me)return;const l=last.current;
  if(l.key!==r.matchKey+':'+r.code)Object.assign(l,{key:r.matchKey+':'+r.code,score:me.score,combo:0,best:0,at:0});
  const gain=me.score-l.score;l.score=me.score;if(gain<=0||r.status==='lobby')return;
  const t=Date.now();l.combo=t-l.at<3000?l.combo+1:1;l.at=t;l.best=Math.max(l.best,l.combo);
  setPop({id:t,gain,combo:l.combo});navigator.vibrate?.(l.combo>1?[40,40,80]:40);beep(l.combo>1?1320:880);
 },[me?.score,r?.status,r?.matchKey]);
 useEffect(()=>{if(!pop)return;const id=setTimeout(()=>setPop(null),900);return()=>clearTimeout(id);},[pop]);
 if(!me)return null;
 const id=r.matchKey+':'+r.code,result=r.winner===null?'เสมอ':r.winner===me.team?'ชนะ':'แพ้';
 return <>{pop&&<div className="mx-pop" key={pop.id} aria-live="polite"><b>+{pop.gain}</b>{pop.combo>1&&<strong>{pop.combo===2?'DOUBLE STRIKE':`STRIKE x${pop.combo}`}</strong>}</div>}
  {r.status==='ended'&&closed!==id&&<div className="mx-summary" role="dialog" aria-label="สรุปผลแมตช์"><div><h2>{result}</h2>
   {r.mvp===me.id&&<strong>MVP ของแมตช์</strong>}
   <p>คะแนนรวม <b>{me.total}</b></p>
   {me.shots>0&&<p>ความแม่นยำ <b>{Math.min(100,Math.round(me.hits/me.shots*100))}%</b></p>}
   <p>คอมโบสูงสุด <b>{last.current.best}</b></p>
   <button className="primary" onClick={()=>setClosed(id)}>ปิด</button></div></div>}</>;
}
