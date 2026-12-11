# Predator vs. Spider-Man — sprites, Skinner et New York

Qualification du lot : **11 décembre 2026**. Ce document décrit les fichiers et
les raccordements présents dans cette révision. La présence d'un PNG, son
utilisation dans le jeu et sa validation artistique sont distinguées ci-dessous.

## Accès dans le jeu

- **Personnalisation** : les trois chasseurs, Skinner et sa tenue de rats figurent
  dans le catalogue modulaire existant. Le banc `/dev?lieu=dev-hunter-appearance`
  permet de les examiner dans une session de test.
- **Arsenal** : les cinq modèles du lot utilisent les familles d'armes existantes
  et leurs conditions d'accès.
- **Campagne → journal terrestre** : le contrat **T-NY-SKINNER · Tanière de Skinner**
  ouvre un terrain dans `HuntCanvas`, au rang Blooded. Le banc tactique historique
  des contrats terrestres ne constitue pas un substitut à ce parcours natif.
- **Page dev** : deux entrées récentes expliquent ces accès et renvoient à ce suivi.

## Contenu livré et utilisation réelle

Le [manifeste des sources](../../public/assets/comics/spiderman-skinner/manifest.json)
inventorie **39 PNG sources**, soit **74 780 830 octets**, avec dimensions,
transparence, empreinte SHA-256 et références photographiques. Il rassemble
23 images du premier lot et 16 compléments acceptés. Les copies servies par
l'arsenal réutilisent leurs pixels ; elles ne sont pas de nouvelles illustrations.

| Ensemble | Livraison | Utilisation dans cette révision |
| --- | --- | --- |
| Trois chasseurs | Trois sprites complets et leurs équipements propres | Trois configurations du personnage modulaire |
| Skinner / Bad Blood | Sprite complet corrigé, tête corrigée et équipement | Configuration modulaire et sprite complet du boss terrestre |
| Skinner en tenue de rats | Sprite complet, cape, coiffe et écharpe | Cinquième configuration ; même individu, sans biomask métallique porté par défaut |
| Anatomie et vêtements | 170 entrées de catalogue, avec quinze segments anatomiques par configuration | Composition par le rig existant, couleurs et motifs sauvegardés |
| Quatre biomasks | Deux cadrages d'atlas et deux images indépendantes | Sélection des masques ; retrait/remise conserve les autres accessoires |
| Revêtements de visage | Masque de peau, biomask recouvert et vêtement du torse | Pièces optionnelles, avec filtrage par la préférence Gore réduit |
| Longue tresse | Image isolée et atlas initial conservé | Tresse indépendante attachée au rig ; orientation commune aux deux moteurs de rendu |
| Marque sur Kraven | Emblème séparé | Personnalisation de tête ; attribution à un clan non établie par la photo |
| Armes | Cinq modèles et huit vues | Arsenal, aperçu équipé et rendu de chasse |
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
| Nouvelle lame courbe tenue en main par Skinner | Nouvelle génération refusée ; la lame de poignet et l'épée livrées restent utilisables. |
| Tête humaine écorchée dédiée | Génération refusée ; le rendu anatomique natif V270 est conservé. Aucun chemin d'image manquant n'a été ajouté. |
| Groupe de corps humains suspendus | Première image rejetée à la relecture car elle représentait des Yautja ; correction refusée par la génération. Seul le support vide avec chaînes et bac est intégré. |
| Corps et tête Yautja de l'atlas initial | Image fournie mais non raccordée : le corps est déjà sans tête, conserve peau/filet/armure et n'offre pas les poses ou le raccord anatomique requis. |

Les détails cachés, les visages démasqués des trois chasseurs et certaines
parties anatomiques ont été reconstruits. Les photos ne montrent pas toutes
les orientations ni une chronologie d'animation complète. Le panorama et le
parcours sont une adaptation originale ; ils ne reproduisent pas les distances
du comic. Les statuts restent donc **`generated-unvalidated`**,
**`not-certified-1-to-1`** et **`working-placement`**. Les contrôles logiciels
ne valent pas approbation artistique d'une fidélité 1:1.

## Preuves et portée de la vérification

La passe groupée finale a réussi **53 tests, zéro échec et zéro test ignoré**.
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

## Dossiers détaillés

- [Sprites, anatomie, masques, couleurs et armes](SPIDERMAN_SKINNER_SPRITES_V1.md)
- [Contrat terrestre, courant et reprise](SPIDERMAN_SKINNER_TERRE_V1.md)
- [Présentations de peaux et limites de l'accessoire Yautja](SPIDERMAN_SKINNER_TROPHEES_V1.md)
- [Attribution culturelle du crossover](culture-yautja/COMICS_ET_PRESTIGE.md#16-predator-vs-spider-man--situer-un-chasseur-conçu-comme-une-exception)

Les photographies de la conversation constituent les références visuelles
directes. Le manifeste les cite par leurs noms de fichiers (`IMG_5641` à
`IMG_5666` selon l'objet) ; leurs copies ne sont pas ajoutées au dépôt par ce lot.
