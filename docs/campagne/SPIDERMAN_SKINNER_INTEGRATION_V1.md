# Predator vs. Spider-Man — sprites, Skinner et New York

Qualification du lot : **11 décembre 2026**. Ce document décrit les fichiers et
les raccordements présents dans cette révision. La présence d'un PNG, son
utilisation dans le jeu et sa validation artistique sont distinguées ci-dessous.
La [reprise du couvre-bouche V3](SPIDERMAN_SKINNER_FIDELITE_V3.md) prolonge la
[reprise de fidélité V2](SPIDERMAN_SKINNER_FIDELITE_V2.md). Les preuves V1 et V2
gardent leur portée d'origine ; les nouveaux raccords ont leur propre suivi.

## Addendum V3 — couvre-bouche cousu

Le couvre-bouche de `IMG_5660` est une pièce distincte de la coiffe. Sa nouvelle
source `skinner-rat-mouth-cover-front-v1.png` remplace le simple textile prélevé
dans l'ancien atlas. Les deux identifiants `neck-wrap` de Skinner sont conservés.
La pièce suit désormais la tête, avec les mêmes cadrages dans les rendus DOM et
Canvas ; son rôle est de couvrir la bouche et les mandibules inférieures.

Le préréglage rats n'équipe plus le vêtement de visages au torse. Cette couche
reste disponible, d'après `IMG_5658`, et les sélections volontaires sauvegardées
sont conservées. Le changement de préréglage laisse voir le filet et les sangles
de `IMG_5660`. Les 170 entrées modulaires, les cinq configurations et les six
modèles d'armes restent les mêmes.

Les sources complémentaires, les adaptations non graphiques et la qualification
propre à cette passe sont décrites dans le [dossier V3](SPIDERMAN_SKINNER_FIDELITE_V3.md).
Le lot atteint 50 PNG sources : cinq ajouts V3, dont le couvre-bouche et la
tenue complète sont utilisés par le personnage. Le mantelet de dos trois-quarts,
le portrait humain dans l'ombre et les trois silhouettes couvertes sont des
illustrations statiques de consultation, sans remplacement de corps ou de
cinématique et sans ajout de collision ou de trophée.

## Accès dans le jeu

- **Personnalisation** : les trois chasseurs, Skinner et sa tenue de rats figurent
  dans le catalogue modulaire existant. Le banc `/dev?lieu=dev-hunter-appearance`
  permet de les examiner dans une session de test.
- **Arsenal** : les six modèles du lot utilisent les familles d'armes existantes
  et leurs conditions d'accès.
- **Campagne → journal terrestre** : le contrat **T-NY-SKINNER · Tanière de Skinner**
  ouvre un terrain dans `HuntCanvas`, au rang Blooded. Le banc tactique historique
  des contrats terrestres ne constitue pas un substitut à ce parcours natif.
- **Page dev** : deux entrées récentes expliquent ces accès et renvoient à ce suivi.

## Contenu livré et utilisation réelle

Le [manifeste des sources](../../public/assets/comics/spiderman-skinner/manifest.json)
porte l'inventaire courant, avec dimensions, transparence, empreinte SHA-256 et
références photographiques. Au terme de la V2, il réunissait **45 PNG sources
historiques**, soit **85 991 883 octets** : les 23 images du
premier lot, les 16 compléments V1 et les six sources V2 : cinq corrections et
la lame courbe de main désormais fournie. Les copies servies par
l'arsenal réutilisent leurs pixels ; elles ne sont pas de nouvelles illustrations.

Les six sources V2 représentent **11 211 053 octets**. Le
[rapport des sources V2](qa-spiderman-skinner-fidelity-v2/asset-validation.json)
conserve leur contrôle de copie et de transparence.

