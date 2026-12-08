import test from 'node:test';import assert from 'node:assert/strict';
import {createServer} from '../server/index.mjs';
import {openMongo} from '../server/mongo.mjs';
import {applyConfig,defaultConfig,WEAPONS,CATALOG,RULES} from '../server/gamedata.mjs';
import {newMatch,apply} from '../server/game.mjs';

// ---- minimal in-memory MongoDB driver (only the calls mongo.mjs uses) ----
function fakeDriver(){
 const dbs=new Map();let failBulk=0;
 class Col{constructor(){this.docs=new Map();this.calls=0;}
  async createIndex(){return 'ok';}
  find(){const self=this;return {toArray:async()=>[...self.docs.values()].map(d=>structuredClone(d)),sort(){return this;},limit(){return this;}};}
  async findOne(q){const d=this.docs.get(q._id);return d?structuredClone(d):null;}
  async countDocuments(){return this.docs.size;}
  async insertOne(d){this.docs.set(d._id??Math.random(),structuredClone(d));}
  async replaceOne(f,d){this.docs.set(f._id,structuredClone(d));}
  async bulkWrite(ops){if(failBulk>0){failBulk--;throw Error('network down');}this.calls++;for(const o of ops){if(o.replaceOne)this.docs.set(o.replaceOne.filter._id,structuredClone(o.replaceOne.replacement));else if(o.deleteOne)this.docs.delete(o.deleteOne.filter._id);}}}
 class Db{constructor(){this.cols=new Map();}collection(n){if(!this.cols.has(n))this.cols.set(n,new Col());return this.cols.get(n);}async command(){return {ok:1};}}
 class MongoClient{constructor(uri){this.uri=uri;}async connect(){}async close(){}db(n){if(!dbs.has(n))dbs.set(n,new Db());return dbs.get(n);}}
 return {MongoClient,dbs,failNext:n=>{failBulk=n;}};
}
const quiet={log(){},error(){}};
async function boot(driver,opts={}){
 applyConfig(defaultConfig());
 const adapter=await openMongo('mongodb://fake','t',{driver,retryMs:20,log:quiet});
 const server=createServer({adapter,WebSocketServer:null,dbPath:'/tmp/unused.json',...opts});await server.ready;
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`;
 const call=async(path,body,token,method)=>{const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});let j={};try{j=await r.json();}catch{}return {status:r.status,json:j,headers:r.headers,res:r};};
 return {server,adapter,base,call,close:async()=>{server.shutdown();await adapter.close();}};
}
const login=async(t)=>{const r=await t.call('/api/admin/login',{username:'admin_nawapol',password:'nawapoltest'});assert.equal(r.status,200);return r.json.token;};

test('V33 admin login: seeded account, wrong password rejected, no token = 401, UI served with CSP',async()=>{
 const d=fakeDriver(),t=await boot(d);
 assert.equal((await t.call('/api/admin/login',{username:'admin_nawapol',password:'bad'})).status,401);
 assert.equal((await t.call('/api/admin/overview')).status,401);
 const token=await login(t);
 const ov=await t.call('/api/admin/overview',undefined,token);assert.equal(ov.status,200);assert.equal(ov.json.persistence,'mongodb');
 const page=await fetch(t.base+'/admin');assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/script-src 'self'/);
 assert.equal((await fetch(t.base+'/admin/admin.js')).status,200);assert.equal((await fetch(t.base+'/admin/../server/index.mjs')).status,404);
 const admins=d.dbs.get('t').collection('admins');assert.ok(admins.docs.has('admin_nawapol'));assert.ok(!JSON.stringify([...admins.docs.values()]).includes('nawapoltest'),'password must be stored hashed');
 await t.close();
});
test('V33 admin login is rate limited',async()=>{
 const t=await boot(fakeDriver());let last;for(let i=0;i<9;i++)last=await t.call('/api/admin/login',{username:'x',password:'y'});assert.equal(last.status,429);await t.close();
});
test('V33 weapons CRUD is validated, applied live, persisted to Mongo and survives restart',async()=>{
 const d=fakeDriver();let t=await boot(d);const token=await login(t);
 const w={id:'awp',label:'AWP',kind:'gun',damage:90,cooldown:1500,mag:5,reserve:20,reload:2800,price:500,diamondPrice:0,enabled:true,image:'/armory/ak.webp',description:'sniper',sort:9};
 assert.equal((await t.call('/api/admin/weapon',{op:'save',weapon:{...w,damage:-5}},token)).status,400);
 assert.equal((await t.call('/api/admin/weapon',{op:'save',weapon:{...w,image:'javascript:alert(1)'}},token)).status,400);
 const ok=await t.call('/api/admin/weapon',{op:'save',weapon:w},token);assert.equal(ok.status,200);assert.equal(WEAPONS.awp.damage,90);
 const saved=d.dbs.get('t').collection('config').docs.get('game');assert.ok(saved.data.weapons.some(x=>x.id==='awp'));
 // cannot remove every free gun
 for(const id of ['ak','m4'])await t.call('/api/admin/weapon',{op:'save',weapon:{...WEAPONS[id],price:100}},token);
 const bad=await t.call('/api/admin/weapon',{op:'save',weapon:{...WEAPONS.m4,price:100}},token);assert.equal(bad.status,400,'must keep a free gun');
 await t.close();
 applyConfig(defaultConfig());t=await boot(d);assert.equal(WEAPONS.awp?.damage,90,'config reloaded from Mongo on boot');await t.close();
});
test('V33 players buy admin-created weapon, match uses its stats, game config endpoint is public',async()=>{
 const d=fakeDriver(),t=await boot(d);const token=await login(t);
 await t.call('/api/admin/weapon',{op:'save',weapon:{id:'awp',label:'AWP',kind:'gun',damage:90,cooldown:1500,mag:5,reserve:20,reload:2800,price:50,diamondPrice:0,enabled:true,image:'',description:'',sort:9}},token);
 const pub=await t.call('/api/config');assert.equal(pub.status,200);assert.ok(pub.json.config.weapons.some(x=>x.id==='awp'));
 const reg=await t.call('/api/register',{name:'Buyer1',password:'password123'});assert.equal(reg.status,200);
 const cookie=reg.res.headers.get('set-cookie').split(';')[0];
 const post=(p,b)=>fetch(t.base+p,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(b)}).then(async r=>({status:r.status,json:await r.json()}));
 assert.equal(reg.json.me.coins,RULES.startCoins);
 const buy=await post('/api/weapon-buy',{weapon:'awp'});assert.equal(buy.status,200);assert.equal(buy.json.me.coins,RULES.startCoins-50);assert.ok(buy.json.me.inventory.weapons.includes('awp'));
 assert.equal((await post('/api/weapon-buy',{weapon:'awp'})).status,400,'cannot buy twice');
 const u={id:'a',name:'A',weaponsOwned:['awp']},v={id:'b',name:'B'};const m=newMatch(u,v,'time');
 assert.ok(m.players[0].ammo.awp&&!m.players[1].ammo.awp,'ammo only for owned guns');
 m.players.forEach(p=>p.ready=true);m.status='active';m.endAt=Date.now()+1e5;
 assert.equal(apply(m,'a',{type:'switch',weapon:'awp'}).ok,true);assert.equal(apply(m,'b',{type:'switch',weapon:'awp'}).ok,false,'unowned weapon rejected');
 await t.close();
});
test('V33 admin user management: grant, edit, ban blocks login and session, unban, delete',async()=>{
 const d=fakeDriver(),t=await boot(d);const token=await login(t);
 const reg=await t.call('/api/register',{name:'Target1',password:'password123'});const id=reg.json.me.id;const cookie=reg.res.headers.get('set-cookie').split(';')[0];
 const list=await t.call('/api/admin/users',{q:'target'},token);assert.equal(list.json.total,1);
 assert.equal((await t.call('/api/admin/user',{op:'grant',id,coins:500,diamonds:7},token)).json.user.diamonds,7);
 assert.equal((await t.call('/api/admin/user',{op:'update',id,coins:-5},token)).status,400);
 assert.equal((await t.call('/api/admin/user',{op:'ban',id,reason:'cheat'},token)).status,200);
 assert.equal((await t.call('/api/login',{name:'Target1',password:'password123'})).status,400,'banned cannot login');
 assert.equal((await fetch(t.base+'/api/state',{headers:{Cookie:cookie}})).status,401,'existing session dead');
 await t.call('/api/admin/user',{op:'unban',id},token);assert.equal((await t.call('/api/login',{name:'Target1',password:'password123'})).status,200);
 // persisted per-document in the users collection
 assert.equal(d.dbs.get('t').collection('users').docs.get(id).diamonds,7);
 assert.equal((await t.call('/api/admin/user',{op:'delete',id},token)).status,200);assert.ok(!d.dbs.get('t').collection('users').docs.has(id));
 const audit=await t.call('/api/admin/audit',undefined,token);assert.ok(audit.json.rows.some(r=>r.action==='user-ban'));
 await t.close();
});
test('V33 mongo adapter: writes only changed docs, retries after outage, flush reports state',async()=>{
 const d=fakeDriver();const a=await openMongo('mongodb://fake','x',{driver:d,retryMs:10,log:quiet});
 const col=d.dbs.get('x').collection('users');const db={users:[{id:'1',uid:'1',key:'a',name:'a',coins:1}],friends:[]};
 a.save(db);await a.flush();assert.equal(col.calls,1);a.save(db);await a.flush();assert.equal(col.calls,1,'unchanged = no write');
 db.users[0].coins=2;d.failNext(1);a.save(db);await assert.rejects(a.flush());assert.equal(a.healthy(),false);
 await new Promise(r=>setTimeout(r,80));await a.flush();assert.equal(a.healthy(),true);assert.equal(col.docs.get('1').coins,2,'auto-retried after outage');
 await a.close();
});
test('V33 legacy game_state document is imported once',async()=>{
 const d=fakeDriver(),c=new d.MongoClient();c.db('legacy').collection('game_state').docs.set('main',{_id:'main',revision:3,data:{users:[{id:'u1',uid:'1234567890123',key:'old',name:'Old',coins:9}],friends:[]}});
 const a=await openMongo('mongodb://fake','legacy',{driver:d,log:quiet});assert.equal(a.initial.users[0].name,'Old');assert.ok(d.dbs.get('legacy').collection('users').docs.has('u1'));await a.close();
});
test('V33 admin can sign in through the normal player login form; players cannot register that name',async()=>{
 const t=await boot(fakeDriver());
 const bad=await t.call('/api/login',{name:'admin_nawapol',password:'wrong-pass'});assert.equal(bad.status,400);assert.ok(!bad.json.adminToken);
 const ok=await t.call('/api/login',{name:'admin_nawapol',password:'nawapoltest'});assert.equal(ok.status,200);assert.equal(ok.json.admin,true);assert.equal(ok.json.redirect,'/admin');
 assert.equal((await t.call('/api/admin/overview',undefined,ok.json.adminToken)).status,200);
 assert.equal((await t.call('/api/register',{name:'admin_nawapol',password:'password123'})).status,400);
 await t.close();
});
