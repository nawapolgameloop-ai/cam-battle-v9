// Pure: points of a jagged "blade" ring (alternating outer/inner radius) around (50,50).
export function bladeRing(spikes=18,outer=49,inner=40){
 const pts=[];for(let i=0;i<spikes*2;i++){const r=i%2?inner:outer,a=Math.PI*i/spikes-Math.PI/2;pts.push(`${(50+r*Math.cos(a)).toFixed(1)},${(50+r*Math.sin(a)).toFixed(1)}`);}
 return pts.join(' ');
}
