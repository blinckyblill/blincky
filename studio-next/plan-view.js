// Lightweight canvas plan for machines where a WebGL context cannot be created.
// It deliberately shows footprints, not a purported 3D rendering or fabrication drawing.
export function createPlanRenderer(plan) {
  const domElement=document.createElement('canvas'), ctx=domElement.getContext('2d');
  if(!ctx)throw Error('Canvas 2D not available');
  let ratio=1,w=0,h=0,dirty=true;
  const xr={isPresenting:false};
  const mark=()=>{dirty=true;};
  domElement.dataset.view='software-plan';
  function draw(){
    const {state, camera, selected, footprints, lines, label, above}=plan();
    if(!w||!h||!state||!camera)return;
    const px=x=>w*(x-camera.left)/(camera.right-camera.left);
    const py=z=>h*(camera.top+z)/(camera.top-camera.bottom);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle='#eeeae1';ctx.fillRect(0,0,w,h);
    const rect=(x0,z0,x1,z1)=>[px(x0),py(z0),px(x1)-px(x0),py(z1)-py(z0)];
    const b=rect(-state.w/2,-state.d/2,state.w/2,state.d/2);
    ctx.fillStyle='#fbf8f2';ctx.fillRect(...b);
    ctx.lineWidth=1;ctx.strokeStyle='#b8aa91';ctx.strokeRect(...b);
    for(const o of lines){
      const [x0,z0,x1,z1]=o.points;
      ctx.lineWidth=5; ctx.strokeStyle=o.type==='window'?'#417e93':'#9a6546';
      ctx.beginPath();ctx.moveTo(px(x0),py(z0));ctx.lineTo(px(x1),py(z1));ctx.stroke();
    }
    const items=[...state.items].sort((a,b)=>Number(above(a))-Number(above(b)));
    for(const item of items){
      const upper=above(item);
      ctx.lineWidth=2;ctx.strokeStyle=selected===item.id?'#946313':'#514c44';
      ctx.setLineDash(upper?[5,4]:[]);
      ctx.fillStyle=upper?'#cfc9bd99':item.color;
      for(const f of footprints(item)){
        const rectPx=rect(f.x-f.w/2,f.z-f.d/2,f.x+f.w/2,f.z+f.d/2);
        ctx.fillRect(...rectPx);ctx.strokeRect(...rectPx);
      }
      ctx.setLineDash([]);
      const maxWidth=Math.max(...footprints(item).map(f=>px(f.w)-px(0)))-6;
      if(maxWidth>25){
        ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#252722';
        ctx.fillText(label(item),px(item.x),py(item.z),maxWidth);
      }
    }
    ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#5e5545';
    ctx.fillText(Math.round(state.w*1000)+' mm',w/2,Math.max(14,b[1]-10));
    ctx.save();ctx.translate(Math.max(12,b[0]-13),h/2);ctx.rotate(-Math.PI/2);
    ctx.fillText(Math.round(state.d*1000)+' mm',0,0);ctx.restore();
  }
  return {
    domElement,xr,mark,
    setPixelRatio(value){ratio=value;},
    setSize(width,height){w=width;h=height;domElement.width=Math.round(width*ratio);domElement.height=Math.round(height*ratio);mark();},
    setAnimationLoop(loop){const tick=time=>{loop(time); requestAnimationFrame(tick);};requestAnimationFrame(tick);},
    render(){if(!dirty)return;dirty=false;draw();}
  };
}
