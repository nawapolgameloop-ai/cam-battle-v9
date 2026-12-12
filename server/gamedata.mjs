// Single source of truth for every admin-editable game value.
// Pure module (no node: imports) because the browser bundle imports CATALOG through catalog.mjs.
// Objects below are LIVE: applyConfig() mutates them in place so every importer sees edits immediately.

export const DEFAULT_WEAPONS=[
 {id:'ak',label:'AK',kind:'gun',damage:26,cooldown:300,mag:35,reserve:70,reload:1600,price:0,diamondPrice:0,enabled:true,image:'/armory/ak.webp',description:'CLASSIC / DEFAULT',sort:1},
 {id:'m4',label:'M4',kind:'gun',damage:20,cooldown:230,mag:35,reserve:70,reload:1400,price:0,diamondPrice:0,enabled:true,image:'/armory/m16.webp',description:'TACTICAL / DEFAULT',sort:2},
 {id:'knife',label:'KNIFE',kind:'melee',damage:30,cooldown:700,mag:0,reserve:0,reload:0,price:0,diamondPrice:0,enabled:true,image:'',description:'MELEE',sort:3}
];
export const DEFAULT_ITEMS=[
 {id:'classic',kind:'skin',name:'Classic',cost:0,diamondCost:0,color:'#75867d',glyph:'',enabled:true},
 {id:'jade',kind:'skin',name:'Jade',cost:25,diamondCost:0,color:'#67c5a0',glyph:'',enabled:true},
 {id:'carbon',kind:'skin',name:'Carbon',cost:35,diamondCost:0,color:'#53677c',glyph:'',enabled:true},
 {id:'amber',kind:'skin',name:'Amber',cost:45,diamondCost:0,color:'#d5a34c',glyph:'',enabled:true},
 {id:'none',kind:'sticker',name:'ไม่มีสติกเกอร์',cost:0,diamondCost:0,color:'',glyph:'',enabled:true},
 {id:'star',kind:'sticker',name:'Star',cost:10,diamondCost:0,color:'',glyph:'★',enabled:true},
 {id:'bolt',kind:'sticker',name:'Bolt',cost:15,diamondCost:0,color:'',glyph:'ϟ',enabled:true},
 {id:'crest',kind:'sticker',name:'Crest',cost:20,diamondCost:0,color:'',glyph:'◆',enabled:true},
 {id:'standard',kind:'trim',name:'Standard',cost:0,diamondCost:0,color:'',glyph:'',enabled:true},
 {id:'redot',kind:'trim',name:'Red Dot · ตกแต่ง',cost:15,diamondCost:0,color:'',glyph:'',enabled:true},
 ...[2,3,4,5,6,8].map(n=>({id:'x'+n,kind:'trim',name:'X'+n+' · ตกแต่ง',cost:10+n*5,diamondCost:0,color:'',glyph:'',enabled:true}))
];
export const DEFAULT_RULES={hp:100,armorCost:50,armorReduction:0.5,countdownMs:10000,roundMs:300000,winReward:35,lossReward:10,drawReward:15,startCoins:100,startDiamonds:0};
export const DEFAULT_XP={perLevel:50,win:25,loss:10,draw:15};
export const DEFAULT_ARCADE={scoreValues:[15,17,20,21,40]};
export const DEFAULT_AR={hp:100,armor:50,mag:30,reserve:120,reloadMs:2400,fireGapMs:340,body:10,head:20,minConf:.3,medkits:2,heal:30,healGapMs:1500,grenades:1,grenade:35,grenadeGapMs:1200,switchMs:600,liveMs:10000,pingGapMs:700,maxRangeM:Number(globalThis.process?.env?.AR_MAX_RANGE_M)||100,roundMs:180000};

export const RULES={...DEFAULT_RULES};
export const XP={...DEFAULT_XP};
export const SCORE_VALUES=[...DEFAULT_ARCADE.scoreValues];
export const AR_CFG={...DEFAULT_AR};
export const WEAPONS={};
export const CATALOG=[];

