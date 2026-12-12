# Art et sprites — Planètes vivantes

État du 11 décembre 2026 : **26 portraits orbitaux originaux raccordés dans la branche de travail** (24 planètes de reconnaissance et deux auxiliaires), **44 portraits historiques conservés**, et **22 auxiliaires représentés par un symbole de carte selon leur type**. Les 40 planètes de reconnaissance disposent ainsi chacune de leur portrait dédié : 16 antérieurs, quatre issus du premier atlas, vingt compositions nouvelles. Aucun simple changement de couleur n’est compté comme nouvel astre ou animation.

La V3 ajoute le raccord animé de **deux espèces existantes**, sans nouveau PNG. Elles représentent **120 individus régionaux stables** ; les 240 voies partagent le même animal entre les deux approches d’une région. Les portraits orbitaux, les fonds V2 et les quatre identités d’accessoires restent les ressources des étapes précédentes.

## Raccord réel

### Faune régionale V3

Le [contrat de faune et sa revue](FAUNE_REGIONALE_V3.md) décrivent le Charognard interplanétaire (`common--interplanetary-scavenger`) et la Tique à spores voyageuse (`common--spore-tick`). Les deux identités ont déjà une provenance de cargo dans le catalogue V8. Aucun animal endémique n’est renommé pour peupler les quarante mondes, et aucune recoloration ne produit une identité supplémentaire.

| Source originale | Dimensions | Poses | Objet Git vérifié |
| --- | --- | --- | --- |
| `/game/sprites/v8/ecology/common/interplanetary-scavenger-sheet.png` | 1536 × 192 | Six cellules de 256 × 192 | `d5ff834fb2add9b4ebaafecc4d7aecc664944b64` |
| `/game/sprites/v8/ecology/common/spore-tick-sheet.png` | 1536 × 192 | Six cellules de 256 × 192 | `74341e553192f6c8b7a0cea2711e9dad56087ef3` |

Les octets sont ceux du source S2 `70d8f6f58d964b885b858bd61bc6a830b9ae7904`, vérifiés par SHA Git et SHA-256. Les cadres suivent l’ordre repos, déplacement A, déplacement B, attaque, blessure, mort. Le pivot local `(128, 185)`, la hauteur de référence 185 et l’échelle constante préservent le contact avec le support natif. La source regarde à droite ; le moteur effectue le miroir selon l’orientation de l’animal. Les contours alpha exacts et empreintes sont conservés dans `huntPlanetaryFaunaSpriteV3.ts`.

Le helper lit les vrais états natifs, avec priorité mort, blessure, attaque, déplacement, repos. Les six poses ne constituent pas six séquences complètes : la marche utilise deux images. Le mode de mouvement réduit fige leur alternance tout en gardant les poses d’événements. Une source inconnue ou invalide ne reçoit aucun substitut humain ou d’une autre espèce. La santé et l’observation appartiennent au moteur et au journal, pas au sprite.

**Le passage du 11 décembre réussit les 7 tests du pont graphique et les 56 contrôles navigateur.** Le vrai Canvas dessine les deux sources, leurs orientations, leur marche et leur blessure ; les mesures vérifient le pivot au sol. Le scan vivant, le refus derrière un obstacle, le coup de mêlée, la suspension, le reload, la reprise et le carnet ont été contrôlés avec les vrais composants et le writer. Le [nouveau rapport V3](art-verification/v3/fauna-ui-reprise-20261211/report.json) contient les 17 empreintes des sources exécutées, sans changement pendant le passage ; son `HuntCanvas.tsx` est `c54c4741ac189e08a231c5d8fcf32318bf62a1cee059196c00d4b25607e00f61`.

La correction d’annotation qui avait suivi le passage du 10 décembre reste documentée par son [contrôle d’équivalence historique](v3/regressions/type-only-fixture-equivalence.json). Le nouveau passage exécute les sources actuelles et conserve ses propres preuves. L’[ancien rapport](art-verification/v3/fauna-ui/report.json), ses 138 chemins manquants et ses vues `01-obstacle` décalées restent inchangés.

