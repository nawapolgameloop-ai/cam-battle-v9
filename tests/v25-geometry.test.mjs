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
test('V27 cover: a person only partly visible behind a wall cannot be locked',()=>{
 const standing={x:600,y:200,w:100,h:300,score:.9},behindWall={x:600,y:300,w:110,h:100,score:.9},weak={x:600,y:200,w:100,h:300,score:.4};
 assert.equal(aimAt([standing],1280,720,1280,720,{cx:650,cy:350}).locked,true);
 const c=aimAt([behindWall],1280,720,1280,720,{cx:655,cy:350});assert.equal(c.locked,false);assert.equal(c.cover,true);
 assert.equal(aimAt([weak],1280,720,1280,720,{cx:650,cy:350}).locked,false);
});
