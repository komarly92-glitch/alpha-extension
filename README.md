# Alpha Extension — V1
Scanner PWA en lecture seule pour Binance USDT-M perpetual. Aucun ordre ni clé privée.

## Installation GitHub Pages
Décompresser l'archive. Envoyer le contenu du dossier (index.html à la racine, pas le dossier parent) dans le dépôt alpha-extension. Settings > Pages > Deploy from a branch > main / (root) > Save. Ouvrir l'URL affichée par GitHub Pages.

## Fonctionnement
Sélectionner 1m, 5m, 15m, 1h ou 4h. Scan de tous les contrats perpétuels USDT en statut TRADING, BTC compris. Extensions dès ±2 écarts-types, classées par distance normalisée. VWAP HLC3 pondérée par volume, remise à zéro à 00:00 UTC, bandes basées sur variance pondérée. RSI Wilder 14, MACD EMA 12/26/9. Les résultats peuvent différer de TradingView selon la source, la session et l'initialisation.
La dernière bougie ouverte et la dernière clôturée sont évaluées. Les données historiques sont stockées localement dans le navigateur (500 événements maximum). Les fiches affichent les données actuelles, même depuis l'historique. Les divergences sont des heuristiques sur pivots confirmés à deux bougies de chaque côté, pas des signaux garantis. Le graphique affiche les bandes et marqueurs, zoom et défilement horizontal.
Le scan automatique se répète après 60 secondes si la page reste visible. Un seul timeframe est scanné à la fois. Les alertes locales et notifications navigateur nécessitent que la page fonctionne et que les permissions soient accordées. Pas de push serveur ni de surveillance garantie en arrière-plan dans cette version. Une infrastructure serveur et Web Push sont nécessaires pour cela. Les limites et restrictions géographiques de Binance peuvent empêcher les requêtes ; aucune clé n'est nécessaire. Les erreurs sont indiquées dans le statut. Ne pas multiplier les scans simultanés.
