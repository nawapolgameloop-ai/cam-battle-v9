// Single-instance MVP store. Atomic snapshot + optimistic revision, no silent overwrites.
export async function openMongo(uri,dbName='faceshooter'){
 const {MongoClient}=await import('mongodb');
 const client=new MongoClient(uri,{serverSelectionTimeoutMS:10000,writeConcern:{w:'majority'}});
 await client.connect();
 try{
 const collection=client.db(dbName).collection('game_state');
 await collection.updateOne({_id:'main'},{$setOnInsert:{revision:0,data:{users:[],friends:[]}}},{upsert:true});
 const initial=await collection.findOne({_id:'main'});let revision=initial.revision,queue=Promise.resolve(),failure=null;
 return {initial:initial.data,save(data){const snapshot=structuredClone(data);queue=queue.then(async()=>{if(failure)throw failure;const r=await collection.updateOne({_id:'main',revision},{$set:{data:snapshot},$inc:{revision:1}});if(r.matchedCount!==1)throw Error('Mongo revision conflict; use one server instance');revision++;}).catch(e=>{failure=e;console.error('Mongo persistence failure:',e.message);});},async flush(){await queue;if(failure)throw failure;},healthy:()=>!failure,async close(){await queue;await client.close();}};
 }catch(e){await client.close();throw e;}
}
