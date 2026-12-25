import {TF,CONFIG,sleep} from './config.js';
import {symbols,candles,scanCandles,liveWithFallback} from './binance.js';
import {calculate,momentum,cross} from './indicators.js';
import {record,history} from './history.js';
import {settings,saveSettings,alertEvent} from './alerts.js';
import {drawChart} from './chart.js';
const $=id=>document.getElementById(id);
let mode='all';
let rows=[],running=false,selected=null,detailTF='1m',chart=null,detailCandles=[],stopLive=null,scanTimer=null;
const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(7)).toString():'—';
const date=t=>new Date(t).toLocaleString('fr-FR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let breakRows=[];
function render(){
 const tf=$('tf').value,lv=$('level').value,q=$('search').value.toUpperCase();
 const isBreak=mode==='break';
 $('level').disabled=isBreak;
 if(isBreak){
  const list=breakRows.filter(r=>r.tf===tf&&r.symbol.includes(q)).sort((a,b)=>b.t-a.t||a.symbol.localeCompare(b.symbol));
  for(const [id,dir] of [['above','bear'],['below','bull']]){
   const items=list.filter(r=>r.dir===dir);
   $(id).innerHTML=items.length?items.map(r=>`<button class="coin" data-symbol="${esc(r.symbol)}"><b>${esc(r.symbol)}</b><strong>${r.dir==='bear'?'↓ +1σ':'↑ −1σ'}</strong><small>${r.tf} · ${date(r.t)} · Clôture ${fmt(r.price)}</small></button>`).join(''):'<p class="muted">Aucune cassure confirmée.</p>';
  }
  return;
 }
 const filtered=rows.filter(r=>(mode==='all'||r.width>=CONFIG.volatilityThreshold)&&r.tf===tf&&(!lv||(lv==='3'?Math.abs(r.z)>=3:Math.abs(r.z)<3))&&r.symbol.includes(q)).sort((a,b)=>mode==='vol'?(b.width-a.width||Math.abs(b.z)-Math.abs(a.z)):Math.abs(b.z)-Math.abs(a.z));
 for(const [id,sign] of [['above',1],['below',-1]]){const list=filtered.filter(r=>Math.sign(r.z)===sign);$(id).innerHTML=list.length?list.map(r=>`<button class="coin" data-symbol="${r.symbol}"><b>${r.symbol}</b><strong>${r.z>0?'+':''}${r.z.toFixed(2)}σ</strong><small>${mode==='vol'?'Largeur ±3σ : '+r.width.toFixed(2)+' % · ':''}${r.tf} · Bougie clôturée · ${Math.abs(r.z)>=3?'≥ 3σ':'2–3σ'}</small></button>`).join(''):'<p class="muted">Aucune extension détectée.</p>';}
}
function upsertRow(e){const i=rows.findIndex(r=>r.id===e.id);if(i>=0)rows[i]=e;else rows.push(e);}
async function scan(){
 if(running||document.hidden)return;running=true;$('scan').disabled=true;
 const tf='1m';let done=0,errors=0;const fresh=[],freshBreak=[];
 try{
  const list=await symbols();$('progress').textContent=`Scan ${tf} : 0/${list.length} contrats · démarrage…`;
  let cursor=0;
  async function worker(){while(cursor<list.length){const symbol=list[cursor++];try{
    const a=calculate(await scanCandles(symbol,tf));
    const now=Date.now();const c=a.findLast(b=>b.end<now);
    if(c&&Number.isFinite(c.sd)&&c.sd>0){
     const i=a.indexOf(c),p=a[i-1];
     // Deux clôtures successives, chacune comparée à sa propre bande.
     // Ne pas confondre le reset VWAP UTC avec une cassure.
     if(p&&Math.floor(p.t/86400000)===Math.floor(c.t/86400000)&&Number.isFinite(p.z)&&Number.isFinite(c.z)){
      const dir=p.z>1&&c.z<1?'bear':p.z< -1&&c.z> -1?'bull':null;
      if(dir)freshBreak.push({symbol,tf,dir,t:c.t,price:c.c});
     }
     const hi=(c.h-c.vw)/c.sd,lo=(c.l-c.vw)/c.sd;
     for(const z of [hi>=2?hi:null,lo<=-2?lo:null]){
      if(z===null)continue;
      const e={id:symbol+':'+tf+':'+c.t+':'+Math.sign(z),symbol,tf,z,price:c.c,status:'closed',width:c.vw>0?600*c.sd/c.vw:NaN,t:c.t,seen:now,extreme:z>0?c.h:c.l};
      fresh.push(e);record(e);alertEvent(e);
     }
    }
   }catch(e){errors++;}
   done++;if(done%5===0||done===list.length)$('progress').textContent=`Scan ${tf} : ${done}/${list.length} · extensions ${fresh.length} · erreurs ${errors}`;
  }}
  await Promise.all(Array.from({length:CONFIG.concurrency},worker));
  rows=fresh;breakRows=freshBreak;render();$('progress').textContent=`Scan ${tf} terminé : ${done}/${list.length} · ${fresh.length} extensions · ${freshBreak.length} cassures · erreurs ${errors} · ${date(Date.now())}`;
 }catch(e){$('progress').textContent='Erreur : '+e.message;}
 finally{running=false;$('scan').disabled=false;}
}
function paintDetail(a){
 if(!a.length)return;const b=a.at(-1),x=cross(a);const state=b.rsi>=70?'Surachat':b.rsi<=30?'Survente':'Intermédiaire';
 $('detailBody').innerHTML=`<p>Prix : <b>${fmt(b.c)}</b> · VWAP : ${fmt(b.vw)} · ${fmt(b.z)}σ</p><table><tr><th>Bande</th><th>Bas</th><th>Haut</th></tr>${[1,2,3].map(n=>`<tr><td>${n}σ</td><td>${fmt(b.vw-n*b.sd)}</td><td>${fmt(b.vw+n*b.sd)}</td></tr>`).join('')}</table><h3>RSI 14</h3><p>${fmt(b.rsi)} · ${state}</p><h3>MACD 12/26/9</h3><p>MACD ${fmt(b.macd)} · Signal ${fmt(b.signal)} · Histogramme ${fmt(b.hist)}<br>${momentum(a)} · Dernier croisement : ${x?x.dir+' il y a '+(a.length-1-x.i)+' bougies':'non trouvé'}</p>`;
 if(chart)chart.update(a,[],true);else chart=drawChart($('chart'),a,[]);
}
async function detail(symbol,tf){
 if(stopLive){stopLive();stopLive=null;}if(chart){chart.destroy();chart=null;}selected=symbol;detailTF=tf;$('detailTitle').textContent=symbol+' · '+tf;$('detailTF').innerHTML=TF.map(t=>`<button data-tf="${t}" ${t===tf?'disabled':''}>${t}</button>`).join('');$('detailBody').textContent='Chargement des bougies…';$('liveStatus').textContent='Connexion au flux temps réel…';if(!$('detail').open)$('detail').showModal();
 try{
  const base=await candles(symbol,tf);if(selected!==symbol||detailTF!==tf)return;detailCandles=base;paintDetail(calculate(detailCandles));
  stopLive=liveWithFallback(symbol,tf,k=>{
   if(selected!==symbol||detailTF!==tf)return;
   const last=detailCandles.at(-1);if(last&&last.t===k.t)detailCandles[detailCandles.length-1]=k;else if(!last||k.t>last.t)detailCandles.push(k);
   if(detailCandles.length>(CONFIG.candlesByTF[tf]||150))detailCandles=detailCandles.slice(-(CONFIG.candlesByTF[tf]||150));
   paintDetail(calculate(detailCandles));
  },s=>$('liveStatus').textContent=s);
 }catch(e){$('detailBody').textContent='Erreur : '+e.message;$('liveStatus').textContent='Flux non démarré';}
}
function setMode(m){
 mode=m;
 for(const [id,v] of [['tabAll','all'],['tabVol','vol'],['tabBreak','break']])$(id).setAttribute('aria-pressed',String(m===v));
 $('volInfo').hidden=m!=='vol';$('breakInfo').hidden=m!=='break';
 $('headingAbove').className=m==='break'?'down':'up';$('headingBelow').className=m==='break'?'up':'down';
 $('headingAbove').textContent=m==='break'?'↓ Cassure baissière · +1σ':'↑ Mèche ou corps ≥ +2σ';
 $('headingBelow').textContent=m==='break'?'↑ Cassure haussière · −1σ':'↓ Mèche ou corps ≤ −2σ';
 render();
}
$('tabAll').onclick=()=>setMode('all');$('tabVol').onclick=()=>setMode('vol');$('tabBreak').onclick=()=>setMode('break');
$('scan').onclick=scan;$('tf').onchange=()=>{rows=[];render();scan();};
for(const id of ['level','search'])$(id).addEventListener(id==='search'?'input':'change',render);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.close){$(b.dataset.close).close();if(b.dataset.close==='detail'&&stopLive){stopLive();stopLive=null;}}if(b.dataset.symbol)detail(b.dataset.symbol,b.dataset.tf||$('tf').value);else if(b.dataset.tf&&selected)detail(selected,b.dataset.tf);});
$('detail').addEventListener('close',()=>{if(stopLive){stopLive();stopLive=null;}});
$('historyBtn').onclick=()=>{const a=history();$('historyList').innerHTML=a.length?a.map(e=>`<button class="coin" data-symbol="${esc(e.symbol)}" data-tf="${esc(e.tf)}">${esc(e.symbol)} · ${esc(e.tf)} · ${fmt(e.z)}σ<small>${date(e.t)} · ${'Bougie clôturée'} · ${fmt(e.price)}</small></button>`).join(''):'Aucune détection enregistrée.';$('history').showModal();};
$('notify').onclick=()=>{const s=settings();$('alertClosed').checked=s.closed;$('alertPush').checked=s.push;$('settings').showModal();};
$('saveAlerts').onclick=async()=>{let push=$('alertPush').checked;if(push){if(!('Notification'in window))push=false;else try{push=(await Notification.requestPermission())==='granted';}catch{push=false;}}saveSettings({live:false,closed:$('alertClosed').checked,push});$('settings').close();};
$('zoomIn').onclick=()=>chart?.zoom(.8);$('zoomOut').onclick=()=>chart?.zoom(1.25);
scanTimer=setInterval(()=>{if(!document.hidden&&!running)scan();},CONFIG.refreshMs);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!running)scan();});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
scan();
