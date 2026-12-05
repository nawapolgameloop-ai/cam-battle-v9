// Keep virtual game targets in the unobstructed centre of the camera viewport.
// Coordinates are screen-space game data only; never derived from video frames.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function targetPosition(target){const x=Number.isFinite(target?.x)?target.x:50,y=Number.isFinite(target?.y)?target.y:50;return {left:`${clamp(x,13,87)}%`,top:`${Math.round(26+clamp(y,0,100)*.43)}%`};}

// Narrower screen-space area for the new separated icon layout.
export function iconSafeTargetPosition(target){const x=Number.isFinite(target?.x)?target.x:50,y=Number.isFinite(target?.y)?target.y:50;return {left:`${clamp(x,29,71)}%`,top:`${Math.round(36+clamp(y,0,100)*.28)}%`};}
