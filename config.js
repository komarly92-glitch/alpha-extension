export const TF=['1m','5m','15m','1h','4h'];
export const API='https://fapi.binance.com';
export const CONFIG={concurrency:3, pause:120, candles:500, historyLimit:500, refreshMs:60000};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
