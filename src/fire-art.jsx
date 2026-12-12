import React from 'react';
import {bladeRing} from './fire-ring.js';
import './fire-art.css';
const RING=bladeRing();
// Fire button artwork: spinning blade ring, red core, skull with glowing eyes, crosshair ticks. Pure SVG + CSS (no filters, light on phones).
export function FireArt({kick=0}){
 return <span className="fa" aria-hidden="true">
  <svg className="fa-ring" viewBox="0 0 100 100"><defs><linearGradient id="fa-blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff4d5e"/><stop offset="1" stopColor="#7a0612"/></linearGradient></defs><polygon points={RING} fill="url(#fa-blade)" stroke="#ffb3bb" strokeWidth=".6" strokeLinejoin="round"/></svg>
  <svg className="fa-core" viewBox="0 0 100 100">
   <defs><radialGradient id="fa-bg" cx="50%" cy="42%" r="62%"><stop offset="0" stopColor="#5a0a16"/><stop offset=".7" stopColor="#1b0308"/><stop offset="1" stopColor="#060102"/></radialGradient></defs>
   <circle cx="50" cy="50" r="37" fill="url(#fa-bg)" stroke="#ff2d3d" strokeWidth="1.6"/>
   <circle cx="50" cy="50" r="33" fill="none" stroke="#ff8d97" strokeOpacity=".55" strokeWidth=".7" strokeDasharray="2.2 2.6"/>
   <path d="M50 8v12M50 80v12M8 50h12M80 50h12" stroke="#ff4d5e" strokeWidth="2.2" strokeLinecap="round"/>
   <path d="M50 21c-13 0-21 9-21 20 0 7 3.600 12 8 15v9h6v-5h3v5h8v-5h3v5h6v-9c4.400-3 8-8 8-15 0-11-8-20-21-20z" fill="#fff1f2" stroke="#2a0409" strokeWidth="1.2" strokeLinejoin="round"/>
   <path d="M35 39l11 4-2 9-9-3z" fill="#ff1730"/><path d="M65 39l-11 4 2 9 9-3z" fill="#ff1730"/>
   <path d="M50 51l-4 8h8z" fill="#2a0409"/>
   <path d="M41 63v6M46 64v5M54 64v5M59 63v6" stroke="#2a0409" strokeWidth="1.1" strokeLinecap="round"/>
   <path d="M33 30l7 3M67 30l-7 3" stroke="#ff9aa6" strokeWidth="1.2" strokeLinecap="round" opacity=".7"/>
  </svg>
  {kick>0&&<i key={kick} className="fa-burst"/>}
 </span>;
}
