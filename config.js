export const TF=['1m','5m','15m','1h','4h'];
export const API='https://fapi.binance.com';
// 150 bougies suffisent pour initialiser RSI/MACD et couvrent une session pour les TF usuels.
export const CONFIG={volatilityThreshold:8, concurrency:10, requestIntervalMs:100, weightPerMinute:1800, candlesByTF:{'1m':1440,'5m':288,'15m':150,'1h':150,'4h':150}, historyLimit:500, refreshMs:60000, symbolsCacheMs:6*60*60*1000};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