| Ensemble | Livraison | Utilisation dans cette révision |
| --- | --- | --- |
| Trois chasseurs | Trois sprites complets et leurs équipements propres | Trois configurations du personnage modulaire |
| Skinner / Bad Blood | Sprite complet corrigé, tête corrigée et équipement | Configuration modulaire et sprite complet du boss terrestre |
| Skinner en tenue de rats | Sprite complet, cape et coiffe corrigés en plusieurs petites peaux ; couvre-bouche cousu séparé en V3 | Cinquième configuration ; même individu, une longue tresse, sans biomask métallique ni vêtement de visages porté par défaut |
| Anatomie et vêtements | 170 entrées de catalogue, avec quinze segments anatomiques par configuration | Composition par le rig existant, couleurs et motifs sauvegardés |
| Quatre biomasks | Deux cadrages d'atlas et deux images indépendantes | Sélection des masques ; retrait/remise conserve les autres accessoires |
| Revêtements de visage | Masque et biomask V2 adaptés sans sang ; vêtement du torse conservé | Pièces optionnelles, avec filtrage par la préférence Gore réduit ; le vêtement du torse n'est pas dessiné dans le sprite complet V2 |
| Longue tresse | Image isolée et atlas initial conservé | Tresse indépendante attachée au rig ; orientation commune aux deux moteurs de rendu |
| Marque sur Kraven | Emblème séparé | Personnalisation de tête ; attribution à un clan non établie par la photo |
| Armes | Six modèles et neuf vues | Arsenal, aperçu équipé et rendu de chasse ; lame courbe de main distincte de l'épée droite |
| Ville et électricité | Panorama nocturne et poste électrique | Terrain de New York, commandes et appareils reliés au graphe électrique |
| Vaisseau | Vue camouflée | Décor animé discrètement ; camouflage indépendant du courant de la ville |
| Tanière | Fond, trône, tenture cousue, composition murale d'os, os au sol et support vide à chaînes | Décor du dernier secteur, derrière le terrain ou devant le sol selon l'objet |
| Corps et tête Yautja du premier lot | Atlas statique à deux objets | Livré, **sans utilisation active** ; ne correspond pas à l'état anatomique générique du moteur |

Les 170 entrées comprennent des cadrages et des réemplois de sources : ce chiffre
ne désigne pas 170 illustrations uniques. Les premières versions remplacées
restent disponibles comme références ; tous les PNG du dossier ne sont pas
chargés simultanément en jeu.

### Pièces et rendu commun

`spidermanSkinnerVariantsV1.json` alimente réellement `userHunterVariants.ts`.
Le DOM, le peintre de chasse et le déplacement Homeworld partagent les mêmes
fenêtres `sourceRect`. Le dessin refuse une fenêtre hors image ou des dimensions
de source incohérentes. Les PNG restent inchangés : découpe, coloration et
réflexion ont lieu au rendu.

La tenue de rats emploie la coiffe frontale et la longue tresse isolées. Le
biomask métallique montré à la main dans `IMG_5660` reste un choix facultatif.
La coiffe et la cape V2 reprennent l'assemblage de petites peaux des photos
`IMG_5659` et `IMG_5660`. Elles remplacent le gros museau unique de la première
coiffe. Les cinq corrections gardent les identifiants des pièces sélectionnées ;
les anciennes sources restent présentes et les choix sauvegardés sont conservés.
La tenue rats n'équipe plus les grandes pointes d'épaulière par défaut ; le
sprite complet final recouvre aussi cette épaule de peaux. La pièce reste
sélectionnable sous son identifiant existant.
Les couleurs, motifs, pièces et armes suivent les sauvegardes déjà utilisées
par la personnalisation. Le réglage Gore réduit masque les trois couches
explicites dans la chasse et Homeworld, y compris les déplacements montés,
sans retirer ces choix de la tenue enregistrée.

### Armes

| Modèle | Famille du moteur | Images utilisées |
| --- | --- | --- |
| Lames du chasseur 01 | Lames de poignet | Ensemble et deux vues de lames |
| Arme à plusieurs lames du chasseur 02 | Mêlée lourde | Vue principale corrigée |
| Arme d'hast du chasseur 03 | Arme d'hast | Vue principale |
| Épée de Skinner | Épée | Vue principale |
| Lame de poignet de Skinner | Lames de poignet | Ensemble et vue de lame |
| Lame courbe de main de Skinner | Épée | Nouvelle vue isolée d'après `IMG_5666.jpeg` |

Les deux boîtiers complets de poignet remplacent le gantelet visible pendant
leur déploiement, puis le gantelet revient. Ce sont des images fixes présentées
en fondu ; leurs lames internes n'ont pas une animation dessinée séparée. Les
réglages de poignée et de placement restent à qualifier artistiquement.

## Terrain terrestre et réseau électrique

Le contrat supplémentaire préserve les 57 contrats T-CT historiques. Le poste
principal et les relais alimentent trois secteurs : rue, toits et tanière.
La coupure agit sur les seuls équipements reliés, et le retour du courant
recalcule les mêmes dépendances. Les graphes peuvent contenir plusieurs sources
et des boucles. La lampe de secours utilise sa batterie ; aucun nouvel ascenseur
spécifique n'est livré dans cette mission.

Les caméras doivent réunir alimentation, cycle actif, portée et ligne de vue
pour transmettre une observation à une alarme fonctionnelle. Une panne empêche
de nouvelles observations et diminue la visibilité optique, tout en conservant
la mémoire déjà acquise des gardes. La vision thermique et l'audition gardent
leurs règles existantes.

Une porte motorisée ne reçoit plus d'ordre de sa plaque hors tension. Son
ouverture manuelle garde un passage praticable et reste acquise après
rétablissement du courant. Coupures et ouvertures manuelles déclenchent un
checkpoint immédiat. Le rechargement de page, puis la reprise volontaire,
restaurent ces états avec la simulation.

