# Alpha Extension — V2
Scanner PWA en lecture seule pour les contrats perpétuels Binance USDT-M. Aucun ordre, aucune clé privée.

## Installation / mise à jour GitHub Pages
1. Décompresser l'archive.
2. Envoyer le CONTENU du dossier `alpha-extension-v2` dans le dépôt `alpha-extension`, branche `main`, à la racine (ne pas envoyer le dossier parent).
3. Accepter le remplacement des fichiers existants et valider le commit.
4. Attendre le déploiement GitHub Pages. Sur le téléphone, fermer complètement l'application puis la rouvrir. Si l'ancienne version reste affichée, vider les données/cache du site ou recharger la page après le déploiement.

## Améliorations V2
- Liste des contrats mise en cache jusqu'à 6 heures (localStorage + mémoire).
- Analyse REST parallélisée (10 travailleurs) avec limitation globale de cadence des requêtes pour réduire les risques de limitation Binance.
- Historique adapté au timeframe : 1 440 bougies en 1m (pour couvrir la session UTC), 300 en 5m et 150 en 15m/1h/4h.
- Graphique de la fiche alimenté par le flux WebSocket Binance `kline` : prix, OHLC, VWAP, bandes, RSI et MACD recalculés sur la bougie courante. Les valeurs restent provisoires jusqu'à la clôture.
- Reconnexion automatique du flux si la connexion tombe.
- Cache PWA et chemins d'icônes corrigés.

## À savoir
Le premier scan complet doit encore demander une requête REST par contrat : l'univers complet peut donc prendre du temps, surtout en 1m où 1 440 bougies sont téléchargées pour reconstruire la VWAP de session. La cadence globale est volontairement limitée pour rester sous les limites de poids Binance. La liste des contrats est réutilisée ensuite. Le scan global se relance toutes les 2 minutes quand la page est visible. Le graphique d'une fiche sélectionnée, lui, reçoit les mises à jour WebSocket en direct.

Le calcul de VWAP utilise HLC3 pondéré par volume et remise à zéro à minuit UTC ; bandes basées sur la variance pondérée. RSI Wilder 14, MACD EMA 12/26/9. Les données peuvent différer de TradingView selon l'initialisation et les réglages de session. Les divergences restent des heuristiques sur pivots confirmés à deux bougies à droite. Les alertes locales nécessitent que la page fonctionne ; aucun push serveur en arrière-plan n'est fourni.
