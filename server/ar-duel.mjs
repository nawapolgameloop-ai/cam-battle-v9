// AR DUEL — real players, real camera.
// The server never receives images. Each shooter's phone runs person detection ON THE DEVICE and sends only a
// tiny "shot claim" (target id, head/body, confidence). The server owns HP, armor, ammo, reload, items, fire-rate,
// round state, and rejects claims that are impossible (opponent not live, out of GPS range, wrong round, too fast, empty mag).
import {distanceM} from './proximity.mjs';
export const AR={
 hp:100,armor:50,mag:30,reserve:120,reloadMs:2400,fireGapMs:340,
 body:10,head:20,minConf:.3,
 medkits:2,heal:30,healGapMs:1500,        // medkit: instant +heal HP (max 100), cooldown between uses
 grenades:1,grenade:35,grenadeGapMs:1200, // grenade: needs a locked target, flat damage, no head/body zone
 switchMs:600,                            // weapon swap lockout
 liveMs:6000,          // opponent must have pinged with camera ready within this window
 pingGapMs:700,
 maxRangeM:Number(process.env.AR_MAX_RANGE_M)||100, // distance minus both GPS accuracies must be <= this
 roundMs:180000
};
export function resetAr(r){for(const p of r.players)p.ar={hp:AR.hp,armor:AR.armor,ammo:AR.mag,reserve:AR.reserve,medkits:AR.medkits,grenades:AR.grenades,reloadUntil:0,nextFire:0,healAt:0,seq:-1,pingAt:0,liveAt:0,shot:0,damage:0,hits:0,kills:0,hitAt:0,hitBy:null,hitZone:null};}
export function publicAr(p,t){const a=p.ar;if(!a)return null;return {hp:a.hp,armor:a.armor,ammo:a.ammo,mag:AR.mag,reserve:a.reserve,medkits:a.medkits,grenades:a.grenades,reloadUntil:a.reloadUntil,shot:a.shot,damage:a.damage,hits:a.hits,kills:a.kills,hitAt:a.hitAt,hitBy:a.hitBy,hitZone:a.hitZone,live:t-a.liveAt<AR.liveMs};}
const stale=(r,b)=>b.round!==r.round||b.matchKey!==r.matchKey||!Number.isSafeInteger(b.seq)||b.seq<0;
const startReload=(a,t)=>{if(a.ammo<AR.mag&&a.reserve>0&&!a.reloadUntil){a.reloadUntil=t+AR.reloadMs;return true;}return false;};
export function arPing(r,p,b,t){
 const a=p.ar;if(r.rule!=='ar'||!a||!['countdown','active'].includes(r.status))throw Error('รอบยังไม่พร้อม');
 if(b.round!==r.round||b.matchKey!==r.matchKey)throw Error('คำสั่งรอบเก่า');
 if(t-a.pingAt<AR.pingGapMs)return {ok:true};
 a.pingAt=t;if(b.cam===true)a.liveAt=t;return {ok:true};
}
// Armor soaks damage first; the rest hits HP. Returns {hp,armor} actually lost.
function hurt(q,t,by,zone,dmg){
 const a=q.ar,armor=Math.min(a.armor,dmg),hp=Math.min(a.hp,dmg-armor);
 a.armor-=armor;a.hp-=hp;a.damage++;a.hitAt=t;a.hitBy=by;a.hitZone=zone;
 return {hp,armor,total:hp+armor};
}
// Shared target checks for bullets and grenades. Returns {miss:reason} or {q}.
function lockOn(r,p,b,t,position){
 if(b.target==null)return {miss:'no-lock'};
 const q=r.players.find(x=>x.id===b.target);
 if(!q||q.team===p.team||!q.ar||q.ar.hp<=0)return {miss:'bad-target'};
 if(!(Number(b.conf)>=AR.minConf))return {miss:'no-lock'};
 if(t-q.ar.liveAt>=AR.liveMs)return {miss:'opponent-camera-off'};
 // V32: the shooter's camera lock is the proof of a hit. GPS only vetoes a shot when BOTH fixes are fresh and clearly too far apart;
 // a stale/missing fix (indoors, under a roof) no longer turns real hits into misses.
 const pa=position(p.id),pb=position(q.id),d=distanceM(pa,pb,t);
 if(d!==null&&d-pa.accuracy-pb.accuracy>AR.maxRangeM)return {miss:'range'};
 return {q};
}
function guard(r,p,b){
 const a=p.ar;
 if(r.rule!=='ar'||!a||r.status!=='active'||a.hp<=0)throw Error('รอบยังไม่พร้อมหรือคุณถูกกำจัดแล้ว');
 if(stale(r,b)||b.seq<=a.seq)throw Error('คำสั่งรอบเก่าหรือไม่ถูกต้อง');
 a.seq=b.seq;return a;
}
// Returns a result object. Throws only for stale/invalid rounds; "miss" outcomes are normal results.
export function arFire(r,p,b,t,{position=()=>null}={}){
 const a=guard(r,p,b);
 if(b.reload===true){return {ok:true,hit:false,reason:startReload(a,t)?'reload':a.reserve<=0&&a.ammo<AR.mag?'no-ammo':'reload'};}
 if(a.reloadUntil)return {ok:true,hit:false,reason:'reloading'};
 if(a.ammo<=0){return {ok:true,hit:false,reason:startReload(a,t)?'empty':'no-ammo'};}
 if(t<a.nextFire)return {ok:true,hit:false,reason:'throttled'};
 a.ammo--;a.shot++;a.nextFire=t+AR.fireGapMs;if(a.ammo===0)startReload(a,t);
 const miss=reason=>({ok:true,hit:false,reason,ammo:a.ammo,reserve:a.reserve});
 const lk=lockOn(r,p,b,t,position);if(lk.miss)return miss(lk.miss);
 if(!['head','body'].includes(b.zone))return miss('no-lock');
 const q=lk.q,loss=hurt(q,t,p.id,b.zone,b.zone==='head'?AR.head:AR.body);
 a.hits++;if(q.ar.hp<=0)a.kills++;p.score+=loss.total;p.total+=loss.total;
 return {ok:true,hit:true,damage:loss.total,zone:b.zone,targetHp:q.ar.hp,targetArmor:q.ar.armor,killed:q.ar.hp<=0,ammo:a.ammo,reserve:a.reserve};
}
// Items: medkit (heal), grenade (needs lock), weapon swap. Same round/seq protection as firing.
export function arUse(r,p,b,t,{position=()=>null}={}){
 const a=guard(r,p,b);
 if(b.item==='medkit'){
  if(a.medkits<=0)return {ok:true,used:false,reason:'none'};
  if(a.hp>=AR.hp)return {ok:true,used:false,reason:'full'};
  if(t<a.healAt)return {ok:true,used:false,reason:'busy'};
  a.medkits--;a.healAt=t+AR.healGapMs;a.hp=Math.min(AR.hp,a.hp+AR.heal);
  return {ok:true,used:true,item:'medkit',hp:a.hp,medkits:a.medkits};
 }
 if(b.item==='weapon'){
  if(!['ak','m4'].includes(b.weapon))throw Error('อุปกรณ์ไม่ถูกต้อง');
  if(p.weapon===b.weapon)return {ok:true,used:false,reason:'same'};
  p.weapon=b.weapon;a.nextFire=Math.max(a.nextFire,t+AR.switchMs);
  return {ok:true,used:true,item:'weapon',weapon:p.weapon};
 }
 if(b.item==='grenade'){
  if(a.grenades<=0)return {ok:true,used:false,reason:'none'};
  if(t<a.nextFire)return {ok:true,used:false,reason:'throttled'};
  a.grenades--;a.nextFire=t+AR.grenadeGapMs;
  const lk=lockOn(r,p,b,t,position);
  if(lk.miss)return {ok:true,used:true,item:'grenade',hit:false,reason:lk.miss,grenades:a.grenades};
  const q=lk.q,loss=hurt(q,t,p.id,'grenade',AR.grenade);
  a.hits++;if(q.ar.hp<=0)a.kills++;p.score+=loss.total;p.total+=loss.total;
  return {ok:true,used:true,item:'grenade',hit:true,damage:loss.total,zone:'grenade',targetHp:q.ar.hp,targetArmor:q.ar.armor,killed:q.ar.hp<=0,grenades:a.grenades};
 }
 throw Error('ไอเท็มไม่ถูกต้อง');
}
// Finish reloads (draws from reserve ammo). Returns true when a whole team is eliminated.
export function tickAr(r,t){for(const p of r.players){const a=p.ar;if(a?.reloadUntil&&t>=a.reloadUntil){a.reloadUntil=0;const take=Math.min(AR.mag-a.ammo,a.reserve);a.ammo+=take;a.reserve-=take;}}return arEliminated(r);}
export const arEliminated=r=>[0,1].some(team=>!r.players.some(p=>p.team===team&&p.ar?.hp>0));
export function arRoundWinner(r){const hp=[0,1].map(team=>r.players.filter(p=>p.team===team).reduce((s,p)=>s+(p.ar?.hp||0)+(p.ar?.armor||0),0));return hp[0]===hp[1]?null:hp[0]>hp[1]?0:1;}
// Distances shown to a player about their opponents (rounded to 5 m; null when GPS is stale). Only during an active match.
export function arNear(r,me,position,t){
 if(r.rule!=='ar'||!['countdown','active'].includes(r.status))return [];
 const pa=position(me.id);
 return r.players.filter(q=>q.team!==me.team).map(q=>{const d=distanceM(pa,position(q.id),t);return {id:q.id,m:d===null?null:Math.round(d/5)*5};});
}
