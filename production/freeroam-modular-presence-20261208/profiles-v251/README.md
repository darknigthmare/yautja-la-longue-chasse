# V251 — Recette des quatre postes de conduite

`canvas-contact-sheet.png` et `canvas-report.json` proviennent du renderer Canvas de production, lancé par `TRANSPORT_PROFILES_V251=1 CHROMIUM_PATH=/tmp/chromium node scripts/qa-freeroam-modular-v246.mjs` le 8 décembre 2026.

La capture contient 16 compositions : Clan Hoverbike, Grav-Sled, Trophy Carrier et Ice Fang, chacun avec Classic, Super, Young et Spiked Tail. Les images de transports sont les PNG préexistants, conservés à l’identique. Leurs SHA-256 et coordonnées de poste sont dans `app/game/data/homeworldTraversalProfilesV251.json`.

Tous les calques ont chargé, sans ressource manquante ni erreur JavaScript. Les pieds debout reposent sur les plateformes ; les sièges et rebords utilisent leurs repères propres. La distance de préhension d’origine reste déclarée dans le rapport, même quand une liaison de commande la raccorde à la main. Le zoom de cette capture est 1,55 : les erreurs du rapport sont exprimées à ce zoom.

La revue visuelle de cette capture ne certifie pas les faces opposées, la perspective commune de tous les corps, ni une fidélité canonique 1:1. Les dessins frontaux restent visibles comme tels. Voir `docs/freeroam-driver-stations-v251.md` pour le détail des contrôles et les limites.
