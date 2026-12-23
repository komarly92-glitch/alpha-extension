export const TF=['1m','5m','15m','1h','4h'];
export const API='https://fapi.binance.com';
// 150 bougies suffisent pour initialiser RSI/MACD et couvrent une session pour les TF usuels.
export const CONFIG={concurrency:10, requestIntervalMs:300, candlesByTF:{'1m':1440,'5m':300,'15m':150,'1h':150,'4h':150}, historyLimit:500, refreshMs:120000, symbolsCacheMs:6*60*60*1000};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
