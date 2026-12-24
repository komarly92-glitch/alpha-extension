export function drawChart(canvas,initial){
 const ctx=canvas.getContext('2d');let a=initial,count=45,offset=0,drag=null,hover=null,dpr=1,plotW=0,dx=1,visible=[],resizeObserver;
 const fmtTime=t=>new Date(t).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 const price=p=>Number.isFinite(p)?p.toLocaleString('en-US',{maximumSignificantDigits:8}):'—';
 function render(){
  const rect=canvas.getBoundingClientRect();if(!rect.width)return;
  const W=rect.width,H=rect.height||320;dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.round(W*dpr),h=Math.round(H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0c1421';ctx.fillRect(0,0,W,H);
  const end=Math.max(1,a.length-offset),start=Math.max(0,end-count);visible=a.slice(start,end);if(!visible.length)return;
  const right=Math.min(96,Math.max(68,W*.22)),top=30,bottom=32,ph=H-top-bottom;plotW=W-right;dx=plotW/visible.length;
  let lo=Infinity,hi=-Infinity;for(const b of visible){lo=Math.min(lo,b.l);hi=Math.max(hi,b.h);if(Number.isFinite(b.vw)&&Number.isFinite(b.sd)){lo=Math.min(lo,b.vw-3*b.sd);hi=Math.max(hi,b.vw+3*b.sd);}}
  const pad=(hi-lo||Math.abs(hi)*.001||1)*.06;lo-=pad;hi+=pad;
  const Y=p=>top+(hi-p)/(hi-lo)*ph,X=i=>(i+.5)*dx;
  ctx.font='11px system-ui';ctx.textBaseline='middle';ctx.lineWidth=1;
  const line=(x1,y1,x2,y2,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
  for(let i=0;i<=4;i++){const y=top+ph*i/4;line(0,y,plotW,y,'#253247');ctx.fillStyle='#b7c5d8';ctx.fillText(price(hi-(hi-lo)*i/4),plotW+4,y,right-5);}
  const ticks=Math.max(1,Math.floor(plotW/100)),step=Math.max(1,Math.ceil(visible.length/ticks));
  for(let i=0;i<visible.length;i+=step){const x=X(i);line(x,top,x,top+ph,'#202d40');ctx.fillStyle='#b7c5d8';ctx.textAlign='center';const label=fmtTime(visible[i].t);ctx.fillText(label,Math.max(36,Math.min(plotW-36,x)),H-13,Math.min(90,plotW));ctx.textAlign='left';}
  ctx.save();ctx.beginPath();ctx.rect(0,top-1,plotW,ph+2);ctx.clip();
  for(const n of [-3,-2,-1,0,1,2,3]){ctx.strokeStyle=n===0?'#f6c453':Math.abs(n)===2?'#739bff':'#53647d';ctx.lineWidth=n===0?1.8:1;ctx.beginPath();let active=false;visible.forEach((b,i)=>{const p=b.vw+n*b.sd;if(!Number.isFinite(p)){active=false;return;}if(active)ctx.lineTo(X(i),Y(p));else ctx.moveTo(X(i),Y(p));active=true;});ctx.stroke();}
  visible.forEach((b,i)=>{const col=b.c>=b.o?'#27c99b':'#f16c79';line(X(i),Y(b.h),X(i),Y(b.l),col);ctx.fillStyle=col;const bw=Math.max(1,dx*.68);ctx.fillRect(X(i)-bw/2,Math.min(Y(b.o),Y(b.c)),bw,Math.max(1,Math.abs(Y(b.o)-Y(b.c))));});
  const last=a.at(-1);if(offset===0){ctx.setLineDash([4,3]);line(0,Y(last.c),plotW,Y(last.c),'#f6c453');ctx.setLineDash([]);}
  if(hover!==null){const i=Math.max(0,Math.min(visible.length-1,Math.floor(hover/dx)));line(X(i),top,X(i),top+ph,'#c7d2e4');}
  ctx.restore();
  if(offset===0){const y=Math.max(top,Math.min(top+ph,Y(last.c)));ctx.fillStyle='#f6c453';ctx.fillRect(plotW,y-10,right,20);ctx.fillStyle='#101725';ctx.fillText(price(last.c),plotW+4,y,right-6);}
  const b=hover===null?last:visible[Math.max(0,Math.min(visible.length-1,Math.floor(hover/dx)))];ctx.fillStyle='#e6edf7';ctx.fillText(`${fmtTime(b.t)}  ·  ${price(b.c)}`,8,14,W-12);
 }
 function zoom(f){count=Math.max(12,Math.min(a.length,Math.round(count*f)));offset=Math.min(offset,Math.max(0,a.length-count));render();}
 const wheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.2:.8);};
 const down=e=>{drag=e.clientX;hover=e.clientX-canvas.getBoundingClientRect().left;canvas.setPointerCapture(e.pointerId);render();};
 const move=e=>{const x=e.clientX-canvas.getBoundingClientRect().left;hover=x;if(drag!==null){const delta=Math.trunc((e.clientX-drag)/Math.max(1,dx));if(delta){offset=Math.max(0,Math.min(Math.max(0,a.length-count),offset+delta));drag=e.clientX;}}render();};
 const up=()=>{drag=null;hover=null;render();};
 canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);window.addEventListener('resize',render);resizeObserver=new ResizeObserver(render);resizeObserver.observe(canvas);render();
 return {zoom,update(next,_div,follow=true){a=next;if(follow)offset=0;render();},destroy(){resizeObserver.disconnect();window.removeEventListener('resize',render);canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);}};
}
