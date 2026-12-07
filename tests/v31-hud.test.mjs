import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {missions,cameraBearing,radarRadius,pingBars} from '../src/ar-hud-logic.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('V31 mission checklist comes from real state',()=>{
 const foe=(hp)=>({name:'Rival_P1',ar:{hp}});
 let m=missions({alive:true,hp:78,foes:[foe(62)],round:1,ended:false});
 assert.deepEqual(m.map(x=>x.done),[false,false,true]);assert.equal(m[0].label,'Eliminate Rival_P1');assert.equal(m[1].label,'Survive Round 1');
 m=missions({alive:true,hp:30,foes:[foe(0)],round:2,ended:true});assert.deepEqual(m.map(x=>x.done),[true,true,false]);
 m=missions({alive:false,hp:0,foes:[foe(10)],round:1,ended:true});assert.deepEqual(m.map(x=>x.done),[false,false,false]);
 assert.equal(missions({alive:true,hp:100,foes:[foe(1),foe(1)],round:1,ended:false})[0].label,'Eliminate all rivals');
});
test('V31 camera bearing from absolute orientation',()=>{
 const near=(a,b)=>assert.ok(Math.abs(((a-b+540)%360)-180)<1e-6,`${a} vs ${b}`);
 near(cameraBearing(0,90,0),0);near(cameraBearing(90,90,0),270);near(cameraBearing(270,90,0),90);near(cameraBearing(180,90,0),180);
});
test('V31 radar radius and ping bars',()=>{
 assert.equal(radarRadius(50),.5);assert.equal(radarRadius(500),1);assert.equal(radarRadius(null),null);
 assert.deepEqual([30,100,150,400,undefined].map(pingBars),[4,3,2,1,0]);
});
test('V31 landscape only: AR screen gates portrait, manifest locks landscape, no walking joystick',()=>{
 const d=read('src/ar-duel.jsx'),css=read('src/ar-duel.css');
 assert.match(d,/useOrientation\(\)==='portrait'/);assert.match(d,/canFire=ack&&!portrait/);assert.match(d,/className="ar-rotate"/);
 assert.match(read('public/site.webmanifest'),/"orientation":\s*"landscape"/);
 assert.doesNotMatch(d,/joystick|ar-joy/i);assert.doesNotMatch(css,/\.ar-joy/);
 assert.match(d,/className="ar-fire"/);assert.match(d,/ar-rail/);
});
