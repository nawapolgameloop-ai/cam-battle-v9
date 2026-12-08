// MongoDB persistence (real collections, no single giant document):
//   users   one document per account            friends  one per friendship/request
//   config  game balance edited in /admin        admins   admin accounts (scrypt hashes)
//   audit   admin action log
// The game keeps its working set in memory (realtime matches need it); every change is written through to Mongo.
// Saves are coalesced and diffed, so a burst of actions becomes one bulkWrite of only the changed documents.
// A failed write marks the adapter unhealthy (API answers 503) and retries automatically with a full resync.
export const DEFAULT_URI='mongodb://127.0.0.1:27017';
const CHUNK=500;
const strip=({_id,...rest})=>rest;
export async function openMongo(uri=DEFAULT_URI,dbName='cambattle',{driver=null,retryMs=2000,log=console}={}){
 const {MongoClient}=driver||await import('mongodb');
 const client=new MongoClient(uri,{serverSelectionTimeoutMS:10000,appName:'faceshooter',writeConcern:{w:'majority'}});
 await client.connect();
 try{
  const db=client.db(dbName);await db.command({ping:1});
  const users=db.collection('users'),friends=db.collection('friends'),config=db.collection('config'),admins=db.collection('admins'),audit=db.collection('audit');
  await Promise.all([
   users.createIndex({id:1},{unique:true}),users.createIndex({uid:1},{unique:true}),users.createIndex({key:1},{unique:true}),users.createIndex({'loginSession.key':1},{sparse:true}),
   friends.createIndex({from:1,to:1},{unique:true}),audit.createIndex({at:-1})]);
  let userDocs=await users.find({}).toArray(),friendDocs=await friends.find({}).toArray();
  if(!userDocs.length&&!friendDocs.length){ // one-time import of the legacy single-document store (v25 and older); legacy data is left untouched
   const legacy=await db.collection('game_state').findOne({_id:'main'}).catch(()=>null);
   if(legacy?.data?.users?.length){
    for(let i=0;i<legacy.data.users.length;i+=CHUNK)await users.bulkWrite(legacy.data.users.slice(i,i+CHUNK).map(u=>({replaceOne:{filter:{_id:u.id},replacement:{...u,_id:u.id},upsert:true}})),{ordered:false});
    const fr=(legacy.data.friends||[]).map(f=>({replaceOne:{filter:{_id:f.from+'|'+f.to},replacement:{...f,_id:f.from+'|'+f.to},upsert:true}}));if(fr.length)await friends.bulkWrite(fr,{ordered:false});
    log.log(`Imported ${legacy.data.users.length} accounts from legacy game_state`);
    userDocs=await users.find({}).toArray();friendDocs=await friends.find({}).toArray();
   }
  }
  const initial={users:userDocs.map(strip),friends:friendDocs.map(strip)};
  const known=new Map(),knownF=new Map();
  for(const u of initial.users)known.set(u.id,JSON.stringify(u));
  for(const f of initial.friends)knownF.set(f.from+'|'+f.to,JSON.stringify(f));
  let queue=Promise.resolve(),failure=null,ref=null,pending=false,retry=null,closed=false,lastWriteAt=Date.now(),writes=0;
  async function run(){
   pending=false;const data=ref;if(!data)return;
   const ops=[],seen=new Set(),fops=[],fseen=new Set();
   for(const u of data.users){seen.add(u.id);const s=JSON.stringify(u);if(known.get(u.id)!==s)ops.push({id:u.id,s,op:{replaceOne:{filter:{_id:u.id},replacement:{...u,_id:u.id},upsert:true}}});}
   for(const id of known.keys())if(!seen.has(id))ops.push({id,s:null,op:{deleteOne:{filter:{_id:id}}}});
   for(const f of data.friends){const k=f.from+'|'+f.to;fseen.add(k);const s=JSON.stringify(f);if(knownF.get(k)!==s)fops.push({id:k,s,op:{replaceOne:{filter:{_id:k},replacement:{...f,_id:k},upsert:true}}});}
   for(const k of knownF.keys())if(!fseen.has(k))fops.push({id:k,s:null,op:{deleteOne:{filter:{_id:k}}}});
   for(const [col,list,map] of [[users,ops,known],[friends,fops,knownF]])for(let i=0;i<list.length;i+=CHUNK){const part=list.slice(i,i+CHUNK);await col.bulkWrite(part.map(p=>p.op),{ordered:false});for(const p of part){if(p.s===null)map.delete(p.id);else map.set(p.id,p.s);}}
   writes+=ops.length+fops.length;lastWriteAt=Date.now();
  }
  const kick=()=>{if(pending||closed)return;pending=true;queue=queue.then(run).then(()=>{failure=null;}).catch(e=>{failure=e;log.error('Mongo persistence failure:',e.message);known.clear();knownF.clear();if(!retry&&!closed){retry=setTimeout(()=>{retry=null;kick();},retryMs);retry.unref?.();}});};
  const safe=(p,what)=>p.catch(e=>{log.error(`Mongo ${what} failed:`,e.message);throw e;});
  return {
   initial,
   save(data){ref=data;kick();},
   async flush(){let q;do{q=queue;await q;}while(q!==queue);if(failure)throw failure;},
   healthy:()=>!failure,
   async close(){closed=true;clearTimeout(retry);await queue;await client.close();},
   // ---- game balance config ----
   async loadConfig(){const d=await config.findOne({_id:'game'});return d?{data:d.data,rev:d.rev||0,updatedAt:d.updatedAt,updatedBy:d.updatedBy}:null;},
   async saveConfig(data,by){const rev=((await config.findOne({_id:'game'}))?.rev||0)+1;await safe(config.replaceOne({_id:'game'},{_id:'game',data,rev,updatedAt:Date.now(),updatedBy:by||null},{upsert:true}),'saveConfig');return rev;},
   // ---- admins ----
   async getAdmin(name){const d=await admins.findOne({_id:name});return d?{...strip(d),name:d._id}:null;},
   async countAdmins(){return admins.countDocuments({});},
   async putAdmin(a){const {name,...rest}=a;await safe(admins.replaceOne({_id:name},{_id:name,...rest},{upsert:true}),'putAdmin');},
   // ---- audit ----
   async audit(entry){try{await audit.insertOne({...entry,at:Date.now()});}catch(e){log.error('audit failed:',e.message);}},
   async auditList(limit=100){return (await audit.find({}).sort({at:-1}).limit(limit).toArray()).map(strip);},
   async info(){const [u,f,a]=await Promise.all([users.countDocuments({}),friends.countDocuments({}),audit.countDocuments({})]);return {database:dbName,collections:{users:u,friends:f,audit:a},lastWriteAt,writes,healthy:!failure};}
  };
 }catch(e){await client.close().catch(()=>{});throw e;}
}
