# Équipages et base côtière — références du 6 décembre 2026, lot B

## Livraison

Ce lot contient **huit nouveaux PNG sélectionnés**, **trois études natives archivées** et **une génération d’arme bloquée**. Les onze sorties réussies du générateur sont conservées sans modification de pixels. Les fichiers actifs se trouvent dans `assets/`; les études dans `art-source/archived-studies/`. Chaque image possède sa provenance, son prompt exact, les empreintes des références, ses dimensions et ses limites artistiques.

Les images restent des **candidats guidés par les captures**. `humanValidated` et `canonical1to1Validated` restent **false**, y compris après la revue visuelle des agents. Cette livraison ne certifie pas une fidélité canonique 1:1 ni des cycles animés.

## Captures consultées

Les plans 006–017 et 038/039/056–060 ont été inspectés. Les sources directes des nouveaux sujets sont 007/009 pour le personnel au sol, 016 pour le décor côtier, 039 pour le cockpit et 059 pour le portrait de porte. Les autres captures servent de contexte de continuité. Les URL et SHA-256 des 19 images consultées figurent dans le JSON voisin.

La capture 039 montre le casque et les épaules du pilote de dos, un grand montant de pare-brise à gauche, une bande d’instruments très sombre et un autre hélicoptère devant. La capture 059 montre le casque du mitrailleur en avant-plan gauche, une partie de l’arme et son viseur circulaire, puis un second Huey à l’extérieur. Ces images n’établissent ni le visage des hommes ni leurs jambes.

Le plan 016 montre un feu bas à gauche sous le palapa, du bois coupé à proximité et une petite pile de blocs clairs derrière les civils à droite. Les plans 007/009 attestent des militaires autour de l’héliport, sans détail facial exploitable. Les captures 008/009 confirment aussi un voile pâle de rotor près du sol; cet effet est traité dans le lot séparé de VFX.

## Ressources et raccord prévu

| Ressource | Source | Dimensions natives | Usage prévu | Limites de référence |
|---|---|---:|---|---|
| `insertion-cockpit-background` |039|1672×941, RGB|H01, fond de cockpit et ouverture pour le Huey extérieur.|Siège et surfaces occultées reconstruits; instruments conservés sombres.|
| `insertion-pilot-back` |039|1407×1118, RGBA|H01, insert arrière de casque/épaules sur le siège droit.|Buste recadré au bas du plan; aucun corps entier ni visage établi.|
| `insertion-door-background` |059|1672×941, RGB|H01, fond pour le portrait de porte.|Encadrement reconstruit; petite lampe rouge de continuité cabine non attestée dans le crop059.|
| `insertion-door-gunner` |059|1536×1024, RGBA|H01, gros plan de dos `door-portrait`, devant le Huey extérieur à droite.|Tête et haut d’épaules seulement; aucune main, arme ou pose de prise invisible.|
| `military-ground-crew` |007,009|1024×1536, RGBA|A01, près du Huey et de l’héliport.|Personnage anonyme; visage et microdétails de tenue reconstruits; pose fixe.|
| `coastal-firewood` |016|2172×724, RGBA|A02, à côté du feu à gauche du palapa.|Nombre de rondins, grain et faces cachées interprétés.|
| `coastal-masonry-blocks` |016|1536×1024, RGBA|A02, derrière le groupe civil à droite du palapa.|Nombre de blocs, joints et arrangement exact non résolus.|
| `coastal-campfire` |016|1774×887, RGBA|A02, feu bas adjacent au bois, hors de la ligne d’eau.|Flammes fixes; braises et formes de bois adaptées au petit sujet sombre du film.|

Le pilote d’extraction existant n’a pas été dupliqué. Les deux nouveaux hommes de vol restent distincts par leur rôle, leur point de vue et leur cadrage. Le casque fait partie de chaque insert, sans accessoire isolé ajouté artificiellement.

Les deux fonds d’insertion sont dépourvus de personnages et de second hélicoptère intégrés aux pixels. Le runtime peut réutiliser `huey-bell212` dans les ouvertures, avec les polygones de découpe fournis dans les provenances. Le dernier plan est un **portrait partiel** du mitrailleur: la zone des mains et de l’arme reste hors composition. La demande d’arme montée reste ouverte.

## Ancres de composition

