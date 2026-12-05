// Best of three: abstract target score contest, not physical-person detection.
export const SERIES_MODE='series';
export function initSeries(m){m.series={round:1,maxRounds:3,requiredWins:2,wins:Object.fromEntries(m.players.map(p=>[p.id,0])),rounds:[]};}
export function completeSeriesRound(m,winner,reason,now,finish){
 const s=m.series;if(m.status!=='active'||!s||s.rounds.some(r=>r.round===s.round))return false;
 s.rounds.push({round:s.round,winner,scores:Object.fromEntries(m.players.map(p=>[p.id,p.score])),hits:Object.fromEntries(m.players.map(p=>[p.id,p.hits])),endedAt:now});
 if(winner)s.wins[winner]++;
 const champ=m.players.find(p=>s.wins[p.id]>=s.requiredWins);
 if(champ||s.round>=s.maxRounds){
  for(const p of m.players){p.score=s.rounds.reduce((n,r)=>n+r.scores[p.id],0);p.hits=s.rounds.reduce((n,r)=>n+r.hits[p.id],0);}
  return finish(m,champ?.id??null,reason,now);
 }
 s.round++;m.status='setup';m.createdAt=now;m.startAt=null;m.endAt=null;m.lastEvent=null;
 for(const p of m.players){p.ready=false;p.score=0;p.combo=0;p.target=null;p.hits=0;p.lastHit=0;p.eliminatedAt=null;p.lives=3;p.ammo={ak:{mag:35,reserve:70,reloadUntil:0},m4:{mag:35,reserve:70,reloadUntil:0}};}
 m.seq++;return true;
}
