# Drones, éclaireur animal, molosses et gadgets de Wolf

Lot V1 du 8 décembre 2026 pour **Yautja — La Longue Chasse**.

**Suite intégrée :** la [reprise V2/V3](hunt-support-continuation-v3.md) ajoute
les postes de volière et de reconnaissance, la persistance entre les chasses,
la mallette Wolf avec son dépôt payant et les longueurs de chaîne 100/220/360.
Le présent document conserve le périmètre et les résultats historiques de V1 ;
les dernières vérifications de la suite sont suivies dans cette note de reprise.

Cette extension raccorde les comportements à la chasse jouable : ordres, stock,
énergie, mouvement, collisions, dégâts, rendu, interface et checkpoints. Les
dessins générés sont livrés séparément avec leurs dimensions, bornes alpha,
pivots, empreintes et références. Le lot conserve l’architecture TypeScript,
Canvas 2D et React du projet.

## Ce qui est ajouté

| Ensemble | Livraison |
| --- | --- |
| Falconer | Vol physique non armé, suivi, poste d’observation, reconnaissance, patrouille, rappel, chute et récupération. Deux vues natives V58 existantes sont réutilisées. |
| Witch / Sorcière | Unités jetables, camouflage après déploiement, impulsions de reconnaissance, réserve propre à la chasse, désactivation sans remboursement. Le dessin existant est réutilisé. |
| Éclaireur ailé du clan | Nouvelle identité originale sélectionnable dans la famille de reconnaissance ; fatigue, retour, repos, sensibilité à la distance des ordres et trois vrais dessins. |
| Molosse Tracker 2010 | Nouvelle fiche de chenil distincte des compagnons originaux ; aptitude de pisteur et quatre poses dédiées. |
| Molosse 2018 | Identité `user-preddog-2018` conservée ; quatre poses dédiées, sans modifier son recrutement ni ses attributs. |
| Laisse optionnelle | Chaîne à 24 segments, gravité, mou, tension, obstacles, attache à la main modulaire et au cou ; maillon, mousqueton et collier séparés. |
| Seringue de Wolf | Prélèvement d’une trace réelle, calibration de signature, relevés visibles datés, dépense atomique d’une charge. |
| Dissolvant de Wolf | Nettoyage d’une empreinte ou d’un corps réellement vaincu, après résolution de son trophée, sans modifier les récompenses. |

Le catalogue d’arsenal passe de **219 à 222 identités**. Ses trois nouvelles
fiches sont l’animal ailé, la seringue et le dissolvant. Les deux modèles de drone
existaient déjà ; leurs nouveaux comportements ne constituent pas deux objets
supplémentaires. Les chiens appartiennent au catalogue des compagnons.

L’[inventaire comparé](hunt-support-v1-inventory.md) documente 39 exemples
d’armes et gadgets déjà présents dans les films, jeux et comics, ainsi que les
manques encore identifiés. Il ne présente pas le lot comme un inventaire exhaustif
de la franchise.

## Accéder aux ajouts dans le jeu

### Éclaireurs

La famille **Drone de reconnaissance** conserve son déblocage : 225 points
d’honneur et la mission `jungle-vey` requise. L’apparence de l’équipement permet
de sélectionner Falconer, Witch ou **Éclaireur ailé du clan — création originale**.
Le choix cosmétique ne donne pas un équipement verrouillé.

En chasse, le panneau d’ordres propose **Déployer**, **Suivre**, **Rester**,
**Reconnaître devant**, **Patrouiller**, puis **Rappeler** ou **Désactiver** selon
le modèle. Les ordres devant le chasseur utilisent sa position et son orientation
actuelles. **Récupérer** apparaît lorsqu’un éclaireur est posé ou hors de combat,
avec une distance et une ligne de vue réelles à respecter.

