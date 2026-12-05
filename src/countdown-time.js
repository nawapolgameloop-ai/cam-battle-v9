// Pure UI projection of the server-owned clock. Never authorizes gameplay.
export function countdownStage(match, serverNow){
 if(match.status==='countdown')return Math.max(0,Math.min(10,Math.ceil((match.startAt-serverNow)/1000)));
 if(match.status==='active'&&serverNow>=match.startAt-250&&serverNow<match.startAt+1500)return 'START';
 return null;
}
