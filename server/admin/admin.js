'use strict';
// FaceShooter admin UI. No framework, no innerHTML: every value (including player names) goes in through textContent => no XSS.
const KEY='fs-admin-token',$app=document.getElementById('app');
const hashToken=(location.hash.match(/^#t=([a-f0-9]{64})$/)||[])[1];if(hashToken){sessionStorage.setItem(KEY,hashToken);history.replaceState(null,'',location.pathname);}
const S={token:sessionStorage.getItem(KEY)||'',name:'',page:'dash',cfg:null,defaults:null,meta:null,uq:'',up:0,timer:null,menu:false};
const fmt=n=>Number(n||0).toLocaleString('th-TH');
const when=t=>t?new Date(t).toLocaleString('th-TH'):'—';
function h(tag,props,...kids){const e=document.createElement(tag);let value;for(const [k,v] of Object.entries(props||{})){if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='value')value=v;else if(k==='checked')e.checked=!!v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v);}for(const c of kids.flat(Infinity)){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)));}if(value!==undefined)e.value=value;return e;}
function toast(msg,err){const t=h('div',{class:'toast '+(err?'err':'ok'),role:'status'},msg);document.body.append(t);setTimeout(()=>t.remove(),err?5000:2200);}
async function api(route,body){
 const res=await fetch('/api/admin/'+route,{method:body===undefined?'GET':'POST',headers:{...(S.token?{Authorization:'Bearer '+S.token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 let data={};try{data=await res.json();}catch{}
 if(res.status===401&&route!=='login'){logout(true);throw Error(data.message||'หมดเวลา เข้าสู่ระบบใหม่');}
 if(!res.ok)throw Error(data.message||'เกิดข้อผิดพลาด ('+res.status+')');
 return data;
}
const run=async(fn,okMsg)=>{try{const r=await fn();if(okMsg)toast(okMsg);return r;}catch(e){toast(e.message,true);return null;}};
function logout(silent){if(!silent&&S.token)api('logout',{}).catch(()=>{});S.token='';sessionStorage.removeItem(KEY);clearInterval(S.timer);render();}

// ---------- form helpers ----------
function field(spec,val){
 const id='f_'+spec.key+Math.random().toString(36).slice(2,6);let input;
 if(spec.type==='select')input=h('select',{id,value:val},spec.options.map(([v,l])=>h('option',{value:v},l)));
 else if(spec.type==='check')input=h('input',{id,type:'checkbox',checked:!!val});
 else if(spec.type==='textarea')input=h('textarea',{id,rows:3,value:val??''});
 else if(spec.type==='color')input=h('input',{id,type:'color',value:val||'#75867d'});
 else if(spec.type==='number')input=h('input',{id,type:'number',min:spec.min,max:spec.max,step:spec.step||1,value:val??0,inputmode:'decimal'});
 else input=h('input',{id,type:'text',maxlength:spec.max||80,value:val??'',autocomplete:'off',spellcheck:'false'});
 if(spec.disabled)input.disabled=true;
 const el=h('div',{class:'f'+(spec.wide?' wide':'')+(spec.type==='check'?' chk':'')},spec.type==='check'?[input,h('label',{for:id},spec.label)]:[h('label',{for:id},spec.label),input],spec.hint?h('small',{},spec.hint):null);
 const get=()=>spec.type==='check'?input.checked:spec.type==='number'?(input.value===''?NaN:Number(input.value)):input.value;
 return {el,input,get,spec};
}
function form(specs,values){const fs=specs.map(s=>field(s,values?.[s.key]));return {el:h('div',{class:'form'},fs.map(f=>f.el)),fields:fs,read(){return Object.fromEntries(fs.map(f=>[f.spec.key,f.get()]));}};}
function modal(title,body,actions){
 const close=()=>ov.remove();const ov=h('div',{class:'overlay',onmousedown:e=>{if(e.target===ov)close();}},h('div',{class:'modal',role:'dialog','aria-modal':'true'},h('header',{},h('h2',{},title),h('button',{class:'btn sm',onclick:close,'aria-label':'ปิด'},'✕')),body,actions?h('footer',{},actions(close)):null));
 document.body.append(ov);return close;
}
const confirmBox=msg=>window.confirm(msg);

// ---------- field specs ----------
const WEAPON_SPEC=[
 {key:'id',label:'รหัสอาวุธ (ID)',hint:'a-z 0-9 _ - ยาว 2–24 ตัว แก้ภายหลังไม่ได้'},
 {key:'label',label:'ชื่อที่แสดง'},
 {key:'kind',label:'ประเภท',type:'select',options:[['gun','ปืน'],['melee','อาวุธระยะประชิด']]},
 {key:'damage',label:'ดาเมจ',type:'number',min:1,max:1000},
 {key:'cooldown',label:'ความถี่ยิง (ms ต่อนัด)',type:'number',min:30,max:5000},
 {key:'mag',label:'กระสุนต่อแม็ก',type:'number',min:1,max:500,gun:1},
 {key:'reserve',label:'กระสุนสำรอง',type:'number',min:0,max:5000,gun:1},
 {key:'reload',label:'เวลารีโหลด (ms)',type:'number',min:100,max:15000,gun:1},
 {key:'price',label:'ราคา (เหรียญ)',type:'number',min:0,hint:'0 = แจกฟรี'},
 {key:'diamondPrice',label:'ราคา (เพชร)',type:'number',min:0,hint:'ถ้ากรอก จะตัดเพชรแทนเหรียญ'},
 {key:'sort',label:'ลำดับการแสดง',type:'number',min:0,max:9999},
 {key:'image',label:'รูปอาวุธ (URL)',hint:'/armory/ชื่อไฟล์.webp หรือ https://…',max:200},
 {key:'description',label:'คำอธิบายสั้น',wide:1,max:60},
 {key:'enabled',label:'เปิดใช้งาน / วางขาย',type:'check'}
];
const ITEM_SPEC=[
 {key:'id',label:'รหัสไอเท็ม (ID)',hint:'แก้ภายหลังไม่ได้'},
 {key:'name',label:'ชื่อที่แสดง',max:40},
 {key:'kind',label:'ประเภท',type:'select',options:[['skin','สกิน (สี)'],['sticker','สติกเกอร์'],['trim','ธีมอุปกรณ์']]},
 {key:'cost',label:'ราคา (เหรียญ)',type:'number',min:0,hint:'0 = ฟรี'},
 {key:'diamondCost',label:'ราคา (เพชร)',type:'number',min:0,hint:'ตั้งเหรียญหรือเพชรอย่างใดอย่างหนึ่ง'},
 {key:'color',label:'สี (เฉพาะสกิน)',type:'color'},
 {key:'glyph',label:'สัญลักษณ์ (เฉพาะสติกเกอร์)',hint:'อักขระ 1–2 ตัว เช่น ★',max:4},
 {key:'enabled',label:'เปิดขาย',type:'check'}
];
const RULES_SPEC=[
 {key:'hp',label:'HP เริ่มต้น',type:'number',min:1},{key:'armorCost',label:'ราคาเกราะ (เหรียญ)',type:'number',min:0},{key:'armorReduction',label:'เกราะลดดาเมจ (0–0.95)',type:'number',step:0.05,min:0,max:0.95},
 {key:'countdownMs',label:'นับถอยหลังก่อนเริ่ม (ms)',type:'number',min:3000},{key:'roundMs',label:'เวลาต่อรอบ (ms)',type:'number',min:30000},
 {key:'winReward',label:'รางวัลชนะ (เหรียญ)',type:'number',min:0},{key:'lossReward',label:'รางวัลแพ้ (เหรียญ)',type:'number',min:0},{key:'drawReward',label:'รางวัลเสมอ (เหรียญ)',type:'number',min:0},
 {key:'startCoins',label:'เหรียญเริ่มต้นบัญชีใหม่',type:'number',min:0},{key:'startDiamonds',label:'เพชรเริ่มต้นบัญชีใหม่',type:'number',min:0}];
const XP_SPEC=[{key:'perLevel',label:'XP ต่อเลเวล (เลเวล N ใช้ N × ค่านี้)',type:'number',min:1},{key:'win',label:'XP เมื่อชนะ',type:'number',min:0},{key:'loss',label:'XP เมื่อแพ้',type:'number',min:0},{key:'draw',label:'XP เมื่อเสมอ',type:'number',min:0}];
const AR_SPEC=[
 {key:'hp',label:'HP',type:'number',min:1},{key:'armor',label:'เกราะ',type:'number',min:0},{key:'mag',label:'แม็กกระสุน',type:'number',min:1},{key:'reserve',label:'กระสุนสำรอง',type:'number',min:0},
 {key:'reloadMs',label:'รีโหลด (ms)',type:'number',min:200},{key:'fireGapMs',label:'ช่วงห่างการยิง (ms)',type:'number',min:50},{key:'body',label:'ดาเมจลำตัว',type:'number',min:1},{key:'head',label:'ดาเมจหัว',type:'number',min:1},
 {key:'minConf',label:'ความมั่นใจขั้นต่ำการล็อก (0.05–0.99)',type:'number',step:0.05,min:0.05,max:0.99},{key:'medkits',label:'จำนวนชุดปฐมพยาบาล',type:'number',min:0},{key:'heal',label:'ฮีลต่อครั้ง',type:'number',min:1},{key:'healGapMs',label:'คูลดาวน์ฮีล (ms)',type:'number',min:100},
 {key:'grenades',label:'จำนวนระเบิด',type:'number',min:0},{key:'grenade',label:'ดาเมจระเบิด',type:'number',min:1},{key:'grenadeGapMs',label:'คูลดาวน์ระเบิด (ms)',type:'number',min:100},{key:'switchMs',label:'หน่วงเวลาเปลี่ยนปืน (ms)',type:'number',min:0},
 {key:'liveMs',label:'หน้าต่างกล้องคู่ต่อสู้ยังสด (ms)',type:'number',min:1000},{key:'pingGapMs',label:'ช่วงห่าง ping (ms)',type:'number',min:100},{key:'maxRangeM',label:'ระยะ GPS สูงสุด (เมตร)',type:'number',min:10},{key:'roundMs',label:'เวลาต่อรอบ AR (ms)',type:'number',min:30000}];
const TARGET_NAMES=['เป้าแบบ 1','เป้าแบบ 2','เป้าแบบ 3','เป้าแบบ 4','เป้าพิเศษ'];

// ---------- screens ----------
const PAGES=[['dash','▦','แดชบอร์ด'],['weapons','⌖','อาวุธ / ปืน'],['items','◆','สกิน / ไอเท็ม'],['users','☻','ผู้เล่น'],['rules','⚖','กติกา & รางวัล'],['ar','◎','AR Duel'],['arcade','✪','เป้าหมาย & XP'],['data','⇅','สำรอง / นำเข้า'],['audit','☰','บันทึกการทำงาน'],['account','⚿','บัญชีแอดมิน']];
function render(){
 clearInterval(S.timer);$app.replaceChildren();
 if(!S.token)return $app.append(loginView());
 const side=h('aside',{class:'side'+(S.menu?' open':'')},h('div',{class:'logo'},h('i',{},'◎'),h('div',{},'FACE',h('span',{},'SHOOTER'))),PAGES.map(([id,ic,label])=>h('button',{class:'nav'+(S.page===id?' on':''),onclick:()=>{S.page=id;S.menu=false;render();}},h('b',{},ic),label)),h('div',{class:'grow'}),h('div',{class:'me'},'เข้าสู่ระบบ: ',h('b',{},S.name||'admin')),h('button',{class:'btn',onclick:()=>logout()},'ออกจากระบบ'));
 const main=h('main',{class:'main'});
 $app.append(h('div',{class:'shell'},side,main));
 const title=PAGES.find(p=>p[0]===S.page)[2];
 main.append(h('div',{class:'top'},h('button',{class:'btn menu-btn',onclick:()=>{S.menu=!S.menu;render();},'aria-label':'เมนู'},'☰'),h('h1',{},title),h('div',{class:'grow'})));
 const body=h('div',{});main.append(body);
 ({dash:dashView,weapons:weaponsView,items:itemsView,users:usersView,rules:b=>settingsView(b,'rules','กติกาการแข่งขันและรางวัล',RULES_SPEC),ar:b=>settingsView(b,'ar','ค่า AR Duel (ยิงกันจริงผ่านกล้อง)',AR_SPEC),arcade:arcadeView,data:dataView,audit:auditView,account:accountView}[S.page])(body);
}
function loginView(){
 const u=h('input',{type:'text',autocomplete:'username',required:true,placeholder:'ชื่อผู้ใช้'}),p=h('input',{type:'password',autocomplete:'current-password',required:true,placeholder:'รหัสผ่าน'}),btn=h('button',{class:'btn pri',type:'submit'},'เข้าสู่ระบบ');
 const f=h('form',{class:'card',onsubmit:async e=>{e.preventDefault();btn.disabled=true;const r=await run(()=>api('login',{username:u.value.trim(),password:p.value}));btn.disabled=false;if(r){S.token=r.token;S.name=r.name;sessionStorage.setItem(KEY,r.token);await loadConfig();S.page='dash';render();}else p.value='';}},h('div',{class:'logo'},h('i',{},'◎'),h('div',{},'FACE',h('span',{},'SHOOTER'),' · ADMIN')),h('p',{class:'muted'},'สำหรับผู้ดูแลระบบเท่านั้น'),u,p,btn);
 return h('div',{class:'login'},f);
}
async function loadConfig(){const r=await api('config');S.cfg=r.config;S.defaults=r.defaults;S.meta=r.meta;}
const applyPayload=r=>{if(r.config){S.cfg=r.config;S.defaults=r.defaults;S.meta=r.meta;}};

async function dashView(box){
 const draw=async()=>{const o=await api('overview').catch(e=>{toast(e.message,true);return null;});if(!o)return;const m=o.mongo||{};
  box.replaceChildren(
   h('div',{class:'grid g4'},[['ผู้เล่นทั้งหมด',fmt(o.stats.users)],['ออนไลน์ตอนนี้',fmt(o.online)],['แมตช์ที่กำลังเล่น',fmt(o.matches)],['เหรียญรวมในระบบ',fmt(o.stats.coins)],['เพชรรวมในระบบ',fmt(o.stats.diamonds)],['บัญชีที่ถูกระงับ',fmt(o.stats.banned)]].map(([l,v])=>h('div',{class:'card stat'},h('b',{},v),h('span',{},l)))),
   h('div',{class:'grid g2',style:'margin-top:14px'},
    h('div',{class:'card'},h('h3',{},'ฐานข้อมูล'),h('p',{class:o.persistence==='mongodb'&&m.healthy!==false?'ok':'bad',style:'margin:6px 0 10px;font-weight:800'},o.persistence==='mongodb'?(m.healthy!==false?'● MongoDB เชื่อมต่ออยู่':'● MongoDB มีปัญหา'):'● ไม่ได้ต่อ MongoDB (โหมดทดสอบ)'),
     h('dl',{class:'kv'},[['Database',m.database||'—'],['users',m.collections?fmt(m.collections.users):'—'],['friends',m.collections?fmt(m.collections.friends):'—'],['audit',m.collections?fmt(m.collections.audit):'—'],['เขียนล่าสุด',when(m.lastWriteAt)],['จำนวนเอกสารที่เขียนรวม',fmt(m.writes)]].flatMap(([k,v])=>[h('dt',{},k),h('dd',{},v)]))),
    h('div',{class:'card'},h('h3',{},'เซิร์ฟเวอร์ & เวอร์ชัน config'),h('dl',{class:'kv',style:'margin-top:8px'},[['Config revision','#'+o.configRev],['แก้ไขล่าสุดโดย',S.meta?.updatedBy||'—'],['เมื่อ',when(S.meta?.updatedAt)],['อาวุธในระบบ',o.weapons],['Node',o.node],['หน่วยความจำ',o.memoryMB+' MB'],['Uptime',Math.floor(o.uptime/3600)+' ชม. '+Math.floor(o.uptime%3600/60)+' นาที']].flatMap(([k,v])=>[h('dt',{},k),h('dd',{},v)])))));};
 await draw();S.timer=setInterval(()=>{if(S.page==='dash')draw();},10000);
}

// ---- weapons ----
function weaponsView(box){
 const list=[...S.cfg.weapons].sort((a,b)=>a.sort-b.sort);
 const price=w=>w.diamondPrice?h('span',{class:'tag warn'},'💎 '+fmt(w.diamondPrice)):w.price?h('span',{class:'tag warn'},'● '+fmt(w.price)):h('span',{class:'tag on'},'ฟรี');
 const rows=list.map(w=>h('tr',{},
  h('td',{},h('div',{class:'thumb'},w.image?h('img',{src:w.image,alt:'',loading:'lazy',referrerpolicy:'no-referrer'}):'—')),
  h('td',{},h('b',{},w.label),h('div',{class:'muted small'},w.id)),
  h('td',{},w.kind==='gun'?'ปืน':'ระยะประชิด'),
  h('td',{class:'num'},w.damage),h('td',{class:'num'},w.cooldown),
  h('td',{class:'num'},w.kind==='gun'?w.mag+' / '+w.reserve:'—'),
  h('td',{class:'num'},w.kind==='gun'?w.reload:'—'),
  h('td',{},price(w)),
  h('td',{},h('span',{class:'tag '+(w.enabled?'on':'off')},w.enabled?'เปิด':'ปิด')),
  h('td',{},h('div',{class:'chips'},h('button',{class:'btn sm',onclick:()=>editWeapon(w)},'แก้ไข'),h('button',{class:'btn sm dng',onclick:()=>delWeapon(w)},'ลบ')))));
 const head=['รูป','ชื่อ / ID','ประเภท','ดาเมจ','ยิง ms','แม็ก/สำรอง','รีโหลด','ราคา','สถานะ',''].map((t,i)=>h('th',{class:i>=3&&i<=6?'num':''},t));
 box.append(
  h('div',{class:'toolbar'},h('button',{class:'btn pri',onclick:()=>editWeapon(null)},'+ เพิ่มอาวุธ'),h('span',{class:'muted small'},'บันทึกแล้วมีผลทันทีกับแมตช์ใหม่ และเก็บลง MongoDB · ผู้เล่นซื้อได้ที่ร้านค้า')),
  h('div',{class:'note',style:'margin-bottom:14px'},'หมายเหตุ: ปุ่มลัด AK/M4 บนหน้าจอ AR Duel เป็นปุ่มตายตัว ปืนใหม่ใช้ได้ในโหมดเป้าหมาย/ทีม/ฝึก และเลือกจากคลังอาวุธ'),
  h('div',{class:'tbl-wrap'},h('table',{},h('thead',{},h('tr',{},head)),h('tbody',{},rows))));
}
function editWeapon(w){
 const isNew=!w;const base=w||{id:'',label:'',kind:'gun',damage:20,cooldown:250,mag:30,reserve:90,reload:1500,price:0,diamondPrice:0,enabled:true,image:'/armory/ak.webp',description:'',sort:50};
 const f=form(WEAPON_SPEC,base);const idF=f.fields[0];if(!isNew)idF.input.disabled=true;
 const kindF=f.fields.find(x=>x.spec.key==='kind');const sync=()=>{for(const x of f.fields)if(x.spec.gun)x.input.disabled=kindF.get()!=='gun';};kindF.input.addEventListener('change',sync);sync();
 modal(isNew?'เพิ่มอาวุธใหม่':'แก้ไข '+w.label,f.el,close=>[h('button',{class:'btn',onclick:close},'ยกเลิก'),h('button',{class:'btn pri',onclick:async e=>{const v=f.read();if(v.kind!=='gun'){v.mag=0;v.reserve=0;v.reload=0;}e.target.disabled=true;const r=await run(()=>api('weapon',{op:'save',weapon:v}),'บันทึกอาวุธแล้ว');e.target.disabled=false;if(r){applyPayload(r);close();render();}}},'บันทึก')]);
}
async function delWeapon(w){if(!confirmBox(`ลบอาวุธ "${w.label}" ?\nผู้เล่นที่ซื้อไว้จะไม่เห็นอาวุธนี้อีก`))return;const r=await run(()=>api('weapon',{op:'delete',id:w.id}),'ลบแล้ว');if(r){applyPayload(r);render();}}

// ---- items ----
function itemsView(box){
 let kind='all';const holder=h('div',{});
 const draw=()=>{holder.replaceChildren(h('div',{class:'tbl-wrap'},h('table',{},h('thead',{},h('tr',{},['ตัวอย่าง','ชื่อ / ID','ประเภท','ราคา','สถานะ',''].map(t=>h('th',{},t)))),h('tbody',{},S.cfg.items.filter(i=>kind==='all'||i.kind===kind).map(i=>h('tr',{},
  h('td',{},i.kind==='skin'?h('span',{class:'sw',style:'background:'+(/^#[0-9a-f]{6}$/i.test(i.color)?i.color:'#444')}):i.kind==='sticker'?h('b',{},i.glyph||'—'):h('span',{class:'muted'},'ธีม')),
  h('td',{},h('b',{},i.name),h('div',{class:'muted small'},i.id)),h('td',{},{skin:'สกิน',sticker:'สติกเกอร์',trim:'ธีมอุปกรณ์'}[i.kind]),
  h('td',{},i.diamondCost?h('span',{class:'tag warn'},'💎 '+fmt(i.diamondCost)):i.cost?h('span',{class:'tag warn'},'● '+fmt(i.cost)):h('span',{class:'tag on'},'ฟรี')),
  h('td',{},h('span',{class:'tag '+(i.enabled?'on':'off')},i.enabled?'เปิด':'ปิด')),
  h('td',{},h('div',{class:'chips'},h('button',{class:'btn sm',onclick:()=>editItem(i)},'แก้ไข'),h('button',{class:'btn sm dng',onclick:()=>delItem(i)},'ลบ'))))))))); };
 const sel=h('select',{class:'search',onchange:e=>{kind=e.target.value;draw();}},[['all','ทุกประเภท'],['skin','สกิน'],['sticker','สติกเกอร์'],['trim','ธีมอุปกรณ์']].map(([v,l])=>h('option',{value:v},l)));
 box.append(h('div',{class:'toolbar'},h('button',{class:'btn pri',onclick:()=>editItem(null)},'+ เพิ่มไอเท็ม'),sel),holder);draw();
}
function editItem(i){
 const isNew=!i;const f=form(ITEM_SPEC,i||{id:'',name:'',kind:'skin',cost:20,diamondCost:0,color:'#8855ff',glyph:'',enabled:true});if(!isNew)f.fields[0].input.disabled=true;
 modal(isNew?'เพิ่มไอเท็มใหม่':'แก้ไข '+i.name,f.el,close=>[h('button',{class:'btn',onclick:close},'ยกเลิก'),h('button',{class:'btn pri',onclick:async e=>{e.target.disabled=true;const r=await run(()=>api('item',{op:'save',item:f.read()}),'บันทึกไอเท็มแล้ว');e.target.disabled=false;if(r){applyPayload(r);close();render();}}},'บันทึก')]);
}
async function delItem(i){if(!confirmBox(`ลบไอเท็ม "${i.name}" ?`))return;const r=await run(()=>api('item',{op:'delete',id:i.id}),'ลบแล้ว');if(r){applyPayload(r);render();}}

// ---- numeric settings (rules / ar) ----
function settingsView(box,section,title,spec){
 const f=form(spec.map(s=>({...s,hint:'ค่าเริ่มต้น '+S.defaults[section][s.key]})),S.cfg[section]);
 box.append(h('div',{class:'card'},h('h3',{style:'margin-bottom:12px'},title),f.el,h('div',{class:'toolbar',style:'margin:16px 0 0'},
  h('button',{class:'btn pri',onclick:async e=>{e.target.disabled=true;const r=await run(()=>api('settings',{section,values:f.read()}),'บันทึกแล้ว');e.target.disabled=false;if(r){applyPayload(r);render();}}},'บันทึก'),
  h('button',{class:'btn',onclick:async()=>{if(!confirmBox('คืนค่าเริ่มต้นของหมวดนี้?'))return;const r=await run(()=>api('config-reset',{section}),'คืนค่าเริ่มต้นแล้ว');if(r){applyPayload(r);render();}}},'คืนค่าเริ่มต้น'))));
}
function arcadeView(box){
 const vals=S.cfg.arcade.scoreValues,inputs=vals.map((v,i)=>field({key:'s'+i,label:TARGET_NAMES[i]+' (คะแนน)',type:'number',min:1,hint:'ค่าเริ่มต้น '+S.defaults.arcade.scoreValues[i]},v));
 const xp=form(XP_SPEC.map(s=>({...s,hint:'ค่าเริ่มต้น '+S.defaults.xp[s.key]})),S.cfg.xp);
 box.append(h('div',{class:'grid g2'},
  h('div',{class:'card'},h('h3',{style:'margin-bottom:12px'},'คะแนนเป้าหมายโหมดอาร์เคด'),h('div',{class:'form'},inputs.map(x=>x.el)),h('div',{class:'toolbar',style:'margin:16px 0 0'},h('button',{class:'btn pri',onclick:async e=>{e.target.disabled=true;const r=await run(()=>api('settings',{section:'arcade',values:{scoreValues:inputs.map(x=>x.get())}}),'บันทึกแล้ว');e.target.disabled=false;if(r){applyPayload(r);render();}}},'บันทึก'))),
  h('div',{class:'card'},h('h3',{style:'margin-bottom:12px'},'ระบบเลเวล / XP'),xp.el,h('div',{class:'toolbar',style:'margin:16px 0 0'},h('button',{class:'btn pri',onclick:async e=>{e.target.disabled=true;const r=await run(()=>api('settings',{section:'xp',values:xp.read()}),'บันทึกแล้ว');e.target.disabled=false;if(r){applyPayload(r);render();}}},'บันทึก')))));
}

// ---- users ----
function usersView(box){
 const q=h('input',{class:'search',type:'search',placeholder:'ค้นหาชื่อ / UID / ID',value:S.uq,onkeydown:e=>{if(e.key==='Enter'){S.uq=q.value;S.up=0;load();}}});
 const holder=h('div',{});box.append(h('div',{class:'toolbar'},q,h('button',{class:'btn',onclick:()=>{S.uq=q.value;S.up=0;load();}},'ค้นหา'),h('button',{class:'btn',onclick:()=>load()},'รีเฟรช')),holder);
 async function load(){const r=await run(()=>api('users',{q:S.uq,page:S.up}));if(!r)return;const pages=Math.max(1,Math.ceil(r.total/r.size));
  holder.replaceChildren(h('div',{class:'tbl-wrap'},h('table',{},h('thead',{},h('tr',{},['ผู้เล่น','เลเวล','เหรียญ','เพชร','ชนะ/แพ้/เสมอ','สถานะ',''].map((t,i)=>h('th',{class:i>=1&&i<=3?'num':''},t)))),h('tbody',{},r.users.length?r.users.map(u=>h('tr',{},
    h('td',{},h('b',{},u.name),h('div',{class:'muted small'},'UID '+u.uid)),h('td',{class:'num'},u.level),h('td',{class:'num'},fmt(u.coins)),h('td',{class:'num'},fmt(u.diamonds)),h('td',{},u.wins+' / '+u.losses+' / '+u.draws),
    h('td',{},u.banned?h('span',{class:'tag red'},'ระงับ'):u.hasSession?h('span',{class:'tag on'},'มีเซสชัน'):h('span',{class:'tag off'},'ปกติ')),
    h('td',{},h('button',{class:'btn sm',onclick:()=>editUser(u,load)},'จัดการ')))):h('tr',{},h('td',{colspan:7,class:'muted'},'ไม่พบผู้เล่น'))))),
   h('div',{class:'pager'},h('span',{class:'muted small'},fmt(r.total)+' บัญชี · หน้า '+(r.page+1)+'/'+pages),h('button',{class:'btn sm',disabled:r.page<=0,onclick:()=>{S.up--;load();}},'‹ ก่อนหน้า'),h('button',{class:'btn sm',disabled:r.page+1>=pages,onclick:()=>{S.up++;load();}},'ถัดไป ›')));}
 load();
}
function editUser(u,reload){
 const numSpec=[['coins','เหรียญ'],['diamonds','เพชร'],['totalXp','XP รวม'],['wins','ชนะ'],['losses','แพ้'],['draws','เสมอ'],['highScore','คะแนนสูงสุด']].map(([key,label])=>({key,label,type:'number',min:0}));
 const f=form(numSpec,u);const paid=S.cfg.weapons.filter(w=>w.price||w.diamondPrice);
 const owned=new Set(u.weaponsOwned),boxes=paid.map(w=>({w,c:h('input',{type:'checkbox',checked:owned.has(w.id)})}));
 const gc=field({key:'gc',label:'เพิ่ม/ลด เหรียญ (ติดลบได้)',type:'number'},0),gd=field({key:'gd',label:'เพิ่ม/ลด เพชร (ติดลบได้)',type:'number'},0);
 const act=(op,extra,msg,after)=>async()=>{const r=await run(()=>api('user',{op,id:u.id,...extra}),msg);if(r){after?.();reload();}};
 modal('จัดการผู้เล่น: '+u.name,h('div',{},
  h('p',{class:'muted small',style:'margin-bottom:12px'},'UID '+u.uid+' · ID '+u.id+(u.banned?' · ถูกระงับ '+when(u.banned.at)+(u.banned.reason?' ('+u.banned.reason+')':''):'')),
  f.el,
  paid.length?h('div',{style:'margin-top:14px'},h('h3',{style:'margin-bottom:8px'},'อาวุธที่ซื้อแล้ว'),h('div',{class:'chips'},boxes.map(({w,c})=>h('label',{class:'chip'},c,w.label)))):null,
  h('div',{class:'form',style:'margin-top:14px'},gc.el,gd.el,h('div',{class:'f',style:'justify-content:flex-end'},h('button',{class:'btn',onclick:async()=>{const r=await run(()=>api('user',{op:'grant',id:u.id,coins:gc.get()||0,diamonds:gd.get()||0}),'ปรับยอดแล้ว');if(r){reload();document.querySelector('.overlay')?.remove();}}},'ปรับยอด'))),
  h('div',{class:'chips',style:'margin-top:16px'},
   u.banned?h('button',{class:'btn',onclick:act('unban',{},'ปลดระงับแล้ว',()=>document.querySelector('.overlay')?.remove())},'ปลดระงับ'):h('button',{class:'btn dng',onclick:()=>{const reason=prompt('เหตุผลการระงับ (ไม่บังคับ)');if(reason===null)return;act('ban',{reason},'ระงับแล้ว',()=>document.querySelector('.overlay')?.remove())();}},'ระงับบัญชี'),
   h('button',{class:'btn',onclick:act('kick',{},'เตะออกจากระบบแล้ว')},'เตะออกจากระบบ'),
   h('button',{class:'btn',onclick:()=>{const pw=prompt('ตั้งรหัสผ่านใหม่ให้ผู้เล่น (8–128 ตัวอักษร)');if(pw)act('reset-password',{password:pw},'ตั้งรหัสผ่านใหม่แล้ว')();}},'รีเซ็ตรหัสผ่าน'),
   h('button',{class:'btn dng',onclick:()=>{if(prompt(`ลบบัญชีถาวร พิมพ์ชื่อ "${u.name}" เพื่อยืนยัน`)===u.name)act('delete',{},'ลบบัญชีแล้ว',()=>document.querySelector('.overlay')?.remove())();}},'ลบบัญชี'))),
  close=>[h('button',{class:'btn',onclick:close},'ปิด'),h('button',{class:'btn pri',onclick:async e=>{const v=f.read();v.weaponsOwned=boxes.filter(x=>x.c.checked).map(x=>x.w.id);e.target.disabled=true;const r=await run(()=>api('user',{op:'update',id:u.id,...v}),'บันทึกแล้ว');e.target.disabled=false;if(r){close();reload();}}},'บันทึกการแก้ไข')]);
}

// ---- data / audit / account ----
function dataView(box){
 const file=h('input',{type:'file',accept:'application/json,.json'});
 box.append(h('div',{class:'grid g2'},
  h('div',{class:'card'},h('h3',{},'ส่งออก config'),h('p',{class:'muted',style:'margin:6px 0 12px'},'ดาวน์โหลดอาวุธ ไอเท็ม กติกา XP AR ทั้งหมดเป็นไฟล์ JSON'),h('button',{class:'btn pri',onclick:async()=>{await loadConfig();const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(S.cfg,null,2)],{type:'application/json'})),download:'faceshooter-config-'+new Date().toISOString().slice(0,10)+'.json'});document.body.append(a);a.click();a.remove();}},'ดาวน์โหลด')),
  h('div',{class:'card'},h('h3',{},'นำเข้า config'),h('p',{class:'muted',style:'margin:6px 0 12px'},'ระบบตรวจสอบทุกค่าก่อนใช้ ถ้าไม่ถูกต้องจะไม่เปลี่ยนอะไรเลย'),file,h('div',{class:'toolbar',style:'margin:12px 0 0'},h('button',{class:'btn',onclick:async()=>{const fl=file.files[0];if(!fl)return toast('เลือกไฟล์ก่อน',true);let cfg;try{cfg=JSON.parse(await fl.text());}catch{return toast('ไฟล์ไม่ใช่ JSON',true);}if(!confirmBox('นำเข้าและแทนที่ config ปัจจุบัน?'))return;const r=await run(()=>api('config-import',{config:cfg}),'นำเข้าแล้ว');if(r){applyPayload(r);render();}}},'นำเข้า'))),
  h('div',{class:'card'},h('h3',{},'คืนค่าเริ่มต้นทั้งหมด'),h('p',{class:'muted',style:'margin:6px 0 12px'},'อาวุธ ไอเท็ม กติกา ทั้งหมดกลับเป็นค่าตั้งต้นของเกม (ไม่แตะบัญชีผู้เล่น)'),h('button',{class:'btn dng',onclick:async()=>{if(!confirmBox('คืนค่าเริ่มต้นทั้งหมด? การกระทำนี้ย้อนกลับไม่ได้'))return;const r=await run(()=>api('config-reset',{section:'all'}),'คืนค่าเริ่มต้นแล้ว');if(r){applyPayload(r);render();}}},'คืนค่าเริ่มต้นทั้งหมด'))));
}
async function auditView(box){
 const r=await run(()=>api('audit'));if(!r)return;
 box.append(h('div',{class:'tbl-wrap'},h('table',{},h('thead',{},h('tr',{},['เวลา','แอดมิน','การกระทำ','เป้าหมาย','รายละเอียด'].map(t=>h('th',{},t)))),h('tbody',{},r.rows.length?r.rows.map(x=>h('tr',{},h('td',{},when(x.at)),h('td',{},x.admin),h('td',{},h('span',{class:'tag'},x.action)),h('td',{class:'muted small'},x.target||'—'),h('td',{class:'muted small'},x.detail||'—'))):h('tr',{},h('td',{colspan:5,class:'muted'},'ยังไม่มีบันทึก'))))));
}
function accountView(box){
 const f=form([{key:'old',label:'รหัสผ่านเดิม'},{key:'next',label:'รหัสผ่านใหม่ (10–128 ตัวอักษร)'}],{old:'',next:''});for(const x of f.fields)x.input.type='password';f.fields[0].input.autocomplete='current-password';f.fields[1].input.autocomplete='new-password';
 box.append(h('div',{class:'card',style:'max-width:520px'},h('h3',{style:'margin-bottom:6px'},'เปลี่ยนรหัสผ่านแอดมิน'),h('p',{class:'muted',style:'margin-bottom:12px'},'แนะนำให้เปลี่ยนทันทีหลังติดตั้งจริง'),f.el,h('div',{class:'toolbar',style:'margin:16px 0 0'},h('button',{class:'btn pri',onclick:async e=>{const v=f.read();e.target.disabled=true;const r=await run(()=>api('password',v),'เปลี่ยนรหัสผ่านแล้ว');e.target.disabled=false;if(r)for(const x of f.fields)x.input.value='';}},'บันทึกรหัสผ่านใหม่'))));
}

(async()=>{
 if(S.token){try{const me=await api('me');S.name=me.name;await loadConfig();}catch{S.token='';}}
 render();
})();
