import React,{useState} from 'react';
import './fix-v10.css';
export const COLORS=[['แดง','#ff1f1f',0],['เขียว','#19d94a',125],['น้ำเงิน','#1f55ff',225],['เหลือง','#ffe500',54],['ชมพู','#ff1fd0',312],['ฟ้า','#10d8f0',187]];
const SHAPES={dot:'จุด',cross:'กากบาท',square:'สี่เหลี่ยม',circle:'วงกลม'};
const load=()=>{try{return {shape:'cross',size:36,color:'#00ff66',...JSON.parse(localStorage.getItem('fs.aim'))};}catch{return {shape:'cross',size:36,color:'#00ff66'};}};
export function Crosshair(){
 const [c,setC]=useState(load),[open,setOpen]=useState(false);
 const set=x=>{const n={...c,...x};setC(n);try{localStorage.setItem('fs.aim',JSON.stringify(n));}catch{}};
 return <>
  <i className={'x10 x10-'+c.shape} style={{'--s':c.size+'px','--c':c.color}}/>
  <button className="x10-btn" onClick={()=>setOpen(!open)}>เป้า</button>
  {open&&<div className="x10-panel">
   {Object.entries(SHAPES).map(([k,v])=><button key={k} className={k===c.shape?'on':''} onClick={()=>set({shape:k})}>{v}</button>)}
   <label>ขนาด <input type="range" min="10" max="90" value={c.size} onChange={e=>set({size:+e.target.value})}/></label>
   <label>สี <input type="color" value={c.color} onChange={e=>set({color:e.target.value})}/></label>
  </div>}
 </>;
}
