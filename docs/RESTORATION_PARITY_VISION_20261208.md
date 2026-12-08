# Restauration, bond, parité The Isles et visions — 8 décembre 2026

## Objet du chantier

La demande porte sur quatre travaux liés : reconstruire le chantier visage/VFX/SFX perdu, ajouter un bond inspiré de *Predator: Hunting Grounds* au personnage modulaire, partager les systèmes de chasse établis avec The Isles et appliquer les visions à toutes les matières rendues.

Base de reconstruction : `724eb64e0c5a7c599b137a4f3057201c80e282df`, branche `feat/yautja-face-stealth-audio-20261207`. Le précédent commit local perdu `81afcff1`, ses 97 tests annoncés et ses anciennes captures ne prouvent aucun résultat de cette reconstruction. Chaque nouveau rapport indique le bundle exécuté, ses sources et les ressources natives réellement utilisées.

## 1. Visage, lentilles, camouflage et voix

Le détail de ces mécanismes figure dans [YAUTJA_FACE_STEALTH_AUDIO_20261208.md](YAUTJA_FACE_STEALTH_AUDIO_20261208.md).

Les quatre familles anatomiques natives V62 animent le haut du visage, les paupières, le regard, la mâchoire, la gorge et les quatre mandibules. Young et Huntress utilisent leur famille Classic existante. Les pigments, motifs et marques sont incorporés avant la déformation continue du visage ; ils suivent ainsi la peau. Les sept intentions couvrent repos, observation, clignement, cliquetis, growl, rugissement et douleur.

Les lentilles utilisent 25 contours sur 13 masques natifs. Elles suivent l'os de tête et leur vraie source graphique. Un masque sans optique ne reçoit pas de flash inventé. Le flash manuel et les événements automatiques partagent un délai de relance. Les lentilles restent émissives pendant le camouflage dans la chasse Canvas.

Le camouflage dispose de quatre profils : Classic 1987, surface 2010, Upgrade 2018 et Feral 2022. Le compositeur capture et réfracte le décor déjà dessiné à travers la silhouette articulée. Les inversions conservent la progression en cours. Les interruptions par dommage, eau et épuisement d'énergie sont raccordées aux règles existantes qui révélaient déjà le chasseur.

Les vocalisations appartiennent au canal audio de leur scène. Leur horloge de lecture pilote le visage ; pause, fin de partie et destruction de la scène arrêtent les sources. Cinq familles de synthèse originale et quinze emplacements de prises facultatives sont disponibles. La banque audio ne référence aucune prise inexistante.

## 2. Bond du personnage modulaire

Le contrat et ses preuves détaillées figurent dans [PREDATOR_LEAP_20261208.md](PREDATOR_LEAP_20261208.md).

Dans la chasse, **B** prépare le bond, le maintien augmente la charge et le relâchement lance la trajectoire validée. La souris ou la direction de déplacement choisit la réception. Le bouton tactile suit la même commande. Les poses répartissent le mouvement entre les os existants ; les pieds restent plantés lors de la préparation et de la réception.

Le coût, entre 22 et 38 points d'endurance, intervient une fois au départ. La trajectoire prévisualisée et le vol utilisent les mêmes collisions balayées : plateformes, murs, plafonds, limites et verrou d'arène. Une réception bloquée ne dépense pas l'endurance. Une perte de capture, de focus ou une pause annule une préparation ; elle ne provoque pas un lancement tardif. Les entrées reçues pendant le chargement sont écartées.

Les préférences clavier existantes sont conservées. **F** devient le changement de vision ; **V** garde le scan et **R** conserve son action antérieure. Le bond Hunt reste accessible au clavier et au tactile : aucune affectation manette déjà utilisée n'est retirée. The Isles dispose de ses propres commandes de déplacement et de son bouton de bond sur le pavé directionnel.

Une pause conserve un vol engagé. Un chargement de checkpoint reprend les position et vitesse sauvegardées dans la physique aérienne ordinaire, sans rejouer la charge ni le coût. Il ne prétend pas sérialiser la trajectoire transitoire complète.

## 3. Une réponse de vision pour chaque matière

`app/game/visionMaterials.ts` est commun à Canvas et aux matériaux Three de The Isles. Une signature de matière sépare la chaleur, l'activité électrique et la technologie Yautja de la couleur artistique du sprite.

