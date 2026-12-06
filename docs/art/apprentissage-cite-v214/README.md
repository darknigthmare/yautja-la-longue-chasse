# Le corps de l’apprenti dans la cité

![Six silhouettes d’apprentissage face aux huit directions de la cité](huit-directions.png)

La planche montre, de haut en bas, Classique sec, Ancien athlétique, Feral athlétique, Chasseresse athlétique, Jeune sang sec et Super Predator colossal. Les huit colonnes suivent le nord, le nord-est, l’est, le sud-est, le sud, le sud-ouest, l’ouest et le nord-ouest. Les orientations proviennent chacune de leur vue de référence. Les images alternent l’arrêt et les quatre phases de marche.

## Sources de jeu

La bible fait passer le Youngling de la nurserie et de la cohorte à l’accueil Unblooded. R2-M014 se déroule au rang Unblooded, sous supervision du clan. Le vêtement utilisé en ville reprend la tenue V74 du projet. Les gabarits reprennent les six familles de la forge et ses dix-sept couples autorisés. Le choix porte sur l’apparence. Le récit détermine le rang. [Bible de campagne](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [Catalogue anatomique de la forge](../../../app/game/hunterCustomizationV180.ts)

Chaque direction utilise les dessins et les appuis du personnage V74. Les seize supports natifs couvrent quarante dessins. L’arrêt et quatre phases du pas sont réellement distincts dans chacune des huit orientations. Le classique athlétique conserve ces originaux. Les seize autres couples ont leur propre PNG transparent, composé de cinq colonnes et huit lignes. Le cadrage commun a un point d’appui au sol de (116, 222) dans une cellule de 232 × 236 pixels. [Sources, cadrages et empreintes SHA-256](../../../app/game/data/homeworldYouthMotionArtV74.json)

Pour les variantes, les largeurs du bassin, de la taille, du thorax, de la mandibule et de la couronne évoluent séparément. La projection de profil tient compte du côté observé. La couleur et la lumière de la peau exposée sont traitées séparément du tissu. Les proportions des apprentis Feral, Super, Ancien et Chasseresse et leurs pigments constituent une adaptation artistique du projet. Les œuvres de référence ne fournissent pas huit vues de chacun de ces apprentis dans ce vêtement. [Générateur reproductible](../../../scripts/build-training-city-v214.mjs)

## Parcours jouables

- **Campagne → Nouvelle partie** propose deux contrôles, Silhouette et Corpulence, avec un portrait de la tenue. Le couple sélectionné est inscrit au premier checkpoint. Le remplacement confirmé, la reprise d’une archive endommagée et la création d’un héritier utilisent le même choix.
- **Accueil Unblooded et établi du clan** montrent le portrait correspondant à l’apparence enregistrée.
- **Cité** utilise les huit orientations pour les dix-sept couples. La marche suit la distance réellement parcourue et conserve le cap à l’arrêt. Les régions V68 utilisent également l’atlas urbain des seize variantes. Pour le classique athlétique, ces régions conservent leur plaque régionale V47.
- **Atlas de la cité et circuit R2-M014** conservent le repère de position. L’atlas affiche le portrait actuel sur l’étage du joueur ; le circuit le place sur l’étape effectivement atteinte.

![Choix de tenue d’apprentissage sur un écran de 390 pixels](choix-390.png)

![Choix de tenue d’apprentissage sur un écran de 1 280 pixels](choix-1280.png)

Ces captures montrent le sélecteur de la partie et le portrait Super Predator · Colosse. Le menu a créé puis activé le checkpoint sur les deux largeurs dans Chromium 114. Le registre de campagne conserve `super` et `colossal`.

## Vérifications

Le générateur vérifie les seize SHA-256 de fichiers sources, les quarante SHA-256 de cadres natifs, la présence de transparence autour de chaque personnage et la lecture RGBA sans perte de chaque PNG. Les 640 cadres adaptés présentent 640 empreintes d’image distinctes. Les 680 combinaisons de couple, direction et phase et les dix-sept aperçus du sélecteur ont été rendus en HTML par le composant React. Les contrôles de sauvegarde couvrent les dix-sept créations et reprises de checkpoint, le choix inconnu, la création historique, le remplacement, la reprise de données endommagées et l’héritage avec le mode Hardcore. [Tests des sprites et des emplacements](../../../tests/training-city-creation-v214.test.mjs)
