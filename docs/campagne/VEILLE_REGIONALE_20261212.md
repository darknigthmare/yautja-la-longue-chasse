# La veille après le rapport

Dans chacun des dix villages, la veilleuse à l’ouest porte la tenue de sentinelle à l’arrivée. Lorsque le pisteur a reçu le rapport de ce trajet, la même veilleuse apparaît en tenue de guet. Cette convention visuelle appartient à la campagne. Elle ne modifie ni son nom, ni son rang, ni les informations dont le personnage dispose.

## Essai en jeu

1. Rejoindre un village et regarder le poste près de la corniche, en (450, 2850). La veilleuse est l’adulte classique `watcher-b`. Le veilleur à l’est garde son propre corps.
2. Parler au pisteur et examiner les trois traces. Si le territoire le demande, observer aussi la faune à bonne distance et consigner la piste.
3. Rapporter le relevé au pisteur. Avant l’acquittement, y compris si l’écriture échoue, la tenue initiale reste en place. Après acquittement, retourner près de la corniche. La tenue de guet est visible.
4. Recharger ce trajet puis commencer un autre trajet. La tenue suit le reçu `report` du trajet courant. Lors d’une visite chez le joueur, la veilleuse quitte son poste et conserve son corps mobile.

## Sources et limites

L’[inventaire V86](../../app/game/data/homeworldRegionalWatchArtV86.json) associe au même poste les dessins 01 et 06 du lot fourni `YAUTJA_CLANS_V4_100_GARDES.zip`. La [scène V68](../../app/game/HomeworldRegionV68.tsx) rend désormais le second en fonction de l’acquittement. Le [sélecteur](../../app/game/systems/homeworldRegionalWatchArtV86.ts) conserve les règles de clan, d’âge, de morphologie et de rôle. Il refuse un dessin étranger même si la source demandée est absente.

Les dix PNG 06 sont repris sans découpe, recoloration ni miroir. Le rendu utilise le pivot de semelle propre à chaque dessin, à une hauteur de corps de 100 unités. L’échec du chargement ou des dimensions de la nouvelle tenue rétablit le rendu habituel du personnage. Seule la tenue sélectionnée est demandée pour le poste. Les données de sauvegarde, collisions et animations de déplacement restent inchangées.

| Clan | Tenue de guet fournie | SHA-256 du catalogue | Pivot en pixels |
| --- | --- | --- | --- |
| Maisons des Braises | [Guetteur des Crêtes de Suie](../../public/game/imports/v85/library/110627fe73acda4630aee53914b8dee7ec69a08f51be31fa0786dd293cc2329e.png) | `110627fe73acda4630aee53914b8dee7ec69a08f51be31fa0786dd293cc2329e` | 550, 1418 |
| Peuple des Citernes | [Guetteur des Tours de Jauge](../../public/game/imports/v85/library/fef76897a4b581bae4bd91b49961638fcd01d97ab7b6de2470aa88df226f6e9d.png) | `fef76897a4b581bae4bd91b49961638fcd01d97ab7b6de2470aa88df226f6e9d` | 556, 1447 |
| Gardiens des Hautes Branches | [Guetteur du Pilier Septentrional](../../public/game/imports/v85/library/4fec031131802e56315a822943fbdece907024f6a5288064ef9402e3d7042c3f.png) | `4fec031131802e56315a822943fbdece907024f6a5288064ef9402e3d7042c3f` | 544, 1488 |
| Veilleurs des Eaux Calmes | [Guetteur de la Vasque Claire](../../public/game/imports/v85/library/89459c8c16b2c60b06c109913f8aaede3cedf3d799d11642aa13d13bf5c92bd3.png) | `89459c8c16b2c60b06c109913f8aaede3cedf3d799d11642aa13d13bf5c92bd3` | 511, 1505 |
| Veilleurs des Crêtes | [Guetteur du Seuil d’Orage](../../public/game/imports/v85/library/603f170cb9a808456e2db77d98d13a6768a5d196e49bfddeabbf2752a5e2b5b3.png) | `603f170cb9a808456e2db77d98d13a6768a5d196e49bfddeabbf2752a5e2b5b3` | 494, 1471 |
| Maisons du Rivage | [Guetteur du Phare Muet](../../public/game/imports/v85/library/fd802071e5e6b30da684cad02df6986b113f9b3a3e773522eb68eaf55c099d83.png) | `fd802071e5e6b30da684cad02df6986b113f9b3a3e773522eb68eaf55c099d83` | 529, 1460 |
| Artisans de la Roche Chaude | [Guetteur des Soupapes Hautes](../../public/game/imports/v85/library/0ab3c6de473aa0b1916f24954d246df3edb914be20af65b8589cd78dcea1c626.png) | `0ab3c6de473aa0b1916f24954d246df3edb914be20af65b8589cd78dcea1c626` | 526, 1468 |
| Maisons du Givre | [Guetteur du Signal Nord](../../public/game/imports/v85/library/b4fc0093d9cd164b561ca147df8c23adbc634b0e759d0e3bd3f433cc9376d99c.png) | `b4fc0093d9cd164b561ca147df8c23adbc634b0e759d0e3bd3f433cc9376d99c` | 543, 1478 |
| Conservateurs des Anciennes Pierres | [Guetteur des Accès aux Archives](../../public/game/imports/v85/library/bccd2453d8966f76205606155e44605631774be5a2462ad6533ff8067a7ad778.png) | `bccd2453d8966f76205606155e44605631774be5a2462ad6533ff8067a7ad778` | 577, 1471 |
| Gardiens du Confinement | [Guetteur des Balises de Verrouillage](../../public/game/imports/v85/library/8f812ee18213fb129bd692b271ecf866a78ee9acc2771eaf1670b54dd14d96c6.png) | `8f812ee18213fb129bd692b271ecf866a78ee9acc2771eaf1670b54dd14d96c6` | 563, 1492 |

Le [test V86](../../tests/homeworld-regional-watch-v86.test.mjs) contrôle la provenance et les alphas des vingt PNG, le sélecteur, l’interaction avec le pisteur depuis une enquête préparée et le rendu React après relecture du point de reprise. Exécuter la commande suivante avec ces images et les dépendances verrouillées.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-regional-watch-v86.test.mjs
```

Le rendu statique ne certifie ni l’inspection humaine du placement, ni une fidélité artistique 1:1, ni le parcours complet dans un navigateur. Les profils demeurent `not-certified-1-to-1`.
