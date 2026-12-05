import React,{useEffect,useRef} from 'react';
import {playCountdownAudio} from './audio';
export {countdownStage} from './countdown-time';
export function Countdown({stage,matchId,reduced,muted}){
 const seen=useRef({matchId,steps:new Set()});
 useEffect(()=>{
  if(seen.current.matchId!==matchId)seen.current={matchId,steps:new Set()};
  if(stage===null||stage===0||seen.current.steps.has(stage))return;
  seen.current.steps.add(stage);
  if(!muted&&!document.hidden)playCountdownAudio(stage);
 },[stage,matchId,muted]);
 if(stage===null)return null;
 const start=stage==='START';
 return <div className={'round-intro '+(start?'round-start ':'')+(reduced?'round-static':'')} role="status" aria-live="polite" aria-atomic="true">
  <div className="round-card" key={String(stage)}>
   <div className="round-kicker">{start?'MATCH LIVE':'MATCH / GET READY'}</div>
   <div className="round-dial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="round-track" cx="60" cy="60" r="54"/><circle className="round-progress" cx="60" cy="60" r="54" pathLength="100" strokeDasharray={`${start?100:stage*10} 100`} transform="rotate(-90 60 60)"/></svg><strong>{start?'GO':stage||'…'}</strong></div>
   <div className="round-title">{start?'START!':stage===0?'รอสัญญาณเริ่ม':'เตรียมตัว'}</div>
   <div className="round-note">{start?'เริ่มการแข่งขันแล้ว':'ตรวจอุปกรณ์เกมและยืนในพื้นที่ปลอดภัย'}</div>
  </div>
 </div>;
}
