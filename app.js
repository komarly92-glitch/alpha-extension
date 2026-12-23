import {TF,CONFIG,sleep} from './config.js';
import {symbols,candles,liveKline} from './binance.js';
import {calculate,momentum,cross} from './indicators.js';
import {divergences} from './divergences.js';
import {record,history} from './history.js';
import {settings,saveSettings,alertEvent} from './alerts.js';
import {drawChart} from './chart.js';
const $=id=>document.getElementById(id);
let rows=[],running=false,selected=null,detailTF='15m',chart=null,detailCandles=[],stopLive=null,scanTimer=null;
const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(7)).toString():'—';
const date=t=>new Date(t).toLocaleString('fr-FR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 const tf=$('tf').value,st=$('status').value,lv=$('level').value,q=$('search').value.toUpperCase();
 const filtered=rows.filter(r=>r.tf===tf&&(!st||r.status===st)&&(!lv||(lv==='3'?Math.abs(r.z)>=3:Math.abs(r.z)<3))&&r.symbol.includes(q)).sort((a,b)=>Math.abs(b.z)-Math.abs(a.z));
 for(const [id,sign] of [['above',1],['below',-1]]){const list=filtered.filter(r=>Math.sign(r.z)===sign);$(id).innerHTML=list.length?list.map(r=>`<button class="coin" data-symbol="${r.symbol}"><b>${r.symbol}</b><strong>${r.z>0?'+':''}${r.z.toFixed(2)}σ</strong><small>${r.tf} · ${r.status==='live'?'En formation':'Confirmé'} · ${Math.abs(r.z)>=3?'≥ 3σ':'2–3σ'}</small></button>`).join(''):'<p class="muted">Aucune extension détectée.</p>';}
}
function upsertRow(e){const i=rows.findIndex(r=>r.id===e.id);if(i>=0)rows[i]=e;else rows.push(e);}
async function scan(){
 if(running||document.hidden)return;running=true;$('scan').disabled=true;
 const tf=$('tf').value;let done=0,errors=0;const fresh=[];
 try{
  const list=await symbols();$('progress').textContent=`Scan ${tf} : 0/${list.length} contrats · démarrage…`;
  let cursor=0;
  async function worker(){while(cursor<list.length){const symbol=list[cursor++];try{
    const a=calculate(await candles(symbol,tf));const b=a.at(-1),p=a.at(-2),now=Date.now();
    const candidates=b.end>=now?[{c:b,status:'live'},{c:p,status:'closed'}]:[{c:b,status:'closed'}];
    for(const item of candidates){const c=item.c;if(!c||!Number.isFinite(c.z)||Math.abs(c.z)<2)continue;const e={id:symbol+':'+tf+':'+c.t+':'+Math.sign(c.z),symbol,tf,z:c.z,price:c.c,status:item.status,t:c.t,seen:now};fresh.push(e);record(e);alertEvent(e);}
   }catch(e){errors++;}
   done++;if(done%5===0||done===list.length)$('progress').textContent=`Scan ${tf} : ${done}/${list.length} · extensions ${fresh.length} · erreurs ${errors}`;
  }}
  await Promise.all(Array.from({length:CONFIG.concurrency},worker));
  rows=fresh;render();$('progress').textContent=`Scan ${tf} terminé : ${done}/${list.length} · ${fresh.length} extensions · erreurs ${errors} · ${date(Date.now())}`;
 }catch(e){$('progress').textContent='Erreur : '+e.message;}
 finally{running=false;$('scan').disabled=false;}
}
function paintDetail(a){
 if(!a.length)return;const b=a.at(-1),d=divergences(a),x=cross(a);const state=b.rsi>=70?'Surachat':b.rsi<=30?'Survente':'Intermédiaire';
 $('detailBody').innerHTML=`<p>Prix : <b>${fmt(b.c)}</b> · VWAP : ${fmt(b.vw)} · ${fmt(b.z)}σ</p><table><tr><th>Bande</th><th>Bas</th><th>Haut</th></tr>${[1,2,3].map(n=>`<tr><td>${n}σ</td><td>${fmt(b.vw-n*b.sd)}</td><td>${fmt(b.vw+n*b.sd)}</td></tr>`).join('')}</table><h3>RSI 14</h3><p>${fmt(b.rsi)} · ${state}</p><h3>MACD 12/26/9</h3><p>MACD ${fmt(b.macd)} · Signal ${fmt(b.signal)} · Histogramme ${fmt(b.hist)}<br>${momentum(a)} · Dernier croisement : ${x?x.dir+' il y a '+(a.length-1-x.i)+' bougies':'non trouvé'}</p><h3>Divergences détectées</h3><p class="muted">Pivots confirmés avec deux bougies à droite ; détection indicative.</p>${d.length?d.slice(0,16).map(v=>`<p>${v.indicator.toUpperCase()} · ${v.type} · ${v.invalid?'Invalidée':'Confirmée'} · ${date(v.t)}</p>`).join(''):'<p>Aucune divergence détectée.</p>'}`;
 if(chart)chart.update(a,d,true);else chart=drawChart($('chart'),a,d);
}
async function detail(symbol,tf){
 if(stopLive){stopLive();stopLive=null;}selected=symbol;detailTF=tf;$('detailTitle').textContent=symbol+' · '+tf;$('detailTF').innerHTML=TF.map(t=>`<button data-tf="${t}" ${t===tf?'disabled':''}>${t}</button>`).join('');$('detailBody').textContent='Chargement des bougies…';$('liveStatus').textContent='Connexion au flux temps réel…';if(!$('detail').open)$('detail').showModal();
 try{
  const base=await candles(symbol,tf);if(selected!==symbol||detailTF!==tf)return;detailCandles=base;paintDetail(calculate(detailCandles));
  stopLive=liveKline(symbol,tf,k=>{
   if(selected!==symbol||detailTF!==tf)return;
   const last=detailCandles.at(-1);if(last&&last.t===k.t)detailCandles[detailCandles.length-1]=k;else if(!last||k.t>last.t)detailCandles.push(k);
   if(detailCandles.length>CONFIG.candles)detailCandles=detailCandles.slice(-CONFIG.candles);
   paintDetail(calculate(detailCandles));$('liveStatus').textContent=k.closed?'Bougie clôturée · flux actif':'Prix en direct · bougie en formation';
  },s=>$('liveStatus').textContent=s);
 }catch(e){$('detailBody').textContent='Erreur : '+e.message;$('liveStatus').textContent='Flux non démarré';}
}
$('scan').onclick=scan;$('tf').onchange=()=>{rows=[];render();scan();};
for(const id of ['status','level','search'])$(id).addEventListener(id==='search'?'input':'change',render);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.close){$(b.dataset.close).close();if(b.dataset.close==='detail'&&stopLive){stopLive();stopLive=null;}}if(b.dataset.symbol)detail(b.dataset.symbol,b.dataset.tf||$('tf').value);else if(b.dataset.tf&&selected)detail(selected,b.dataset.tf);});
$('detail').addEventListener('close',()=>{if(stopLive){stopLive();stopLive=null;}});
$('historyBtn').onclick=()=>{const a=history();$('historyList').innerHTML=a.length?a.map(e=>`<button class="coin" data-symbol="${esc(e.symbol)}" data-tf="${esc(e.tf)}">${esc(e.symbol)} · ${esc(e.tf)} · ${fmt(e.z)}σ<small>${date(e.t)} · ${e.status==='live'?'En formation':'Confirmé'} · ${fmt(e.price)}</small></button>`).join(''):'Aucune détection enregistrée.';$('history').showModal();};
$('notify').onclick=()=>{const s=settings();$('alertLive').checked=s.live;$('alertClosed').checked=s.closed;$('alertPush').checked=s.push;$('settings').showModal();};
$('saveAlerts').onclick=async()=>{let push=$('alertPush').checked;if(push){if(!('Notification'in window))push=false;else try{push=(await Notification.requestPermission())==='granted';}catch{push=false;}}saveSettings({live:$('alertLive').checked,closed:$('alertClosed').checked,push});$('settings').close();};
$('zoomIn').onclick=()=>chart?.zoom(.8);$('zoomOut').onclick=()=>chart?.zoom(1.25);
scanTimer=setInterval(()=>{if(!document.hidden&&!running)scan();},CONFIG.refreshMs);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!running)scan();});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
scan();
