// Pivots à deux bougies de chaque côté ; heuristique, pas un signal d'ordre.
export function divergences(a){
 const result=[];
 for(const indicator of ['rsi','macd']){
  for(const side of ['high','low']){
   const piv=[];const k=side==='high'?'h':'l';
   for(let i=2;i<a.length-2;i++){
    const val=a[i][k],others=[a[i-2][k],a[i-1][k],a[i+1][k],a[i+2][k]];
    if(others.every(x=>side==='high'?val>x:val<x)&&a[i][indicator]!=null)piv.push(i)
   }
   for(let j=1;j<piv.length;j++){
    const x=piv[j-1],y=piv[j],p=a[x][k],q=a[y][k],u=a[x][indicator],v=a[y][indicator];
    let type='';
    if(side==='high'&&q>p&&v<u)type='Classique baissière';
    if(side==='high'&&q<p&&v>u)type='Cachée baissière';
    if(side==='low'&&q<p&&v>u)type='Classique haussière';
    if(side==='low'&&q>p&&v<u)type='Cachée haussière';
    if(type){const invalid=a.slice(y+1).some(b=>side==='high'?b.c>Math.max(p,q):b.c<Math.min(p,q));result.push({indicator,type,x,y,invalid,side,t:a[y].t})}
   }
  }
 }return result.sort((a,b)=>b.t-a.t)
}
