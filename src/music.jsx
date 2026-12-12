import React,{useEffect,useState} from 'react';
import {Volume2,VolumeX} from 'lucide-react';
import {installMusic,musicOn,subscribeMusic,toggleMusic} from './music.js';
import './music.css';
export function MusicButton({className=''}){
 const [on,setOn]=useState(musicOn);
 useEffect(()=>subscribeMusic(setOn),[]);
 return <button type="button" className={'fs-music '+className+(on?'':' off')} aria-pressed={on} aria-label={on?'ปิดเพลง':'เปิดเพลง'} title={on?'ปิดเพลง':'เปิดเพลง'} onClick={toggleMusic}>{on?<Volume2 size={17}/>:<VolumeX size={17}/>}<span>เพลง</span></button>;
}
// Mounted once, only after the install/permission gate. Starts the loop on the first tap.
export function MusicFloat(){
 useEffect(()=>installMusic(),[]);
 return <MusicButton className="fs-music-float"/>;
}
