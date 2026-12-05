export function progression(total=0){
 total=Number.isSafeInteger(total)&&total>=0?total:0;
 let level=1,remaining=total;
 while(level<100&&remaining>=level*50){remaining-=level*50;level++;}
 return {level,totalXp:total,xp:level===100?0:remaining,xpNext:level===100?0:level*50};
}
export function matchXP(m,id){if(m.solo||!['elimination','time'].includes(m.reason))return 0;return !m.winner?15:m.winner===id?25:10;}
