import React from 'react';
import './fire-art.css';
// Fire button artwork with recoil, muzzle flash and reload lock overlay.
export function FireArt({kick=0,reloading=false}){
 return <span className={'fa'+(reloading?' is-reloading':'')} aria-hidden="true">
  <span className="fa-glow"/>
  <img key={kick} className={'fa-img'+(kick>0?' kick':'')} src="/brand/fire-shoot.webp" alt="" draggable="false"/>
  {kick>0&&!reloading&&<React.Fragment key={'b'+kick}><i className="fa-flash"/><i className="fa-wave"/></React.Fragment>}
  {reloading&&<span className="fa-reload"><i/><b>รีโหลด</b></span>}
 </span>;
}