Les dix nouvelles captures ont été inspectées individuellement sans problème visuel bloquant. Les deux vues `01-obstacle` montrent maintenant le chasseur complet, le mur et l’animal ; le refus de scan est démontré par les actions et mesures natives du rapport. Les autres vues montrent observation, blessure, pause reprise et carnet. Les vues de pause ne démontrent pas à elles seules les valeurs de santé restaurées, contrôlées dans le rapport.

La reprise a restauré **136 images exactes de D, soit 34 006 781 octets**, vérifiées par objet Git dans le [manifeste de restauration](v3/reprise-20261211/resources-restored.json). Aucune image de production n’a été générée ou retouchée. Les deux anciens PNG de gauntlet non retrouvés ne sont plus demandés par ce parcours. Le nouveau rapport signale **zéro ressource manquante et zéro erreur JavaScript**. Cette vérification porte sur le parcours exécuté ; elle ne certifie pas tous les équipements ni le parcours complet de GameClient. Aucune validation artistique humaine n’est attribuée.

### Extension régionale V2

Le rendu natif ajoute douze familles de fond couvert : racines en voûte, abri d’érosion, galerie karstique, chambre glaciaire, tube basaltique froid, poche sous les racines, alvéole de grès, grotte marine, chambre à filaments, citerne maçonnée, faille de schiste et galerie de maintenance. Les formes sont tracées par `huntCustomBackdropV1.ts`, avec une graine de région et un volume de couverture commun au terrain. Le porche conserve le fond extérieur avant le début du plafond ; le fond de la galerie est couvert jusqu’à la limite du monde.

La preuve Canvas dans `art-verification/v2/cavern/` contrôle douze silhouettes distinctes, y compris sous une palette commune en gris, et les contacts des quatre accessoires avec le support natif. La planche représente douze familles procédurales, sans annoncer douze nouveaux PNG peints ni quarante grottes dessinées séparément. Les captures du parcours régional réel sont consignées séparément dans `art-verification/v2/expedition-ui/`.

Les quatre accessoires existants restent utilisés dans les 240 définitions régionales. Un camp établi ajoute une caisse installée à la composition de l’abri ; il s’agit d’un état du même matériel. Les portraits orbitaux, l’atlas d’accessoires et leurs pixels ne changent pas dans ce lot. La fidélité des créations originales n’est pas présentée comme une reproduction canonique de la franchise, et aucune validation artistique humaine n’est attribuée par les tests.

### Carte orbitale conservée

`GalaxyMapPanel.tsx` utilise `PlanetaryBodySpriteV1.tsx` dans les marqueurs de carte, le grand dossier et la navigation des voisins. `planetaryBodyArtV1` résout exclusivement les 26 identités déclarées ; `planetaryBodyVisualKindV1` distingue `atlas-original`, `historical-portrait` et `schematic`. Les huit mondes de chasse conservent leurs chemins V10. Les anciens auxiliaires gardent également leurs illustrations.

Un corps récent sans portrait reçoit un symbole orbital explicite (station, lune, ceinture, géante ou anomalie), jamais l’illustration d’une autre identité. Si un atlas ne charge pas, le même symbole reste disponible. Les repères, clics et règles d’accès sont indépendants du dessin.

Le registre de navigation est projeté avec `planetaryElapsedGameMs`. Une lune centre son anneau sur la position projetée de son parent. Le pilote automatique relit les coordonnées par identifiant, y compris les approches de station, port, chasse et radar. Le callback `renderPlanetaryDossier(body, approach)` reçoit un véritable corps du registre projeté et la position normalisée du vaisseau, l’aspect, le vaisseau choisi et le système affiché. L’hôte conserve l’horloge et l’autorisation réelle d’atterrir.

## Cadres et provenance

Le contrat complet, les prompts récupérés, SHA-256, rectangles exacts, pivots, masques et associations sont dans `public/game/planetary-v1/manifest-v1.json`. Le manifeste de récupération `atlas-production-recovery-v2.json` reste inchangé pour conserver l’état historique de l’interruption.