La session appartient à une sauvegarde, une configuration et un run précis.
Une nouvelle session perdant une course entre deux onglets ne peut ni écraser
le checkpoint gagnant ni régler la chasse. Le rejet terminal retourne au
briefing sans reçu. Une session sans stockage doit avoir été explicitement
annoncée comme volatile pour terminer sans checkpoint.

La tanière et le vaisseau utilisent un cache d'images et un filtrage par la vue.
Le fond de tanière est dessiné avant les éléments de terrain : il ne recouvre
pas leurs collisions visibles. Le vaisseau reste camouflé même quand le quartier
est éteint ; il n'est pas compté comme une autre variante de vaisseau. Skinner
réutilise l'affrontement Yautja existant, avec son sprite complet et une légère
respiration. Ce lot ne livre pas de nouvelles planches pour chaque attaque.

## Présentations des peaux et trophées

Les deux configurations de Skinner disposent d'un habillage procédural des
gestes `flay` humains déjà admis : présentation rapide du visage après la
séparation existante, méthode soignée orientée vers le corps et variante pour
un corps déjà suspendu à un support réel. Le câble, le corps et son état restent
ceux de la simulation. Les durées, autorisations, méthodes, récompenses et reçus
ne sont pas modifiés ; aucune seconde prise n'est ajoutée.

Le Gore réduit conserve une présentation opaque sans traits anatomiques,
y compris si la texture détaillée était déjà chargée. Une interruption retire
immédiatement l'accessoire présenté. Ces gestes décrivent Skinner en tant
qu'individu ; ils ne sont pas présentés comme une coutume générale des Yautja.

## Images refusées et limites qui restent ouvertes

| Demande | État exact |
| --- | --- |
| Nouvelle lame courbe tenue en main par Skinner | Refus V1 résolu dans la V2 : PNG isolé fourni et modèle ajouté à l'arsenal. Poignée partiellement cachée dans la référence ; placement artistique encore à qualifier. |
| Tête humaine écorchée dédiée | Génération refusée ; le rendu anatomique natif V270 est conservé. Le portrait V3 dans l'ombre est une adaptation statique distincte, avec cou et buste ; il ne résout pas la demande exacte. |
| Groupe de corps humains suspendus | Première image rejetée à la relecture car elle représentait des Yautja ; correction refusée par la génération. Le support vide avec chaînes et bac reste seul intégré au terrain. Les silhouettes couvertes V3 sont une illustration statique distincte. |
| Corps et tête Yautja de l'atlas initial | Image fournie mais non raccordée : le corps est déjà sans tête, conserve peau/filet/armure et n'offre pas les poses ou le raccord anatomique requis. |

Les **deux demandes humaines graphiques restent non fournies**. La reprise de
la lame ne clôt donc pas tous les refus. Les revêtements de visage V2 emploient
une adaptation sèche sans sang, explicitement distincte d'une reproduction
matérielle 1:1 des références.
Les deux adaptations humaines V3 sont livrées sous leurs propres noms et
identifiants ; les refus exacts restent inscrits comme non fournis. Leurs
éléments occultés ne sont pas présentés comme une restitution anatomique.

Les détails cachés, les visages démasqués des trois chasseurs et certaines
parties anatomiques ont été reconstruits. Les photos ne montrent pas toutes
les orientations ni une chronologie d'animation complète. Le panorama et le
parcours sont une adaptation originale ; ils ne reproduisent pas les distances
du comic. Les statuts restent donc **`generated-unvalidated`**,
**`not-certified-1-to-1`** et **`working-placement`**. Les contrôles logiciels
ne valent pas approbation artistique d'une fidélité 1:1.

## Preuves V1 et portée de la vérification

La passe groupée finale V1 a réussi **53 tests, zéro échec et zéro test ignoré**.
Elle comprend les comportements natifs, la persistance, la comparaison de
pixels des moteurs de rendu et les limites des sources d'image.

| Suite | Tests réussis |
| --- | ---: |
| Sprites, catalogue et rendu modulaire | 9 |
| Présentation des trophées de Skinner | 7 |
| Décor de tanière, vaisseau et boss | 6 |
| Réseau électrique | 9 |
| Reprise de sortie terrestre et concurrence | 7 |
| Enregistrement du contrat New York | 3 |
| Fonctions natives de HuntCanvas et checkpoints | 4 |
| Barrières et porte motorisée | 8 |

Le test de rendu navigateur compare les pixels du peintre de chasse et de
Homeworld pour les cinq configurations, leurs deux orientations et une tenue
recolorée avec motif. L'aperçu du rig DOM contient douze montages et 353 cadrages,
sans erreur de page ni image manquante.

