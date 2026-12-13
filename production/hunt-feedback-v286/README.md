# V286 — preuves des trophées partiels illustrés

**Résultat local : PASS.** Base publiée :
`73bec51f16140f36da23068f2cdbf814f1f8ecc5`. Cette passe poursuit
[V285](../hunt-feedback-v285/README.md) et le chantier décrit dans
[CHANTIER_GORE_V286.md](../../docs/CHANTIER_GORE_V286.md).

Le [registre machine](verification.json) réunit les résultats, commandes,
empreintes, limites et diagnostics conservés. La publication de la branche
et les résultats CI de son nouveau commit sont consignés dans la PR #317.

## Livré et mesuré

| Domaine | Résultat vérifié |
| --- | --- |
| Art nouveau | 7 PNG originaux générés, 7 498 142 octets |
| Répartition | 3 pièces brutes + 4 bases nettoyées partagées entre les stades préparés |
| Registre cumulé | 18 PNG : 8 bruts + 10 bases préparées |
| Empreintes | Espèce, partie, stade et ensemble exact des enfants absents |
| Placement | Canevas, pivot et axe virtuel parents conservés ; même rapport pixels → monde |
| Aperçu | Cadre commun entier/partiel ; l’absence ne provoque pas de zoom du support |
| Tests ciblés | 185/185 réussis, répartis dans 15 fichiers |
| Reprise finale du test V286 | 6/6 réussis ; inclus dans les 185 tests distincts |
| TypeScript strict | 4 fichiers modifiés ciblés, graphe de 1 126 sources, zéro diagnostic |
| ESLint | 11 fichiers, zéro erreur et zéro avertissement |
| Navigateur | 22 contrôles de parcours + 7 contrôles terrain Hell-Hound réussis |
| Intégrité de la recette | 887 sources et 18 PNG inchangés entre les mesures avant/après |
| Captures | 8 fichiers PNG, empreintes vérifiées |

La reprise finale du fichier V286 ajoute une assertion explicite du devis
d’honneur à 15 et de l’état d’outil à 55, après le passage des 185 tests.
Les sources du produit n’ont pas changé entre ces deux commandes.
Le test de sauvegarde d’exploration utilise désormais le véritable
`restoreFieldTrophyVictoryV282` local à HuntCanvas dans son banc d’extraction.
Le cas d’acquisition, retry et reprise réussit sans stub de restauration.

## Ce que le navigateur a réellement exécuté

Le rapport final est
[conservation/attempt02/report.json](conservation/attempt02/report.json).
Le navigateur utilisé est Chromium, version enregistrée dans ce rapport.

La scène contrôlée fournit cinq proies vaincues et un capital initial de
200 marques. Les fonctions de production prélèvent une mandibule entière
témoin et quatre enfants, puis leurs quatre parents : **neuf spécimens,
neuf reçus et cinq donneurs physiques**. Les parents partiels concernent
Bad Blood, Drone Xéno, Hell-Hound et tête synthétique Weyland.

Le retour applique 45 points d’usure, soit un état final d’outil de 55/100.
Son devis d’honneur vaut 15, car chacun des cinq donneurs compte une seule
fois, même lorsqu’un enfant et son parent reviennent séparément. Le helper
ne règle pas à lui seul les récompenses complètes de mission dans le profil.
Rejouer ce même retour ne duplique ni objet, ni usure, ni devis d’honneur.

Les boutons du véritable `ConservationPanelV112` réalisent ensuite les quatre
travaux de chacun des cinq parents : **20 démarrages payés, 75 gestes et
70 marques dépensées**, laissant 130 marques. Un travail est suspendu après
un geste payé, rechargé par le véritable format d’export/import de campagne,
puis repris sans second paiement. Les actions interdites et gestes terminés
rejoués ne font pas avancer le registre.

Après chaque stade, les cinq parents et les quatre enfants sont comparés
à leurs identités initiales : provenance, ressources, exclusions et qualité.
Les cinq parents sont rangés dans cinq lots distincts. Leurs travaux
terminés sont alors retirés du registre de travaux, conformément au
comportement existant. Les quatre enfants demeurent séparés et inchangés.
Un second rechargement conserve ces cinq lots, les enfants et les marques.

La recette vérifie les **libellés exacts** de l’enfant absent par clé de
réserve : « dent » ou « œil ou capteur optique ». Les sept nouveaux PNG ont
été servis par les transitions d’atelier avant tout préchargement terrain.
À ce point, l’atelier a utilisé dix PNG générés au total ; le registre de
dix-huit images est vérifié séparément par ses empreintes et ses tests.

### Terrain Hell-Hound distinct

Une seconde rencontre contrôlée crée un véritable acteur du roster dans
la géométrie jungle existante, avec ses dimensions 108 × 78. Elle le vainc
via le chemin natif de dégâts, prélève son croc via les rites et `stepGame`,
attend la fin naturelle de la victoire associée à ce croc, puis prélève sa
mâchoire. Aucun spécimen, stade, exclusion ou état de victoire n’est forgé.

