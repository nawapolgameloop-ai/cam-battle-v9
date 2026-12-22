import test from 'node:test';import assert from 'node:assert/strict';
import {progress,missionView} from '../server/missions.mjs';
test('missions pay once and reset daily',()=>{const u={coins:0},t=Date.UTC(2026,11,22);progress(u,{win:2},t);assert.equal(u.coins,100);progress(u,{win:2},t);assert.equal(u.coins,100);assert.equal(missionView(u,t+86400000).find(m=>m.id==='d-win').n,0);});
