import React from 'react';
import {Bot,Shield,Radio} from 'lucide-react';
// Pure presentation only: no camera analysis, tracking, or hit testing.
export function LiveFrame(){return <div className="fs-live-frame" aria-hidden="true"><svg viewBox="0 0 1000 500" preserveAspectRatio="none"><path d="M28 44H15V135L47 162V338L15 365V456H28 M972 44H985V135L953 162V338L985 365V456H972 M40 12H210L244 27H756L790 12H960 M40 488H210L244 473H756L790 488H960" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/><path d="M40 90H53V130 M960 90H947V130 M40 410H53V370 M960 410H947V370" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg></div>}
export function DroneBadge({points}){return <><Bot aria-hidden="true" size={25}/><small>DRONE · +{points}</small></>}
export function LoadoutThumb({item}){return <><img className="fs-loadout-thumb" src={item==='ak'?'/armory/ak.webp':'/armory/m16.webp'} alt="" draggable="false"/><span>{item==='ak'?'AK':'M4'}</span></>}
export function VirtualShield({value,label='TEAM HP'}){return <div className="fs-shield-meter"><Shield size={15} aria-hidden="true"/><div><span>{label} · {value}/100</span><progress max={100} value={value}/></div></div>}
