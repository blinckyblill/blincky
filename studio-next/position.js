import {rotatedExtent} from './geometry.js';
const toMetres = mm => Number.isFinite(mm) ? Math.round(mm*10)/10000 : NaN;
export function atRoomCoordinates(item, room, xMm, zMm, turn) {
  if (![room?.w, room?.d, xMm, zMm].every(Number.isFinite) || !Number.isInteger(turn) || turn<0 || turn>3)
    return null;
  return {...item,x:toMetres(xMm)-room.w/2,z:toMetres(zMm)-room.d/2,r:turn};
}
export function toRoomMillimetres(item, room) {
  const mm=m=>Math.round(m*10000)/10;
  return {x:mm(item.x+room.w/2), z:mm(item.z+room.d/2)};
}
// A cabinet's front is +Z before turning. Align its back to the selected wall.
export function againstWall(item, room, dims, wall) {
  const turns={back:0,left:1,front:2,right:3};
  if(!Object.hasOwn(turns,wall))return null;
  const r=turns[wall], next={...item,r};
  const [w,d]=rotatedExtent(next,dims);
  if(w>room.w+1e-8||d>room.d+1e-8)return null;
  const clamp=(n,max)=>Math.min(max,Math.max(-max,n));
  next.x=wall==='left' ? -room.w/2+w/2 : wall==='right' ? room.w/2-w/2 : clamp(item.x,(room.w-w)/2);
  next.z=wall==='back' ? -room.d/2+d/2 : wall==='front' ? room.d/2-d/2 : clamp(item.z,(room.d-d)/2);
  return next;
}