| Atlas | Dimensions | Cadres utilisés | Usage |
| --- | --- | --- | --- |
| `planetary-new-worlds-a-v1.png` | 1774 × 887 | 8 | Carte, fiche, voisins |
| `planetary-new-worlds-b-v1.png` | 1774 × 887 | 8 | Carte, fiche, voisins |
| `planetary-new-worlds-c-v1.png` | 1254 × 1254 | 4 | Carte, fiche, voisins |
| `planetary-bodies-atlas-cleanup-v2.png` | 1774 × 887 | 6 | Carte, fiche, voisins |
| `expedition-props-atlas.png` | 2172 × 724 | 4 | Balise, abri, caisse, scanner des reconnaissances |

Les deux variantes Ferrum/Nivalis du premier atlas sont conservées sans liaison. Le premier atlas non corrigé est conservé comme source ; le rendu utilise la version `cleanup-v2`. L’opération imagegen a réduit les débordements mais a laissé des pixels de frange colorés. Le composant élimine ces pixels du rendu par un masque SVG mesuré et un viewport propre à chaque corps. Il ne modifie aucun pixel des PNG. Nacre utilise l’union du disque et de l’anneau ; son anneau entier reste visible.

### Association des portraits

| Corps | Atlas | Cellule (colonne, ligne, base 1) | Géographie de reconnaissance |
| --- | --- | --- | --- |
| Oseris-VI (`planet-oseris-vi`) | `planetary-new-worlds-a-v1` | 1, 1 | Mesas des Brumes |
| Nivalis-R (`planet-nivalis-r`) | `planetary-new-worlds-a-v1` | 2, 1 | Plateau des Souffles |
| Cendre-Quatre (`planet-cinder-ashen`) | `planetary-new-worlds-a-v1` | 3, 1 | Plaine des Tubes Froids |
| Naraka-Rho (`planet-naraka-rho`) | `planetary-new-worlds-a-v1` | 4, 1 | Îlots des Racines Dérivantes |
| Kyre (`planet-serekh-kyre`) | `planetary-new-worlds-a-v1` | 1, 2 | Méandre des Caravanes |
| Pelagos-N (`planet-pelagos-n`) | `planetary-new-worlds-a-v1` | 2, 2 | Terrasses de la Marée Froide |
| Mycora-Delta (`planet-mycora-delta`) | `planetary-new-worlds-a-v1` | 3, 2 | Dalles des Spores Errantes |
| Acheron-Êta (`planet-acheron-eta`) | `planetary-new-worlds-a-v1` | 4, 2 | Arches de l’Aqueduc Muet |
| Kaail-Mora (`planet-kaail-mora`) | `planetary-new-worlds-b-v1` | 1, 1 | Gorge des Traversées |
| Vardos-VII (`planet-vardos-vii`) | `planetary-new-worlds-b-v1` | 2, 1 | Digues de l’Usine Basse |
| Umbra-Vesper (`planet-umbra-vesper`) | `planetary-new-worlds-b-v1` | 3, 1 | Replis de la Pénombre |
| Ravel (`planet-tempest-ravel`) | `planetary-new-worlds-b-v1` | 4, 1 | Aiguilles des Fulgurites |
| Eryndor-II (`planet-eryndor-ii`) | `planetary-new-worlds-b-v1` | 1, 2 | Bassins des Roseaux Blancs |
| Sequoia-VI (`planet-sequoia-vi`) | `planetary-new-worlds-b-v1` | 2, 2 | Tables des Nids Abrités |
| Vesh (`planet-khar-sul-vesh`) | `planetary-new-worlds-b-v1` | 3, 2 | Plateaux du Sel Pâle |
| Aruun-Sère (`planet-aruun-sere`) | `planetary-new-worlds-b-v1` | 4, 2 | Cuvettes de la Pluie Rare |
| Velsith-IV (`planet-velsith-iv`) | `planetary-new-worlds-c-v1` | 1, 1 | Terrasses de la Vapeur Basse |
| Velsith-Rim (`planet-velsith-rim`) | `planetary-new-worlds-c-v1` | 2, 1 | Rift des Ponts Froids |
| Thren-II (`planet-thren-ii`) | `planetary-new-worlds-c-v1` | 1, 2 | Mares des Dalles Noires |
| Thren-Vaal (`planet-thren-vaal`) | `planetary-new-worlds-c-v1` | 2, 2 | Terrasses des Usages Perdus |

