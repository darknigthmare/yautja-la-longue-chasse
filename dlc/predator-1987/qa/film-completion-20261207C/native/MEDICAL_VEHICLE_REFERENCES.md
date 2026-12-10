# Références et livrable — médicomp, véhicule et perchoir

Date : 2026-12-07. Film : Predator (1987) uniquement. Cette note décrit la recherche et la génération du lot médicomp/véhicule ; aucune correction des pixels natifs n’a été appliquée.

Ce dossier natif n’atteste pas le parcours navigateur et ne décrit pas l’état courant de ce contrôle séparé. Les preuves de fonctionnement et de placement en scène relèvent du [rapport navigateur](../browser-final/film-completion-report.json).

## Livrable généré

Sprites : [assets du DLC](../../../v0.4.0/assets/). Provenances : [art-source du DLC](../../../v0.4.0/art-source/).
Chaque PNG est une copie byte-for-byte de la sortie native `image_gen.imagegen`. Sa fiche dans `art-source/<id>.json` conserve les prompts et références. Les mesures de ce relevé, SHA-256 et limites sont regroupés dans [native-asset-audit.json](native-asset-audit.json).

| Asset | Dimensions | Références film | Utilisation / limite |
| --- | --- | --- | --- |
| [medical-oval-instrument-large](../../../v0.4.0/assets/medical-oval-instrument-large.png) ([provenance](../../../v0.4.0/art-source/medical-oval-instrument-large.json)) | 724 × 2172 | 345 | Grand outil à tête ovale dans le couvercle, séparé du kit. Petit détail de la partie inférieure guidé aussi par l'asset existant. Fonction médicale précise non attribuée. |
| [medical-oval-instrument-small](../../../v0.4.0/assets/medical-oval-instrument-small.png) ([provenance](../../../v0.4.0/art-source/medical-oval-instrument-small.json)) | 1024 × 1536 | 345 | Petit disque ovale sur tige ; prolongement de la tige masquée par la pince reconstruit sobrement. Fonction non attribuée. |
| [medical-surgical-clamp](../../../v0.4.0/assets/medical-surgical-clamp.png) ([provenance](../../../v0.4.0/art-source/medical-surgical-clamp.json)) | 1024 × 1536 | 345 | Pince angulaire articulée à droite dans le couvercle. Matériaux cohérents avec la description d'un accessoire original de tournage. |
| [medical-veterinary-injector](../../../v0.4.0/assets/medical-veterinary-injector.png) ([provenance](../../../v0.4.0/art-source/medical-veterinary-injector.json)) | 1536 × 1024 | 345, 348 | Injecteur à levier métallique et barillet cylindrique encagé ; outil unique vu rangé et utilisé, sans main ni corps. Connexions partiellement masquées reconstruites. |
| [guerrilla-pickup-on-blocks](../../../v0.4.0/assets/guerrilla-pickup-on-blocks.png) ([provenance](../../../v0.4.0/art-source/guerrilla-pickup-on-blocks.json)) | 1774 × 887 | 132, 137 | Variante du véhicule existant, jantes arrière nues et supports sous essieu. Pompe, courroie et eau restent séparées. Avant hérité de l'asset existant ; dessous peu visible dans le film. |
| [medical-tree-perch](../../../v0.4.0/assets/medical-tree-perch.png) ([provenance](../../../v0.4.0/art-source/medical-tree-perch.json)) | 1536 × 1024 | 350 | Segment local de la fourche visible pendant le soin. Parties masquées, extrémités et texture détaillée reconstruites. Ce n'est pas une reproduction 1:1 de l'arbre entier. |

Toutes les sorties sont RGBA avec alpha minimum 0 ; les quatre coins sont transparents. Le maximum vaut 254 pour quatre sorties et 255 pour deux, sans fond opaque. Certains aperçus montrent du RGB de halo sous alpha=0 : les pixels de fond contrôlés sont bien transparents. Aucun détourage, changement de palette, redimensionnement ou montage après génération. Aucun drapeau de validation humaine n'est passé à true. La fidélité 1:1 n'est pas prouvée.

Le premier pickup généré mettait des cales sous les jantes, empêchant la rotation. Une édition ciblée par imagegen a déplacé les supports sous l'essieu. Sortie sélectionnée : `exec-a6b64c58-46f4-4724-906d-928c47f52399.png`. La première variante n’est pas le PNG sélectionné pour le DLC; son nom de sortie historique et le motif de correction sont enregistrés dans la fiche de provenance du pickup.

## Ce qui existait déjà

- [medical-kit-open.png](../../../v0.4.0/assets/medical-kit-open.png) : coffret ouvert, formes des instruments peintes à l'intérieur ; pas de PNG individuels.
- [hunter-healing-prep.png](../../../v0.4.0/assets/hunter-healing-prep.png) / [hunter-healing-apply.png](../../../v0.4.0/assets/hunter-healing-apply.png) : inserts de soin, avec prise d'outil partielle ; pas d'objets indépendants.
- [guerrilla-pickup.png](../../../v0.4.0/assets/guerrilla-pickup.png) : pickup complet turquoise et rouille, mais pneus ordinaires aux roues arrière.
- [camp-water-pump.png](../../../v0.4.0/assets/camp-water-pump.png) : machine sur châssis, issue du photogramme 133 ; ce PNG autonome ne contient pas l’écoulement. La courroie et [l’eau](../../../v0.4.0/assets/camp-pump-outflow.png) relèvent de couches distinctes d’intégration ; leur fonctionnement en scène est documenté par le contrôle navigateur séparé.
- [canvas-truck.png](../../../v0.4.0/assets/canvas-truck.png) : camion bâché de l'arrivée à l'héliport, distinct du pickup du camp.

## Observations précises dans les photogrammes

