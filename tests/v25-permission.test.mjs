import test from 'node:test';import assert from 'node:assert/strict';
import {queryPermission,watchPermission,permissionHelp} from '../src/permission-help.mjs';
import {readFileSync} from 'node:fs';
test('queryPermission returns state, or unknown when unsupported/throws',async()=>{
 assert.equal(await queryPermission({query:async()=>({state:'denied'})},'geolocation'),'denied');
 assert.equal(await queryPermission(undefined,'geolocation'),'unknown');
 assert.equal(await queryPermission({query:async()=>{throw new Error('x');}},'camera'),'unknown');
});
test('watchPermission reports changes made in settings and can be stopped',async()=>{
 const status={state:'denied',onchange:null};const seen=[];
 const stop=watchPermission({query:async()=>status},'geolocation',s=>seen.push(s));
 await new Promise(r=>setTimeout(r,5));status.state='granted';status.onchange();
 assert.deepEqual(seen,['denied','granted']);stop();assert.equal(status.onchange,null);
});
test('help steps differ for iOS and Android, always end by re-checking',()=>{
 for(const kind of ['geolocation','camera'])for(const apple of [true,false]){const s=permissionHelp({kind,apple});assert.ok(s.length>=3);assert.match(s.at(-1),/ตรวจใหม่/);}
 assert.match(permissionHelp({kind:'geolocation',apple:true}).join(' '),/Safari/);
 assert.match(permissionHelp({kind:'geolocation',apple:false}).join(' '),/Chrome|ข้อมูลแอป/);
});
test('install gate wires re-check button, auto re-check and help',()=>{
 const s=readFileSync(new URL('../src/install-gate.jsx',import.meta.url),'utf8');
 assert.match(s,/watchPermission\(p,'geolocation'/);assert.match(s,/'ตรวจใหม่'/);assert.match(s,/permissionHelp\(\{kind:'geolocation'/);
});
