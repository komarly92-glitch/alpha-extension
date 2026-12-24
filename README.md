# Alpha Extension V3
Application PWA en lecture seule. Déployer tous les fichiers à la racine du dépôt GitHub Pages.

Le scan analyse uniquement la dernière bougie clôturée en 5 minutes pour les contrats perpétuels USDT-M. Les mèches sont comparées aux bandes VWAP de la bougie clôturée (VWAP session UTC, écart-type pondéré par volume). Un même contrat peut apparaître dans les deux listes si les deux bandes sont touchées. Le classement utilise la distance de l'extrême en sigma. Ce calcul compare les extrêmes aux bandes finales de la bougie, pas aux bandes exactes à chaque instant intrabougie.

Historique local V3 : uniquement les extensions clôturées détectées par les scans. Les anciennes données V2 ne sont pas affichées. Les divergences ne sont plus calculées ni affichées. Les graphiques et indicateurs restent accessibles en direct.

Les scans sont périodiques tant que la page est active. Un scan peut manquer des bougies si la durée dépasse 5 minutes ou si la page est suspendue. Aucune garantie de temps de scan ni de notification en arrière-plan. Les limites Binance et la connexion peuvent affecter la vitesse.
