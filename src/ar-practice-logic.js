// Pure game rules for PRACTICE MODE (virtual drones). No camera analysis here: drones are graphics placed in
// screen space; "hit" means the drone is under the centre crosshair when the player presses FIRE.
export const PRACTICE={
 hp:100,armor:50,mag:30,reserve:120,reloadMs:2400,switchMs:600,fireGapMs:{ak:200,m4:150},
 roundMs:120000,maxDrones:3,spawnGapMs:1800,droneHp:100,body:34,core:60,killScore:50,coreBonus:20,
 droneDamage:5,droneFireGapMs:3000,telegraphMs:600,
 crossSlackPx:12,coreFrac:.32
};
const rnd=(a,b)=>a+Math.random()*(b-a);
// x,y are fractions of the screen (0..1) of the drone centre; size is a fraction of the screen height.
export function spawnDrone(id,now,rand=rnd){
 const dir=rand(0,1)<.5?-1:1;
 return {id,x:rand(.18,.82),y:rand(.3,.64),vx:dir*rand(.04,.1),vy:rand(-.025,.025),size:rand(.15,.24),hp:PRACTICE.droneHp,dead:false,diedAt:0,hitAt:0,aim:false,fireAt:now+1200+rand(0,PRACTICE.droneFireGapMs)};
}
export function stepDrone(d,dt,now){
 if(d.dead)return;
 d.x+=d.vx*dt;d.y+=d.vy*dt+Math.sin(now/520+d.id*1.7)*.012*dt*8;
 if(d.x<.14){d.x=.14;d.vx=Math.abs(d.vx);}if(d.x>.86){d.x=.86;d.vx=-Math.abs(d.vx);}
 if(d.y<.28){d.y=.28;d.vy=Math.abs(d.vy);}if(d.y>.68){d.y=.68;d.vy=-Math.abs(d.vy);}
}
// Returns {drone,zone:'core'|'body'} for the drone under the crosshair (nearest centre wins), or null.
// Pixel geometry of a drone: world-anchored drones carry px/py/pr (set each frame from the phone's orientation);
// screen-space drones use fractions of the screen.
export const droneGeo=(d,W,H)=>Number.isFinite(d.px)?{x:d.px,y:d.py,r:d.pr,vis:d.vis!==false}:{x:d.x*W,y:d.y*H,r:d.size*H/2,vis:true};
// World-anchored drone: az/el in radians (relative yaw chosen at round start), angular diameter `ang` in degrees.
export function spawnWorldDrone(id,now,az0,rand=rnd){
 const sgn=rand(0,1)<.5?-1:1;
 return {id,world:true,az:az0+rand(-.8,.8),el:rand(.0,.36),el0:0,waz:sgn*rand(.05,.14),ang:rand(8,12),hp:PRACTICE.droneHp,dead:false,diedAt:0,hitAt:0,aim:false,fireAt:now+1200+rand(0,PRACTICE.droneFireGapMs),px:NaN,py:NaN,pr:NaN,vis:false};
}
export function stepWorldDrone(d,dt,now){
 if(d.dead)return;
 if(!d.el0)d.el0=d.el;
 d.az+=d.waz*dt;d.el=d.el0+Math.sin(now/700+d.id*1.3)*.035;
}
export function droneUnderCrosshair(drones,W,H){
 if(!(W>0&&H>0))return null;
 const cx=W/2,cy=H/2;let best=null;
 for(const d of drones){
  if(d.dead)continue;
  const g=droneGeo(d,W,H);if(!g.vis)continue;
  const r=g.r,dist=Math.hypot(g.x-cx,g.y-cy);
  if(dist>r*.92+PRACTICE.crossSlackPx)continue;
  if(!best||dist<best.dist)best={drone:d,dist,r};
 }
 return best?{drone:best.drone,zone:best.dist<=best.r*PRACTICE.coreFrac+PRACTICE.crossSlackPx*.5?'core':'body'}:null;
}
// Armor soaks damage first, the rest hits HP. Returns the total actually lost.
export function applyPlayerDamage(g,dmg){
 const a=Math.min(g.armor,dmg),h=Math.min(g.hp,dmg-a);
 g.armor-=a;g.hp-=h;g.damageTaken=(g.damageTaken||0)+a+h;return a+h;
}
