import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Swords,X,Check,Send,Radar,UserPlus,Loader2} from 'lucide-react';
import {PlayerAvatar} from './profile.jsx';
import {uiSound} from './audio.js';
import {enterLandscape} from './landscape.jsx';

const secondsLeft=(expires,offset)=>Math.max(0,Math.ceil((expires-(Date.now()+offset))/1000));
const vibrate=p=>{try{navigator.vibrate?.(p);}catch{}};

/* Countdown ring: pure SVG + one CSS transition, so it costs almost nothing on low-end phones. */
function Ring({total,left}){const r=46,c=2*Math.PI*r,pct=Math.max(0,Math.min(1,left/total));return <svg className="fs-ring" viewBox="0 0 100 100" aria-hidden="true"><circle className="fs-ring-track" cx="50" cy="50" r={r}/><circle className="fs-ring-bar" cx="50" cy="50" r={r} strokeDasharray={c} strokeDashoffset={c*(1-pct)} transform="rotate(-90 50 50)"/></svg>;}

/* The invitation card shown to the invited player, on top of whatever lobby tab they are on. */
function InviteCard({invite,offset,busy,onAccept,onDecline}){
 const [left,setLeft]=useState(()=>secondsLeft(invite.expires,offset));
 useEffect(()=>{const t=setInterval(()=>setLeft(secondsLeft(invite.expires,offset)),250);return()=>clearInterval(t);},[invite.expires,offset]);
 useEffect(()=>{uiSound('invite');vibrate([120,70,120]);const t=setInterval(()=>{uiSound('invite');vibrate(80);},3200);return()=>clearInterval(t);},[invite.id]);
 const total=45;
 return <div className="fs-invite-overlay" role="alertdialog" aria-modal="true" aria-labelledby="fs-invite-title">
  <div className="fs-invite-card">
   <div className="fs-invite-scan" aria-hidden="true"/>
   <div className="fs-invite-kicker"><Swords size={15}/> INCOMING CHALLENGE</div>
   <div className="fs-invite-hero">
    <i className="fs-ping" aria-hidden="true"/><i className="fs-ping p2" aria-hidden="true"/>
    <Ring total={total} left={left}/>
    <div className="fs-invite-avatar"><PlayerAvatar player={{id:invite.from,name:invite.fromName,avatarVersion:invite.fromAvatar}}/></div>
    <b className="fs-invite-timer">{left}</b>
   </div>
   <h2 id="fs-invite-title"><span>{invite.fromName}</span> ชวนคุณดวล!</h2>
   <p className="fs-invite-meta"><em>LV.{invite.fromLevel||1}</em><em>AR DUEL {invite.size}v{invite.size}</em><em>BEST OF {invite.best}</em></p>
   <p className="fs-invite-hint">กดรับเพื่อเข้าห้องรอทันที · เปิด GPS แล้วกดพร้อมเมื่ออยู่ใกล้กันในรัศมี 1 กม.</p>
   <div className="fs-invite-actions">
    <button type="button" className="secondary fs-decline" disabled={busy} onClick={onDecline}><X size={18}/> ไม่รับ</button>
    <button type="button" className="primary fs-accept" disabled={busy||left===0} onClick={onAccept}>{busy?<Loader2 className="fs-spin" size={18}/>:<Check size={18}/>} รับคำท้า</button>
   </div>
  </div>
 </div>;
}

