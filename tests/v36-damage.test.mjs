import test from 'node:test';
import assert from 'node:assert/strict';
import {resetAr,arFire} from '../server/ar-duel.mjs';
for(const [label,teams] of [['1v1',[0,1]],['2v2',[0,0,1,1]],['3v3',[0,0,0,1,1,1]],['4v4',[0,0,0,0,1,1,1,1]],['5v5',[0,0,0,0,0,1,1,1,1,1]],['FFA',[0,1,2,3,4,5]]]){
 test('AR damage reaches the opponent: '+label,()=>{
  const r={rule:'ar',status:'active',round:1,matchKey:'m',ffa:label==='FFA',players:teams.map((team,i)=>({id:'p'+i,team,score:0,total:0,weapon:'ak'}))};
  resetAr(r);const p=r.players[0],q=r.players.at(-1),t=100000;q.ar.liveAt=t;
  const res=arFire(r,p,{round:1,matchKey:'m',seq:1,target:q.id,zone:'body',conf:.8},t);
  assert.equal(res.hit,true);assert.ok(q.ar.hp+q.ar.armor<150);
 });
}
