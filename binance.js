import {API,CONFIG,sleep} from './config.js';
async function get(path){
 for(let i=0;i<4;i++){
  const r=await fetch(API+path,{cache:'no-store'});
  if(r.status===429||r.status===418){if(r.status===418)throw Error('Limite Binance : réessayer plus tard');await sleep(Math.max(2000,Number(r.headers.get('Retry-After')||2)*1000));continue}
  if(!r.ok)throw Error('Binance HTTP '+r.status);return r.json()
 }throw Error('Limite de requêtes')
}
export async function symbols(){const d=await get('/fapi/v1/exchangeInfo');return d.symbols.filter(s=>s.status==='TRADING'&&s.contractType==='PERPETUAL'&&s.quoteAsset==='USDT').map(s=>s.symbol)}
export async function candles(symbol,tf){const d=await get('/fapi/v1/klines?symbol='+encodeURIComponent(symbol)+'&interval='+tf+'&limit='+CONFIG.candles);return d.map(k=>({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],end:+k[6]}))}
