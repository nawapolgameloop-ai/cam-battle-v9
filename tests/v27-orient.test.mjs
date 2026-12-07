import test from 'node:test';import assert from 'node:assert/strict';
import {rotationMatrix,forward,azimuthOf,wrapPi,projectWorld} from '../src/ar-orient.js';
import {spawnWorldDrone,stepWorldDrone,droneUnderCrosshair} from '../src/ar-practice-logic.js';
const W=1280,H=720,D=Math.PI/180;
// Phone held upright (portrait) facing "north": alpha 0, beta 90, gamma 0.
const R=rotationMatrix(0,90,0);
test('V27 orient: upright phone looks along the horizon; a drone straight ahead projects to the screen centre',()=>{
 const f=forward(R);assert.ok(Math.abs(f[2])<1e-9);assert.ok(Math.abs(azimuthOf(f)-90*D)<1e-9);
 for(const ang of [0,90,180,270]){const p=projectWorld(R,azimuthOf(f),0,ang,W,H);assert.ok(p.vis);assert.ok(Math.hypot(p.x-W/2,p.y-H/2)<1e-6,'angle '+ang);}
});
test('V27 orient: turning the phone moves drones across the screen (world-anchored)',()=>{
 const az=azimuthOf(forward(R));
 // portrait: a drone to the east (clockwise from north) is on the right
 assert.ok(projectWorld(R,az-10*D,0,0,W,H).x>W/2);assert.ok(projectWorld(R,az+10*D,0,0,W,H).x<W/2);
 // drone above the horizon is higher on screen (smaller y)
 assert.ok(projectWorld(R,az,10*D,0,W,H).y<H/2);
 // turn the phone 10° to the right (alpha decreases): the same drone now sits on the LEFT of centre
 const turned=rotationMatrix(-10,90,0);assert.ok(projectWorld(turned,az,0,0,W,H).x<W/2);
 // landscape (angle 90 and 270 are mirror images)
 const a=projectWorld(R,az-10*D,0,90,W,H),b=projectWorld(R,az-10*D,0,270,W,H);
 assert.ok(Math.abs((a.y-H/2)+(b.y-H/2))<1e-6);
});
test('V27 orient: things behind the camera are not visible',()=>{
 const az=azimuthOf(forward(R));assert.equal(projectWorld(R,az+Math.PI,0,90,W,H).vis,false);
 assert.ok(Math.abs(wrapPi(3*Math.PI)-Math.PI)<1e-9||Math.abs(wrapPi(3*Math.PI)+Math.PI)<1e-9);
});
test('V27 orient: a world drone can be shot only when it is projected under the crosshair',()=>{
 const az=azimuthOf(forward(R)),d=spawnWorldDrone(1,0,az);d.az=az;d.el=0;d.el0=0;
 const q=projectWorld(R,d.az,d.el,90,W,H);Object.assign(d,{px:q.x,py:q.y,pr:90,vis:q.vis});
 assert.ok(droneUnderCrosshair([d],W,H));
 const off=projectWorld(R,az-30*D,0,90,W,H);Object.assign(d,{px:off.x,py:off.y,vis:off.vis});
 assert.equal(droneUnderCrosshair([d],W,H),null);
 d.vis=false;d.px=W/2;d.py=H/2;assert.equal(droneUnderCrosshair([d],W,H),null);  // not visible = not hittable
 for(let i=0;i<500;i++)stepWorldDrone(d,.033,i*33);assert.ok(Number.isFinite(d.az)&&Math.abs(d.el)<.5);
});
