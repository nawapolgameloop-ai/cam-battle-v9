import test from 'node:test';import assert from 'node:assert/strict';
import {createTeamRooms} from '../server/team-room.mjs';
function setup(){
 let t=1_000_000;const pos={a:{lat:14,lon:103,accuracy:5},b:{lat:14.0002,lon:103,accuracy:5},far:{lat:15,lon:103,accuracy:5}},seen=[];
 const e=createTeamRooms({getUser:id=>({name:id,uid:id,level:1}),position:id=>pos[id]?{...pos[id],at:t}:null,online:()=>true,now:()=>t,countdownMs:100,notify:(id,r)=>seen.push([id,r?.status]),arRoundMs:20000});
 return {e,pos,adv:ms=>{t+=ms;e.tick(t);},seen,set:(id,p)=>{pos[id]=p;}};
}
test('V27 quick duel: first player waits, second nearby player starts a 1v1 AR match immediately',()=>{
 const {e,adv,seen}=setup();
 assert.equal(e.command('a','quick'),null);assert.equal(e.queued('a'),true);assert.equal(e.snapshot('a'),null);
 const s=e.command('b','quick');
 assert.equal(s.rule,'ar');assert.equal(s.status,'countdown');assert.equal(s.size,1);assert.equal(s.players.length,2);
 assert.ok(seen.some(([id,st])=>id==='a'&&st==='countdown'));        // the waiting player is notified over the same channel
 assert.equal(e.queued('a'),false);assert.equal(e.queued('b'),false);
 adv(150);assert.equal(e.snapshot('a').status,'active');              // no READY/START taps needed
 assert.ok(e.snapshot('a').players.every(p=>p.ar.hp===100));
});
test('V27 quick duel: far-away players are not paired; cancel removes from queue; GPS required',()=>{
 const {e}=setup();
 e.command('a','quick');e.command('far','quick');assert.equal(e.snapshot('far'),null);assert.equal(e.queued('far'),true);
 e.command('a','quick-cancel');assert.equal(e.queued('a'),false);
 assert.throws(()=>e.command('nogps','quick'),/GPS/);
});
test('V27 quick duel: queue entries expire and a player already in a room cannot queue',()=>{
 const {e,adv}=setup();
 e.command('a','quick');adv(91000);assert.equal(e.queued('a'),false);
 const r=e.command('a','create',{size:1,best:3,password:'',rule:'ar'});assert.ok(r.code);
 assert.throws(()=>e.command('a','quick'),/ออกจากห้อง/);
});
