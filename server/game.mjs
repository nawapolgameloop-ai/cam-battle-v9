import {SERIES_MODE,initSeries,completeSeriesRound} from './series.mjs';
import {cosmetics} from './cosmetics.mjs';
import {progression} from './levels.mjs';
import {isArcade,initArcade,arcadeTick,arcadeAction} from './arcade.mjs';
import {randomUUID} from 'node:crypto';
export const RULES={hp:100,armorCost:50,armorReduction:0.5,countdownMs:10000,roundMs:300000,winReward:35,lossReward:10,drawReward:15};
export const WEAPONS={ak:{label:'AK',mag:35,reserve:70,damage:26,cooldown:300,reload:1600},m4:{label:'M4',mag:35,reserve:70,damage:20,cooldown:230,reload:1400},knife:{label:'KNIFE',damage:30,cooldown:700}};
const ammo=()=>({mag:35,reserve:70,reloadUntil:0});
export function newMatch(a,b,mode,now=Date.now()){
 if((mode!=='ar'&&!isArcade(mode))||a.id===b.id)throw Error('Invalid match');
 const player=u=>({id:u.id,name:u.name,loadouts:cosmetics(u).loadouts,level:progression(u.totalXp).level,hp:100,armor:false,weapon:'ak',ammo:{ak:ammo(),m4:ammo()},lastShot:-Infinity,shots:0,hits:0,ready:false});
 const m={id:randomUUID(),mode,players:[player(a),player(b)],status:'setup',createdAt:now,startAt:null,endAt:null,winner:null,reason:null,lastEvent:null,seq:0,seed:Math.random()*10};if(isArcade(mode))initArcade(m);if(mode===SERIES_MODE)initSeries(m);return m;
}
export function finish(m,winner,reason,now=Date.now()){if(m.status==='ended')return false;m.status='ended';m.winner=winner;m.reason=reason;m.endedAt=now;m.seq++;return true;}
export function tick(m,now=Date.now()){
 let changed=false;
 if(m.status==='setup'&&now-m.createdAt>180000)return finish(m,null,'setup-timeout',now);
 if(m.status==='countdown'&&now>=m.startAt){m.status='active';m.seq++;changed=true;}
 if(m.status!=='active')return changed;
 for(const p of m.players)for(const [key,a] of Object.entries(p.ammo))if(a.reloadUntil&&now>=a.reloadUntil){const n=Math.min(WEAPONS[key].mag-a.mag,a.reserve);a.mag+=n;a.reserve-=n;a.reloadUntil=0;changed=true;}
 if(isArcade(m.mode)){const updated=arcadeTick(m,now,m.mode===SERIES_MODE?(match,winner,reason,at)=>completeSeriesRound(match,winner,reason,at,finish):finish);if(changed&&!updated)m.seq++;return updated||changed;}
 if(now>=m.endAt){const [a,b]=m.players;return finish(m,a.hp===b.hp?null:a.hp>b.hp?a.id:b.id,'time',now);}
 if(changed)m.seq++;return changed;
}
const fail=message=>({ok:false,message});
export function apply(m,id,action,ctx={},now=Date.now()){
 tick(m,now);const p=m.players.find(p=>p.id===id),enemy=m.players.find(p=>p.id!==id);if(!p||!enemy)return fail('ไม่อยู่ในห้อง');
 if(m.status==='ended')return fail('จบการแข่งขันแล้ว');
 if(action.type==='ready'){if(m.series&&action.round!==m.series.round)return fail('ข้อมูลรอบไม่ตรงกัน กรุณารอซิงก์');if(m.status!=='setup')return fail('เริ่มแล้ว');p.ready=true;if(m.players.every(v=>v.ready)){m.status='countdown';m.startAt=now+RULES.countdownMs;m.endAt=m.startAt+(isArcade(m.mode)?300000:RULES.roundMs);}m.seq++;return {ok:true};}
 if(action.type==='armor'&&!isArcade(m.mode)){if(p.armor)return fail('มีเกราะแล้ว');if(!ctx.spend?.(id,RULES.armorCost))return fail('เหรียญไม่พอ');p.armor=true;m.seq++;return {ok:true};}
 if(action.type==='leave'){finish(m,m.status==='active'?enemy.id:null,m.status==='active'?'forfeit':'cancelled',now);return {ok:true};}
 if(m.status!=='active')return fail(m.status==='countdown'?'กำลังนับถอยหลัง รอสัญญาณ START':'รอผู้เล่นกดพร้อม');
 if(isArcade(m.mode)){
 if(action.type==='switch'){if(!['ak','m4'].includes(action.weapon))return fail('ไม่พบอุปกรณ์เกม');p.weapon=action.weapon;m.seq++;return {ok:true};}
 const a=p.ammo[p.weapon];if(action.type==='reload'){if(!a||a.reloadUntil||!a.reserve||a.mag>=35)return fail('เติมกระสุนไม่ได้');a.reloadUntil=now+1300;m.seq++;return {ok:true};}
 if(action.type==='target-hit'){if(!a||a.reloadUntil||a.mag===0)return fail('กำลังรีโหลดหรือกระสุนหมด');const r=arcadeAction(m,p,action,now,finish);if(r.ok){a.mag--;p.shots++;}return r;}
 return arcadeAction(m,p,action,now,finish);}

 if(action.type==='switch'){if(!Object.hasOwn(WEAPONS,action.weapon))return fail('อาวุธไม่ถูกต้อง');p.weapon=action.weapon;m.seq++;return {ok:true};}
 const w=WEAPONS[p.weapon],a=p.ammo[p.weapon];
 if(action.type==='reload'){if(!a||a.reloadUntil||!a.reserve||a.mag>=w.mag)return fail('เติมกระสุนไม่ได้');a.reloadUntil=now+w.reload;m.seq++;return {ok:true};}
 if(action.type!=='fire')return fail('คำสั่งไม่ถูกต้อง');
 if(now-p.lastShot<w.cooldown)return fail('รอจังหวะยิง');
 if(a&&(a.reloadUntil||a.mag<=0))return fail(a.reloadUntil?'กำลังรีโหลด':'กระสุนหมด');
 p.lastShot=now;if(a)a.mag--;p.shots++;
 let hit=false;
 if(m.mode==='ar'){hit=typeof action.marker==='string'&&!!ctx.markerOf?.(enemy.id)&&action.marker===ctx.markerOf(enemy.id)&&action.locked===true;}
 const damage=hit?Math.ceil(w.damage*(enemy.armor?1-RULES.armorReduction:1)):0;
 if(hit){p.hits++;enemy.hp=Math.max(0,enemy.hp-damage);}
 m.lastEvent={id:++m.seq,kind:hit?'hit':'miss',by:id,target:enemy.id,weapon:p.weapon,damage,at:now};
 if(enemy.hp===0)finish(m,id,'elimination',now);
 return {ok:true,hit,damage};
}
export function publicMatch(m,viewer){if(!m)return null;return {...m,players:m.players.map(({lastShot,...p})=>viewer&&p.id!==viewer&&isArcade(m.mode)?{...p,target:null}:p)};}
