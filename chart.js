export function drawChart(canvas,a,div){
 const ctx=canvas.getContext('2d');let count=80,offset=0,drag=null;
 function render(){
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#0c1421';ctx.fillRect(0,0,w,h);
 const end=Math.max(1,a.length-offset),start=Math.max(0,end-count),v=a.slice(start,end);
 let min=Infinity,max=-Infinity;
 for(const b of v){min=Math.min(min,b.l,Number.isFinite(b.vw-3*b.sd)?b.vw-3*b.sd:b.l);max=Math.max(max,b.h,Number.isFinite(b.vw+3*b.sd)?b.vw+3*b.sd:b.h)}
 const span=max-min||1,dx=(w-85)/v.length,Y=p=>15+(max-p)/span*(h-40),X=i=>(i+.5)*dx;
 ctx.font='14px sans-serif';ctx.fillStyle='#aab8ca';ctx.fillText(max.toPrecision(5),w-80,20);ctx.fillText(min.toPrecision(5),w-80,h-20);
 for(const n of [-3,-2,-1,0,1,2,3]){
 ctx.strokeStyle=n===0?'#f6c453':Math.abs(n)===2?'#739bff':'#45546a';ctx.lineWidth=n===0?2:1;ctx.beginPath();let active=false;
 v.forEach((b,i)=>{const p=b.vw+n*b.sd;if(!Number.isFinite(p)){active=false;return}if(!active){ctx.moveTo(X(i),Y(p));active=true}else ctx.lineTo(X(i),Y(p))});ctx.stroke()
 }
 v.forEach((b,i)=>{ctx.strokeStyle=ctx.fillStyle=b.c>=b.o?'#27c99b':'#f16c79';ctx.beginPath();ctx.moveTo(X(i),Y(b.h));ctx.lineTo(X(i),Y(b.l));ctx.stroke();ctx.fillRect(X(i)-dx*.32,Math.min(Y(b.o),Y(b.c)),Math.max(1,dx*.64),Math.max(1,Math.abs(Y(b.o)-Y(b.c))))});
 for(const d of div.filter(d=>!d.invalid&&d.y>=start&&d.y<end).slice(0,12)){const b=a[d.y];ctx.fillStyle='#ffcc66';ctx.fillText(d.indicator.toUpperCase(),X(d.y-start),Math.max(14,Y(d.side==='high'?b.h:b.l)-6))}
 }
 function zoom(f){count=Math.max(15,Math.min(a.length,Math.round(count*f)));render()}
 const wheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.2:.8)};
 const down=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 const move=e=>{if(drag===null)return;const step=Math.max(1,canvas.clientWidth/count),delta=Math.trunc((e.clientX-drag)/step);if(delta){offset=Math.max(0,Math.min(a.length-count,offset+delta));drag=e.clientX;render()}};
 const up=()=>drag=null;
 canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);render();
 return {zoom,destroy(){canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up)}}
}