### Accessoires de surface

| Accessoire | Rectangle atlas x, y, largeur, hauteur | Pivot atlas x, y |
| --- | --- | --- |
| Balise de retour | 100, 175, 360, 470 | 280, 633 |
| Abri repliable du relevé | 530, 330, 610, 320 | 835, 631 |
| Caisse étanche du relevé | 1200, 370, 385, 280 | 1392.5, 635 |
| Scanner de terrain | 1740, 265, 330, 390 | 1905, 636 |

Le prompt initial de ces quatre accessoires n’a pas été récupéré après l’interruption de l’hôte. Le PNG source, son empreinte et les rectangles réellement consommés ont été conservés ; aucun prompt rétrospectif n’est inventé.

## Vérification historique des portraits V1

- Inspection des quatre atlas de portraits et de l’atlas d’accessoires ; dimensions, pixels visibles, transparence, limites occupées et empreintes inscrits au manifeste.
- Composant React réel rendu seul sous Chromium 158.0.8127.0, fenêtre 1440 × 1100, 26 cadres aux tailles 160, 44 et 32 pixels : 78 instances, aucune erreur JavaScript.
- Capture `art-verification/sprites-orbitaux-26-v1.png` inspectée : cadrage complet, silhouettes distinctes, franges extérieures absentes du rendu, anneaux de Nacre conservés.
- Identités historiques et inconnues respectent le fallback explicite. Une panne forcée de l’atlas A provoque les 24 fallbacks attendus dans le banc de revue.
- Quatre tests ciblés réussis : protection des 44 portraits historiques, attribution unique des 26 cadres, empreintes et alpha des six PNG, bornes du cadrage et rendu React des 92 identités. Commande : `node --experimental-strip-types --test --test-concurrency=1 tests/planetary-art-v1.test.mjs`.
- Transpilation syntaxique des fichiers modifiés effectuée. Ce contrôle n’équivaut pas à une compilation globale ni à une validation artistique humaine.

## Recette courte

1. Sur la carte du système, sélectionner un monde neuf puis un monde historique : l’identité change sans remplacer le portrait historique. Ouvrir la fiche et ses voisins.
2. Faire avancer le temps actif : le marqueur, le radar et le dossier restent synchronisés ; une lune suit son parent ; une approche suit la cible mobile.
3. Examiner Aruun-Nacre et les 22 auxiliaires sans portrait : anneau conservé pour Nacre, symbole de type pour les autres.
4. Provoquer une indisponibilité d’atlas : le marqueur conserve sa fonction et son symbole de secours, sans emprunter le portrait d’un autre monde.
5. Vérifier la reconnaissance séparément avec un vaisseau possédé, un trajet confirmé et un relevé valide. Une sélection sur la carte ne suffit pas à autoriser l’entrée.

## Contrôle historique de l’interface de reconnaissance V1

Le banc `tests/browser/planetary-expedition-v1.fixture.tsx` monte les vrais composants `PlanetaryExpeditionV1` et `HuntCanvas`. Il utilise les vrais reducers de départ, de checkpoint et de retour, le coordinateur d’écriture, `writeSaveWithStatus` et `loadSaveWithStatus`, sous une clé de stockage réservée à cette campagne de contrôle. Il ne remplace ni le moteur natif ni son encodeur de checkpoint.

