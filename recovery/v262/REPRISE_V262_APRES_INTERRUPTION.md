# Yautja — reprise des personnages modulaires V262 après interruption d’environnement

Date de travail : 10 décembre 2026.

## État de publication

**La V262 n’a pas été commitée ni publiée dans la PR de travail.** Le checkout a reçu les modifications décrites ci-dessous, puis l’environnement est passé de `reconnecting` à `offline`. Les dernières lectures ont échoué avec `exec-server transport disconnected; recovery timed out after 45s`.

Cette branche de reprise contient une note et, éventuellement, des reconstructions de mémoire clairement identifiées. **Elle ne constitue pas une livraison fonctionnelle de la V262. Ne pas fusionner ses reconstructions dans le code actif sans comparaison avec le checkout et vérification.**

- Dépôt : `darknigthmare/yautja-la-longue-chasse`.
- PR de travail : [#318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318), ouverte, draft, non fusionnée.
- Branche publiée de la PR : `fix/modular-characters-recovery-v258-20261210`.
- Dernier head publié vérifié : `4a52cf14eb968210470515db7a8db2fdd06e4a80` (V261).
- Arbre publié/local V261 : `4babd71baa142479e27120fa1ac5e4db8544c7be`.
- Parent publié V260 : `16084af4470a79508b0f32b3acc2c19b28865965`.
- Branche locale V262 : `fix/modular-characters-continuation-v262-20261210`.
- HEAD local avant V262 : `b5cb5c33639149f855026dbd75b780198a94449a`.
- Branche de ce point de reprise : `recovery/modular-v262-offline-20261210`, créée depuis le head V261. Elle laisse la PR318 et le code publié inchangés.

Le travail demandé reste : continuer les manquants de Corrections personnages modulaires, préserver les proportions et les pixels des sources, ne pas transformer une recoloration en nouveau modèle, inspecter les corps sans équipements, et distinguer un contrôle géométrique de la validation artistique 1:1.

## Blocage fonctionnel à corriger en premier

Le dernier contrôle du vol couvre le harnais **et l’envergure complète**. Il a écarté deux anciens repères trop encombrés. Le site d’apprentissage district1 n’existe donc plus dans la sélection finale.

**Le fichier d’acquisition n’a PAS reçu la mise à jour avant la coupure : son ancienne référence rend l’école indisponible.** Ne pas présenter l’acquisition comme fonctionnelle dans cet état mélangé.

Dans `app/game/systems/mobility/canopyTrainingV262.ts` :

```diff
-  launchSiteId: 'pillar-jungle-district-1-terrasse-launch-v262',
+  launchSiteId: 'pillar-jungle-district-4-terrasse-launch-v262',
```

Le départ doit toujours être recherché par identifiant dans `canopyLaunchSitesV262()`, jamais remplacé par des coordonnées arbitraires.

Le banc physique final de root sur district4 a observé 1 327 ticks de vol, 223 ticks de courant, un atterrissage doux, condition 84,2, énergie100, distance1589,2651666682875. **Ces valeurs ne sont pas encore une validation de l’autorité d’acquisition.** Rejouer l’exercice avec son setup complet, puis conserver les segments réels jusqu’à l’arrêt sûr ; 1 500 ticks neutres avec un seul lancement offrent une base de vérification. L’ancien reçu983ticks appartient au district1 et doit rester historique.

## 1. Repose-pieds mobiles des utilitaires

Modèles : `trophy_thief_sled`, `mobile_forge`, `grand_trophy_hauler`.

Les plaques utilisent les pixels natifs V261, traduits rigidement jusqu’aux vrais contacts. Des fonds locaux originaux remplissent les emprises libérées ; un kit original fournit pivots et vérins. Les couches éloignées/proches et rebords passent autour des pieds dans le bon ordre. Les grandes tiges du Sled restent des commandes des mains. Aucune longueur de membre ni sauvegarde n’est changée.

Au repos : master V261 direct. Auxiliaire absent : poste V261 entier conservé. Les nouvelles images restent `generated-unvalidated` ; leurs surfaces cachées ne sont pas une restitution canonique attestée.

Fichiers :

- `app/game/homeworldUtilityFootplatesV262.ts`
- `app/game/data/homeworldUtilityFootplatesV262.json`
- Hooks dans `app/game/homeworldTraversalRendererV231.ts`
- `tests/homeworld-utility-footplates-v262.test.mjs`
- `scripts/qa-utility-pixels-v262.mjs`
- `scripts/qa-utility-footplates-v262.mjs`
- `docs/freeroam-utility-footplates-v262.md`
- `production/freeroam-continuation-v262/utilities/`

Empreintes gelées :
- Helper : `98bb559e755f52528b79030526d42ed31c76cf312e90084a1370d774656633e5`.
- Registre : `f5b89d91e91f57579c5096fc1943692e1c4bb429c8afff19cb01ec7cb9b1cd2f`.

Quatre PNG dans `art-source/mobility/utility-v262/`, chacun avec provenance, et copie exacte dans `public/game/mobility/utility-v262/` :

| Fichier | SHA-256 |
| --- | --- |
| mobile-forge-floor-r1.png | a339f9142cd3d4d49fcd5efe5b855a17345270475367a3fe86d0298ef21ac080 |
| trophy-thief-sled-floor-r1.png | 50e6b6edf62ac9568d9d2d9028697d917b3bdb439740ba66cd705cdf75530421 |
| grand-trophy-hauler-floor-r1.png | 1c5ba5ea6f9bc34601ae5f05a0d47833d61869bae78f248125df63fab0f14493 |
| footrest-actuator-parts-r1.png | 010f02f6fe8a259c8f2647e5508f417d3433e28a59fb4597c251bce76ec0b3fc |

Acquis :
- Smoke initial3/3.
- Pixels des trois modèles3/3 : zéro pixel RGBA différent au repos ; zéro pixel d’alpha>200 passant sous200 après mouvement ; anciennes surfaces libérées et nouvelles surfaces présentes dans la sonde de propriété.
- Pilote Forge4cas : Classique/Couronne osseuse, deux faces, corps sans équipement ;36assets, aucune erreur et aucune dépendance modifiée durant la capture.
- Déplacement réel de l’appui arrière Forge/Couronne :15,107396unités à zoom1.
- Défaut Canvas `copy` réellement détecté (528pixels de bord perdus), corrigé par compositing normal ; les contrôles suivants passent.

Reçus :
- `utilities/pixels/2026-12-10T14-41-34.463Z/report.json`
- `utilities/browser/attempts/2026-12-10T14-49-13.209Z/report.json`

Non acquis : matrice5778, galerie144, lint final, typageV262. La matrice a commencé mais a été tuée137 ; ne pas la compter comme réussie. Le hash du test dans `frozen-source-hashes.json` est périmé après allègement du harness. Le JSON des polygones n’a pas de copie intégrale vérifiée hors disque : ne pas inventer ses coordonnées.

Commande directe prévue, à ne lancer qu’une fois après disponibilité et revue du harness :
```bash
GOMAXPROCS=1 GOMEMLIMIT=64MiB node --max-old-space-size=128 --expose-gc tests/homeworld-utility-footplates-v262.test.mjs
```

## 2. Portage du Canopy

Portage du harnais existant à son échelle réelle. **Il demeure encombrant et ne constitue pas le sac compact promis par le catalogue.** Aucun corps ni véhicule rétréci pour faire croire à un nouvel objet.

Possession exclusive : monté, garé ou porté. Gestes de reprise/pose72ticks, annulables ; approche finale au plus12unités enregistrée ; ouverture/repli des ailes attendu ; emplacement vérifié ; état du véhicule conservé ; instances et vol bloquent les actions incompatibles.

Fichiers principaux :
- `app/game/data/canopyCarryV262.json`
- `app/game/systems/homeworldCanopyCarryModelV262.ts`
- `app/game/systems/homeworldCanopyCarryV262.ts`
- `app/game/systems/homeworldCanopyCarryEquipmentV262.ts`
- `app/game/homeworldCanopyCarryPresentationV262.ts`
- Intégrations OpenWorld, renderer, instances, checkpoint et Garage.
- `tests/homeworld-canopy-carry-v262.test.mjs`
- Fixtures `tests/browser/canopy-carry-v262.fixture.tsx` et `.gallery.ts`.

Acquis :8/8 tests,44,6s, dont possession unique, ressource conservée, interruption, ancien rejeu, reprise/retour, dégagement et refus en vol/instance. Matrice89anatomies×2faces×2gestes×9phases=3204poses, longueurs inchangées, erreur de contact maximale1,8e−13.

Galerie contrôlée : Young/Couronne,48compositions,51assets,769empreintes exactes ; panne de source et retour, mouvement réduit. Root a ouvert la galerie Young. Reçu :
`production/freeroam-continuation-v262/canopy-carry/gallery/attempts/2026-12-10T14-46-32.803Z/report.json`.

Limite : les derniers ajouts de conflits dorsaux (armes longues/arc et fourreau Golden Angel, argument weaponIds aux frontières UI/baseline) n’ont pas leur régression finale. Le paquet mémoire éventuellement voisin de cette note est reconstruit, pas garanti identique au disque.

La recette UI complète (commande d’acquisition, approche enregistrée, pause pendant reprise, nouvelle lease au reload, panne503 du master, pose/remontée, puis deux vues en vol) **n’a jamais démarré**. Aucune capture de vol V262 ni acquisition navigateur n’est acquise.

## 3. Vol réel et rendu du Canopy

Fichiers :
- `app/game/systems/homeworldCanopyFlightModelV262.ts` : physique pure.
- `app/game/systems/homeworldCanopyFlightV262.ts` : terrain/collisions/courants.
- `app/game/canopyWingRasterV262.ts` : cache et résolution du raster.
- Exports partagés dans `app/game/canopyWingRigV261.ts`.
- Intégrations `homeworldOpenWorldV225.ts`, `HomeworldOpenWorldV225.tsx`, checkpoint, Garage et renderer.
- `tests/canopy-flight-model-v262.test.mjs`, `tests/canopy-flight-world-v262.test.mjs`, `tests/canopy-wing-raster-v262.test.mjs`.
- `scripts/qa-canopy-raster-v262.mjs`.
- `docs/canopy-flight-and-performance-v262.md`.

Le départ exige40unités de dénivelé dans les72unités suivantes, un harnais monté et utilisable, sans convoi, et48ticks d’ouverture après remontée. Altitude absolue/terrain, vitesse verticale, vitesse d’air, inclinaison, décrochage/récupération et courants bornés. Aucun coût d’énergie en vol, aucune propulsion par boost. Atterrissage doux, usure bornée pour arrivée dure, terrain impraticable déclaré comme échec de pose. F/portage/interactions au sol refusés en l’air ; portée verticale des contacts ennemis respectée.

**Géométrie finale :16repères valides**, largeur220unités couverte par7sondes, borne verticale basse de29,256944444444436unités dérivée des vrais masques d’aile et de la projection. Une aile ne traverse plus un obstacle simplement parce que le harnais central le manque. Les arbres/bâtiments dont le toit n’est pas mesuré restent des obstacles conservateurs ; pas de prétention à une reconstruction3D complète.

La projection du pilote/harnais utilise l’altitude et le bank ; une seule ombre reste au sol. Le code est écrit ; les vues navigateur de vol restent à produire.

Sauvegarde : `canopyFlightVersion:262`, bit de lancement16384 ; portage bit8192 séparé. Les anciennes sorties ne gagnent pas implicitement ces règles.

Dernier résultat acquis : **17/17 tests PASS**, 10modèle+7vraiOpenWorld/terrain/enregistrement,5,75s. Les16bords, un obstacle ne touchant que l’aile, un vol réel depuis district4, la conservation de ressources, les états immuables, le refus de descendre et le rejeu sont vérifiés.

Log final encore uniquement temporaire au moment de la coupure :
`/tmp/qa-canopy-flight-v262-final-geometry.log`.

**Le reçu `production/.../flight/verification.json` et `flight/tests-final.log` sont antérieurs au dernier gabarit (ancien16tests/18repères) : les régénérer, sans remplacer ni présenter les anciennes tentatives comme des résultats finaux.** Conserver aussi les échecs de fixture initiaux et le test intermédiaire de gabarit.

Commande :
```bash
GOMAXPROCS=1 node --max-old-space-size=128 --test --test-concurrency=1 tests/canopy-flight-model-v262.test.mjs tests/canopy-flight-world-v262.test.mjs
```

Raster, résultat indépendant déjà acquis :
- Résolution adaptée384/768/1536, corps fixe mis en cache et composite réutilisé par propriétaire.
-8poses à résolution768 : zéro pixel RGBA différent deV261.
-4largeurs au raccord d’ouverture : zéro pixel opaque perdu/ajouté ; ne pas confondre cela avec égalitéRGBA entre résolutions.
- Banc logiciel avec lecture des pixels,100échantillons après chauffe :
  -220px : médiane9,6→3,8ms ; P9523,6→11,4ms.
  -440px :9,4→7,3ms ; P9517,1→14,8ms.
  -768px :8,4→6,6ms ; P9518,3→11,8ms.
- Ce n’est pas un framerate global du jeu.
- Reçu `canopy-performance/attempts/2026-12-10T14-11-34.362Z/report.json`. Root a inspecté la comparaison.

## 4. Acquisition de campagne — code écrit, dernière adaptation non vérifiée

Nouveaux : `systems/mobility/canopyTrainingV262.ts`, `CanopyFlightSchoolV262.tsx`, `tests/mobility-canopy-training-v262.test.mjs`, `docs/canopy-acquisition-v262.md`.

Modifiés : `systems/mobility/ledger.ts`, `catalogue.ts`, `systems/acquisitionProgressionV1.ts`, Garage et scène OpenWorld.

Vraie preuve : `homeworld.regionHuntsV1['pillar-jungle']`, normalisée, résultat `trophy-taken` et trophée exact `homeworld-trophy-pillar-jungle-alpha`. Ne pas inventer une expédition pillar-jungle : la progression existante possède un reçu de chasse régionale distinct.

Conditions : accès adulte, Blooded, permis Grav-Sled, owner/revision, aucune activité/dette, trophée réel, aucune possession existante. Capacité du hangar contrôlée au grant (son préfiltrage d’offre/UI était seulement envisagé).

Leçon fixe originale, gratuite,180s maximum/10800ticks. Setup :
```json
{"worldVersion":231,"explorationVersion":232,"roadNetworkVersion":237,"traversalMobilityVersion":238,"canopyFlightVersion":262,"instancesVersion":241,"rulesVersion":2,"companionMotionVersion":246,"companions":[],"convoy":null,"expeditions":[],"net":false,"mountBond":0}
```

La scène filtre les commandes avant enregistrement+simulation et masque celles de hors-épreuve. Les seuls bits admis par le contrat final sont frein1 et lancement16384. L’autorité rejoue les vraies entrées depuis le seed fixe ; elle exige vol,120ticks de courant, retour sûr au sol sans hardLanding, vitesse≤3, santépositive et condition≥25.

Après débrief, une confirmation explicite envoie `claim-canopy-v262`, owner/revision/courseId/coût0/segments. Le ledger crée exactement un Canopy quest avec usure/énergie/distance réellement rejouées et un reçu strict. Aucun gain automatique à l’ouverture du catalogue ; aucun faux succès en cas de refus d’écriture. Aucune sauvegarde réelle du joueur n’a été modifiée pendant le développement.

Dernier8/8 acquis **sur district1, avant gabarit final**,6,35s. `canopy-acquisition/node-tests.tap` et `training-proof.json` décrivent983ticks/223courant/1landing, condition59,8755, énergie100, distance1245,389 ; segments `[[0,0,16384,1],[0,0,0,982]]`. Ce reçu n’est plus un test de l’exercice final. Le premier7/8 a révélé exploration232 manquant ; reçu préservé. Syntaxe esbuild sept fichiers passante ; lint OOM134, aucun typage global ni navigateur validé.

Après ce8/8, trois ajustements de tests n’ont pas été relancés : loadout complet pour weaponIds, condition bornée25..100, essai atelier via upgrade cargo. Pas de `validation.json` final d’acquisition.

## 5. City Hunter et Assassin

City : `hunterOfficialCityReferenceV262.ts` et raccord dans `hunterOfficialArsenalLinksV251.ts`. Référence PHG explicitement reliée au modèle existant `city-wrist-launcher-phg`, même master et mêmes pivots. **Un master, aucun kit articulé**, aucune recoloration comptée comme nouvelle identité.

Catalogue attendu :408références inchangées, liens58→59, reference-only239→238, art manquant234→233. Cela ferme un raccord de source, pas une nouvelle illustration latérale certifiée.

Acquis :4tests de référence ;27/27visée dont36configurations PHG et deux régressions City épaulière. Navigateur partiel :1parcours natif sélection/application/reload sur3,0/12vuescomplémentaires ; crash en passant àSuper, aucun pageerror ni asset manquant constaté auparavant.34assets recomparés àHEAD. Statut `PARTIAL-BROWSER` dans `city-assassin/validation.json`. Graphe antérieur aux derniers deltasCanopy, à ne pas revendiquer comme validation de toutV262.

Deux nouvelles archives ciblées73/108membres et référence primaireMPC inspectées : aucune anatomieAssassin exploitable. Aucun Super n’a été renomméAssassin. Les anciens refus de génération City/Assassin ne doivent pas être contournés en réessayant ailleurs. Restent ouverts : véritable art latéral City, kit anatomique Assassin/Upgrade, sac Canopy réellement compact.

## 6. Reprise recommandée et gates

1. Retrouver le checkout V262, vérifier son HEAD/index et l’existence des sources/PNG. Ne pas repartir d’un clone V261 en présumant que les fichiersV262 y seraient.
2. Lire les consignes du dépôt et les notes V262. Préserver les éditions partagées.
3. Corriger l’unique seed district4 ; rejouer l’acquisition8tests avec nouveaux reçus. Vérifier également l’ajout des conflits dorsaux d’armes.
4. Mettre à jour le reçu vol17tests/16bords à partir du log final ou d’une relance justifiée.
5. Achever la recette UI réelle : acquisition, pause/reload/checkpoint/portage, panne de source, deux vues Classic/Super en vol. Produire des captures seulement après succès réel.
6. Résoudre ou documenter la matrice utilitaire interrompue ; ne pas la relancer indéfiniment. Le contrôle réel déjà obtenu porte sur les trois pièces et quatre pilotes Forge.
7. Régression historique séquentielle (notamment rejeuV238 et propriétaires rendererV260), typage/lint ciblés sur le graphe final. Aucun build/typage globalV262 n’a passé.
8. Geler les sources ; comparer les empreintes des recettes au gel ; écrire un rapport global distinguant acquis, partiels et limites artistiques.
9. Stager uniquement les fichiers du lot, vérifier chaque nouveau blob, puis commit local. Les objets historiques inchangés d’un checkout partiel peuvent manquer ; ne pas confondre cela avec de nouveaux blobs absents.
10. Publier vers la branche existante PR318 avec contrôle du head distant, sans force et sans merge/déploiement. Relecture indépendante du commit/tree/parent, puis de la PR ouverte/draft/non fusionnée.

Pour la publication, la méthode V261 éprouvée utilisait les blobs vérifiés, des sous-arbres construits de bas en haut, puis une unique mise à jour de ref avec `expected_sha`. L’absence du terminal empêche actuellement de construire et vérifier l’arbre exact V262.

## Disponibilité des preuves

Les chemins relatifs ci-dessus désignent des fichiers écrits ou lus avant la coupure, **pas des fichiers publiés par cette branche de reprise**. Leur accessibilité actuelle n’est pas confirmée. Les éventuels fichiers de reconstruction mémoire voisins doivent être comparés au disque ; ils ne sont pas des sauvegardes intégrales attestées et ne comprennent pas tous les PNG ni le registre complet des plaques.

Les corps/gabarits, sources et cartes restent les créations de jeu et adaptations décrites par leurs statuts. Un test numérique réussi ou un screenshot ne transforme pas un asset généré en illustration certifiée 1:1.
