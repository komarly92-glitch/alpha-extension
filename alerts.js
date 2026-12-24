import {read,write} from './history.js';
export const defaults={live:false,closed:true,push:false};
export function settings(){return read('ae-alerts',defaults);}
export function saveSettings(v){write('ae-alerts',v);}
export function alertEvent(e){
 const seen=read('ae-seen-v3',{}),key=e.id+':'+e.status;if(seen[key])return;seen[key]=Date.now();const cutoff=Date.now()-7*86400000;for(const k of Object.keys(seen))if(seen[k]<cutoff)delete seen[k];write('ae-seen-v3',seen);
 const s=settings();if(!s[e.status])return;const msg=e.symbol+' · '+e.tf+' · '+e.z.toFixed(2)+'σ · '+(e.status==='closed'?'Confirmé':'En formation');const toast=document.getElementById('toast');toast.textContent=msg;clearTimeout(window.aeToast);window.aeToast=setTimeout(()=>toast.textContent='',4500);
 if(s.push&&'Notification'in window&&Notification.permission==='granted'){try{new Notification('Alpha Extension',{body:msg});}catch{}}
}
