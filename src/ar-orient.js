// Device-orientation maths for world-anchored drones (pure functions, unit-tested).
// World frame: x = east-ish, y = north-ish, z = up. (alpha is an arbitrary reference on most phones, so we only use RELATIVE yaw.)
const D=Math.PI/180;
// W3C DeviceOrientation rotation matrix R = Rz(alpha)·Rx(beta)·Ry(gamma): device coords -> world coords.
export function rotationMatrix(alpha,beta,gamma){
 const a=alpha*D,b=beta*D,g=gamma*D,cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
 return [
  [cA*cG-sA*sB*sG,-cB*sA,cG*sA*sB+cA*sG],
  [cG*sA+cA*sB*sG,cA*cB,sA*sG-cA*cG*sB],
  [-cB*sG,sB,cB*cG]];
}
// Direction the back camera looks at (device -z axis) in world coordinates.
export const forward=R=>[-R[0][2],-R[1][2],-R[2][2]];
export const azimuthOf=v=>Math.atan2(v[1],v[0]);
export const wrapPi=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI;};
export const unit=(az,el)=>[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)];
// Project a world direction (az/el radians) to screen pixels for the back camera.
// screenAngle = screen.orientation.angle (0,90,180,270). hfovDeg = horizontal field of view across the screen's WIDTH.
export function projectWorld(R,az,el,screenAngle,W,H,hfovDeg=62){
 const v=unit(az,el);
 // device coords c = R^T v
 const cx=R[0][0]*v[0]+R[1][0]*v[1]+R[2][0]*v[2],cy=R[0][1]*v[0]+R[1][1]*v[1]+R[2][1]*v[2],cz=R[0][2]*v[0]+R[1][2]*v[1]+R[2][2]*v[2];
 const f=-cz;                                  // depth in front of the camera
 const a=((Math.round(screenAngle/90)%4)+4)%4*90;
 const [sx,sy]=a===0?[cx,cy]:a===90?[-cy,cx]:a===180?[-cx,-cy]:[cy,-cx];
 const fpx=(W/2)/Math.tan(hfovDeg*D/2);
 if(f<=.05)return {x:0,y:0,f,fpx,vis:false};
 return {x:W/2+sx/f*fpx,y:H/2-sy/f*fpx,f,fpx,vis:true};
}
export const screenAngle=()=>{try{const a=screen.orientation?.angle;if(Number.isFinite(a))return a;}catch{}return Number.isFinite(window.orientation)?window.orientation:90;};
// iOS 13+ needs a permission prompt triggered by a tap.
export const needsSensorPermission=()=>typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function';
export async function requestSensors(){
 try{if(needsSensorPermission())return (await DeviceOrientationEvent.requestPermission())==='granted';}catch{return false;}
 return typeof DeviceOrientationEvent!=='undefined';
}
