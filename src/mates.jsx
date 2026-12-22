import {useEffect,useState} from 'react';
import {COLORS} from './fix-v10.jsx';
// Finds teammates by their chest-paper colour in the live camera and marks them with a triangle.
export function Mates({r,myId}){
 const [marks,setMarks]=useState([]);
 useEffect(()=>{const c=document.createElement('canvas');c.width=96;c.height=54;const g=c.getContext('2d',{willReadFrequently:true});
  const scan=()=>{const v=[...document.querySelectorAll('video')].find(x=>x.videoWidth),me=r.players.find(p=>p.id===myId);
   if(!v||!me||document.hidden){setMarks([]);return;}
   const mates=r.players.map((p,i)=>({p,hue:COLORS[i]?.[2]})).filter(m=>m.p.id!==myId&&m.p.team===me.team&&m.hue!==undefined);
   if(!mates.length)return;
   g.drawImage(v,0,0,96,54);const d=g.getImageData(0,0,96,54).data,hits=mates.map(()=>[]);
   for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],B=d[i+2],max=Math.max(R,G,B),k=max-Math.min(R,G,B);if(max<90||k/max<.6)continue;
    const h=(60*(max===R?(G-B)/k:max===G?(B-R)/k+2:(R-G)/k+4)+360)%360;
    mates.forEach((m,n)=>{const x=Math.abs(h-m.hue);if(Math.min(x,360-x)<16)hits[n].push([i/4%96,Math.floor(i/384)]);});}
   const box=v.getBoundingClientRect(),s=Math.max(box.width/v.videoWidth,box.height/v.videoHeight),w=v.videoWidth*s,hgt=v.videoHeight*s;
   setMarks(mates.flatMap((m,n)=>{const list=hits[n];if(list.length<12)return[];
    const x=list.reduce((a,q)=>a+q[0],0)/list.length,y=list.reduce((a,q)=>a+q[1],0)/list.length;
    // Keep only compact patches, so scattered background colour is ignored.
    if(list.filter(q=>Math.abs(q[0]-x)<10&&Math.abs(q[1]-y)<10).length<list.length*.7)return[];
    return [{id:m.p.id,name:m.p.name,left:box.left+(box.width-w)/2+x/96*w,top:box.top+(box.height-hgt)/2+Math.min(...list.map(q=>q[1]))/54*hgt}];}));};
  const id=setInterval(scan,200);return()=>clearInterval(id);},[r,myId]);
 return marks.map(m=><div className="mx-mate" key={m.id} style={{left:m.left,top:m.top}}><span>{m.name}</span><i/></div>);
}
