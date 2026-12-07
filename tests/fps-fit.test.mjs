import test from 'node:test';import assert from 'node:assert/strict';
import {ndcBox,solveFit,muzzleOf,reloadSpeed} from '../src/fps-fit.js';
// a box 0.4 wide, 0.3 tall, 0.9 deep, centred in front of the camera
function box(){const s=[];for(let x=-.2;x<=.2;x+=.04)for(let y=-.15;y<=.15;y+=.03)for(const z of [-.3,-.5,-.8,-1.2])s.push(x,y,z);return Float32Array.from(s);}
test('fit puts the weapon in the lower-right corner at the requested size',()=>{
 const smp=box(),f=solveFit(smp,{fov:52,aspect:2});
 const b=ndcBox(smp,{fov:52,aspect:2,s:f.s,tx:f.tx,ty:f.ty,tz:f.tz});
 assert.ok(Math.abs(b.x1-1.04)<.05,'right edge '+b.x1);assert.ok(Math.abs(b.y0+1.1)<.05,'bottom edge '+b.y0);
 assert.ok(b.x1-b.x0<=1.0&&b.y1-b.y0<=1.3,'size');assert.ok(f.s>=.3&&f.s<=3);
});
test('fit survives a different screen aspect and ignores points behind the camera',()=>{
 const smp=Array.from(box());smp.push(0,-1,.4,0,-1,.5,.1,-1,.6);
 for(const aspect of [1.4,2.2]){const f=solveFit(Float32Array.from(smp),{fov:52,aspect});assert.ok(Number.isFinite(f.s+f.tx+f.ty+f.tz));}
 assert.deepEqual(solveFit(new Float32Array(3)),{s:1,tx:0,ty:0,tz:0});
});
test('muzzle is the far end of the gun',()=>{
 const g=[];for(let z=-.2;z>=-1;z-=.05)g.push(0,-.1,z);const m=muzzleOf(Float32Array.from(g));
 assert.ok(m.z<-.9&&Math.abs(m.length-.8)<.06);assert.equal(muzzleOf(new Float32Array(0)),null);
});
test('reload speed matches the server reload window and stays sane',()=>{
 assert.equal(reloadSpeed(2.4,2400),1);assert.ok(reloadSpeed(3.6,2400)>1.4); assert.equal(reloadSpeed(10,100),3.5);assert.equal(reloadSpeed(.1,5000),.5);
});
