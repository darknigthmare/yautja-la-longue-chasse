# Rites, trophées et sang — V270

## Raccords produits

- `huntBloodV270.ts` rassemble les émissions transitoires de sang. Humain rouge, Yautja vert fluorescent, Xénomorphe acide jaune-vert, synthétique blanc, flore et faune suivent des profils distincts. La lumière verte ne crée aucune chaleur ni signature technologique ; `fluid` et l'âge de simulation sont exposés à l'enveloppe de vision de la scène.
- Les gouttes suivent la gravité et les surfaces réelles de la carte. Leur impact forme une petite tache brève sur la plateforme touchée. Les budgets sont de 240 particules et de 56 taches au maximum ; les effets expirent et ne sont pas sauvegardés.
- `huntRitualPresentationV270.ts` donne un ancrage commun au câble et à la carcasse. Le treuillage rejoint exactement l'état suspendu, puis un balancement amorti dépend de l'horloge de simulation. Le mode mouvements réduits garde la position sans balancement.
- Le sprite humain généré `public/game/rituals/v270/flayed-human.png` est réservé aux humains dépecés lorsque les effets graphiques complets sont activés. Le câble rejoint son œillet métallique mesuré à `(510,30)` dans la toile de 1024 × 1536 pixels ; sa silhouette garde son ratio. Il n'est pas appliqué aux Yautja, synthétiques ou animaux par simple ressemblance.
- Les anciennes pièces indépendantes `trophy-skull.webp` et `trophy-spine.webp` représentent une créature à cornes. Elles sont reliées au point de portage avec huit tronçons de colonne dont les longueurs et les jointures restent fixes ; elles ne représentent pas un humain. Le masque et l'insigne ne reçoivent pas de colonne.
- Le catalogue V18 contient des objets d'équipement historiquement étiquetés `skull` (notamment la Plaque d’affectation du patrouilleur colonial). Cette étiquette ne permet pas de leur ajouter une colonne. Le paramètre de rendu `skullSource` reste disponible pour un véritable crâne inspecté ; aucun crâne humain n'est déduit des métadonnées V18.
- Le véritable visuel `trophy-cryostalker.webp`, inspecté dans cette passe, possède sa propre tête et huit sections articulées conservant sa texture. Le sprite Hydre montre trois crânes réunis et celui du Léviathan une pièce osseuse en éventail : leur étiquette de catalogue « skull-and-spine » ne justifie pas de leur inventer une colonne humaine. Ces deux identités conservent leur visuel dédié.

## Nouveau prélèvement humain explicite

L'action anatomique `harvest-skull` donne le spécimen **Crâne et colonne** (`partId: skull`). La première passe couvrait quatre combattants ; le complément V270 étend la liste explicite à **34 combattants attestés dans les données du jeu** : trois ennemis historiques, cinq humains V7 et vingt-six combattants V8. Le [relevé d'admission et de conservation](human-skull-conservation-v270.md) détaille les sources et les exclusions. Elle exige en plus un acteur humain digne et non protégé. Les synthétiques, inconnus, autres espèces et humains hors liste n'obtiennent aucune table anatomique universelle. Le mode Isles conserve son propre catalogue de faune et n'expose pas ce geste sans une entrée admissible.

Le travail dure 4,2 secondes avant ralentissement par l'usure de l'outil ; la prise occupe 2,4 kg et 3 volumes. La fragilité .55 reprend le calcul de qualité des pièces osseuses. L'analyse préalable améliore la qualité, le Flaying Tool est requis, et les contraintes de proximité, appui, obstacle, mains libres et capacité du sac restent celles du système de prélèvement. Une interruption, un changement d'éligibilité ou un sac rempli avant la fin laisse la partie sur le corps sans reçu d'usure. La fin réussie inscrit un seul événement `harvest-skull:<corpseId>` et un seul spécimen `<runId>:<corpseId>:skull`.

Cette nouvelle prise utilise le dépôt, la conservation et le règlement de fin de rencontre existants. Un seul usage d'outil est payé à la fin réussie (usure standard 5, renforcée 4), et un même retour de rencontre ne peut payer l'honneur ou consommer l'outil une seconde fois. Le dépôt exige le reçu exact `harvest-skull` de la proie ; l'import du spécimen et de sa réserve exige une espèce admissible et son identité anatomique. L'objet d'équipement V18 conserve son identité et sa procédure historique. Aucune entrée d'inventaire existante n'est renommée.

Le nouveau visuel humain `public/game/rituals/v270/human-skull.png` est raccordé au point de main `handGrip` du rig du joueur pendant la levée de `harvest-skull`. Ses bornes source `(250,96,746,1060)` et son point cervical `(642,1114)` attachent la tête dédiée aux huit tronçons de la colonne séparée. Le corps dépecé garde ses bras ; une découpe locale retire sa tête visuelle après le reçu réussi de prélèvement, au sol comme en suspension. Une fois rangée, la prise ne reste pas flottante au-dessus du cadavre. Le mode effets graphiques réduits conserve un retour visuel sobre.

## État et compatibilité

Le seul nouveau champ persistant est `RiteCorpseV77.suspendedAtV270`, horodatage facultatif inscrit lors de la réussite réelle de `hang`. Le nouveau spécimen humain utilise le format de registre déjà existant, sans migration ni remplacement des prises antérieures. Les anciennes sauvegardes sans horodatage restent acceptées ; un horodatage négatif, non fini ou ultérieur à l'état sauvegardé est rejeté. Une prise humaine falsifiée (source, espèce, protection, qualité ou événement incohérent) est refusée par la restauration. Les règles du rite, de portage, d'honneur, de capacité du support, de récolte finie et d'interruption restent propriétaires du résultat. Le rendu ne termine aucune opération et n'attribue aucune prise.

La portée de cette adaptation est la chasse Canvas. Les modules ne prouvent pas à eux seuls leur présence dans chaque autre mode du projet ; les raccords exécutés et les contrôles de navigateur sont consignés par la livraison d'intégration.

## Références et limites artistiques

La demande utilisateur rattache la présentation à *Predator* (1987), notamment aux références fournies :

- https://movie-screencaps.com/predator-1987/page/35
- https://movie-screencaps.com/predator-1987/page/36

Les durées, courbes de balancement, niveaux de fluorescence et budgets de particules sont des choix de gameplay. Les images du jeu restent celles du projet et le nouveau corps est une création générée ; aucune reproduction filmique 1:1 ni validation artistique humaine n'est revendiquée par ces contrôles techniques.

## Vérification ciblée

Commande exécutée :

```sh
node --experimental-strip-types --test tests/hunt-ritual-blood-v270.test.mjs tests/hunt-rites-v77.test.mjs tests/carcass-anatomy-v112.test.mjs
```

Les tests exercent les fonctions de production et enregistrent les appels Canvas, sans prétendre remplacer une revue visuelle en jeu. Les scénarios dédiés à l'anatomie humaine couvrent la liste explicite, les preuves réelles, les protections, le sac qui se remplit en cours de travail, la qualité, le stock fini et les sauvegardes altérées. `tests/hunt-rituals-runtime-v270.test.mjs` ajoute huit scénarios sur le véritable runtime Canvas, avec notamment pause, dégâts, retrait du support, reprise, QTE et règlement idempotent du nouveau spécimen.