Recette automatisée : `node --max-old-space-size=768 scripts/qa-planetary-expedition-browser-v1.mjs`. Le chemin du navigateur se règle avec `PLANETARY_UI_QA_CHROMIUM`. Le rapport et les captures sont enregistrés dans `art-verification/expedition-ui/`. Le parcours couvre le briefing, l’entrée réelle, la pause, une écriture principale refusée, le bouton de réessai, un déplacement clavier, la suspension, le rechargement complet et le retour sur le même checkpoint. La visibilité des contrôles est vérifiée par le résultat de `elementFromPoint`, au-delà de leur seule présence dans le DOM.

**Résultat du passage V1 : 30 contrôles réussis, aucune erreur JavaScript, sous Chromium 158.0.8127.0.** Le banc a révélé que les portails natifs de briefing/pause étaient derrière la couche du panneau de reconnaissance. Le propriétaire de `HuntCanvas.tsx` a corrigé leur couche à 181 pour ces sorties, puis le banc a été recompilé et rejoué avec clics ordinaires et contrôle de visibilité. Le checkpoint de contrôle restauré conserve exactement le même jeton de sortie, les coordonnées, 160 points de santé et le relevé d’insertion réellement effectué au clavier.

Le candidat V1 contrôlé verrouille un véritable `fieldset` durant un refus : les 22 contrôles natifs de sac, leurres et carte présents dans ce scénario sont désactivés, ainsi que Reprendre, Suspendre et Interrompre. Le bouton Réessayer se trouve directement sous l’alerte, hors du fieldset ; sa visibilité au premier plan est vérifiée **sans aucun défilement**, puis il est actionné par un clic Playwright ordinaire. Une confirmation réactive les commandes sans consommer la tentative conservée.

Une seconde campagne dans un contexte de stockage neuf refuse le **tout premier checkpoint natif**, avant le début de la simulation. Les boutons Commencer et Passer restent désactivés, Escape ne ferme pas le briefing, le temps reste nul et le départ durable reste intact. Réessayer confirme le même checksum, puis le départ devient possible. Sur cinq frames de navigateur pendant chacun des deux refus, le compteur d’essais reste respectivement **2 → 2** et **1 → 1** ; aucune soumission automatique, progression d’horloge ou modification des octets durables n’est observée avant le clic de réessai.

Empreinte du `HuntCanvas.tsx` testé, identique au candidat figé : `e61fe189072dcedf7b3edd6cdebb04835050c58a42582ba681f0b5cfeb3f95bb`. Les captures `03-ecriture-refusee.png` et `06-premier-checkpoint-refuse.png` montrent les contrôles de récupération finaux.

Le chargement des quatre nouveaux accessoires est vérifié (atlas HTTP 200, aucune erreur de ressource authored). Des ressources historiques hors lot sont absentes de l’overlay de contrôle et renvoient 404 ; elles sont listées dans le rapport. Ce banc ne certifie donc pas leur rendu ni l’apparence complète du chasseur. Il ne certifie pas non plus le trajet spatial, les droits de départ dans GameClient, une manette physique ou les deux parcours complets de terrain.

## Limites de l’attestation

La planche de contrôle utilise le composant de production dans un hôte isolé. Elle ne constitue pas un parcours complet de GameClient. Les portraits restent des illustrations stylisées de créations du projet, et non des relevés scientifiques de géographie. Aucun asset de ce lot ne reçoit le statut de validation artistique humaine. La publication et le déploiement ne sont pas attestés ici.

Les preuves V1, V2 et V3 restent rattachées à leurs propres empreintes. Les succès du typage, du build et de l’inventaire de S2/D ne qualifient pas automatiquement V3. Après l’arrêt mémoire historique du 10 décembre, la nouvelle tentative de typage V3 a reçu `SIGKILL` (heap 3 584 Mio, 56,53 secondes, sortie `-9`, log vide), sans cause établie ni diagnostic TypeScript. Le typage global reste non qualifié et le build V3 n’a pas été exécuté. Le lint ciblé de 13 fichiers passe ; celui des grands fichiers GameClient/HuntCanvas reste non validé. La [note de reprise](v3/reprise-20261211/README.md) rassemble les résultats actuels et leurs limites.
