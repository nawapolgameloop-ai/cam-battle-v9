// Graphics and camera frame rate are independent preferences.
export const GRAPHICS = Object.freeze({
  minimum: {width:640,height:360,label:'ต่ำสุด'},
  battery: {width:854,height:480,label:'ต่ำ'},
  balanced: {width:1280,height:720,label:'กลาง'},
  high: {width:1920,height:1080,label:'สูง'},
});
export const FPS_OPTIONS=[30,60,120];
export function cameraConstraints(quality,fps,rearOnly=false){
  const q=GRAPHICS[quality]||GRAPHICS.balanced;
  const rate=FPS_OPTIONS.includes(fps)?fps:30;
  return {audio:false,video:{facingMode:rearOnly?{exact:'environment'}:{ideal:'environment'},width:{ideal:q.width},height:{ideal:q.height},frameRate:{ideal:rate,max:rate}}};
}
export async function openCamera(devices,quality,fps,rearOnly=false){
  if(!devices?.getUserMedia)throw Error('กล้องต้องใช้ HTTPS หรือ localhost');
  const constraints=cameraConstraints(quality,fps,rearOnly);
  async function request(c,fallback){const stream=await devices.getUserMedia(c);if(rearOnly){const track=stream.getVideoTracks?.()[0],facing=track?.getSettings?.().facingMode,supported=devices.getSupportedConstraints?.().facingMode;if(!track||(facing&&facing!=='environment')||(!facing&&!supported)){stream.getTracks().forEach(t=>t.stop());throw Error('ไม่สามารถยืนยันกล้องหลังได้ (ไม่รองรับกล้องหน้าในโหมดสนามจริง)');}}return {stream,fallback};}
  try{return await request(constraints,false);}
  catch(e){
    // Do not retry denied permissions, busy camera, or other unrelated failures.
    if(e.name!=='OverconstrainedError')throw e;
    const {ideal}=constraints.video.frameRate;
    return request({...constraints,video:{...constraints.video,frameRate:{ideal}}},true);
  }
}
export function measuredRate(first,last){
  if(!first||!last||last.time<=first.time||last.frames<first.frames)return null;
  return Math.round((last.frames-first.frames)*1000/(last.time-first.time)*10)/10;
}
export function readCameraStats(video,track,measured=null,fallback=false){
  let s={};try{s=track.getSettings?.()||{};}catch{}
  return {width:video.videoWidth||s.width||null,height:video.videoHeight||s.height||null,configured:Number.isFinite(s.frameRate)?s.frameRate:null,measured,fallback};
}
// Counts video frames submitted for composition; never estimates camera FPS from screen refresh.
export function monitorCamera(video,track,report,fallback=false){
  let live=true,callback=null,interval=null,base=null,latest=null;
  function emit(rate=null){if(live)report(readCameraStats(video,track,rate,fallback));}
  emit();
  if(typeof video.requestVideoFrameCallback==='function'){
    const tick=(now,meta)=>{if(!live)return;const point={time:now,frames:meta.presentedFrames};
      if(!base||globalThis.document?.hidden){base=point;latest=null;}
      else if(now-base.time>=1000){latest=measuredRate(base,point);base=point;}
      callback=video.requestVideoFrameCallback(tick);};
    callback=video.requestVideoFrameCallback(tick);
    let lastTime=video.currentTime;
    interval=setInterval(()=>{const moving=video.currentTime!==lastTime;lastTime=video.currentTime;emit(!globalThis.document?.hidden&&moving?latest:null);},1000);
  }else{
    interval=setInterval(()=>emit(),1000);
  }
  return ()=>{live=false;clearInterval(interval);if(callback!==null)video.cancelVideoFrameCallback?.(callback);};
}
// Explicit front/rear selection for abstract target mode and local preview.
// Never fall back to the opposite camera silently.
export async function openFacingCamera(devices,quality,fps,facing='environment'){
 if(!['environment','user'].includes(facing))throw Error('ไม่รองรับกล้องที่เลือก');
 if(!devices?.getUserMedia)throw Error('กล้องต้องใช้ HTTPS หรือ localhost');
 const c=cameraConstraints(quality,fps);c.video.facingMode={exact:facing};
 async function request(constraints,fallback){const stream=await devices.getUserMedia(constraints);const track=stream.getVideoTracks?.()[0];const actual=track?.getSettings?.().facingMode;if(!track||(actual&&actual!==facing)||(!actual&&!devices.getSupportedConstraints?.().facingMode)){stream.getTracks().forEach(t=>t.stop());throw Error('ไม่สามารถยืนยันกล้องที่เลือก');}return {stream,fallback,facing};}
 try{return await request(c,false);}catch(e){if(e.name!=='OverconstrainedError')throw e;return request({...c,video:{...c.video,frameRate:{ideal:c.video.frameRate.ideal}}},true);}
}
// Hysteresis for gallery rendering only, based on observed render-frame duration.
export function galleryResolution(samples,ratio){if(samples.length<20)return ratio;const mean=samples.reduce((a,b)=>a+b,0)/samples.length;return mean>28?Math.max(.65,ratio-.15):mean<18?Math.min(1.35,ratio+.05):ratio;}