Les points ci-dessous sont des estimations visuelles dans les PNG natifs. Les valeurs normalisées se rapportent aux **bounds alpha>16**, conformément au builder existant; elles ne se rapportent pas au canevas complet. Les bounds non nuls sont conservés séparément pour distinguer les faibles franges alpha. Les coordonnées de siège, polygones d’ouverture et points secondaires figurent dans les JSON individuels.

| Sprite | Point | Coordonnées natives x,y | U,V dans les bounds alpha>16 |
|---|---|---:|---:|
| `insertion-pilot-back` |Centre casque|885,286|0.629630,0.247740|
| `insertion-pilot-back` |Contact dossier|867,725|0.616558,0.644665|
| `insertion-pilot-back` |Bas du buste|867,1117|0.616558,0.999096|
| `insertion-door-gunner` |Centre casque|510,337|0.419408,0.327789|
| `insertion-door-gunner` |Épaules|590,826|0.485197,0.806262|
| `insertion-door-gunner` |Bas du buste|593,1023|0.487664,0.999022|
| `military-ground-crew` |Botte avant au sol|389,1513|0.324653,0.997306|
| `coastal-firewood` |Contact sol|1058,595|0.484507,0.997543|
| `coastal-masonry-blocks` |Contact sol|750,835|0.488494,0.994536|
| `coastal-campfire` |Contact sol|858,814|0.482697,0.992647|

Le feu retenu possède une silhouette utile de 1676×408 px dans un canevas 1774×887 px: son échelle doit suivre les bounds, sans l’étirer sur tout le canevas. Les bords bas des deux portraits et le bord gauche du mitrailleur sont des coupures de gros plan à cacher par le cadrage.

## Arme de porte: besoin ouvert

La page [IMFDB consacrée au film](https://www.imfdb.org/wiki/Predator_%281987%29) identifie l’arme montée de l’hélicoptère comme une **GE M134**. La capture 059 reste la preuve visuelle utilisée pour la pose et la composition. Le [scénario ancien du 27 juillet 1985](https://www.avpgalaxy.net/files/scripts/predator-1985-07-27.pdf) emploie le nom M60; ce texte n’a pas été traité comme une preuve du matériel finalement filmé.

La demande `insertion-door-minigun` a été refusée une fois par le générateur, au stade de sortie, avec `moderation_blocked / illicit`, identifiant `e2794e20-ff15-49ff-8cad-b10d9388b418`. Aucun PNG n’a été reçu, aucun asset d’arme n’est livré et aucune relance reformulée ou arme de substitution n’a été générée. Le prompt exact, les références et le résultat sont conservés dans `generationBlocks[0]` du JSON voisin.

Le portrait humain est cadré avant les coudes et ne tient aucun objet invisible. Son intégration ne signifie donc pas que le mitrailleur complet ou le montage M134 soit terminé.

## Études conservées et vérification de transparence

Trois sorties non retenues sont archivées avec leur prompt et leur provenance:

- `military-ground-crew-alpha-study-20261206B`: variante plus lumineuse issue d’une tentative de suppression d’un halo apparent; version initiale plus sombre retenue.
- `coastal-masonry-blocks-alpha-study-20261206B`: même type d’étude, non utilisée dans le rendu.
- `coastal-campfire-smoke-study-20261206B`: première proposition avec flamme/fumée trop haute; la version active réduit ce gabarit pour se rapprocher du petit feu 016.

La mesure des pixels a établi que les halos colorés visibles dans certains aperçus RGB de personnel, blocs et portrait de porte étaient à **alpha 0** en dehors des silhouettes. Ils ne constituent pas un fond opaque dans les PNG. Les originaux sobres ont donc été conservés; aucune suppression par masque, recoloration ou réparation de canal alpha n’a été appliquée. Certains sujets ont un alpha maximal 254 plutôt que 255; cette propriété native reste documentée et inchangée.

Les contrôles de cette livraison portent sur les empreintes des sorties natives, les dimensions, le canal alpha, les bounds, la présence de provenance et la revue visuelle des références/PNG. Les vérifications runtime et navigateur appartiennent au rapport d’intégration.

## Sources et conservation

La [galerie de captures Blu-ray AvPGalaxy](https://www.avpgalaxy.net/predator-movies/predator/gallery/blu-ray-captures/) fournit les images de référence. Les URL exactes et empreintes de chaque capture sont dans [le rapport JSON voisin](VISUAL_REFERENCE_CREW_20261206B.json). Les captures brutes restent hors du dépôt. Les huit candidats et les trois études archivées sont les sorties natives du générateur, conservées pour la traçabilité du travail.