Le parcours navigateur du terrain réel a exercé la touche d'interaction,
la coupure, la porte manuelle, le rechargement complet, la reprise et le retour
du courant. Il a chargé tous les nouveaux assets demandés, sans erreur JavaScript.
Pour ce contrôle, le corps a été placé près des commandes ; pour les captures
de décor, le joueur et le boss actif ont été placés dans l'arène. Il ne s'agit
pas d'une validation d'un parcours complet à pied ni de l'équilibrage du combat.
Le checkout partiel fait manquer des assets anciens, listés dans le rapport ;
leurs rendus de secours restent visibles sur certaines captures.

- [Résultats des 53 tests](qa-spiderman-skinner-earth-v1/targeted-tests.tap)
- [Rapport navigateur natif](qa-spiderman-skinner-earth-v1/report.json)
- [Quartier alimenté](qa-spiderman-skinner-earth-v1/city-online.png)
- [Quartier après coupure](qa-spiderman-skinner-earth-v1/city-blackout.png)
- [Vaisseau camouflé](qa-spiderman-skinner-earth-v1/scene-ship.png)
- [Tanière avec le boss](qa-spiderman-skinner-earth-v1/scene-lair.png)
- [Aperçu des rigs et des armes](qa-spiderman-skinner-sprites-v1/rigs-and-weapons.png)
- [Rapport des rigs](qa-spiderman-skinner-sprites-v1/report.json)

Reproduction de la suite ciblée :

```sh
CHROMIUM_PATH=/chemin/vers/chromium node --experimental-strip-types --test --test-concurrency=1 \
  tests/spiderman-skinner-sprites-v1.test.mjs \
  tests/skinner-trophy-presentation-v1.test.mjs \
  tests/comics-skinner-scene-v1.test.mjs \
  tests/earth-city-native-v1.test.mjs \
  tests/earth-power-grid-v1.test.mjs \
  tests/earth-realtime-resume-v1.test.mjs \
  tests/earth-new-york-skinner-v1.test.mjs \
  tests/hunt-custom-enemy-barriers-v1.test.mjs
```

Les quatre modules autonomes de scène, réseau, dessin électrique et reprise ont
également passé une vérification TypeScript stricte ciblée. Cette passe ne
constitue pas une compilation exhaustive du projet.

Les six contrôles existants de navigation récente ont aussi réussi sur le
commit local contenant les nouveaux documents : destinations, recherche, rendu
des seize cartes et isolation de la session de réserve.
[Rapport de navigation](qa-spiderman-skinner-earth-v1/dev-navigation-tests.tap)

Les nouvelles sources et leurs raccords sont suivis séparément dans la
[vérification V2](SPIDERMAN_SKINNER_FIDELITE_V2.md#vérification-et-portée).
Sa passe finale réussit 30 tests sur 30 et charge 15 rigs avec 413 cadrages,
sans erreur ni image manquante ; les deux masques sont également examinés
sur la seule anatomie, sans équipement ajouté. Les liens vers ces preuves et
la galerie finale sont réunis dans ce dossier V2.
Les résultats V1 ne sont pas réattribués aux fichiers ou placements V2.

La [vérification V3](SPIDERMAN_SKINNER_FIDELITE_V3.md#vérification-et-portée)
réussit 40 tests ciblés sur les sprites et les variantes du personnage, puis
charge 20 rigs et 547 cadrages sans image manquante ni erreur de page. Elle
ajoute le couvre-bouche isolé et quatre poses avec coiffe : deux orientations
et deux inclinaisons de tête. Les trois couvre-visages sont examinés sur les
quinze segments anatomiques, sans autre équipement amovible. Les suites
d'arsenal inchangées n'ont pas été réexécutées pour cette passe.

## Dossiers détaillés

- [Couvre-bouche cousu et compléments V3](SPIDERMAN_SKINNER_FIDELITE_V3.md)
- [Corrections de fidélité V2 et état des refus](SPIDERMAN_SKINNER_FIDELITE_V2.md)
- [Sprites, anatomie, masques, couleurs et armes](SPIDERMAN_SKINNER_SPRITES_V1.md)
- [Contrat terrestre, courant et reprise](SPIDERMAN_SKINNER_TERRE_V1.md)
- [Présentations de peaux et limites de l'accessoire Yautja](SPIDERMAN_SKINNER_TROPHEES_V1.md)
- [Attribution culturelle du crossover](culture-yautja/COMICS_ET_PRESTIGE.md#16-predator-vs-spider-man--situer-un-chasseur-conçu-comme-une-exception)

Les photographies de la conversation constituent les références visuelles
directes. Le manifeste les cite par leurs noms de fichiers (`IMG_5641` à
`IMG_5666` selon l'objet) ; leurs copies ne sont pas ajoutées au dépôt par ce lot.
