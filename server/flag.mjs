// Capture the flag points: stand inside the radius to take a point; owned points score every second.
import {distanceM} from './proximity.mjs';
export const FLAG={radius:12,hold:8,goal:100,max:5,respawn:3,roundMs:300000};
import {AR_CFG} from './gamedata.mjs';
export const OPTIONS={radius:[8,12,18,25],hold:[5,8,12],respawn:[3,5,10]};
const cfg=r=>({...FLAG,...r.cfg});
export function setConfig(r,b){if(!OPTIONS[b.key]?.includes(b.value))throw Error('ค่าไม่ถูกต้อง');r.cfg={...r.cfg,[b.key]:b.value};}
export function addFlag(r,b,host){
 const spot={lat:Number(b.lat),lon:Number(b.lon)};
 if(!Number.isFinite(spot.lat)||!Number.isFinite(spot.lon))throw Error('ตำแหน่งธงไม่ถูกต้อง');
 const spawn=b.spawn===0||b.spawn===1;
 if(!spawn&&r.spots.length>=FLAG.max)throw Error('ปักได้สูงสุด 5 ธง');
 const at=Date.now(),d=host&&distanceM({...spot,at},{...host,at},at);
 if(d===null||d===undefined||d>500)throw Error('ธงต้องอยู่ห่างหัวห้องไม่เกิน 500 เมตร และต้องเปิด GPS');
 if(spawn)r.spawns[b.spawn]=spot;else r.spots.push(spot);
}
export function resetFlag(r,t){r.simAt=t;r.flagScore=[0,0];for(const p of r.players)p.back=0;r.flags=r.spots.map(s=>({...s,owner:null,by:null,prog:0}));}
export function tickFlag(r,t,position,online){
 const C=cfg(r),dt=Math.min(2,(t-r.simAt)/1000);r.simAt=t;
 // A downed player comes back only after standing at the own team's spawn point.
 for(const p of r.players){
  if(!p.ar||p.ar.hp>0){p.back=0;continue;}
  const q=position(p.id),s=r.spawns?.[p.team];
  const home=s&&q&&online(p.id)&&t-q.at<=10000&&q.accuracy<=30&&distanceM({...s,at:t},q,t)<=C.radius;
  p.back=home?(p.back||0)+dt:0;
  if(p.back>=C.respawn){Object.assign(p.ar,{hp:AR_CFG.hp,armor:AR_CFG.armor,ammo:AR_CFG.mag,reserve:AR_CFG.reserve,reloadUntil:0});p.back=0;}
 }
 for(const f of r.flags){
  const inside=r.players.filter(p=>{const q=position(p.id);if(p.ar?.hp<=0||!online(p.id)||!q||t-q.at>10000||q.accuracy>30)return false;return distanceM({...f,at:t},q,t)<=C.radius;});
  const teams=[...new Set(inside.map(p=>p.team))];
  if(teams.length===1&&teams[0]!==f.owner){
   if(f.by!==teams[0]){f.by=teams[0];f.prog=0;}
   f.prog+=dt;
   if(f.prog>=C.hold){f.owner=f.by;f.by=null;f.prog=0;for(const p of inside){p.score+=10;p.total+=10;}}
  }else if(teams.length<2){f.by=null;f.prog=0;}
  if(f.owner!==null)r.flagScore[f.owner]+=dt;
 }
 return r.flagScore.some(s=>s>=FLAG.goal);
}
export const flagWinner=r=>{const [a,b]=r.flagScore.map(Math.floor);return a===b?null:a>b?0:1;};
export const publicFlag=r=>({spots:r.spots,spawns:r.spawns||[null,null],respawn:FLAG.respawn,state:r.flags||[],score:(r.flagScore||[0,0]).map(s=>Math.min(FLAG.goal,Math.floor(s))),radius:cfg(r).radius,hold:cfg(r).hold,goal:FLAG.goal});