Le bouton d’attaque de l’équipement et le bouton du panneau passent par la même
action native : ils ne créent pas deux réserves. Les ordres ne recréent pas un
éclaireur à chaque pression. Les changements d’arme conservent son état, tandis
que le retrait du modèle rappelle son instance ou désactive son unité jetable.

| Valeur de jeu initiale | Falconer | Witch | Animal original |
| --- | ---: | ---: | ---: |
| Autonomie nominale | 36 s | 14 s par unité | 30 s |
| Portée d’observation | 360 px | 250 px | 310 px |
| Portée de liaison | 840 px | 700 px | 620 px |
| Durée d’un relevé | 3 s | 3,2 s | 2,5 s |
| Points de vie | 35 | 20 | 55 |
| Réserve consommable | Appareil réutilisable | 2 unités | Animal réutilisable |
| Rappel | Retour physique | Extinction, unité consommée | Retour physique |
| Récupération au portage | Batterie conservée | Aucune restitution | Endurance récupérée en 18 s pour une réserve complète |

Ces valeurs sont des choix d’équilibrage du projet. Les appareils technologiques
ne rechargent pas pendant la chasse. Le lot V1 n’ajoutait aucun atelier ; les
[installations V2](hunt-support-facilities-v2.md) assurent désormais la recharge,
la réparation et les soins au poste, avec les réserves persistantes.
Un appareil détruit récupéré reste hors de combat. L’animal n’utilise pas
l’énergie technologique du chasseur.

Falconer et l’animal amorcent leur retour à 24 % et 28 % de réserve restante,
soit après environ 27,36 s et 21,6 s d’activité depuis une réserve pleine. Les
points de reconnaissance et de patrouille doivent rester à 40 px en deçà de la
portée de liaison, soit respectivement 800, 660 et 580 px.

Une observation affiche la **dernière position réellement vue** et son âge.
Elle ne suit pas une proie cachée et ne transforme pas le relevé en scan permanent.
Les obstacles, la portée et la liaison interviennent avant chaque observation.
Un projectile hostile peut toucher l’éclaireur ; un obstacle situé avant lui
intercepte d’abord le projectile.

Voir les [règles détaillées des éclaireurs](scouts-v1-notes.md).

### Molosses et chaîne

Le chenil propose **Tracker — molosse 2010** comme une identité supplémentaire.
Les dix compagnons originaux et l’identité 2018 gardent leurs propres entrées.
Le choix du chien pour la prochaine chasse continue d’utiliser le système de
recrutement, de lien et de soins existant.

Le panneau du compagnon permet de **fixer la chaîne** à proximité du collier,
puis de la **libérer**. La laisse est optionnelle et aucun bonus n’est accordé
pour l’attacher. Sa longueur standard est de 220 unités et son attache exige
une distance maximale de 86 unités sans obstacle. La suite V3 expose maintenant
**Courte / Standard / Longue**, soit **100 / 220 / 360 unités**, dans ce même
panneau. Le raccourcissement est refusé si le trajet réel autour des obstacles
ne tient pas dans la longueur demandée ; voir les
[commandes V3](hound-leash-controls-v3.md).

Le chien conserve ses ordres. La chaîne peut empêcher qu’il atteigne une proie ;
dans ce cas il ne la mord pas à distance. Le joueur peut aussi être retenu par
la longueur disponible. Le système corrige le corps du chasseur avec les
collisions du monde, sans téléporter le chien. Les obstacles rencontrés consomment
la longueur de chemin, et le mou retombe sous la gravité.

La main suit le vrai rig du personnage, y compris les transitions course–repos
et les gestes de terrain. Le collier est placé selon le cou de chaque silhouette
et son orientation. Un retournement recalcule ce point sans avancer deux fois la
physique. Si la géométrie rend l’attache impossible, la poignée est libérée et
le jeu l’annonce. Une blessure force le rappel ; une mort libère la chaîne et
respecte les règles persistantes du compagnon.

Voir la [spécification de laisse](hound-leash-v1.md) et les
[règles de rendu des molosses](hound-art-support-v1.md).