| Vision | Décor et matière inerte | Signatures mises en évidence |
| --- | --- | --- |
| Naturelle | Textures et couleurs originales | Aucune conversion spectrale |
| Thermique | Végétation, roche et eau en tons froids bleus | Chaleur des humains, de la faune, des Yautja, des moteurs actifs et des sources de feu/plasma |
| Électromagnétique | Fond rouge sombre | Xénomorphes, synthétiques et dispositifs électriques actifs |
| Technologie Yautja | Fond vert sombre | Équipement et technologie Yautja |

Un arbre peint en blanc reste froid. Une température explicitement fournie peut cependant rendre cet arbre chaud, par exemple pour une future source d'incendie. Le nom de l'image sert seulement de secours de classification ; la catégorie et l'état réels de l'acteur ont priorité. Les humains nommés « xenobiologist » restent des humains.

Les cadavres refroidissent avec leur âge réel. Les corps de rites et les boss utilisent leur instant de défaite, conservé par le moteur. La boue réduit la lisibilité thermique du chasseur et des cibles qui possèdent cet état. Les dangers actifs reçoivent leur matière : une lave brûlante reste différente d'une vague froide.

### Chemin Canvas

`visionCanvas.ts` enveloppe le contexte local de la scène. Les variantes de `drawImage` passent par la même conversion : images simples, planches d'animation recadrées, pièces du rig et Canvas composés. Le recadrage, les transformations et l'alpha sont conservés. Les sources originales et les fichiers de personnalisation ne sont pas modifiés ; le retour à la vision naturelle redessine ces sources directement.

Les images stables partagent un cache borné à 8 388 608 pixels RGBA, soit 32 Mio. La résolution du raster suit la taille réellement affichée, avec des paliers stables et un côté maximal de 1024 pixels. Les objets entièrement hors écran ne sont pas convertis pour les opérations de composition où cette exclusion est sûre. Les Canvas animés sont rééchantillonnés dans une surface réutilisée pour éviter une image périmée. Les statistiques distinguent les conversions, les accès au cache et leur coût mesuré.

Le HUD DOM et les annotations de terrain destinées à l'interface conservent leur lisibilité. Le choix de vision appartient à la session et dépend du masque porté. Retirer le masque revient à la vue naturelle sans transformer les préférences graphiques sauvegardées.

### Chemin The Isles

Le shader des matériaux utilise les mêmes signatures et palettes, converties correctement vers l'espace linéaire de Three. Le terrain possède ses couleurs spectrales par sommet : la lave ne reçoit pas la température de la végétation voisine. Les objets instanciés, les acteurs, les véhicules et les textures chargées restent classés séparément. Un humain blessé mais vivant conserve sa signature vivante.

Le chasseur local utilise le compositeur modulaire natif dans une texture Canvas avec test de profondeur. Le sol, la végétation et les bâtiments peuvent donc le masquer. Cette intégration réutilise les vrais sprites, pigments, pièces et ancrages ; elle ne fournit pas un nouveau modèle humain intégralement en 3D. Les joueurs distants conservent leur représentation réseau existante.

## 4. Parité des systèmes applicables à The Isles

L'équipement, les réglages et l'apparence proviennent d'un instantané de la campagne active. Les améliorations réellement acquises d'armes, d'armure et de gadgets sont calculées par les fonctions partagées. La campagne n'est pas réécrite par une simulation de The Isles. Les récompenses, objectifs et règles multijoueur des îles conservent leur propriétaire existant.

Le raccord couvre les systèmes suivants dans le mode réel :

| Domaine | Comportement partagé |
| --- | --- |
| Arsenal | Seize familles d'armes, améliorations acquises, projectiles, récupération/rappel, disque guidé, grappin et surchauffe plasma. |
| Corps et défense | Endurance, enchaînements, parade, esquive, riposte, Medicomp et cinq techniques avancées : lourde, aérienne, brise-garde, projection et exécution. |
| Gadgets | Équipement effectivement porté, effets de contrainte, leurre et capteur, charges et délais de réutilisation. |
| Présentation et déplacement | Apparence native, bond, masque, flash, quatre visions, quatre transitions de camouflage et voix synchronisée. |
| Pistage | Scan, observations du Wristcomp, pistes, épingle de cible, empreintes et boue. |
| Corps et prises | Morts réelles, anatomie par espèce, intégrité des pièces, opérations interrompables, suspension, outil possédé et usure. |
| Emport | Masse/volume et pénalités communes, prises déposées au sol, reprise, livraison au repaire et dépôt indépendant de The Isles. |
| Partenaires | Chien sélectionné et apte, partenaires recrutés et admis sur la coque réelle, ordres, déplacements, morsures, soins et défense. |
| Cycle de session | Pause, focus, commandes tactiles, photographie, nettoyage des voix et abandon des intentions devenues invalides. |

