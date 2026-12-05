// Wait for a decoded frame; never record, map, or upload the physical environment.
export function frameAvailable(video){return !!video&&video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0;}
export function waitForCameraFrame(video,{timeout=8000,signal}={}){
 return new Promise((resolve,reject)=>{
  let timer;const events=['loadeddata','canplay','playing','resize'];
  function cleanup(){clearTimeout(timer);for(const name of events)video.removeEventListener(name,check);signal?.removeEventListener('abort',abort);}
  function abort(){cleanup();reject(Error('ยกเลิกการเปิดกล้อง'));}
  function check(){if(frameAvailable(video)){cleanup();resolve({width:video.videoWidth,height:video.videoHeight});}}
  if(signal?.aborted)return abort();
  for(const name of events)video.addEventListener(name,check);
  signal?.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>{cleanup();reject(Error('ยังไม่ได้ภาพจากกล้อง ลองเปิดกล้องใหม่'));},timeout);check();
 });
}
export function readyForRound({cameraReady,connected,assetsReady,landscape,settingsOpen}){return !!(cameraReady&&connected&&assetsReady&&landscape&&!settingsOpen);}
