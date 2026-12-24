import {CONFIG} from './config.js';
export function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
export function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
export function record(event){const a=read('ae-history-v3',[]),i=a.findIndex(x=>x.id===event.id);if(i>=0)a[i]=event;else a.unshift(event);write('ae-history-v3',a.slice(0,CONFIG.historyLimit));}
export function history(){return read('ae-history-v3',[]);}
