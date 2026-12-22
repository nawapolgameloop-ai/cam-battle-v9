import test from 'node:test';import assert from 'node:assert/strict';
import {createTeamRooms} from '../server/team-room.mjs';
test('FFA: 6 players, last one standing wins, 7th rejected',()=>{
 let t=1e6;const saved=[];
 const rooms=createTeamRooms({getUser:id=>({uid:id,name:id,inventory:{weapons:['ak']}}),position:()=>({lat:13,lon:100,accuracy:5,at:t,updatedAt:t,time:t,ts:t}),online:()=>true,record:r=>saved.push(r),now:()=>t});
 const ids=['a','b','c','d','e','f'];
 const {code}=rooms.command('a','create',{size:3,best:3,password:'',ffa:true});
 for(const id of ids.slice(1))rooms.command(id,'join',{code,password:''});
 assert.throws(()=>rooms.command('g','join',{code,password:''}));
 for(const id of ids)rooms.command(id,'ready',{ready:true});
 rooms.command('a','start');let seq=0;
 for(let round=0;round<2;round++){
  t+=10001;rooms.tick();
  const s=rooms.snapshot('a');assert.equal(s.status,'active');
  for(const id of ids)rooms.command(id,'ar-ping',{round:s.round,matchKey:s.matchKey,cam:true});
  for(const target of ids.slice(1))for(let i=0;i<40&&rooms.snapshot('a').status==='active';i++){
   if(rooms.snapshot('a').players.find(p=>p.id===target).ar.hp<=0)break;
   t+=400;for(const id of ids)rooms.command(id,'ar-ping',{round:s.round,matchKey:s.matchKey,cam:true});rooms.tick();
   rooms.command('a','ar-fire',{round:s.round,matchKey:s.matchKey,seq:++seq,target,zone:'head',conf:1});
  }
  if(round===0){assert.equal(rooms.snapshot('a').status,'break');t+=5001;rooms.tick();}
 }
 const end=rooms.snapshot('a');assert.equal(end.status,'ended');assert.equal(end.winner,0);assert.equal(saved.length,1);
});
