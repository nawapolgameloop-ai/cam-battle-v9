export const MAX_RANGE=1000, TTL=40000, MAX_ACCURACY=100;
export function validPosition(b,now=Date.now()){
 if(![b.lat,b.lon,b.accuracy,b.timestamp].every(Number.isFinite)||Math.abs(b.lat)>90||Math.abs(b.lon)>180||b.accuracy<=0||b.accuracy>MAX_ACCURACY||b.timestamp>now+5000||now-b.timestamp>TTL)return null;
 return {lat:b.lat,lon:b.lon,accuracy:b.accuracy,at:Math.min(now,b.timestamp)};
}
export function fresh(p,now=Date.now()){return !!p&&now-p.at<=TTL;}
export function nearby(a,b,now=Date.now()){
 if(!fresh(a,now)||!fresh(b,now))return false;
 const rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;
 const d=6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
 return d+a.accuracy+b.accuracy<=MAX_RANGE;
}
// Great-circle distance in metres between two fresh fixes, or null if either fix is stale.
export function distanceM(a,b,now=Date.now()){
 if(!fresh(a,now)||!fresh(b,now))return null;
 const rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
