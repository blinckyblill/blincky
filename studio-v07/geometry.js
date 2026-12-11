// Axis-aligned rectangular union minus holes, integer millimetre grid.
export function tiles(rects,holes=[]){
 const all=[...rects,...holes], xs=[...new Set(all.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b),zs=[...new Set(all.flatMap(r=>[r.z0,r.z1]))].sort((a,b)=>a-b);
 const contains=(r,x,z)=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;
 const out=[];for(let j=0;j<zs.length-1;j++){let run=null;for(let i=0;i<xs.length-1;i++){const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2,yes=rects.some(r=>contains(r,x,z))&&!holes.some(r=>contains(r,x,z));if(yes){if(run)run.x1=xs[i+1];else run={x0:xs[i],x1:xs[i+1],z0:zs[j],z1:zs[j+1]}}if((!yes||i===xs.length-2)&&run){out.push(run);run=null}}}return out;
}
export function rect(a,x,z,w,d){const c=Math.round(Math.cos(a.r*Math.PI/2)),s=Math.round(Math.sin(a.r*Math.PI/2)),cx=a.x+c*x+s*z,cz=a.z-s*x+c*z,W=a.r%2?d:w,D=a.r%2?w:d;return {x0:Math.round((cx-W/2)*1000),x1:Math.round((cx+W/2)*1000),z0:Math.round((cz-D/2)*1000),z1:Math.round((cz+D/2)*1000)}}
