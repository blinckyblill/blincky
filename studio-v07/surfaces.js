import {tiles,rect} from './geometry.js';
export function buildSurfaces(items,dimensions,catalog,colors,emit){
 const groups=new Map(),plinths=new Map();
 function group(map,key,meta){if(!map.has(key))map.set(key,{...meta,rects:[],holes:[]});return map.get(key)}
 for(const a of items){const [w,h,d]=dimensions(a),k=catalog[a.type][4];if(!['door','door2','draw','sink','oven','hob','corner','blind','dish'].includes(k))continue;
 const y=k==='dish'?h:h+.12, g=group(groups,Math.round(y*1000)+':'+a.top,{y, color:colors[a.top],th:.038});
 if(k==='corner'){const leg=.56;g.rects.push(rect(a,0,-d/2+(leg+.045)/2-.0075,w,leg+.045),rect(a,-w/2+(leg+.045)/2-.0075,leg/2+.01875,leg+.045,d-leg-.0375));}
 else g.rects.push(rect(a,0,.015,w,d+.045));
 if(k==='sink')g.holes.push(rect(a,0,.02,w*.54,d*.46));
 if(k==='hob')g.holes.push(rect(a,0,.01,w*.84,d*.70));
 if(k!=='dish'){const p=group(plinths,'base',{y:0,color:'#353733',th:.12});if(k==='corner'){const l=.56;p.rects.push(rect(a,0,-(d-l)/2,w,l),rect(a,-(w-l)/2,l/2,l,d-l));}else p.rects.push(rect(a,0,-.035,w-.001,d-.08));}
 }
 for(const g of [...groups.values(),...plinths.values()])for(const t of tiles(g.rects,g.holes))emit((t.x1-t.x0)/1000,g.th,(t.z1-t.z0)/1000,(t.x0+t.x1)/2000,g.y+g.th/2,(t.z0+t.z1)/2000,g.color);
}
