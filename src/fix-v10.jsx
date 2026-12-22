import React,{useState} from 'react';
import './fix-v10.css';
export const COLORS=[['แดง','#ff1f1f',0],['เขียว','#19d94a',125],['น้ำเงิน','#1f55ff',225],['เหลือง','#ffe500',54],['ชมพู','#ff1fd0',312],['ฟ้า','#10d8f0',187]];
let cv;
// Which enemy's marker colour is at the crosshair (video centre = screen centre). null = bystander.
export function markerAt(v,enemies,players){
 if(!v?.videoWidth)return null;
 cv??=document.createElement('canvas');cv.width=cv.height=48;
 const g=cv.getContext('2d',{willReadFrequently:true}),s=Math.min(v.videoWidth,v.videoHeight)*.22;
 g.drawImage(v,(v.videoWidth-s)/2,(v.videoHeight-s)/2,s,s,0,0,48,48);
 const d=g.getImageData(0,0,48,48).data,n=enemies.map(()=>0);
 for(let i=0;i<d.length;i+=4){
  const r=d[i],gr=d[i+1],b=d[i+2],max=Math.max(r,gr,b),c=max-Math.min(r,gr,b);
  if(max<90||c/max<.6)continue;
  const h=(60*(max===r?(gr-b)/c:max===gr?(b-r)/c+2:(r-gr)/c+4)+360)%360;
  enemies.forEach((e,k)=>{const t=COLORS[players.findIndex(p=>p.id===e.id)]?.[2],x=Math.abs(h-t);if(Math.min(x,360-x)<16)n[k]++;});
 }
 const best=Math.max(0,...n);
 return best>=90?enemies[n.indexOf(best)]:null;
}
const SHAPES={dot:'จุด',cross:'กากบาท',square:'สี่เหลี่ยม',circle:'วงกลม'};
const load=()=>{try{return {shape:'cross',size:36,color:'#00ff66',...JSON.parse(localStorage.getItem('fs.aim'))};}catch{return {shape:'cross',size:36,color:'#00ff66'};}};
export function Crosshair({mine}){
 const [c,setC]=useState(load),[open,setOpen]=useState(false);
 const set=x=>{const n={...c,...x};setC(n);try{localStorage.setItem('fs.aim',JSON.stringify(n));}catch{}};
 return <>
  <i className={'x10 x10-'+c.shape} style={{'--s':c.size+'px','--c':c.color}}/>
  <div className="x10-me" style={{borderColor:mine?.[1]}}>ติดกระดาษสี{mine?.[0]}ที่หน้าอก <b style={{background:mine?.[1]}}/></div>
  <button className="x10-btn" onClick={()=>setOpen(!open)}>เป้า</button>
  {open&&<div className="x10-panel">
   {Object.entries(SHAPES).map(([k,v])=><button key={k} className={k===c.shape?'on':''} onClick={()=>set({shape:k})}>{v}</button>)}
   <label>ขนาด <input type="range" min="10" max="90" value={c.size} onChange={e=>set({size:+e.target.value})}/></label>
   <label>สี <input type="color" value={c.color} onChange={e=>set({color:e.target.value})}/></label>
  </div>}
 </>;
}
