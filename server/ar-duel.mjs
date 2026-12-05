// AR DUEL — real players, real camera.
// The server never receives images. Each shooter's phone runs person detection ON THE DEVICE and sends only a
// tiny "shot claim" (target id, head/body, confidence). The server owns HP, ammo, reload, fire-rate, round state,
// and rejects claims that are impossible (opponent not live, out of GPS range, wrong round, too fast, empty mag).
import {distanceM} from './proximity.mjs';
export const AR={
 hp:100,mag:30,reloadMs:1400,fireGapMs:340,
 body:10,head:20,minConf:.45,
 liveMs:6000,          // opponent must have pinged with camera ready within this window
 pingGapMs:700,
 maxRangeM:Number(process.env.AR_MAX_RANGE_M)||100, // distance minus both GPS accuracies must be <= this
 roundMs:180000
};
export function resetAr(r){for(const p of r.players)p.ar={hp:AR.hp,ammo:AR.mag,reloadUntil:0,nextFire:0,seq:-1,pingAt:0,liveAt:0,shot:0,damage:0,hits:0,kills:0,hitAt:0,hitBy:null,hitZone:null};}
export function publicAr(p,t){const a=p.ar;if(!a)return null;return {hp:a.hp,ammo:a.ammo,mag:AR.mag,reloadUntil:a.reloadUntil,shot:a.shot,damage:a.damage,hits:a.hits,kills:a.kills,hitAt:a.hitAt,hitBy:a.hitBy,hitZone:a.hitZone,live:t-a.liveAt<AR.liveMs};}
const stale=(r,b)=>b.round!==r.round||b.matchKey!==r.matchKey||!Number.isSafeInteger(b.seq)||b.seq<0;
export function arPing(r,p,b,t){
 const a=p.ar;if(r.rule!=='ar'||!a||!['countdown','active'].includes(r.status))throw Error('รอบยังไม่พร้อม');
 if(b.round!==r.round||b.matchKey!==r.matchKey)throw Error('คำสั่งรอบเก่า');
 if(t-a.pingAt<AR.pingGapMs)return {ok:true};
 a.pingAt=t;if(b.cam===true)a.liveAt=t;return {ok:true};
}
// Returns a result object. Throws only for stale/invalid rounds; "miss" outcomes are normal results.
export function arFire(r,p,b,t,{position=()=>null}={}){
 const a=p.ar;
 if(r.rule!=='ar'||!a||r.status!=='active'||a.hp<=0)throw Error('รอบยังไม่พร้อมหรือคุณถูกกำจัดแล้ว');
 if(stale(r,b)||b.seq<=a.seq)throw Error('คำสั่งรอบเก่าหรือไม่ถูกต้อง');
 a.seq=b.seq;
 if(b.reload===true){if(a.ammo<AR.mag&&!a.reloadUntil)a.reloadUntil=t+AR.reloadMs;return {ok:true,hit:false,reason:'reload'};}
 if(a.reloadUntil)return {ok:true,hit:false,reason:'reloading'};
 if(a.ammo<=0){a.reloadUntil=t+AR.reloadMs;return {ok:true,hit:false,reason:'empty'};}
 if(t<a.nextFire)return {ok:true,hit:false,reason:'throttled'};
 a.ammo--;a.shot++;a.nextFire=t+AR.fireGapMs;if(a.ammo===0)a.reloadUntil=t+AR.reloadMs;
 const miss=reason=>({ok:true,hit:false,reason,ammo:a.ammo});
 if(b.target==null)return miss('no-lock');
 const q=r.players.find(x=>x.id===b.target);
 if(!q||q.team===p.team||!q.ar||q.ar.hp<=0)return miss('bad-target');
 if(!(Number(b.conf)>=AR.minConf)||!['head','body'].includes(b.zone))return miss('no-lock');
 if(t-q.ar.liveAt>=AR.liveMs)return miss('opponent-camera-off');
 const pa=position(p.id),pb=position(q.id),d=distanceM(pa,pb,t);
 if(d===null)return miss('gps');
 if(d-pa.accuracy-pb.accuracy>AR.maxRangeM)return miss('range');
 const loss=Math.min(b.zone==='head'?AR.head:AR.body,q.ar.hp);
 q.ar.hp-=loss;q.ar.damage++;q.ar.hitAt=t;q.ar.hitBy=p.id;q.ar.hitZone=b.zone;
 a.hits++;if(q.ar.hp<=0)a.kills++;p.score+=loss;p.total+=loss;
 return {ok:true,hit:true,damage:loss,zone:b.zone,targetHp:q.ar.hp,killed:q.ar.hp<=0,ammo:a.ammo};
}
// Finish reloads. Returns true when a whole team is eliminated.
export function tickAr(r,t){for(const p of r.players){const a=p.ar;if(a?.reloadUntil&&t>=a.reloadUntil){a.reloadUntil=0;a.ammo=AR.mag;}}return arEliminated(r);}
export const arEliminated=r=>[0,1].some(team=>!r.players.some(p=>p.team===team&&p.ar?.hp>0));
export function arRoundWinner(r){const hp=[0,1].map(team=>r.players.filter(p=>p.team===team).reduce((s,p)=>s+(p.ar?.hp||0),0));return hp[0]===hp[1]?null:hp[0]>hp[1]?0:1;}
// Distances shown to a player about their opponents (rounded to 5 m; null when GPS is stale). Only during an active match.
export function arNear(r,me,position,t){
 if(r.rule!=='ar'||!['countdown','active'].includes(r.status))return [];
 const pa=position(me.id);
 return r.players.filter(q=>q.team!==me.team).map(q=>{const d=distanceM(pa,position(q.id),t);return {id:q.id,m:d===null?null:Math.round(d/5)*5};});
}
