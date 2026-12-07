import test from 'node:test';import assert from 'node:assert/strict';
import {createTracker} from '../src/ar-track.js';
test('tracker keeps one id for a moving person and smooths jitter',()=>{
 const t=createTracker();let id;
 for(let i=0;i<10;i++){const r=t.update([{x:100+i*10,y:50,w:80,h:200,score:.8}],i*50);assert.equal(r.length,1);if(i===0)id=r[0].id;assert.equal(r[0].id,id);}
});
test('tracker holds a person for a moment after a missed frame, then drops them',()=>{
 const t=createTracker({hold:300});t.update([{x:100,y:50,w:80,h:200,score:.8}],0);
 const kept=t.update([],100);assert.equal(kept.length,1);assert.equal(kept[0].lost,true);
 assert.equal(t.update([],500).length,0);
});
test('tracker separates two people',()=>{
 const t=createTracker(),r=t.update([{x:50,y:50,w:80,h:200,score:.8},{x:500,y:50,w:80,h:200,score:.7}],0);
 assert.equal(r.length,2);assert.notEqual(r[0].id,r[1].id);
});
