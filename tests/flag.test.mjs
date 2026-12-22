import test from 'node:test';import assert from 'node:assert/strict';
import {resetFlag,tickFlag} from '../server/flag.mjs';
test('holding a point captures it, contesting pauses, owner scores',()=>{const r={spots:[{lat:17,lon:102}],players:[{id:'a',team:0,score:0,total:0},{id:'b',team:1,score:0,total:0}]};resetFlag(r,0);let both=false;const pos=t=>id=>id==='a'||both?{lat:17,lon:102,accuracy:5,at:t}:null;
 for(let t=1000;t<=9000;t+=1000)tickFlag(r,t,pos(t),()=>true);assert.equal(r.flags[0].owner,0);assert.ok(r.flagScore[0]>0);both=true;for(let t=10000;t<=25000;t+=1000)tickFlag(r,t,pos(t),()=>true);assert.equal(r.flags[0].owner,0);});
test('downed player respawns only at the own spawn point',()=>{const r={spots:[],spawns:[{lat:17,lon:102},{lat:17.01,lon:102}],players:[{id:'a',team:0,score:0,total:0,ar:{hp:0}}]};resetFlag(r,0);const at=lat=>t=>()=>({lat,lon:102,accuracy:5,at:t});
 for(let t=1000;t<=6000;t+=1000)tickFlag(r,t,at(17.005)(t),()=>true);assert.equal(r.players[0].ar.hp,0);for(let t=7000;t<=10000;t+=1000)tickFlag(r,t,at(17)(t),()=>true);assert.ok(r.players[0].ar.hp>0);});