const clone=v=>JSON.parse(JSON.stringify(v));
const fail=m=>{throw Error(m);};
function num(v,min,max,label,{int=true}={}){const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(int&&!Number.isInteger(n)))fail(`${label} ต้องเป็นตัวเลข ${min}–${max}`);return n;}
const ID=/^[a-z0-9][a-z0-9_-]{1,23}$/;
const cleanId=(v,label)=>{if(typeof v!=='string'||!ID.test(v))fail(`${label}: รหัสต้องเป็น a-z 0-9 _ - ยาว 2–24 ตัว`);return v;};
const text=(v,max,label,{required=true}={})=>{const s=typeof v==='string'?v.trim():'';if(required&&!s)fail(`${label} ห้ามว่าง`);if(s.length>max)fail(`${label} ยาวเกิน ${max} ตัวอักษร`);return s;};
const IMAGE=/^(\/[A-Za-z0-9._\/-]{1,120}|https:\/\/[^\s"'<>\\]{1,200})$/;

export function cleanWeapon(w){
 if(!w||typeof w!=='object')fail('ข้อมูลอาวุธไม่ถูกต้อง');
 const kind=w.kind==='melee'?'melee':'gun';
 const out={id:cleanId(w.id,'อาวุธ'),label:text(w.label,24,'ชื่ออาวุธ'),kind,damage:num(w.damage,1,1000,'ดาเมจ'),cooldown:num(w.cooldown,30,5000,'คูลดาวน์ (ms)'),
  mag:0,reserve:0,reload:0,price:num(w.price??0,0,10000000,'ราคา (เหรียญ)'),diamondPrice:num(w.diamondPrice??0,0,1000000,'ราคา (เพชร)'),enabled:w.enabled!==false,
  image:'',description:text(w.description,60,'คำอธิบาย',{required:false}),sort:num(w.sort??100,0,9999,'ลำดับ')};
 if(kind==='gun'){out.mag=num(w.mag,1,500,'ขนาดแม็ก');out.reserve=num(w.reserve??0,0,5000,'กระสุนสำรอง');out.reload=num(w.reload,100,15000,'เวลารีโหลด (ms)');}
 if(w.image){if(typeof w.image!=='string'||!IMAGE.test(w.image))fail('ที่อยู่รูปต้องขึ้นต้นด้วย / หรือ https://');out.image=w.image;}
 return out;
}
export function cleanItem(c){
 if(!c||typeof c!=='object')fail('ข้อมูลไอเท็มไม่ถูกต้อง');
 if(!['skin','sticker','trim'].includes(c.kind))fail('ประเภทไอเท็มต้องเป็น skin / sticker / trim');
 const out={id:cleanId(c.id,'ไอเท็ม'),kind:c.kind,name:text(c.name,40,'ชื่อไอเท็ม'),cost:num(c.cost??0,0,10000000,'ราคา (เหรียญ)'),diamondCost:num(c.diamondCost??0,0,1000000,'ราคา (เพชร)'),color:'',glyph:'',enabled:c.enabled!==false};
 if(out.cost&&out.diamondCost)fail('ตั้งราคาได้อย่างใดอย่างหนึ่ง: เหรียญ หรือ เพชร');
 if(c.kind==='skin'){if(c.color&&!/^#[0-9a-fA-F]{6}$/.test(c.color))fail('สีต้องเป็นรูปแบบ #RRGGBB');out.color=c.color||'#75867d';}
 if(c.kind==='sticker'){const g=typeof c.glyph==='string'?c.glyph.trim():'';if([...g].length>2)fail('สัญลักษณ์ใส่ได้ไม่เกิน 2 ตัว');out.glyph=g;}
 return out;
}
const fields=(src,def,spec,label)=>{const out={};for(const [k,[min,max,int=true]] of Object.entries(spec))out[k]=num(src?.[k]??def[k],min,max,`${label}.${k}`,{int});return out;};
export const RULE_SPEC={hp:[1,10000],armorCost:[0,100000],armorReduction:[0,0.95,false],countdownMs:[3000,60000],roundMs:[30000,3600000],winReward:[0,1000000],lossReward:[0,1000000],drawReward:[0,1000000],startCoins:[0,100000000],startDiamonds:[0,100000000]};
export const XP_SPEC={perLevel:[1,100000],win:[0,100000],loss:[0,100000],draw:[0,100000]};
export const AR_SPEC={hp:[1,1000],armor:[0,1000],mag:[1,200],reserve:[0,1000],reloadMs:[200,10000],fireGapMs:[50,3000],body:[1,500],head:[1,1000],minConf:[0.05,0.99,false],medkits:[0,20],heal:[1,1000],healGapMs:[100,20000],grenades:[0,10],grenade:[1,1000],grenadeGapMs:[100,20000],switchMs:[0,5000],liveMs:[1000,60000],pingGapMs:[100,10000],maxRangeM:[10,5000],roundMs:[30000,900000]};

export function buildConfig(input={},base=currentConfig()){
 const cfg={};
 const weapons=Array.isArray(input.weapons)?input.weapons:base.weapons;
 if(weapons.length>40)fail('อาวุธมากสุด 40 รายการ');
 cfg.weapons=weapons.map(cleanWeapon);if(new Set(cfg.weapons.map(w=>w.id)).size!==cfg.weapons.length)fail('รหัสอาวุธซ้ำกัน');
 if(!cfg.weapons.some(w=>w.kind==='gun'&&w.enabled&&!w.price&&!w.diamondPrice))fail('ต้องมีปืนที่เปิดใช้งานและแจกฟรีอย่างน้อย 1 กระบอก');
 const items=Array.isArray(input.items)?input.items:base.items;
 if(items.length>300)fail('ไอเท็มมากสุด 300 รายการ');
 cfg.items=items.map(cleanItem);if(new Set(cfg.items.map(c=>c.id)).size!==cfg.items.length)fail('รหัสไอเท็มซ้ำกัน');
 for(const kind of ['skin','sticker','trim'])if(!cfg.items.some(c=>c.kind===kind&&!c.cost&&!c.diamondCost&&c.enabled))fail(`ต้องมี ${kind} แบบฟรีที่เปิดใช้งานอย่างน้อย 1 รายการ`);
 cfg.rules=fields(input.rules,base.rules,RULE_SPEC,'rules');
 cfg.xp=fields(input.xp,base.xp,XP_SPEC,'xp');
 cfg.ar=fields(input.ar,base.ar,AR_SPEC,'ar');
 const sv=input.arcade?.scoreValues??base.arcade.scoreValues;
 if(!Array.isArray(sv)||sv.length!==5)fail('คะแนนเป้าหมายต้องมี 5 ค่า');
 cfg.arcade={scoreValues:sv.map((v,i)=>num(v,1,100000,`คะแนนเป้าหมาย #${i+1}`))};
 return cfg;
}
export function applyConfig(cfg){
 const c=buildConfig(cfg,defaultConfig());
 for(const k of Object.keys(WEAPONS))delete WEAPONS[k];
 for(const w of [...c.weapons].sort((a,b)=>a.sort-b.sort))WEAPONS[w.id]={...w};
 CATALOG.length=0;CATALOG.push(...c.items.map(i=>({...i})));
 Object.assign(RULES,c.rules);Object.assign(XP,c.xp);Object.assign(AR_CFG,c.ar);
 SCORE_VALUES.length=0;SCORE_VALUES.push(...c.arcade.scoreValues);
 return currentConfig();
}
export const defaultConfig=()=>({weapons:clone(DEFAULT_WEAPONS),items:clone(DEFAULT_ITEMS),rules:clone(DEFAULT_RULES),xp:clone(DEFAULT_XP),ar:clone(DEFAULT_AR),arcade:clone(DEFAULT_ARCADE)});
export function currentConfig(){return {weapons:Object.values(WEAPONS).map(w=>({...w})),items:CATALOG.map(i=>({...i})),rules:{...RULES},xp:{...XP},ar:{...AR_CFG},arcade:{scoreValues:[...SCORE_VALUES]}};}
// What the game client may see (no secrets here; weapon balance is already visible in play).
export function publicConfig(){const c=currentConfig();return {weapons:c.weapons.filter(w=>w.enabled),items:c.items.filter(i=>i.enabled),rules:{hp:c.rules.hp,armorCost:c.rules.armorCost,roundMs:c.rules.roundMs,winReward:c.rules.winReward}};}

export const isFree=x=>!x.price&&!x.diamondPrice&&!x.cost&&!x.diamondCost;
export const gunIds=({enabledOnly=true}={})=>Object.values(WEAPONS).filter(w=>w.kind==='gun'&&(!enabledOnly||w.enabled)).map(w=>w.id);
export const isGun=id=>WEAPONS[id]?.kind==='gun'&&WEAPONS[id].enabled;
export function ownedWeaponIds(u){
 const bought=new Set(Array.isArray(u?.weaponsOwned)?u.weaponsOwned:[]);
 return Object.values(WEAPONS).filter(w=>w.enabled&&(isFree(w)||bought.has(w.id))).map(w=>w.id);
}
export const ownedGunIds=u=>ownedWeaponIds(u).filter(id=>WEAPONS[id].kind==='gun');
export const freshAmmo=ids=>Object.fromEntries(ids.filter(id=>WEAPONS[id]?.kind==='gun').map(id=>[id,{mag:WEAPONS[id].mag,reserve:WEAPONS[id].reserve,reloadUntil:0}]));
export const starterLoadout=()=>{const first=kind=>CATALOG.find(c=>c.kind===kind&&isFree(c)&&c.enabled)?.id||CATALOG.find(c=>c.kind===kind&&isFree(c))?.id;return {skin:first('skin'),sticker:first('sticker'),trim:first('trim')};};

applyConfig(defaultConfig());
