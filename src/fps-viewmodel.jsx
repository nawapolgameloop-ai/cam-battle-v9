import React,{useEffect,useRef} from 'react';
import {getAsset,getResource} from './resources.js';
import {solveFit,muzzleOf,reloadSpeed} from './fps-fit.js';
// First-person arms + weapon (the animated rigs already shipped in /models). Transparent canvas drawn over the live camera.
// Gameplay never depends on this: if WebGL or the model fails, onReady(false) and the 2D weapon stays.
const FOV=48;   // V32: narrower lens = less stretching of the arms/gun at the screen corner
const RIG={
 ak:{cam:'Camera',gun:'ak74m',idle:/idle$/i,draw:/draw$/i,shot:/shot$/i,reload:/ak_reload$/i,reloadEmpty:/reload_full$/i,shotSeconds:.3},
 m4:{cam:'FPS_Camera',gun:'M4_D',idle:null,draw:/^draw$/i,shot:/^fire$/i,reload:/^reload$/i,reloadEmpty:/^reload_empty$/i,shotSeconds:.3}
};
// The M4 pack stores every clip on one shared timeline (Fire = 7.5–8.3 s…): cut each clip out so it starts at 0.
function trim(T,clip){let lo=Infinity,hi=0;for(const t of clip.tracks){if(!t.times.length)continue;lo=Math.min(lo,t.times[0]);hi=Math.max(hi,t.times[t.times.length-1]);}
 if(!(hi>lo))return clip;if(lo<.02)return clip;const fps=30;return T.AnimationUtils.subclip(clip,clip.name,Math.floor(lo*fps),Math.ceil(hi*fps)+1,fps);}
