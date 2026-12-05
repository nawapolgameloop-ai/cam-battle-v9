import {test} from 'node:test';import assert from 'node:assert/strict';import {validPosition,nearby,TTL} from '../server/proximity.mjs';
const now=100000;const p=(lat,lon,accuracy=10,timestamp=now)=>validPosition({lat,lon,accuracy,timestamp},now);
test('radius with uncertainty: inside, outside, borderline',()=>{assert.equal(nearby(p(13,100),p(13.005,100),now),true);assert.equal(nearby(p(13,100),p(13.01,100),now),false);assert.equal(nearby(p(13,100,50),p(13.0085,100,50),now),false);});
test('missing, stale, invalid and inaccurate fixes are denied',()=>{assert.equal(p(91,100),null);assert.equal(p(13,100,101),null);assert.equal(p(13,100,10,now-TTL-1),null);assert.equal(nearby(p(13,100),null,now),false);assert.equal(nearby(p(13,100),p(13,100),now+TTL+1),false);});
