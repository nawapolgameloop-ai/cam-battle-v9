import React,{useEffect,useRef} from 'react';
import {RotateCw,Maximize} from 'lucide-react';
import {useOrientation} from './settings';
export async function enterLandscape(){try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch{}try{await screen.orientation?.lock?.('landscape');}catch{}}
export function leaveFullscreen(){try{screen.orientation?.unlock?.();}catch{}try{document.exitFullscreen?.().catch(()=>{});}catch{}}
export function LandscapeGate({children}){const o=useOrientation();const blocked=o==='portrait';const content=useRef(null);useEffect(()=>{if(content.current)content.current.inert=blocked;},[blocked]);return <><div className="landscape-content" ref={content} aria-hidden={blocked||undefined}>{children}</div>{blocked&&<div className="rotate-gate" role="dialog" aria-modal="true"><RotateCw size={45}/><h1>หมุนมือถือเป็นแนวนอน</h1><p>CAM//BATTLE ใช้งานในแนวนอนเท่านั้น</p><button className="primary" onClick={enterLandscape}><Maximize size={18}/> เปิดเต็มจอ / หมุนหน้าจอ</button><small>หากหมุนไม่ได้ ให้ปลดล็อกการหมุนหน้าจอในเครื่องก่อน</small></div>}</>;}
