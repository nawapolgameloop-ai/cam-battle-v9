// Game balance edited in /admin (weapons, shop items). Fetched from the backend and applied in place to the shared live objects.
import {CATALOG,WEAPONS} from '../server/gamedata.mjs';
import {endpoint} from './api';
const FALLBACK_IMAGE={ak:'/armory/ak.webp',m4:'/armory/m16.webp'};
export const weaponImage=id=>WEAPONS[id]?.image||FALLBACK_IMAGE[id]||'';
export const weaponLabel=id=>WEAPONS[id]?.label||String(id).toUpperCase();
export const gunList=()=>Object.values(WEAPONS).filter(w=>w.kind==='gun'&&w.enabled).sort((a,b)=>a.sort-b.sort);
export const priceText=w=>w.diamondPrice?`${w.diamondPrice} เพชร`:w.price?`${w.price} เหรียญ`:'ฟรี';
export async function loadLiveConfig(){
 try{const r=await fetch(endpoint('config'),{cache:'no-store'});if(!r.ok)return false;const {config}=await r.json();if(!config||!Array.isArray(config.weapons)||!Array.isArray(config.items))return false;
  for(const k of Object.keys(WEAPONS))delete WEAPONS[k];for(const w of config.weapons)WEAPONS[w.id]={...w};
  CATALOG.length=0;CATALOG.push(...config.items);return true;}catch{return false;}
}