Les trois échantillons couvrent coupe, tenue et victoire. Le contact reste
le point source V284 `(187, 121)`. Le PNG partiel est dessiné **0, 1, 1 fois**
dans ces trois scènes ; le PNG intact n’est jamais utilisé pour cette prise.
L’erreur maximale mesurée du pivot dans la main résolue est
`0.000030517578125` unité. Le croc demeure un objet distinct et inchangé ;
rejouer son prélèvement ou celui du parent est refusé.

La banque et les fonctions natives sont exposées par deux ajouts de bundle
réservés à la recette : une propriété `qaBank` et des exports nommés. Les
algorithmes de jeu et les callbacks du panneau ne sont pas remplacés.
La scène ne redessine pas pour autant chaque petite partie du corps aplati.

## Captures

| Fichier | Point contrôlé |
| --- | --- |
| [01-real-return-raw.png](conservation/attempt02/01-real-return-raw.png) | Neuf spécimens bruts réellement produits et livrés |
| [02-cleaning-paid-paused.png](conservation/attempt02/02-cleaning-paid-paused.png) | Geste payé, travail suspendu |
| [03-paused-after-browser-reload.png](conservation/attempt02/03-paused-after-browser-reload.png) | Même travail après le premier rechargement |
| [04-real-stage-cleaned.png](conservation/attempt02/04-real-stage-cleaned.png) | Quatre parents partiels illustrés, après nettoyage réel |
| [07-real-stage-mounted.png](conservation/attempt02/07-real-stage-mounted.png) | Cinq parents montés, quatre enfants toujours séparés |
| [08-full-and-partial-permanent-reserve.png](conservation/attempt02/08-full-and-partial-permanent-reserve.png) | Cinq groupes physiques dans la réserve |
| [09-permanent-reserve-after-reload.png](conservation/attempt02/09-permanent-reserve-after-reload.png) | Réserve, enfants et libellés après le second rechargement |
| [10-hellhound-partial-jaw-native-cut-held-victory.png](conservation/attempt02/10-hellhound-partial-jaw-native-cut-held-victory.png) | Coupe, tenue et victoire natives de la mâchoire sans croc |

Les captures 07, 09 et 10 ont également été inspectées visuellement lors de
la revue finale. Les transitions traité et séché sont contrôlées dans le
rapport sans ajouter deux captures répétitives de leur base commune.

## Reproduction

Les tests et le contrôle TypeScript doivent précéder le navigateur. Les
opérations lourdes ont été exécutées séquentiellement pour limiter la charge
du moteur de compilation et de Chromium.

```bash
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/hunt-trophy-partial-art-v286.test.mjs
YAUTJA_FEEDBACK_BASE_REF=73bec51f16140f36da23068f2cdbf814f1f8ecc5 YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v286/typecheck-new node scripts/check-hunt-feedback-v270.mjs
CHROMIUM_PATH=/tmp/chromium HUNT_CONSERVATION_QA_OUTPUT=production/hunt-feedback-v286/conservation/new-attempt node scripts/qa-hunt-trophy-conservation-v286.mjs
```

La commande complète des quinze fichiers figure dans `verification.json`.
Le driver refuse d’écraser un ancien `report.json`. Il impose des réponses
HTTP sans cache, vérifie les octets des images générées et ceux des autres
ressources par leurs objets Git, puis compare ses sources et images après
l’exécution. Le rapport final contient zéro erreur de page ou de ressource.

## Diagnostics conservés

- `diagnostics/tests-attempt01.tap` : deux corrections du banc de test,
  pour l’export du helper local et pour le retrait normal des travaux
  terminés après archivage.
- `diagnostics/tests-attempt02.tap` : arrêt du service esbuild pendant une
  compilation redondante du graphe de campagne. Les fixtures de métadonnées
  unitaires ont ensuite été limitées au module d’art ; la suite complète
  de 185 tests a réussi.
- `conservation/attempt01/report.json` : ancienne attente de 20 points
  d’honneur copiée de V285, incorrecte pour cinq donneurs. L’attente a été
  corrigée à 15 selon la règle existante et couverte par une assertion
  explicite. Aucun comportement du produit n’a été modifié pour ce résultat.

Ces diagnostics ne sont pas comptés comme des recettes réussies.

## Limites et prochain manque précis

Les sept images restent `generated-review-draft`. Leurs écarts de texture,
leurs correspondances de dents et la tentative Xéno écartée sont documentés
dans [art/](art/). La vérification technique ne certifie pas une fidélité
artistique canonique 1:1, un parcours complet de campagne ou une écoute audio.

Les trois dents séparées Bad Blood, Drone Xéno et Hell-Hound conservent leurs
formes procédurales. Le prochain lot cohérent est leur paire brute/nettoyée,
en reprenant exactement la dent sélectionnée dans le parent et son échelle
physique. Le corps aplati après retrait d’un enfant occulté, les autres
espèces et les images propres à chaque degré de préparation restent des
travaux distincts.
