// Pure helpers for the AR DUEL HUD (unit-tested in tests/v31-hud.test.mjs).
import {rotationMatrix,forward,azimuthOf} from './ar-orient.js';
// Mission checklist shown on the left of the HUD. Everything is derived from server state, nothing is invented.
export function missions({alive,hp,foes,round,ended}){
 const dead=foes.length>0&&foes.every(f=>!(f.ar?.hp>0));
 return [
  {id:'elim',label:foes.length===1?`Eliminate ${foes[0].name}`:'Eliminate all rivals',done:dead},
  {id:'survive',label:`Survive Round ${round}`,done:!!ended&&!!alive},
  {id:'hp',label:'HP ≥ 50%',done:!!alive&&hp>=50}
 ];
}
// Compass bearing (0=N, 90=E, clockwise) of the direction the back camera looks at, from an ABSOLUTE deviceorientation reading.
export function cameraBearing(alpha,beta,gamma){
 const az=azimuthOf(forward(rotationMatrix(alpha,beta,gamma)));
 return (((90-az*180/Math.PI)%360)+360)%360;
}
// 0..1 position of the opponent blip on the radar (1 = at the edge = maxM metres away).
export const radarRadius=(m,maxM=100)=>Number.isFinite(m)?Math.max(0,Math.min(1,m/maxM)):null;
// 0..4 signal bars from a ping in ms.
export const pingBars=ms=>!Number.isFinite(ms)?0:ms<60?4:ms<120?3:ms<220?2:1;
