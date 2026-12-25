# Alpha Extension V6

Scan par défaut en 1 minute sur les contrats perpétuels USDT-M. Détection des mèches sur la dernière bougie clôturée, bandes VWAP de session UTC, onglet Volatilité (largeur ±3σ ≥ 8 %).

Le premier scan charge la session UTC et un peu d'historique. Les suivants actualisent uniquement les bougies depuis la dernière reçue, tant que la page reste ouverte. Le cache de bougies est en mémoire : recharger la page relance le chargement initial. Les requêtes sont cadencées et leur poids limité ; les limites et délais Binance peuvent ralentir le scan. Le temps réel du graphique reste indépendant du scan.

Déploiement : remplacer les fichiers à la racine du dépôt GitHub Pages, puis valider les modifications. Lecture seule, sans clé API ni ordre.

V7 : onglet Cassure. Comparaison des clôtures de deux bougies consécutives de la même session UTC avec leurs bandes ±1σ respectives. Résultats de la dernière bougie clôturée uniquement. Aucun appel supplémentaire.