Le [registre des références médicales](medical-film-references.json) conserve les URLs des photogrammes consultés, leurs tailles et SHA-256. Les liens publics ci-dessous permettent de retrouver les images. Les numéros correspondent à la galerie Blu-ray AvPGalaxy.

- 131 : cabine turquoise et intérieur rouge, porte ouverte, camp de huttes et sentinelles ; le véhicule est très partiellement cadré.
- 132 : courroie large sur la roue arrière du pickup vers la machine ; roue et liaison sont visibles à gauche derrière Dutch.
- 133 : machine de pompage verte/grise, poulie multiple à gauche, eau sortant clairement du conduit avant droit, base métallique, rocher et litière végétale.
- 135 : Dutch pose la sacoche olive sur le bord arrière de la benne ; équipement déjà couvert par le sprite sacoche existant.
- 137 : panneaux de bois gris de la benne, ossature rouge oxydée, cabine et porte turquoise, jante arrière nue ; cadrage arrière latéral.
- 139 : roue arrière et dessous du véhicule pendant le déplacement ; supports peu lisibles dans les ombres.
- 141 : véhicule vu de face dans le fond de la palapa ; scène de tablée et poterie au premier plan.
- 343 : détail du membre et du gantelet ; n'apporte pas de nouvelle forme d'instrument entier.
- 344 : coffret encore fermé/partiellement manipulé.
- 345 : plan le plus exploitable du kit ouvert, injecteur à gauche et trois objets distincts dans le couvercle à droite.
- 346 : main serrant un accessoire, majeure partie cachée.
- 347 : injecteur partiellement visible au bord supérieur ; pas un cinquième outil confirmé.
- 348 : cylindre de l'injecteur, cage métallique et embout utilisés pendant le soin.
- 349 : pince/main masquant le détail de l'outil ; ne prouve pas une nouvelle famille d'accessoires.
- 350 : vue en contrejour de la fourche de l'arbre avec Yautja installé sur le grand membre oblique ; seules les masses visibles sont attestées.
- 351–352 : réactions humaines ; pas de nouvel outil.
- 353 : équipement radio et décor ailleurs dans la jungle, pas la fourche de soin.

Aucun flacon indépendant ni ensemble d'ampoules n'a été identifié dans ces plans de 1987. Les inventaires de fans mêlant du matériel de Predator 2 / AVPR / Wolf ne doivent pas servir à compléter ce lot. L'identification précise de modèle 'Roux Revolver 30 ml' n'est pas utilisée comme certitude : le dessin suit les images du film.

## Sources externes vérifiées

1. Photogrammes du film, hébergement AvPGalaxy : [galerie Blu-ray](https://www.avpgalaxy.net/predator-movies/predator/gallery/blu-ray-captures/), notamment [132](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-132.jpg), [133](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-133.jpg), [137](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-137.jpg), [345](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-345.jpg), [348](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-348.jpg), [350](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-350.jpg).
2. [Heritage Auctions, lot 955, accessoire original de pince médicale](https://entertainment.ha.com/itm/movie-tv-memorabilia/original-predator-surgical-tool-from-predator/a/997077-955.s) : catalogue d'un accessoire utilisé à l'écran, acier et laiton, mécanisme à ressort avec verrou denté, longueur 4¼ pouces, accompagné d'une lettre du concepteur mécanique crédité. La photo de l'objet n'a pas été récupérée : ne pas prétendre avoir effectué une comparaison photographique avec ce lot. Le texte permet d'étayer la catégorie de matériau, pas de garantir une identité visuelle parfaite.
3. [Commentaire de John McTiernan, transcription SecondTrack](https://secondtrack.org/commentary/predator-1987) : à 24:05–24:28, le réalisateur parle du camion utilisé comme générateur ; vers 53:34, il explique l'emploi de matériel vétérinaire pour le kit. Le mot générateur est attesté dans le commentaire ; à l'image, le photogramme 133 montre une pompe délivrant de l'eau. L'objet à reproduire est donc ce montage visible, et non un groupe électrogène moderne inventé.
4. [Shannon Shea, témoignage de production](https://monsterhistory101.blogspot.com/2013/12/part-47-will-you-ever-finish-with.html) : résultat de recherche consulté sur le compartiment mécanique et l'adaptation d'un outil en pince. Accès direct incomplet, donc non employé pour générer une forme absente du film.
5. [IMCDb — Willys Jeep Pickup](https://www.imcdb.org/vehicle_62601-Willys-Jeep-Pickup.html) : identification secondaire déjà citée dans la provenance du pickup existant ; elle n'établit pas à elle seule une année ou finition exacte.

## Conseils d'intégration

- Les instruments sont destinés à un gros plan séparé de la scène de soin ; ne pas doubler les mêmes outils par-dessus ceux déjà peints dans le coffret.
- Pickup : jante arrière proche centrée approximativement à `(0.83, 0.70)` dans le PNG natif. Rayon vertical visuel environ `0.12 × hauteur`. C'est le point utile pour rattacher la courroie. Les supports ont une base plus haute dans l'image que les pneus avant en raison de la perspective.
- Perchoir : assise approximative `(0.275, 0.525)` ; naissance de la branche basse `(0.14, 0.925)`. Utiliser la fourche comme décor local ou insert, pas comme preuve d'un arbre entier film-exact.
- Les repères sont visuels approximatifs, pas une mesure photogrammétrique. Ils sont normalisés sur le canevas PNG natif entier; tenir compte du recadrage alpha utilisé par le renderer. Dimensions et SHA sont dans [native-asset-audit.json](native-asset-audit.json).
- Les quatre assets historiquement bloqués (dutch-improvised-bow, hunter-biomask-detached, claymore-prop, insertion-door-minigun) n'ont pas été réessayés.