### Gadgets de Wolf

Les deux objets occupent les emplacements de gadget ordinaires. Ils ont leur
visuel d’armurerie, leur stock, leurs améliorations et leur action dans la boucle
native. Les touches et boutons des deux emplacements restent ceux configurés
dans les contrôles du joueur.

| Objet | Réserve initiale | Action | Déblocage |
| --- | ---: | --- | --- |
| Seringue de traçage | 3 prélèvements | 1,6 s de contact ; calibration 45 s, relevés visibles conservés 6 s | 225 honneur + `jungle-vey` |
| Liquide dissolvant | 2 doses | 1,8 s de contact ; retire la trace ou marque le vrai corps comme effacé | 500 honneur + `ice-cryostalker` |

Les quantités de ce tableau sont la dotation de base V1. Pour les nouvelles
sorties V3, la [mallette au poste](field-supply-v3.md) conserve le stock réel,
le transfère aux slots équipés au départ et récupère les doses inutilisées au
retour. Changer d’équipement ne rétablit plus cette dotation à chaque chasse.

Il faut rester au sol, à moins de 86 unités et avec un passage visible vers la
trace. Le mouvement, les dégâts, le saut, une autre manipulation ou un changement
d’arme interrompent le geste sans consommer sa charge. Une nouvelle pression sur
un gadget de terrain annule la manipulation en cours. La charge n’est retirée
qu’à la réussite, dans la même opération que l’effet.

Le biomask est nécessaire au prélèvement et aux nouvelles lectures de signature.
Le dissolvant reste utilisable sans biomask. Un boss, une proie protégée ou un
corps dont le trophée n’a pas été traité ne peut pas être effacé par ce gadget.
Le nettoyage utilise le registre `erase:<id>` existant ; il n’accorde ni nouveau
trophée, ni soin, ni crédit de mort. Le bruit local de la manipulation passe par
la perception du jeu et est supprimé dans le vide d’Acheron.

Voir la [spécification et les références des gadgets](field-gadgets-v1.md).

## Dessins, intégration et fidélité

Le manifeste `app/game/data/huntSupportArtV1.json` contient **19 enregistrements** :

- 3 dessins de l’éclaireur vivant : ailes hautes, ailes basses, posé ;
- 4 dessins du molosse 2010 : repos, deux foulées, morsure ;
- 4 dessins du molosse 2018 : repos, deux foulées, morsure ;
- 3 éléments de laisse : maillon, mousqueton, collier ;
- 2 gadgets de Wolf ;
- 2 vues Falconer V58 déjà livrées et 1 image Witch déjà livrée.

Cela représente **16 nouveaux dessins distincts**, sans compter les itérations
rejetées, les copies d’armurerie ni les miroirs de gauche comme des créations
supplémentaires. Falconer possède ses deux images directionnelles natives. Les
nouveaux animaux utilisent leur dessin droit en miroir pour la gauche. Les
foulées et battements sont des poses discrètes réellement présentes dans les
fichiers ; ce lot ne revendique pas un cycle d’animation complet avec toutes ses
transitions. La pose de mort reste une inclinaison de la pose de repos existante.

Les PNG générés sont copiés sans retouche raster. Les rectangles de rendu sont
mesurés sur l’alpha visible supérieur à 8/255 pour éviter les pixels presque
invisibles de bord. Les pivots et échelles sont des réglages de jeu documentés.
Le collier est attaché par son anneau métallique, avec une rotation de rendu
autour du cou ; la physique et le mousqueton utilisent le même point.

