import test from 'node:test';
import assert from 'node:assert/strict';
import {histogram,identify} from '../src/ar-identity.js';
const px=(r,g,b)=>histogram(Array.from({length:64},()=>[r,g,b,255]).flat());
test('only the scanned opponent is identified, a bystander is not',()=>{
 const foe={id:'p1'},profiles=new Map([['p1',[px(20,40,200)]]]);
 assert.equal(identify(px(25,45,205),[foe],profiles),foe);
 assert.equal(identify(px(200,30,30),[foe],profiles),null);
 assert.equal(identify(px(25,45,205),[foe],new Map()),null);
});
test('two opponents dressed alike are not guessed between',()=>{
 const p=new Map([['a',[px(10,10,10)]],['b',[px(12,12,12)]]]);
 assert.equal(identify(px(11,11,11),[{id:'a'},{id:'b'}],p),null);
});
