import {XP} from './gamedata.mjs';
export function progression(total=0){
 total=Number.isSafeInteger(total)&&total>=0?total:0;
 let level=1,remaining=total;const per=XP.perLevel;
 while(level<100&&remaining>=level*per){remaining-=level*per;level++;}
 return {level,totalXp:total,xp:level===100?0:remaining,xpNext:level===100?0:level*per};
}
export function matchXP(m,id){if(m.solo||!['elimination','time'].includes(m.reason))return 0;return !m.winner?XP.draw:m.winner===id?XP.win:XP.loss;}
