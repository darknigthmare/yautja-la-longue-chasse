# SPACE-11 — Retour d'abordage multi-ponts : cabines existantes, transitions obligatoires, QA exécutée par CI

**Projet : Yautja — La Longue Chasse. PR #269. État : code et tests déposés sur la branche ; PR non fusionnée et non déployée.**

## Problème réellement corrigé

Les intérieurs V5/V8 avaient déjà des **ponts annotés** (lower, upper, command), de vrais planchers de cabine deux arrêts, de la pression et des gardes, mais la seconde phase d'évacuation V10 utilisait encore seulement la progression X. Le joueur rejoignait la navette en descendant un couloir plat, sans franchir les étages.

Le nouveau `shipEscapeDeckV11.ts` exploite **les primitives `ship-cabin-lift` du vrai niveau d'abordage**, transmises par `ShipBoardingV1` à la phase de retour. Il n'invente pas de cabine non présente dans le terrain. Pour les trois classes originales récentes (escorte coloniale, transport synthétique, brouilleur renégat), le trajet est découpé en commandement → pont supérieur → pont inférieur quand deux cabines se trouvent effectivement sur la route.

### Mécanique de cabine à l'évacuation

- Le retour part désormais de la **dernière zone réacteur ou passerelle** réellement située près du boss, et non d'une salle de trophées apparue plus tôt dans une soute.
- Les cabines sont sélectionnées parmi les **vrais objets V8** avec position X, largeur, montée physique, durée de voyage, temps d'arrêt et phase d'animation. Les interactions trop proches d'un sas scellé sont évitées pour prévenir la concurrence des commandes.
- En reculant vers la navette, le Yautja ne peut pas traverser la limite du prochain pont : le terrain de retour le retient au seuil de cabine.
- Il faut attendre l'arrêt supérieur de la cabine, puis maintenir Interagir pour embarquer. La cabine transporte réellement le chasseur pendant son déplacement vertical (état de pont et progression d'ascenseur en animation), puis ouvre le corridor inférieur après avoir atteint le vrai stop bas.
- Pendant la descente, les déplacements horizontaux et les panneaux de fuite sont bloqués, les gardes sont exclus du volume fermé de cabine et la transition ne peut être créditée deux fois.
- Les trajets antérieurs V9/V10, ou les anciennes classes de coque sans cette géométrie, restent **horizontaux** ; ils ne reçoivent ni cabine fictive ni nouvel état de sauvegarde. Le carnet `boardingClosuresV9` et ses quatre champs de bilan demeurent inchangés.
- Le sabotage chronométré reçoit **10 secondes de marge par cabine réelle** (maximum total 115 s, la limite déjà acceptée par les reçus V9). Un retour non destructif ne gagne aucun compte à rebours artificiel.

### Limite de représentation

Ceci est une **transition jouable et obligatoire entre ponts dans une scène latérale 2D**, avec un ascenseur à deux arrêts, sa physique temporelle, son état de progression et sa place réelle dans la coque. Ce n'est pas encore un monde 2D multi-écrans continus où le joueur traverse chaque couche verticale en toute liberté. Le décor et les silhouettes restent des créations originales ; aucune salle d'un film n'est dite fidèle à 1:1 sans master, captures et vérification de perspective.

## Écrans et commandes

Dans `ShipBoardingEscapeV9.tsx`, le HUD indique **pont actuel**, nombre de cabines réalisées, pression, santé et alerte. Chaque cabine possède un cadre et un plancher animé synchronisé à sa progression. La silhouette du Yautja accompagne le plancher en Y pendant la descente. Le bouton d'interaction annonce clairement sas, vanne ou cabine ; les réglages de mouvements réduits désactivent les transitions CSS décoratives.

Les séquences de fin de mission restent les mêmes qu'en SPACE-10 : retour non destructif, échec non destructif, destruction après extraction, perte dans l'explosion. Aucune propriété ni argent n'est attribué directement par la cabine.

## Vérification et sécurité des parties

- **Tests de domaine** dans `tests/ship-escape-decks-v11.test.mjs` : vraie sélection d'ascenseurs, interdiction de traverser le seuil, attente de l'arrêt supérieur, transport pendant la descente, arrêt inférieur puis passage au pont suivant, pas de duplications ni de téléportation.
- **Intégration native** : test de classes originales utilisant `createDeepShipBoardingV5`, ses objets `ship-cabin-lift`, le retour `createShipEscapeV9` et la logique de cabine dans la boucle de simulation réelle.
- **Compatibilité** : les trois anciennes classes conservent leurs trajectoires précédentes. Aucune migration du journal de voyage n'est nécessaire.
- **Script** : `npm run test:space:v11` exécute les 16 suites ciblées cumulées V4→V11, dont les résultats de route et anti-fraude.
- **Workflow GitHub** : `.github/workflows/space-v11-boarding.yml` : checkout de sources ciblées, tests V9–V11, typegen Next.js, `npm run typecheck`, ESLint des domaines d'abordage. Il est déclenchable sur les changements de branche concernée, sans fusion ni déploiement.

**Statut QA :** ce dossier décrit du code commité et des cas de test écrits, pas des tests déclarés verts. Confirmer leur état dans les checks de GitHub. Un échec Vercel `build-rate-limit` est un blocage de quota, pas un diagnostic de TypeScript. Ne pas fusionner en l'absence de recette fiable.

## Travail non terminé

1. **Vaisseaux de films 1:1** : chaque pont, salle et corridor de chaque film doit avoir ses propres sprites UHD à bonne perspective et ses véritables mécanismes séparés, pas réutiliser les décors génériques du jeu.
2. **Retour complètement vertical** : écrans multiples continus avec escaliers, échelles, cabines animées par de vrais assets, équipages qui utilisent les ascenseurs, pression airlock synchronisée au niveau HuntCanvas et retour multi-sortie.
3. **Conséquences des choix** : salvage des coques réellement récupérables, modules détruits, réputation des clans/Enforcers et évolutions persistantes de la chasse avec autorité transactionnelle.
4. **Sons et cinématiques** : animations navette/dock/sabotage en grand nombre de frames individuelles, VFX réacteur/debris/onde de choc, bruitages adaptés aux coques, contrôle HD/1080p/4K et accessibilité.
5. **QA réel** : exécution Node, TypeScript, lint et jeu sur navigateur 390×844 et 1440×900, manette et clavier, pause/reprise, confirmation de sauvegarde et collisions à chaque cabine.

**Règle :** ce chantier n'attribue jamais l'expression « fidèle 1:1 » aux assets non vérifiés et ne prétend pas à une livraison production tant que le build n'est pas validé.