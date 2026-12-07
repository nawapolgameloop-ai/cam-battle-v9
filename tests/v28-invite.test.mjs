import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from '../server/index.mjs';
test('V28 room invite: invite creates a 1v1 room, invitee accepts/declines, no GPS needed to enter, guards hold',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'cb-v28-'));const server=createServer({dbPath:join(dir,'users.json')});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/`;
 async function req(path,data,cookie){const r=await fetch(base+path,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 try{
  const a=await req('register',{name:'Alpha',password:'passwordA'}),b=await req('register',{name:'Bravo',password:'passwordB'}),c=await req('register',{name:'Charlie',password:'passwordC'});
  const ai=a.data.me.id,bi=b.data.me.id,ci=c.data.me.id;const st=async k=>(await req('state',undefined,k)).data;
  // invalid targets
  assert.equal((await req('room-invite',{to:ai},a.cookie)).status,400,'cannot invite yourself');
  assert.equal((await req('room-invite',{to:'nobody'},a.cookie)).status,400);
  // invite → host is placed into a fresh 1v1 AR room automatically
  let r=await req('room-invite',{to:bi},a.cookie);assert.equal(r.status,200);assert.equal(r.data.teamRoom.size,1);assert.equal(r.data.teamRoom.rule,'ar');assert.equal(r.data.duelOut.length,1);
  const bs=await st(b.cookie);assert.equal(bs.duelIn.length,1);assert.equal(bs.duelIn[0].fromName,'Alpha');assert.equal(bs.duelIn[0].from,ai);assert.ok(!('code' in bs.duelIn[0]),'room code is never leaked in the invite');
  // only the invitee can answer
  assert.equal((await req('room-invite-respond',{inviteId:bs.duelIn[0].id,accept:true},c.cookie)).status,400);
  assert.equal((await req('room-invite-respond',{inviteId:bs.duelIn[0].id,accept:true},a.cookie)).status,400);
  // decline → no room for B, invite gone
  r=await req('room-invite-respond',{inviteId:bs.duelIn[0].id,accept:false},b.cookie);assert.equal(r.status,200);assert.equal((await st(b.cookie)).duelIn.length,0);assert.equal((await st(b.cookie)).teamRoom,null);
  // invite again and accept (no GPS shared at all)
  r=await req('room-invite',{to:bi},a.cookie);assert.equal(r.status,200);assert.equal(r.data.teamRoom.players.length,1,'re-invite reuses the same room');
  const id2=(await st(b.cookie)).duelIn[0].id;r=await req('room-invite-respond',{inviteId:id2,accept:true},b.cookie);assert.equal(r.status,200);assert.equal(r.data.teamRoom.players.length,2);assert.equal(r.data.teamRoom.host,ai);assert.equal(r.data.teamRoom.status,'lobby');
  assert.deepEqual([...new Set(r.data.teamRoom.players.map(p=>p.team))].sort(),[0,1],'players land on opposite teams');
  assert.equal((await st(a.cookie)).teamRoom.players.length,2);assert.equal((await st(a.cookie)).duelOut.length,0);
  // full room: no more invites, busy players cannot be invited
  assert.equal((await req('room-invite',{to:ci},a.cookie)).status,400,'room is full');
  assert.equal((await req('room-invite',{to:bi},c.cookie)).status,400,'invitee is already in a room');
  // non-host cannot invite from someone else's room
  assert.equal((await req('room-invite',{to:ci},b.cookie)).status,400);
  // host leaving cancels everything; stale invites cannot be accepted
  await req('team-command',{op:'leave'},b.cookie);r=await req('room-invite',{to:ci},a.cookie);assert.equal(r.status,200);const cid=(await st(c.cookie)).duelIn[0].id;
  await req('team-command',{op:'leave'},a.cookie);assert.equal((await st(c.cookie)).duelIn.length,0);assert.equal((await req('room-invite-respond',{inviteId:cid,accept:true},c.cookie)).status,400);
  // cancel by host
  r=await req('room-invite',{to:ci},a.cookie);assert.equal((await st(c.cookie)).duelIn.length,1);await req('room-invite-cancel',{},a.cookie);assert.equal((await st(c.cookie)).duelIn.length,0);
 }finally{server.shutdown();server.closeAllConnections();await rm(dir,{recursive:true,force:true});}
});
