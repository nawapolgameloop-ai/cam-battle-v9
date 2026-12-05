// Pure game rules for PRACTICE MODE (virtual drones). No camera analysis here: drones are graphics placed in
// screen space; "hit" means the drone is under the centre crosshair when the player presses FIRE.
export const PRACTICE={
 hp:100,armor:50,mag:30,reserve:120,reloadMs:1400,switchMs:600,fireGapMs:{ak:200,m4:150},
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
export function droneUnderCrosshair(drones,W,H){
 if(!(W>0&&H>0))return null;
 const cx=W/2,cy=H/2;let best=null;
 for(const d of drones){
  if(d.dead)continue;
  const r=d.size*H/2,dist=Math.hypot(d.x*W-cx,d.y*H-cy);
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