/* Global layer, mounted once in App: invitation popup + small status toasts (declined / expired / sent). */
export function InviteLayer({state,call,offset,geo,geoPending,onToggleGeo}){
 const [busy,setBusy]=useState(false),[toasts,setToasts]=useState([]);const seen=useRef(null);
 const invite=!state.match&&!state.teamRoom?(state.duelIn||[]).find(v=>secondsLeft(v.expires,offset)>0):null;
 useEffect(()=>{const n=state.duelNotice;if(!n||seen.current===n.id)return;if(seen.current===null&&!n.id){return;}seen.current=n.id;const text=n.kind==='declined'?`${n.name} ไม่รับคำท้า`:n.kind==='expired'?`${n.name} ไม่ตอบรับ · คำเชิญหมดเวลา`:'';if(!text)return;uiSound(n.kind==='declined'?'decline':'error');const id=n.id;setToasts(t=>[...t.slice(-2),{id,text}]);setTimeout(()=>setToasts(t=>t.filter(v=>v.id!==id)),3800);},[state.duelNotice?.id]);
 async function answer(accept){if(busy||!invite)return;setBusy(true);try{if(accept){uiSound('accept');enterLandscape();if(!geo&&!geoPending)onToggleGeo?.();}else uiSound('decline');await call('room-invite-respond',{inviteId:invite.id,accept});}finally{setBusy(false);}}
 return <>{invite&&<InviteCard key={invite.id} invite={invite} offset={offset} busy={busy} onAccept={()=>answer(true)} onDecline={()=>answer(false)}/>}{toasts.length>0&&<div className="fs-toasts" role="status" aria-live="polite">{toasts.map(t=><div className="fs-toast" key={t.id}><Swords size={16}/>{t.text}</div>)}</div>}</>;
}

/* Host side, inside the squad lobby: invite friends (or any online player) without leaving the room. */
export function FriendInvitePanel({state,call,room}){
 const [pending,setPending]=useState(''),[,tick]=useState(0);
 useEffect(()=>{const t=setInterval(()=>tick(v=>v+1),1000);return()=>clearInterval(t);},[]);
 const out=state.duelOut||[];const outMap=useMemo(()=>new Map(out.map(v=>[v.to,v])),[out]);
 const friends=(state.friends||[]).filter(f=>f.status==='friend');
 const friendIds=new Set(friends.map(f=>f.id));
 const others=(state.players||[]).filter(p=>p.id!==state.me.id&&!friendIds.has(p.id));
 const list=[...friends.map(f=>({...f,isFriend:true})),...others.map(p=>({...p,online:true,canDuel:!p.busy}))].sort((a,b)=>(b.online?1:0)-(a.online?1:0)||(b.canDuel?1:0)-(a.canDuel?1:0));
 async function invite(id){if(pending)return;setPending(id);uiSound('tap');try{await call('room-invite',{to:id});}finally{setPending('');}}
 async function cancel(id){uiSound('decline');await call('room-invite-cancel',{to:id});}
 const full=room.players.length>=room.size*2;
 return <section className="team-card fs-invite-panel" aria-label="ชวนเพื่อนเข้าห้อง">
  <h3><UserPlus size={18}/> ชวนเพื่อนเข้าห้อง</h3>
  {full?<p className="team-muted">ห้องเต็มแล้ว · กดพร้อมเพื่อเริ่มดวล</p>:<>
   <div className="fs-radar-wait"><Radar size={18}/><span>{out.length?`รอ ${out.map(v=>v.toName).join(', ')} ตอบรับ…`:'ยังไม่มีคู่ต่อสู้ · เลือกคนที่ต้องการชวนด้านล่าง'}</span></div>
   <div className="fs-invite-list">
    {list.length===0&&<p className="team-muted">ยังไม่มีผู้เล่นออนไลน์ · เพิ่มเพื่อนในแท็บ “เพื่อน” หรือแชร์รหัสห้องให้เพื่อนก็ได้</p>}
    {list.map(f=>{const sent=outMap.get(f.id);const left=sent?Math.max(0,Math.ceil((sent.expires-Date.now())/1000)):0;const can=f.online&&f.canDuel;return <div className={'fs-invite-row'+(can?'':' off')} key={f.id}>
     <PlayerAvatar player={f}/>
     <div className="fs-invite-who"><b>{f.name}</b><small><i className={'fs-dot'+(f.online?' on':'')}/>{!f.online?'ออฟไลน์':f.canDuel?(f.isFriend?'เพื่อน · ออนไลน์':'ออนไลน์'):'ไม่ว่าง'}</small></div>
     {sent?<button type="button" className="secondary small" onClick={()=>cancel(f.id)}>รอ {left}s · ยกเลิก</button>:<button type="button" className="primary small" disabled={!can||!!pending} onClick={()=>invite(f.id)}><Send size={14}/> ชวน</button>}
    </div>;})}
   </div></>}
 </section>;
}
