import test from 'node:test';
import assert from 'node:assert/strict';
import {PERMISSION_KEY,PERMISSION_VERSION,readPermissionCheck,savePermissionCheck,clearPermissionCheck} from '../src/install-policy.mjs';
const mem=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('device check is remembered after one successful camera+GPS check',()=>{const s=mem();assert.equal(readPermissionCheck(s),false);assert.equal(savePermissionCheck(s),true);assert.equal(readPermissionCheck(s),true);});
test('a game update that bumps the permission version asks again',()=>{const s=mem();s.setItem(PERMISSION_KEY,JSON.stringify({version:'old',camera:true,gps:true}));assert.equal(readPermissionCheck(s),false);});
test('partial or corrupt records never skip the check',()=>{const s=mem();s.setItem(PERMISSION_KEY,JSON.stringify({version:PERMISSION_VERSION,camera:true,gps:false}));assert.equal(readPermissionCheck(s),false);s.setItem(PERMISSION_KEY,'{bad');assert.equal(readPermissionCheck(s),false);});
test('revoked permission clears the remembered check',()=>{const s=mem();savePermissionCheck(s);clearPermissionCheck(s);assert.equal(readPermissionCheck(s),false);});
