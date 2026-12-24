import {API,CONFIG,sleep} from './config.js';
let symbolsCache=null, symbolsAt=0, requestTail=Promise.resolve(), lastRequestAt=0;
async function pace(){
  const previous=requestTail;
  let release; requestTail=new Promise(r=>release=r);
  await previous;
  const wait=Math.max(0,CONFIG.requestIntervalMs-(Date.now()-lastRequestAt));
  if(wait) await sleep(wait);
  lastRequestAt=Date.now(); release();
}
async function get(path){
  for(let attempt=0;attempt<4;attempt++){
    await pace();
    const r=await fetch(API+path,{cache:'no-store'});
    if(r.status===429||r.status===418){
      const delay=Math.max(3000,Number(r.headers.get('Retry-After')||3)*1000);
      if(r.status===418) throw Error('Binance a temporairement bloqué les requêtes (HTTP 418). Attendre avant de relancer.');
      await sleep(delay); continue;
    }
    if(!r.ok) throw Error('Binance HTTP '+r.status);
    return r.json();
  }
  throw Error('Limite de requêtes Binance atteinte. Réessayer plus tard.');
}
export async function symbols(force=false){
  if(!force&&symbolsCache&&Date.now()-symbolsAt<CONFIG.symbolsCacheMs)return symbolsCache;
  try{
    const saved=JSON.parse(localStorage.getItem('ae-symbols-cache')||'null');
    if(!force&&saved?.at&&Date.now()-saved.at<CONFIG.symbolsCacheMs){symbolsCache=saved.list;symbolsAt=saved.at;return symbolsCache;}
  }catch{}
  const d=await get('/fapi/v1/exchangeInfo');
  symbolsCache=d.symbols.filter(s=>s.status==='TRADING'&&s.contractType==='PERPETUAL'&&s.quoteAsset==='USDT').map(s=>s.symbol);
  symbolsAt=Date.now();
  try{localStorage.setItem('ae-symbols-cache',JSON.stringify({at:symbolsAt,list:symbolsCache}));}catch{}
  return symbolsCache;
}
export async function candles(symbol,tf){
  const d=await get('/fapi/v1/klines?symbol='+encodeURIComponent(symbol)+'&interval='+tf+'&limit='+(CONFIG.candlesByTF[tf]||150));
  return d.map(k=>({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],end:+k[6]}));
}
export function liveKline(symbol,tf,onCandle,onStatus=()=>{}){
  const stream=`${symbol.toLowerCase()}@kline_${tf}`;
  const url=`wss://fstream.binance.com/ws/${stream}`;
  let ws,closed=false,retry=0,timer;
  const connect=()=>{
    if(closed)return;
    try{ws=new WebSocket(url);}catch(e){onStatus('WebSocket indisponible');schedule();return;}
    ws.onopen=()=>{retry=0;onStatus('Flux prix connecté');};
    ws.onmessage=e=>{try{const m=JSON.parse(e.data),k=m.k;if(!k)return;onCandle({t:+k.t,o:+k.o,h:+k.h,l:+k.l,c:+k.c,v:+k.v,end:+k.T,closed:!!k.x});}catch{}};
    ws.onerror=()=>onStatus('Reconnexion du flux…');
    ws.onclose=()=>{if(!closed){onStatus('Flux interrompu · reconnexion…');schedule();}};
  };
  const schedule=()=>{clearTimeout(timer);retry=Math.min(retry+1,6);timer=setTimeout(connect,Math.min(30000,1000*2**retry));};
  connect();
  return ()=>{closed=true;clearTimeout(timer);try{ws?.close();}catch{}};
}
// Secours REST si le WebSocket est bloqué ou silencieux.
export function liveWithFallback(symbol,tf,onCandle,onStatus){
 let stopped=false,lastMessage=0,polling=false,wsActive=false;
 const stopWS=liveKline(symbol,tf,k=>{lastMessage=Date.now();wsActive=true;onCandle(k);},s=>{if(!stopped)onStatus(s);});
 const poll=async()=>{
  if(stopped||document.hidden||polling||Date.now()-lastMessage<12000)return;
  polling=true;
  try{
   const r=await fetch(API+'/fapi/v1/klines?symbol='+encodeURIComponent(symbol)+'&interval='+tf+'&limit=2',{cache:'no-store'});
   if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json(),k=data.at(-1);
   if(!stopped&&k&&Date.now()-lastMessage>=12000){onCandle({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],end:+k[6],closed:false});onStatus('Prix actualisé · secours REST (5 s)');}
  }catch(e){if(!stopped&&Date.now()-lastMessage>=12000)onStatus('Flux indisponible · '+e.message+' · nouvelle tentative');}finally{polling=false;}
 };
 const timer=setInterval(poll,5000);poll();
 return ()=>{stopped=true;clearInterval(timer);stopWS();};
}