Le menu **I** regroupe les actions de terrain ; **Q** ouvre le soutien. Les interfaces émettent des commandes vers les mêmes adaptateurs que la simulation, et les effets de combat repassent par le propriétaire du mode pour la santé, la mort, l'honneur et les objectifs. La source d'un dégât allié reste connue : une morsure ne valide pas une exigence de mise à mort à la lame. Une disparition de corps ne supprime pas la ligne correspondante du résultat de match.

La matrice complète figure dans [ISLES_PARITY_20261208.md](ISLES_PARITY_20261208.md), les détails de terrain dans [ISLES_FIELDCRAFT_20261208.md](ISLES_FIELDCRAFT_20261208.md) et ceux des partenaires dans [ISLES_HUNTER_SUPPORT_20261208.md](ISLES_HUNTER_SUPPORT_20261208.md). Les améliorations d'armure augmentent les emplacements de trophées ; la masse et le volume autorisés suivent séparément les règles d'emport existantes. Les partenaires à terre restent vivants et chauds en vision thermique.

Le dépôt livré et l'usure de l'outil sont sauvegardés dans le profil The Isles. Les corps de la sortie, le travail en cours, les prises laissées au sol, les observations et les ordres restent attachés à la session. Les blessures des partenaires n'écrivent pas de décès permanent de campagne. Leur navigation respecte les appuis et les obstacles ; elle n'ajoute pas une navigation complète, de la nage ou de l'escalade aux compagnons. Les représentations et messages réseau distants restent ceux du mode multijoueur existant.

## 5. Parcours de revue

- `/dev/face-fx` : intentions faciales, familles, masque, lentilles, camouflage, rupture, pause et avance image par image.
- `/dev/vision` : six sprites natifs, quatre visions, boue et refroidissement d'une cible. Aucun changement de sauvegarde.
- Chasse réelle : commandes publiques, cycle de visions, charge/départ/réception, flash, camouflage, rugissement et pause.
- The Isles réel : scène Three/WebGL, personnage modulaire, matériaux, commandes, combat, photo et contrôle mobile.

Les scripts `qa-yautja-face-restoration.mjs`, `qa-predator-leap.mjs`, `qa-vision-materials-20261208.mjs`, `qa-restoration-hunt-20261208.mjs` et `qa-isles-parity-v268.mjs` écrivent leurs preuves dans `production/`. Les tentatives échouées sont conservées avec leur cause. Les fixtures natives servent les blobs exacts du commit source, avec vérification Git et SHA-256 ; elles ne servent pas des images de remplacement pour obtenir une réussite.

`scripts/verify-restoration-evidence-20261208.mjs` compare ensuite les empreintes des sources exécutées aux fichiers présents. Il refuse un rapport qui échoue, un bundle sans empreinte ou une source modifiée depuis sa vérification. Il ne relance pas les scénarios : son rôle est de vérifier que les preuves présentées concernent encore le code livré.

## 6. Validation obtenue

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Régressions ciblées des quatre chantiers | **638 tests réussis**, aucun échec ni test sauté | [Rapport commun](../production/restoration-20261208/checks/verification.json) et [journal TAP](../production/restoration-20261208/checks/node-tests.txt) |
| Sous-ensemble The Isles de cette même exécution | **394 tests uniques** : 295 historiques et 99 nouveaux | Tests 168 à 561 du journal TAP ; ils sont déjà compris dans les 638 |
| Diagnostics TypeScript stricts | **64 fichiers modifiés et fixtures**, zéro diagnostic, 2 558 fichiers de dépendances résolus | [Détail du contrôle ciblé](../production/restoration-20261208/checks/typescript-details.json) |
| Visage, lentilles, voix et camouflage | **10 scénarios Chromium** | [Rapport visage](../production/facial-performance-20261208/review/verification.json) |
| Poses du bond | **12 planches**, six morphologies × deux orientations, cinq poses par planche | [Rapport du bond](../production/restoration-20261208/leap-review/verification.json) |
| Matières et visions Canvas | **7 contrôles navigateur**, six sprites natifs, quatre visions et largeur mobile | [Rapport vision](../production/restoration-20261208/vision/verification.json) |
| Chasse intégrée | **6 parcours**, commandes réelles, vol et réception, voix interrompue à la pause | [Rapport Hunt](../production/restoration-20261208/hunt/verification.json) |
| The Isles intégré | **22 parcours**, y compris mode libre, inverse et archipel | [Rapport Isles](../production/restoration-20261208/isles/verification.json) |

