import {PlayerAvatar} from './profile.jsx';
import React,{useState} from 'react';
import {Users,UserPlus,Swords} from 'lucide-react';import {enterLandscape} from './landscape.jsx';
export function Friends({state,call,mode='ar',onProfile,onDuel}){
 const [name,setName]=useState(''),[pending,setPending]=useState(false);
 const friends=state.friends||[];
 async function run(path,data){if(pending)return;setPending(true);try{return await call(path,data);}finally{setPending(false);}}
 return <section className="friends-section"><div className="panel-header"><div><div className="eyebrow">SOCIAL / FRIENDS</div><h2>เพื่อนของฉัน</h2></div><Users size={23}/></div>
 <form className="friend-form" onSubmit={async e=>{e.preventDefault();const r=await run('friend-request',{name:name.trim()});if(r?.ok)setName('');}}><input aria-label="ชื่อผู้เล่นหรือ UID" maxLength={24} placeholder="ชื่อหรือ UID 13 หลัก" value={name} onChange={e=>setName(e.target.value)} required/><button className="secondary" disabled={pending||!name.trim()}><UserPlus size={16}/> เพิ่มเพื่อน</button></form>
 <p className="muted friend-hint">เพิ่มเพื่อนด้วย UID หรือชื่อบัญชี · ไม่จำเป็นต้องเปิด GPS</p>
 {!friends.length&&<p className="muted friend-empty">ยังไม่มีเพื่อน เพิ่มด้วย UID หรือชื่อผู้เล่นแล้วรออีกฝ่ายตอบรับ</p>}
 {friends.map(f=><div className={"friend-row"+(f.online?" is-online":"")} key={f.id}><PlayerAvatar player={f} onClick={()=>onProfile(f.id)}/><div className="player-info"><strong><button className="profile-name" onClick={()=>onProfile(f.id)}>{f.name}</button> <span className="level-pill">LV.{f.level??1}</span></strong><span>UID: {f.uid||'—'}</span><span>{f.status==='incoming'?'ส่งคำขอเป็นเพื่อน':f.status==='outgoing'?'รอตอบรับ':!f.online?'ออฟไลน์':f.canDuel?'พร้อมดวล':'ออนไลน์ · กำลังอยู่ในห้อง/แข่งขัน'}</span></div><div className="friend-actions">{f.status==='incoming'?<><button className="primary small" disabled={pending} onClick={()=>run('friend-respond',{other:f.id,accept:true})}>รับ</button><button className="secondary small" disabled={pending} onClick={()=>run('friend-respond',{other:f.id,accept:false})}>ปฏิเสธ</button></>:<>{f.status==='friend'&&<button className="primary small" disabled={pending||!f.online||!f.canDuel} onClick={()=>{enterLandscape();run('room-invite',{to:f.id});}}><Swords size={15}/> ชวนดวล</button>}<button className="text-button" disabled={pending} onClick={()=>{if(confirm('ลบเพื่อนหรือยกเลิกคำขอ?'))run('friend-remove',{other:f.id});}}>ลบ</button></>}</div></div>)}
 <div className="friend-gps"><span>{state.gps?.ready?'GPS ผ่านการตรวจสอบ':'GPS ยังไม่พร้อม'}</span>{state.gps?.accuracy!=null&&<span>ความคลาดเคลื่อน ~{state.gps.accuracy} ม.</span>}</div></section>;
}
