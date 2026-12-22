import test from 'node:test';import assert from 'node:assert/strict';
import {createGpsGuard} from '../server/gps-guard.mjs';import {setConfig,publicFlag} from '../server/flag.mjs';
test('running passes, teleporting is rejected',()=>{const g=createGpsGuard(),at=lat=>({lat,lon:102,accuracy:5});assert.ok(g('a',at(17),0));assert.ok(g('a',at(17.0002),3000));assert.equal(g('a',at(17.01),6000),false);assert.ok(g('a',at(17.0004),9000));});
test('host options are allow-listed',()=>{const r={spots:[]};setConfig(r,{key:'radius',value:18});assert.equal(publicFlag(r).radius,18);assert.throws(()=>setConfig(r,{key:'radius',value:999}));assert.throws(()=>setConfig(r,{key:'goal',value:1}));});
