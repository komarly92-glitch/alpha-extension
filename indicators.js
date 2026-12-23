export function calculate(a){
 let day=-1,v=0,pv=0,p2=0,g=0,l=0,e12=0,e26=0,sig=0;
 const out=[];
 for(let i=0;i<a.length;i++){
  const b=a[i],d=Math.floor(b.t/86400000);if(d!==day){day=d;v=0;pv=0;p2=0;}
  const p=(b.h+b.l+b.c)/3;v+=b.v;pv+=p*b.v;p2+=p*p*b.v;
  const vw=v?pv/v:NaN,sd=v?Math.sqrt(Math.max(0,p2/v-vw*vw)):NaN;
  if(i){const diff=b.c-a[i-1].c,up=Math.max(0,diff),dn=Math.max(0,-diff);if(i<=14){g+=up/14;l+=dn/14;}else{g=(g*13+up)/14;l=(l*13+dn)/14;}}
  const rsi=i<14?null:l===0?(g===0?50:100):100-100/(1+g/l);
  if(!i){e12=b.c;e26=b.c;}else{e12+=(b.c-e12)*2/13;e26+=(b.c-e26)*2/27;}
  const macd=e12-e26;sig=i?sig+(macd-sig)*2/10:macd;
  out.push({...b,vw,sd,z:sd>0?(b.c-vw)/sd:NaN,rsi,macd,signal:sig,hist:macd-sig});
 }return out;
}
export function momentum(a){const x=a.at(-1),p=a.at(-2);if(!p)return '—';const h=x.hist,prev=p.hist;if(h===prev)return 'Stable';return h>=0?(h>prev?'Haussier en accélération':'Haussier en ralentissement'):(h<prev?'Baissier en accélération':'Baissier en ralentissement');}
export function cross(a){for(let i=a.length-1;i>0;i--){const p=a[i-1].hist,c=a[i].hist;if((p<=0&&c>0)||(p>=0&&c<0))return {i,dir:c>0?'Haussier':'Baissier'};}return null;}
