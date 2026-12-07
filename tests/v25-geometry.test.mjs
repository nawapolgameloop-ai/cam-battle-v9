import test from 'node:test';import assert from 'node:assert/strict';
import {coverTransform,boxToScreen,aimAt} from '../src/ar-geometry.js';
test('cover transform crops the longer axis, never stretches',()=>{
 const t=coverTransform(1280,720,800,600);assert.ok(Math.abs(t.s-600/720)<1e-9);assert.ok(t.ox<0);assert.equal(t.oy,0);
});
test('person under the crosshair locks, head zone near top of box',()=>{
 const box={x:600,y:200,w:100,h:300,score:.9};            // video px, 1280x720 shown on 1280x720
 const body=aimAt([box],1280,720,1280,720,{cx:650,cy:360});assert.equal(body.locked,true);assert.equal(body.zone,'body');
 const head=aimAt([box],1280,720,1280,720,{cx:650,cy:230});assert.equal(head.zone,'head');
 assert.equal(aimAt([box],1280,720,1280,720,{cx:100,cy:360}).locked,false);
});
test('mapping respects cover crop offset',()=>{
 const s=boxToScreen({x:640,y:0,w:10,h:10},1280,720,600,600);   // centre of a wide video on a square screen
 assert.ok(Math.abs(s.x-300)<1e-6);
});
test('no boxes or bad sizes never lock',()=>{assert.equal(aimAt([],1280,720,800,600).locked,false);assert.equal(aimAt([{x:0,y:0,w:9,h:9}],0,0,800,600).locked,false);});
test('V32: a person peeking over a wall (head+shoulders only) IS lockable, with a head zone on the upper half',()=>{
 const peek={x:600,y:300,w:110,h:100,score:.8};
 const a=aimAt([peek],1280,720,1280,720,{cx:655,cy:320});assert.equal(a.locked,true);assert.equal(a.partial,true);assert.equal(a.zone,'head');
 assert.equal(aimAt([peek],1280,720,1280,720,{cx:655,cy:390}).zone,'body');
});
test('V32: aim assist snaps to a person just beside the crosshair, but not to one far away',()=>{
 const p={x:700,y:200,w:100,h:300,score:.8};
 assert.equal(aimAt([p],1280,720,1280,720,{cx:670,cy:360}).locked,true);   // 30 px outside the box
 assert.equal(aimAt([p],1280,720,1280,720,{cx:400,cy:360}).locked,false);
});
test('V32: weak detections and boxes that were last seen too long ago never lock',()=>{
 const weak={x:600,y:200,w:100,h:300,score:.2},old={x:600,y:200,w:100,h:300,score:.9,age:900};
 assert.equal(aimAt([weak],1280,720,1280,720,{cx:650,cy:350}).locked,false);
 assert.equal(aimAt([old],1280,720,1280,720,{cx:650,cy:350}).locked,false);
});
