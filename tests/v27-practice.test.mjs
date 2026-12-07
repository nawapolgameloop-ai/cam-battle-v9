import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {PRACTICE,spawnDrone,stepDrone,droneUnderCrosshair,applyPlayerDamage} from '../src/ar-practice-logic.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const W=1280,H=720;
const drone=(o={})=>({id:1,x:.5,y:.5,vx:0,vy:0,size:.2,hp:100,dead:false,hitAt:0,aim:false,fireAt:0,...o});

test('V27 practice: fire hits only the drone under the centre crosshair (no touch position)',()=>{
 assert.equal(droneUnderCrosshair([drone({x:.2,y:.5})],W,H),null);               // far from centre
 const hit=droneUnderCrosshair([drone()],W,H);assert.ok(hit);assert.equal(hit.zone,'core');
 const edge=droneUnderCrosshair([drone({x:.5+.06,y:.5})],W,H);assert.ok(edge);assert.equal(edge.zone,'body');
 assert.equal(droneUnderCrosshair([drone({dead:true})],W,H),null);               // dead drones are not targets
 assert.equal(droneUnderCrosshair([],0,0),null);
});
test('V27 practice: nearest drone to the crosshair wins',()=>{
 const a=drone({id:1,x:.53}),b=drone({id:2,x:.5});
 assert.equal(droneUnderCrosshair([a,b],W,H).drone.id,2);
});
test('V27 practice: drones stay inside the playable area and keep moving',()=>{
 const d=spawnDrone(1,0);for(let i=0;i<2000;i++)stepDrone(d,.033,i*33);
 assert.ok(d.x>=.14&&d.x<=.86&&d.y>=.28&&d.y<=.68);
 const dead=drone({dead:true,x:.3,vx:1});stepDrone(dead,1,0);assert.equal(dead.x,.3);
});
test('V27 practice: armor soaks damage first, HP never goes negative',()=>{
 const g={hp:100,armor:3};assert.equal(applyPlayerDamage(g,5),5);assert.deepEqual([g.hp,g.armor],[98,0]);
 const low={hp:2,armor:0};assert.equal(applyPlayerDamage(low,5),2);assert.equal(low.hp,0);
});
test('V27 practice: 3 body shots or 2 core shots down a drone',()=>{
 assert.ok(PRACTICE.body*3>=PRACTICE.droneHp&&PRACTICE.body*2<PRACTICE.droneHp);
 assert.ok(PRACTICE.core*2>=PRACTICE.droneHp&&PRACTICE.core<PRACTICE.droneHp);
});
test('V27 UI wiring: practice uses the FIRE button, is labelled, and the lobby no longer offers tap-drone play',()=>{
 const p=read('src/ar-practice.jsx'),m=read('src/main.jsx'),t=read('src/team-room.jsx'),d=read('src/ar-duel.jsx'),css=read('src/ar-duel.css');
 assert.match(p,/PRACTICE MODE/);assert.match(p,/className="ar-fire"/);assert.match(p,/droneUnderCrosshair/);
 assert.doesNotMatch(p,/onClick=\{[^}]*target-hit|setMarked/);                    // no tap-the-drone selection
 assert.doesNotMatch(p,/MediaRecorder|getImageData|captureStream|fetch\(/);       // nothing leaves the device
 assert.match(m,/<ArPractice /);assert.match(m,/onDrones=/);
 assert.doesNotMatch(m,/QUICK PLAY/);assert.doesNotMatch(m,/เริ่มฝึกคนเดียว/);assert.doesNotMatch(m,/แข่งขันเป้ากราฟิกบนภาพกล้องจริง/);
 assert.doesNotMatch(t,/VIRTUAL PvP<\/button>/);assert.match(t,/AR DUEL/);
 assert.doesNotMatch(d,/ar-blood|ar-vignette|ar-frame/);   // V32: no pop-up decorations on the screen edges
});
test('V27 wiring: quick duel button, gyro-anchored drones and cover display are connected',()=>{
 const m=read('src/main.jsx'),p=read('src/ar-practice.jsx'),d=read('src/ar-duel.jsx');
 assert.match(m,/op:'quick'/);assert.match(m,/quick-cancel/);assert.match(m,/QUICK DUEL/);
 assert.match(p,/deviceorientation/);assert.match(p,/requestSensors/);assert.match(p,/projectWorld/);assert.match(p,/spawnWorldDrone/);
 assert.doesNotMatch(d,/ar-cover/);assert.match(d,/createTracker/);   // V32: no COVER block; real-time tracked boxes
});
