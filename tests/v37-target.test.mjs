import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveTarget} from '../src/ar-identity.js';
const a={id:'a'},b={id:'b'},red=[1,0],blue=[0,1];
test('1v1 counts a hit without a scan',()=>assert.equal(resolveTarget(null,[a],new Map()),a));
test('a scanned 1v1 opponent rejects other clothing',()=>{const p=new Map([['a',[red]]]);assert.equal(resolveTarget(red,[a],p),a);assert.equal(resolveTarget(blue,[a],p),null);});
test('several opponents still need a scan',()=>assert.equal(resolveTarget(red,[a,b],new Map()),null));
