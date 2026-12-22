// Rejects position jumps no runner could make. Uses server receive time, never the phone's clock.
import {distanceM} from './proximity.mjs';
export const MAX_SPEED=12,SLACK=20;
export function createGpsGuard(){const last=new Map();return (id,pos,now=Date.now())=>{const p=last.get(id);
 if(p){const d=distanceM({...p.pos,at:now},{...pos,at:now},now);if(d-p.pos.accuracy-pos.accuracy>MAX_SPEED*(now-p.seen)/1000+SLACK)return false;}
 last.set(id,{pos,seen:now});return true;};}
