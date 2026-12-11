import test from 'node:test';
import assert from 'node:assert/strict';
import {technicalData} from '../technical-geometry.js';
import {itemFootprints} from '../geometry.js';
import {buildSurfaces} from '../surfaces.js';

const room = {w: 4, d: 3, height: 2.6, openings: []};
const part = (id,x,z,r,options = {}) => {
  const a = {id,x,z,r,type:'base60',kind:'door',label:'Onderkast 60',color:'#abcdef',
    width:0.6,depth:0.56,bottom:0.12,height:0.72,...options};
  if (!options.footprints) a.footprints = itemFootprints(a,[a.width,a.height,a.depth],a.kind);
  return a;
};
const projection = a => [a.from,a.to,a.bottom,a.top];

test('four elevations take their correct direction and 4000×2600/3000×2600 sizes', () => {
  const a = part(1,-1.2,-1.22,0);
  const b = part(2,-1.72,0.7,1);
  const c = part(3,1.2,1.22,2);
  const d = part(4,1.72,-0.7,3);
  const data = technicalData(room,[a,b,c,d],[]);
  assert.deepEqual([data.w,data.d,data.h],[4000,3000,2600]);
  assert.deepEqual(data.walls.map(w => [w.wall,w.width,w.height]),[
    ['back',4000,2600],['left',3000,2600],['front',4000,2600],['right',3000,2600],
  ]);
  assert.deepEqual(data.walls.map(w => w.parts.map(p => p.id)),[[1],[2],[3],[4]]);
  assert.deepEqual(data.walls.map(w => w.parts.map(projection)),Array(4).fill([[500,1100,120,840]]));
  assert.deepEqual(data.plan[0].rects,[{x0:500,x1:1100,z0:0,z1:560}]);
  assert.equal(data.plan[0].width,600);
  assert.equal(data.plan[0].label,'Onderkast 60');
  assert.equal(data.plan[0].upper,false);
  assert.deepEqual(data.unassigned,[]);
});

test('plan-origin openings mirror only inside-left/from-front elevations', () => {
  const names = ['back','left','front','right'];
  const openings = names.map((wall,i) => ({wall,id:i+1,type:'window',offset:.2,width:.8,sill:.95,height:.9}));
  const output = technicalData({...room,openings},[],[]);
  assert.deepEqual(output.walls.map(w=>w.openings.map(projection)),[
    [[200,1000,950,1850]],[[2000,2800,950,1850]],[[3000,3800,950,1850]],[[200,1000,950,1850]],
  ]);
});

test('attached means the facing wall with at most a 30 mm gap; island stays plan only', () => {
  const edge = part(1,0,-1.19,0);
  const outsideGap = part(2,0,-1.189,0);
  const changedFacing = part(3,0,-1.22,2);
  const island = part(4,-.1,.2,0,{type:'islandDeep',width:.8,depth:.9});
  const override = part(5,1.1,-1.18,0,{depth:.56,attachDepth:.6});
  const output = technicalData(room,[edge,outsideGap,changedFacing,island,override],[]);
  assert.deepEqual(output.walls[0].parts.map(p=>p.id),[1,5]);
  assert.deepEqual(output.unassigned,[2,3,4]);
  assert.equal(output.plan.length,5);
  assert.ok(output.plan[3].rects.every(r=>r.x0>=0 && r.z0>=0 && r.x1<=4000 && r.z1<=3000));
});

test('L corner projects to both walls, including rotated L, while preserving notched plan footprint', () => {
  const a = part(1,-1.55,-1.05,0,{kind:'corner',width:.9,depth:.9});
  const b = part(2,1.55,1.05,2,{kind:'corner',width:.9,depth:.9});
  const output = technicalData(room,[a,b],[]);
  assert.deepEqual(output.walls.map(w=>w.parts.map(p=>p.id)),[[1],[1],[2],[2]]);
  assert.deepEqual(output.walls[0].parts.map(projection),[[0,900,120,840]]);
  assert.deepEqual(output.walls[1].parts.map(projection),[[2100,3000,120,840]]);
  assert.deepEqual(output.plan[0].rects,[
    {x0:0,x1:900,z0:0,z1:560},
    {x0:0,x1:560,z0:560,z1:900},
  ]);
});

test('generated tops and plinth connect attached cabinets without spanning a real gap or adding islands', () => {
  const attached = [
    part(1,-1.5,-1.22,0), // 200..800
    part(2,-0.9,-1.22,0), // 800..1400
    part(3,-0.2,-1.22,0), // 1500..2100
  ];
  const island = part(4,1.3,0,0);
  const upper = part(5,.9,-1.34,0,{kind:'wall',depth:.32,bottom:1.55,height:.72});
  const tall = part(6,1.7,-1.22,0,{kind:'tall',height:2.5});
  const surfaces = [];
  buildSurfaces([...attached,island],p=>[p.width,p.height,p.depth],
    {base60:['base',.6,.72,.56,'door']},{oak:'#fff'},(w,h,d,x,y,z,color,meta)=>{
      surfaces.push({w,h,d,x,y,z,...meta});
    });
  const result = technicalData(room,[...attached,island,upper,tall],surfaces);
  assert.deepEqual(result.unassigned,[4]);
  assert.deepEqual(result.walls[0].surfaces,[
    {kind:'plinth',from:200,to:1400,bottom:0,top:120},
    {kind:'plinth',from:1500,to:2100,bottom:0,top:120},
    {kind:'worktop',from:200,to:1400,bottom:840,top:878},
    {kind:'worktop',from:1500,to:2100,bottom:840,top:878},
  ]);
  assert.equal(result.plan.find(a=>a.id===5).upper,true);
  assert.equal(result.plan.find(a=>a.id===6).aboveCeiling,true);
  assert.ok(result.walls.slice(1).every(w=>!w.surfaces.length));
});

test('surface uses exact builder bounds in preference to rounded center and clips surplus', () => {
  const a = part(1,-1.5,-1.22,0);
  const surface = {kind:'worktop',x:200,y:.859,z:100,w:.6,h:.038,d:.6,
    boundsMm:{x0:-1850,x1:-1421,z0:-1505,z1:-935}};
  const data = technicalData(room,[a],[surface]);
  assert.deepEqual(data.walls[0].surfaces,[{kind:'worktop',from:200,to:579,bottom:840,top:878}]);
});
