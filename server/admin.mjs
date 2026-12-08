// Admin back-office API + static UI. Separate auth from players: bearer token kept in the admin tab's sessionStorage (not a cookie => no CSRF).
// Every change is validated by gamedata.mjs, applied live in memory and written to MongoDB (config / users / admins / audit collections).
import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {applyConfig,buildConfig,currentConfig,defaultConfig,WEAPONS} from './gamedata.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const asset=n=>readFileSync(resolve(here,'admin',n));
const TYPES={'index.html':'text/html; charset=utf-8','admin.js':'text/javascript; charset=utf-8','admin.css':'text/css; charset=utf-8'};
const SESSION_MS=8*3600*1000;
// First-run seed only. Used when the admins collection is empty; change it from the panel (เปลี่ยนรหัสผ่าน). ADMIN_USER / ADMIN_PASSWORD override it.
const SEED={user:process.env.ADMIN_USER||'admin_nawapol',password:process.env.ADMIN_PASSWORD||'nawapoltest'};
const hashPw=(pw,salt)=>scryptSync(pw,salt,64).toString('hex');
const tokenHash=t=>createHash('sha256').update(t).digest('hex');
const safeEq=(a,b)=>{const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&timingSafeEqual(x,y);};

export async function createAdmin({adapter=null,store,runtime={},log=console}){
 const memAdmins=new Map(),sessions=new Map(),limits=new Map(),memAudit=[];
 const getAdmin=async n=>adapter?adapter.getAdmin(n):(memAdmins.get(n)||null);
 const putAdmin=async a=>adapter?adapter.putAdmin(a):void memAdmins.set(a.name,a);
 const audit=async(admin,action,target,detail)=>{const e={admin,action,target:target??null,detail:detail??null};if(adapter)await adapter.audit(e);else{memAudit.unshift({...e,at:Date.now()});memAudit.length=Math.min(memAudit.length,200);}};
 let configMeta={rev:0,updatedAt:null,updatedBy:null};
 // ---- boot: load saved config from Mongo, seed first admin ----
 if(adapter){const saved=await adapter.loadConfig();if(saved){try{applyConfig(saved.data);configMeta={rev:saved.rev,updatedAt:saved.updatedAt,updatedBy:saved.updatedBy};}catch(e){log.error('Saved config invalid, using defaults:',e.message);}}else{configMeta.rev=await adapter.saveConfig(currentConfig(),'system');configMeta.updatedAt=Date.now();configMeta.updatedBy='system';}}
 const count=adapter?await adapter.countAdmins():memAdmins.size;
 if(!count){const salt=randomBytes(16).toString('hex');await putAdmin({name:SEED.user,salt,hash:hashPw(SEED.password,salt),createdAt:Date.now()});log.log(`Admin account "${SEED.user}" created (first run). Change its password in /admin.`);}

 const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 const body=async(req,max=262144)=>{if(!String(req.headers['content-type']).startsWith('application/json'))throw Error('ต้องใช้ JSON');let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>max)throw Error('ข้อมูลใหญ่เกินไป');chunks.push(c);}const b=JSON.parse(Buffer.concat(chunks).toString()||'{}');if(!b||typeof b!=='object'||Array.isArray(b))throw Error('ข้อมูลไม่ถูกต้อง');return b;};
 const rate=(key,max,period)=>{const now=Date.now();let l=limits.get(key);if(!l||now-l.start>=period){l={start:now,count:0};limits.set(key,l);}return ++l.count<=max;};
 const sameOrigin=req=>{if(!req.headers.origin)return true;try{return new URL(req.headers.origin).host===req.headers.host;}catch{return false;}};
 const authed=req=>{const t=(req.headers.authorization||'').match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!t)return null;const s=sessions.get(tokenHash(t));if(!s||s.exp<Date.now()){sessions.delete(tokenHash(t));return null;}return s;};
 setInterval(()=>{const n=Date.now();for(const [k,v] of sessions)if(v.exp<n)sessions.delete(k);for(const [k,v] of limits)if(n-v.start>900000)limits.delete(k);},60000).unref();

 async function persistConfig(next,s,action,detail){
  const cfg=buildConfig(next);const before=JSON.stringify(currentConfig());applyConfig(cfg);
  try{if(adapter){configMeta.rev=await adapter.saveConfig(currentConfig(),s.name);}else configMeta.rev++;}catch(e){applyConfig(JSON.parse(before));throw Error('บันทึกลง MongoDB ไม่สำเร็จ: '+e.message);}
  configMeta.updatedAt=Date.now();configMeta.updatedBy=s.name;await audit(s.name,action,null,detail);runtime.configChanged?.();return currentConfig();
 }
 const cfgPayload=()=>({config:currentConfig(),defaults:defaultConfig(),meta:configMeta});

 const isAdminName=async n=>typeof n==='string'&&n.length<=64&&!!(await getAdmin(n.trim()));
 // Used by both /api/admin/login and the normal player login form. Returns {token,name} or null; throws on rate limit.
 async function adminLogin(username,password,ip){
  if(!rate('admin-login:'+ip,8,600000)||!rate('admin-login-all',60,600000))throw Object.assign(Error('ลองผิดหลายครั้ง รอ 10 นาทีแล้วลองใหม่'),{status:429});
  const a=await getAdmin(username);const h=hashPw(password,a?.salt??'00000000000000000000000000000000');
  if(!a||!safeEq(h,a.hash)){await audit(String(username).slice(0,64),'login-failed',null,ip);return null;}
  limits.delete('admin-login:'+ip);const token=randomBytes(32).toString('hex');if(sessions.size>50)sessions.delete(sessions.keys().next().value);
  sessions.set(tokenHash(token),{name:a.name,exp:Date.now()+SESSION_MS});await audit(a.name,'login',null,ip);return {token,name:a.name};
 }
 async function handle(req,res,p,url){
  const method=req.method;
  // ---- static UI ----
  if(method==='GET'&&(p==='/admin'||p==='/admin/'||p.startsWith('/admin/'))){
   const name=p==='/admin'||p==='/admin/'?'index.html':p.slice(7);if(!Object.hasOwn(TYPES,name)){res.writeHead(404);res.end();return true;}
   res.writeHead(200,{'Content-Type':TYPES[name],'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});res.end(asset(name));return true;}
  if(!p.startsWith('/api/admin/'))return false;
  try{
   if(method==='OPTIONS'){res.writeHead(204);res.end();return true;}
   if(!sameOrigin(req))return send(res,403,{message:'Invalid origin'}),true;
   const route=p.slice(11);
   if(route==='login'&&method==='POST'){
    const b=await body(req,2048);if(typeof b.username!=='string'||typeof b.password!=='string'||b.username.length>64||b.password.length>128)return send(res,400,{message:'ข้อมูลไม่ถูกต้อง'}),true;
    let r;try{r=await adminLogin(b.username.trim(),b.password,req.socket.remoteAddress);}catch(e){return send(res,e.status||400,{message:e.message}),true;}
    if(!r)return send(res,401,{message:'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'}),true;
    return send(res,200,{token:r.token,name:r.name,expiresIn:SESSION_MS}),true;}
   const s=authed(req);if(!s)return send(res,401,{message:'กรุณาเข้าสู่ระบบแอดมิน'}),true;
   if(!rate('admin:'+s.name,300,60000))return send(res,429,{message:'คำสั่งถี่เกินไป'}),true;
   if(route==='logout'&&method==='POST'){sessions.delete(tokenHash(req.headers.authorization.slice(7)));return send(res,200,{ok:true}),true;}
   if(route==='me'&&method==='GET')return send(res,200,{name:s.name}),true;
   if(route==='overview'&&method==='GET'){const mongo=adapter?await adapter.info().catch(e=>({healthy:false,error:e.message})):{database:null,note:'ไม่ได้ต่อ MongoDB (โหมดทดสอบ)'};
    return send(res,200,{stats:store.adminStats(),online:runtime.online?.()??0,matches:runtime.matches?.()??0,mongo,persistence:adapter?'mongodb':'memory',uptime:Math.round(process.uptime()),node:process.version,memoryMB:Math.round(process.memoryUsage().rss/1048576),version:'33.0.0',configRev:configMeta.rev,weapons:Object.keys(WEAPONS).length}),true;}
   if(route==='config'&&method==='GET')return send(res,200,cfgPayload()),true;
   if(route==='audit'&&method==='GET'){const rows=adapter?await adapter.auditList(150):memAudit;return send(res,200,{rows}),true;}
   if(method!=='POST')return send(res,404,{message:'Not found'}),true;
   const b=await body(req,route==='config-import'?262144:16384);
   if(route==='password'){if(typeof b.old!=='string'||typeof b.next!=='string'||b.next.length<10||b.next.length>128)throw Error('รหัสผ่านใหม่ต้องยาว 10–128 ตัวอักษร');const a=await getAdmin(s.name);if(!safeEq(hashPw(b.old,a.salt),a.hash))throw Error('รหัสผ่านเดิมไม่ถูกต้อง');const salt=randomBytes(16).toString('hex');await putAdmin({...a,salt,hash:hashPw(b.next,salt),changedAt:Date.now()});for(const [k,v] of sessions)if(v.name===s.name&&k!==tokenHash(req.headers.authorization.slice(7)))sessions.delete(k);await audit(s.name,'change-password');return send(res,200,{ok:true}),true;}
   if(route==='weapon'){const cur=currentConfig();let weapons=cur.weapons;
    if(b.op==='save'){const i=weapons.findIndex(w=>w.id===b.weapon?.id);weapons=i<0?[...weapons,b.weapon]:weapons.map((w,j)=>j===i?b.weapon:w);}
    else if(b.op==='delete'){if(!weapons.some(w=>w.id===b.id))throw Error('ไม่พบอาวุธ');weapons=weapons.filter(w=>w.id!==b.id);}else throw Error('คำสั่งไม่ถูกต้อง');
    await persistConfig({weapons},s,'weapon-'+b.op,b.op==='save'?b.weapon?.id:b.id);return send(res,200,cfgPayload()),true;}
   if(route==='item'){const cur=currentConfig();let items=cur.items;
    if(b.op==='save'){const i=items.findIndex(c=>c.id===b.item?.id);items=i<0?[...items,b.item]:items.map((c,j)=>j===i?b.item:c);}
    else if(b.op==='delete'){if(!items.some(c=>c.id===b.id))throw Error('ไม่พบไอเท็ม');items=items.filter(c=>c.id!==b.id);}else throw Error('คำสั่งไม่ถูกต้อง');
    await persistConfig({items},s,'item-'+b.op,b.op==='save'?b.item?.id:b.id);return send(res,200,cfgPayload()),true;}
   if(route==='settings'){if(!['rules','xp','ar','arcade'].includes(b.section)||!b.values||typeof b.values!=='object')throw Error('ข้อมูลไม่ถูกต้อง');await persistConfig({[b.section]:b.values},s,'settings-'+b.section,JSON.stringify(b.values).slice(0,300));return send(res,200,cfgPayload()),true;}
   if(route==='config-reset'){const d=defaultConfig();if(b.section==='all')await persistConfig(d,s,'config-reset','all');else if(['weapons','items','rules','xp','ar','arcade'].includes(b.section))await persistConfig({[b.section]:d[b.section]},s,'config-reset',b.section);else throw Error('ข้อมูลไม่ถูกต้อง');return send(res,200,cfgPayload()),true;}
   if(route==='config-import'){if(!b.config||typeof b.config!=='object')throw Error('ไฟล์ config ไม่ถูกต้อง');await persistConfig(b.config,s,'config-import');return send(res,200,cfgPayload()),true;}
   if(route==='users'){const page=Math.max(0,Math.min(100000,Number(b.page)||0));return send(res,200,store.adminUsers(typeof b.q==='string'?b.q.slice(0,60):'',page,25)),true;}
   if(route==='user'){
    if(typeof b.id!=='string')throw Error('ข้อมูลไม่ถูกต้อง');let user,detail=null;
    switch(b.op){
     case 'update':{const {op,id,...rest}=b;user=store.adminEdit(b.id,rest);detail=JSON.stringify(rest).slice(0,300);break;}
     case 'grant':user=store.adminGrant(b.id,{coins:b.coins||0,diamonds:b.diamonds||0});detail=`coins ${b.coins||0}, diamonds ${b.diamonds||0}`;break;
     case 'ban':user=store.adminBan(b.id,b.reason);runtime.disconnect?.(b.id);detail=b.reason||'';break;
     case 'unban':user=store.adminUnban(b.id);break;
     case 'kick':store.adminKick(b.id);runtime.disconnect?.(b.id);user=null;break;
     case 'reset-password':user=store.adminResetPassword(b.id,b.password);runtime.disconnect?.(b.id);break;
     case 'delete':runtime.disconnect?.(b.id);store.adminDelete(b.id);user=null;break;
     default:throw Error('คำสั่งไม่ถูกต้อง');}
    await store.flush();await audit(s.name,'user-'+b.op,b.id,detail);return send(res,200,{ok:true,user}),true;}
   return send(res,404,{message:'Not found'}),true;
  }catch(e){if(!res.headersSent)send(res,e instanceof SyntaxError?400:e.message.startsWith('บันทึกลง')?503:400,{message:e instanceof SyntaxError?'JSON ไม่ถูกต้อง':e.message});return true;}
 }
 return {handle,adminLogin,isAdminName,seedUser:SEED.user};
}
