// Daily / weekly missions. Days and weeks roll over at Thai midnight (UTC+7); weeks start Monday.
const DAY=86400000;
const LIST=[['d-play','day','play',3,50,'เล่นจบ 3 แมตช์'],['d-win','day','win',2,100,'ชนะ 2 แมตช์'],['d-hit','day','hit',20,80,'ยิงโดน 20 ครั้ง'],['w-win','week','win',10,500,'ชนะ 10 แมตช์'],['w-hit','week','hit',150,400,'ยิงโดน 150 ครั้ง']];
const key=(period,now)=>{const d=Math.floor((now+7*3600000)/DAY);return period==='day'?d:Math.floor((d+3)/7);};
const current=(u,id,period,now)=>u.missions?.[id]?.key===key(period,now)?u.missions[id].n:0;
export const missionView=(u,now=Date.now())=>LIST.map(([id,period,,goal,coins,label])=>({id,period,goal,coins,label,n:Math.min(goal,current(u,id,period,now))}));
export function progress(u,add,now=Date.now()){u.missions=u.missions||{};for(const [id,period,type,goal,coins] of LIST){const before=current(u,id,period,now),n=Math.min(goal,before+(add[type]||0));if(n===before)continue;u.missions[id]={key:key(period,now),n};if(n===goal)u.coins+=coins;}}