function glow(T){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,236,150,.95)');r.addColorStop(.45,'rgba(255,150,40,.55)');r.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
 g.strokeStyle='rgba(255,230,160,.9)';g.lineWidth=5;g.lineCap='round';for(const a of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){g.beginPath();g.moveTo(64-Math.cos(a)*60,64-Math.sin(a)*60);g.lineTo(64+Math.cos(a)*60,64+Math.sin(a)*60);g.stroke();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
export function FpsViewmodel({weapon,shot,reloadUntil,now,empty,skin,paused,gapMs=340,onReady}){
 const host=useRef(null),api=useRef(null),live=useRef({});live.current={weapon,shot,reloadUntil,now,empty,skin,paused,gapMs,onReady};
 useEffect(()=>{
  let alive=true,raf=0,renderer,ro,T,scene,camera,sway,flash,light,flashT=0,kick=0,acc=0,prev=0,active=null,glowTex,pmrem,envTex;
  const rigs={},pending={},ctrl=new AbortController();let lastShot=live.current.shot,lastReload=0;
  const ready=v=>live.current.onReady?.(v);
  const play=(rig,clip,{loop=false,ts=1,fade=.08}={})=>{if(!rig||!clip)return;const a=rig.mixer.clipAction(clip);a.reset();a.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);a.clampWhenFinished=true;a.timeScale=ts;a.setEffectiveWeight(1);if(rig.cur&&rig.cur!==a)a.crossFadeFrom(rig.cur,fade,false);a.play();rig.cur=a;};
  const tint=rig=>{const hex=live.current.skin;rig.model.traverse(o=>{for(const m of [].concat(o.material||[])){if(!m.color||m.name!==rig.cfg.gun)continue;if(!m.userData.base)m.userData.base=m.color.clone();m.color.copy(m.userData.base);if(hex)m.color.multiply(new T.Color(hex));}});};
  const fit=rig=>{const w=host.current?.clientWidth||1,h=host.current?.clientHeight||1;const f=solveFit(rig.samples,{fov:FOV,aspect:w/h});rig.root.scale.setScalar(f.s);rig.root.position.set(f.tx,f.ty,f.tz);};
  async function build(id,{GLTFLoader}){
   const cfg=RIG[id],asset=getAsset(id);if(!cfg||!asset)throw Error('ไม่พบโมเดล');
   const {buffer}=await getResource(asset,{signal:ctrl.signal});if(!alive)return null;
   const gltf=await new GLTFLoader().parseAsync(buffer,'');if(!alive)return null;
   const model=gltf.scene;model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;for(const m of [].concat(o.material||[])){if(m.envMapIntensity!==undefined)m.envMapIntensity=1;for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])m[k].anisotropy=4;}}});
   const mixer=new T.AnimationMixer(model),clips=gltf.animations.filter(c=>c.duration>0&&Number.isFinite(c.duration)).map(c=>trim(T,c));
   const pick=re=>re&&clips.find(c=>re.test(c.name))||null;
   const rig={id,cfg,model,mixer,cur:null,clip:{idle:pick(cfg.idle),draw:pick(cfg.draw),shot:pick(cfg.shot),reload:pick(cfg.reload),reloadEmpty:pick(cfg.reloadEmpty)}};
   // settle on the resting pose (Draw's last frame for the M4 pack, Idle for the AK) to measure the rig
   const rest=rig.clip.idle||rig.clip.draw;if(rest){const a=mixer.clipAction(rest);a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.time=rig.clip.idle?0:rest.duration;mixer.update(0);rig.cur=a;}
   model.updateMatrixWorld(true);
   const node=model.getObjectByName(cfg.cam),C=new T.Vector3();if(node)node.getWorldPosition(C);else new T.Box3().setFromObject(model).getCenter(C);
   const pivot=new T.Group();pivot.add(model);pivot.position.copy(C).multiplyScalar(-1);
   const root=new T.Group();root.add(pivot);root.rotation.y=Math.PI;root.visible=false;sway.add(root);root.updateMatrixWorld(true);rig.root=root;
   const v=new T.Vector3(),all=[],gun=[];
   model.traverse(o=>{if(!o.isMesh)return;const n=o.geometry.attributes.position.count,step=Math.max(1,Math.floor(n/700)),isGun=[].concat(o.material).some(m=>m?.name===cfg.gun);
    for(let i=0;i<n;i+=step){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);all.push(v.x,v.y,v.z);if(isGun)gun.push(v.x,v.y,v.z);}});
   rig.samples=Float32Array.from(all);const mz=muzzleOf(Float32Array.from(gun))||muzzleOf(rig.samples);
   if(mz){rig.muzzle=new T.Vector3(-mz.x,mz.y,-mz.z);rig.gunLength=mz.length;}   // back into root-local space (undo the 180° turn)
   tint(rig);fit(rig);
   mixer.addEventListener('finished',e=>{if(rig.cfg.idle&&e.action===rig.cur&&active===rig)play(rig,rig.clip.idle,{loop:true,fade:.15});});
   return rig;
  }
  function equip(id){
   if(!RIG[id])return;active&&(active.root.visible=false);active=null;
   const rig=rigs[id];if(!rig){renderer?.clear();if(!pending[id])pending[id]=import('three/addons/loaders/GLTFLoader.js').then(m=>build(id,m)).then(r=>{if(!r)return;rigs[id]=r;if(live.current.weapon===id)equip(id);}).catch(()=>{if(alive&&live.current.weapon===id)ready(false);}).finally(()=>{delete pending[id];});ready(false);return;}
   active=rig;rig.root.visible=true;fit(rig);tint(rig);
   if(rig.clip.draw)play(rig,rig.clip.draw,{ts:1,fade:0});else if(rig.clip.idle)play(rig,rig.clip.idle,{loop:true,fade:0});
   if(rig.clip.idle)rig.mixer.clipAction(rig.clip.idle);   // AK returns to idle through 'finished'
   syncReload(true);ready(true);
  }
  function fire(){
   if(!active)return;const r=active;if(r.reloading&&performance.now()<r.reloading)return;
   if(r.clip.shot)play(r,r.clip.shot,{ts:Math.max(1,r.clip.shot.duration/Math.max(.08,Math.min(r.cfg.shotSeconds,(live.current.gapMs||340)/1000*.9))),fade:.02});
   kick=1;flashT=.07;if(r.muzzle){flash.position.copy(r.muzzle);flash.scale.setScalar(Math.max(.05,(r.gunLength||.8)*.34)*(.85+Math.random()*.4));flash.material.rotation=Math.random()*6.28;light.position.copy(r.muzzle);r.root.add(flash,light);}
  }
  function syncReload(force){
   const L=live.current,until=L.reloadUntil||0;if(!active||(!force&&until===lastReload))return;lastReload=until;
   if(!until){return;}const remaining=until-L.now;if(remaining<120)return;
   const r=active,empty=L.empty,clip=(empty&&r.clip.reloadEmpty)||r.clip.reload;if(!clip)return;
   play(r,clip,{ts:reloadSpeed(clip.duration,remaining),fade:.1});r.reloading=performance.now()+remaining;
  }
  api.current={equip,fire,syncReload,tint:()=>{for(const r of Object.values(rigs))tint(r);}};
  (async()=>{try{
   const [mod,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);if(!alive)return;T=mod;
   renderer=new T.WebGLRenderer({antialias:(globalThis.devicePixelRatio||1)<2,alpha:true,powerPreference:'low-power'});
   renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
   renderer.domElement.className='ar-fps-canvas';host.current.appendChild(renderer.domElement);
   scene=new T.Scene();camera=new T.PerspectiveCamera(FOV,1.8,.01,60);sway=new T.Group();scene.add(sway);
   // V32 lighting: soft studio reflections (metal looks like metal instead of flat grey) + key / cool rim / warm fill.
   try{const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');if(!alive)return;pmrem=new T.PMREMGenerator(renderer);envTex=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environment=envTex;scene.environmentIntensity=.9;}catch{}
   scene.add(new T.HemisphereLight(0xdcecff,0x2a3139,.9));
   const key=new T.DirectionalLight(0xfff0d8,2.2);key.position.set(2,3,1.5);scene.add(key);
   const rim=new T.DirectionalLight(0x4fe6ff,1.5);rim.position.set(-3,1,-1);scene.add(rim);
   const fill=new T.DirectionalLight(0xffb27a,.7);fill.position.set(1,-2,2);scene.add(fill);
   glowTex=glow(T);flash=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false}));flash.renderOrder=20;flash.visible=false;
   light=new T.PointLight(0xffa24a,0,2.5,1.6);
   const size=()=>{const w=host.current?.clientWidth,h=host.current?.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);for(const r of Object.values(rigs))fit(r);};
   ro=new ResizeObserver(size);ro.observe(host.current);size();
   equip(live.current.weapon);
   const tick=t=>{raf=requestAnimationFrame(tick);const dt=prev?Math.min((t-prev)/1000,.1):0;prev=t;acc+=dt;
    if(document.hidden||live.current.paused||!active||acc<.016)return;const step=acc;acc=0;
    if(live.current.shot!==lastShot){lastShot=live.current.shot;fire();}
    syncReload();
    active.mixer.update(step);
    const s=t/1000;kick*=Math.exp(-step*16);
    sway.rotation.set(Math.sin(s*1.3)*.0035+kick*.035,Math.sin(s*.9)*.003,Math.sin(s*1.1)*.002);sway.position.set(Math.sin(s*.8)*.0012,Math.sin(s*1.6)*.0016,0);
    if(flashT>0){flashT-=step;flash.visible=flashT>0;light.intensity=flashT>0?8*(flashT/.07):0;if(flashT<=0){flash.parent?.remove(flash);light.parent?.remove(light);}}
    renderer.render(scene,camera);};
   raf=requestAnimationFrame(tick);
  }catch{if(alive)ready(false);}})();
  return()=>{alive=false;ctrl.abort();cancelAnimationFrame(raf);ro?.disconnect();api.current=null;
   for(const r of Object.values(rigs)){r.mixer.stopAllAction();r.mixer.uncacheRoot(r.model);const mats=new Set(),geos=new Set(),texs=new Set();
    r.model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)texs.add(v);}if(o.isSkinnedMesh)o.skeleton?.dispose();});
    for(const t of texs){t.dispose();t.source?.data?.close?.();}for(const m of mats)m.dispose();for(const g of geos)g.dispose();}
   glowTex?.dispose();envTex?.dispose();pmrem?.dispose();flash?.material.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement?.remove();};
 },[]);
 useEffect(()=>{api.current?.equip(weapon);},[weapon]);
 useEffect(()=>{api.current?.tint();},[skin]);
 return <div className="ar-fps" ref={host} aria-hidden="true"/>;
}
