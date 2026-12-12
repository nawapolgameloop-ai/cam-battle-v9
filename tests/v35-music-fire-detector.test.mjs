import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMusicPref,musicVolume,MUSIC_BASE_VOLUME} from '../src/music.js';
import {bladeRing} from '../src/fire-ring.js';
import {loadModelBytes} from '../src/ar-detector.js';
test('music is on unless the player switched it off, and stays quiet',()=>{assert.equal(parseMusicPref(null),true);assert.equal(parseMusicPref('on'),true);assert.equal(parseMusicPref('off'),false);assert.ok(MUSIC_BASE_VOLUME<=.25);assert.equal(musicVolume(0),0);assert.ok(musicVolume(100)<=.25);assert.ok(musicVolume(50)<musicVolume(100));assert.equal(musicVolume('x'),0);});
test('blade ring has alternating spikes around the centre',()=>{const pts=bladeRing(18).split(' ').map(p=>p.split(',').map(Number));assert.equal(pts.length,36);assert.ok(pts.every(([x,y])=>x>0&&x<100&&y>0&&y<100));});
const big=()=>new Uint8Array(200000).fill(1);
test('detector model is fetched once and then served from cache',async()=>{
 const store=new Map();let fetches=0;
 const caches={open:async()=>({match:async u=>store.get(u)?new Response(store.get(u)):undefined,put:async(u,r)=>{store.set(u,new Uint8Array(await r.arrayBuffer()));}})};
 const fetchFn=async()=>{fetches++;return new Response(big());};
 const a=await loadModelBytes('https://x/m.tflite',caches,fetchFn);assert.equal(a.length,200000);
 const b=await loadModelBytes('https://x/m.tflite',caches,async()=>{throw Error('offline');});assert.equal(b.length,200000);assert.equal(fetches,1);
});
test('a tiny or failed download is rejected instead of cached',async()=>{
 await assert.rejects(loadModelBytes('https://x/m',undefined,async()=>new Response(new Uint8Array(10))),/ไม่สมบูรณ์/);
 await assert.rejects(loadModelBytes('https://x/m',undefined,async()=>new Response('no',{status:404})),/โหลดโมเดล/);
});
