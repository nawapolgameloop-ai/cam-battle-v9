import React,{useEffect,useRef} from 'react';
import {RotateCw,Maximize} from 'lucide-react';
import {useOrientation} from './settings';
const installedApp=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches;}catch{return false;}};
// Installed app is already full-screen (manifest display: standalone). Calling requestFullscreen there makes
// Android show its "swipe to exit" overlay and bounce the player out, so only browser tabs/desktop use it.
export async function enterLandscape(){try{if(!installedApp()&&!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch{}try{await screen.orientation?.lock?.('landscape');}catch{}}
export function leaveFullscreen(){try{screen.orientation?.unlock?.();}catch{}try{document.exitFullscreen?.().catch(()=>{});}catch{}}
// Android edge-swipe / back gesture must not close or jump the installed game.
function useBackGuard(){useEffect(()=>{if(!installedApp())return;const mark={fsGuard:1};const arm=()=>{try{history.pushState(mark,'');}catch{}};arm();const onPop=()=>arm();window.addEventListener('popstate',onPop);return()=>window.removeEventListener('popstate',onPop);},[]);}
export function LandscapeGate({children}){useBackGuard();const o=useOrientation();const blocked=false;const content=useRef(null);useEffect(()=>{if(content.current)content.current.inert=blocked;},[blocked]);return <><div className="landscape-content" ref={content} aria-hidden={blocked||undefined}>{children}</div>{o==='portrait'&&<div className="rotate-gate fs-match-rotate" role="dialog" aria-modal="true"><RotateCw size={45}/><h1>หมุนมือถือเป็นแนวนอน</h1><p>หมุนเป็นแนวนอนสำหรับการแข่งขัน FaceShooter</p><button className="primary" onClick={enterLandscape}><Maximize size={18}/> เปิดเต็มจอ / หมุนหน้าจอ</button><small>หากหมุนไม่ได้ ให้ปลดล็อกการหมุนหน้าจอในเครื่องก่อน</small></div>}</>;}