Les références principales sont la marionnette de tournage 2010 publiée par
[Propstore](https://propstore.com/product/predators/sfx-predator-hell-hound-puppet/),
le molosse 2018 licencié de
[Prime 1 Studio](https://www.prime1studio.com/tpr-predator-hound/PMTPR-03.html),
le [Tracker de Hot Toys/Sideshow](https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303)
et les [accessoires de Wolf](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/),
les publications Falconer de
[NECA](https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure)
et l’annonce Witch d’
[IllFonic](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352).
Le [journal de provenance](hunt-support-art-provenance-v1.json) conserve les
prompts et les empreintes des fichiers réellement retenus.

**La fidélité canonique 1:1 n’est pas certifiée.** Les silhouettes sont guidées
par les références, mais les détails interprétés, les faces cachées, les
proportions et la cohérence entre poses demandent une validation artistique.
L’éclaireur animal est explicitement une création originale du projet, et non
un animal attribué à Falconer dans le film.

## Reprise et validation

Les checkpoints conservent le stock Witch, la batterie, les observations datées,
les opérations de gadget, les doses réellement restantes et les nœuds de chaîne.
Les instantanés sont détachés de l’état vivant. La reprise ne rejoue pas un
prélèvement, un nettoyage ou un crédit de compagnon. Les anciennes sauvegardes
sans ces champs restent acceptées ; les nouvelles données invalides sont refusées.

Les tests couvrent les moteurs purs et la vraie boucle `HuntCanvas`, notamment
le déploiement, les contrôles, les dégâts balayés, les murs, la pause, les
changements d’équipement et les encodeurs/décodeurs de sauvegarde. La suite
historique d’arsenal reste exercée avec ses dépendances réelles. Le cas historique
de drone suit désormais le nouveau contrat d’observations temporaires.

La [revue visuelle Chromium](hunt-support-v1-visual-review.md) utilise les vrais
renderers et PNG à l’échelle CSS 1:1 sur deux fonds. Sa scène contient des
positions synthétiques pour la comparaison ; elle ne constitue pas un parcours
de campagne ni une mesure de performances mobile.

![Drones, molosses et chaînes à la taille du jeu](hunt-support-v1-game-scale.png)

### Vérifications historiques de V1, reproductibles

Résultats du lot final V1 : **228/228 tests réussis** dans les 18 fichiers ci-dessous,
aucun échec ni test ignoré ; vérification TypeScript complète et ESLint sur les
34 fichiers JavaScript/TypeScript modifiés réussis. Après le dernier ajustement
de contraste, les 16 cas scout-view et field-gadget-bridge ont été rejoués avec
succès. Chromium valide les 19 fichiers PNG, leurs dimensions et leurs empreintes,
avec 30 corps et quatre chaînes de 24 maillons dans la scène de revue.

```sh
node --max-old-space-size=6144 node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types --test --test-concurrency=2 \
  tests/arsenal-system.test.mjs tests/field-gadgets-v1.test.mjs \
  tests/hunt-field-gadget-bridge-v1.test.mjs tests/hunt-field-gadgets-native-v1.test.mjs \
  tests/hunt-scout-v1.test.mjs tests/hunt-scout-view-v1.test.mjs \
  tests/hunt-hound-art-v1.test.mjs tests/hunting-hounds-v147.test.mjs \
  tests/hound-leash-v1.test.mjs tests/hunt-support-native-v1.test.mjs \
  tests/produced-arsenal.test.mjs tests/produced-arsenal-render.test.mjs \
  tests/produced-arsenal-save.test.mjs tests/produced-arsenal-hunt-runtime.test.mjs \
  tests/weapon-model-gameplay.test.mjs tests/weapon-model-checkpoint.test.mjs \
  tests/weapon-model-laser-mine.test.mjs tests/active-hunt-save.test.mjs
CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node scripts/qa-hunt-support-v1.mjs
```

Les mines laser Wolf restent volontairement à l’état préparé déjà présent dans
la branche : leur test vérifie toujours l’absence de déblocage et d’art substitué.
La présente livraison ne transforme pas cette mécanique en arme annoncée comme
disponible.

Le refus de génération de l’art de cette mine était antérieur à la reprise
V2/V3 ; cette reprise n’a pas relancé sa génération. Le verrou `PREPARED` et
l’absence de déblocage restent inchangés.
