import {randomInt} from 'node:crypto';
import {CATALOG} from './catalog.mjs';
import {WEAPONS,isFree,starterLoadout} from './gamedata.mjs';
export {CATALOG};
export const starter=()=>Object.fromEntries(Object.values(WEAPONS).filter(w=>w.kind==='gun').map(w=>[w.id,starterLoadout()]));
export function makeUid(users){const occupied=new Set(users.map(u=>u.uid));let uid;do{uid=String(randomInt(1000000000000,10000000000000));}while(occupied.has(uid));return uid;}
export function cosmetics(u){const owned=Array.isArray(u.cosmeticOwned)?u.cosmeticOwned.filter(x=>CATALOG.some(c=>c.id===x)):[];const loadouts=starter();for(const weapon of Object.keys(loadouts))for(const kind of Object.keys(loadouts[weapon])){const v=u.loadouts?.[weapon]?.[kind];if(CATALOG.some(c=>c.id===v&&c.kind===kind&&(isFree(c)||owned.includes(v))))loadouts[weapon][kind]=v;}return {owned,loadouts};}
export function updateCosmetic(u,body){if(!u)throw Error('ไม่พบผู้เล่น');const item=CATALOG.find(c=>c.id===body.item);if(!item)throw Error('ไม่พบสินค้า');const {owned,loadouts}=cosmetics(u);
 if(body.operation==='buy'){if(isFree(item)||owned.includes(item.id))throw Error('ซื้อแล้ว');if(!item.enabled)throw Error('สินค้านี้ปิดขายแล้ว');
  if(item.diamondCost){if(!Number.isSafeInteger(u.diamonds)||u.diamonds<item.diamondCost)throw Error('เพชรไม่พอ');u.diamonds-=item.diamondCost;}
  else{if(!Number.isSafeInteger(u.coins)||u.coins<item.cost)throw Error('เหรียญไม่พอ');u.coins-=item.cost;}
  owned.push(item.id);}
 else if(body.operation==='equip'){if(!Object.hasOwn(loadouts,body.weapon))throw Error('ไม่พบอุปกรณ์');if(!isFree(item)&&!owned.includes(item.id))throw Error('ยังไม่ได้ซื้อ');loadouts[body.weapon][item.kind]=item.id;}
 else throw Error('คำสั่งไม่ถูกต้อง');
 u.cosmeticOwned=owned;u.loadouts=loadouts;return cosmetics(u);}