Dans The Isles, la vérification observe notamment une attaque réelle portant Ka’rhek de 100 à 89 points de santé, puis le bouton Aider le rétablit à 100 en consommant un médicomp (2 → 1). La chaîne de terrain tue un animal réel, analyse le corps, prélève une pièce, use l'outil, pose et reprend cette même pièce, la livre au repaire puis recharge le dépôt. Les octets de la campagne restent identiques. L'archipel réel charge 49 zones dans cette configuration de revue ; le chasseur, les deux partenaires admis et le chien chargent leurs ressources natives.

Les rapports finaux des scènes n'enregistrent aucune erreur JavaScript ou de ressource native. Les résultats utilisent Chromium logiciel. La compilation est ciblée sur tous les fichiers TypeScript changés, avec leurs dépendances réelles ; la construction de production complète et le benchmark sur le matériel cible restent des contrôles distincts.

Le premier essai TypeScript de l'ensemble du graphe a atteint la limite de mémoire de 2,5 Gio. Le contrôle final reprend l'approche ciblée déjà utilisée par le projet pour V245. Il a trouvé une vraie erreur dans un fixture de revue : deux objets de couleur omettaient des champs nullables. Après correction de ces seuls objets, les diagnostics ont été rejoués. Le résultat Node de 638 tests a été conservé après vérification des empreintes identiques de tous les fichiers de production et de test concernés ; le rapport indique explicitement cette réutilisation. La recette visage a été rejouée avec le fixture corrigé.

Pour reproduire les contrôles de règles et de types :

```sh
node scripts/qa-restoration-checks-20261208.mjs
node scripts/verify-restoration-evidence-20261208.mjs
```

Le second script vérifie les rapports navigateur existants. Pour créer de nouvelles captures, exécuter les cinq recettes citées plus haut avec un Chromium disponible et les ressources natives Git accessibles.

## Références et limite du « 1:1 »

- [Manuel original d'Aliens versus Predator Classic 2000, distribué par Steam](https://cdn.akamai.steamstatic.com/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1415299874), rubrique Vision Modes : le casque change de domaine du spectre pour détecter les proies.
- [Code source AvP, `kshape.c`, révision épinglée](https://git.araneo.si/avp/tree/src/kshape.c?id=7647c9d8afd92e492bcbe536e2655d2e568fa852) : chemins distincts Thermal, SeeAliens et SeePredatorTech, dont sources de chaleur et réponses par type d'acteur. Les palettes numériques de ce projet sont une adaptation originale.
- [IllFonic, patch 2.50 de Predator: Hunting Grounds](https://predator.illfonic.com/news/patch-notes-2-50/) : ajustement de la gravité, de l'accélération et de l'impulsion verticale influençant le Leap. Les paramètres physiques de ce moteur 2D ne sont pas des valeurs extraites de PHG.
- [Hybride / fxguide, Predators 2010](https://www.fxguide.com/fxfeatured/even_more_predators/) : énergie sur la surface et réfraction du décor dans une approche 2½D.
- [Équipe sonore de Prey, A Sound Effect](https://www.asoundeffect.com/prey/) : contexte de conception des vocalisations. L'audition livrée ici reste une synthèse originale, et non une prise de cette production.

La validation technique vérifie le fonctionnement et la conservation des données. Une fidélité artistique et sonore 1:1 exigerait encore une comparaison avec des plans et prises précis, les calibrations des nouvelles têtes et une validation humaine. Les résultats logiciels de Chromium ne certifient pas non plus les performances sur le matériel cible.
