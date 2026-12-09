# Série Amengi — 20 personnages individuels

## Livraison du 9 décembre 2026, révision 3

Vingt PNG distincts et vingt prompts réellement exécutés sont livrés avec leur provenance. Chaque PNG représente un personnage entier dans une pose fixe, sur fond transparent. Huit silhouettes ont été révisées pour rendre explicites les trois ensembles de références demandés : **12 statues de Badlands, 4 costume originel Boss Films, 4 restes Amengi portés par Alpha NECA**. Chaque époque contient six, deux et deux personnages de ces familles.

Les huit révisions morphologiques du lot précédent ont remplacé P03, P05, P08, P10, I02, I03, I07 et I08 dans le catalogue et la galerie. Les douze autres PNG sont inchangés. Les huit premiers PNG remplacés restent archivés dans `art-source/amengi/20261209/statue-first-pass/`. **Les vingt maîtres actuels sont conservés octet pour octet pendant l'intégration native V2.** Le manifeste associe chaque version à son prompt, sa référence et son empreinte. Les PNG générés n’ont subi aucune retouche, découpe ou recoloration par code ; les exports WebP sont produits séparément.

## Complément graphique V2

Onze nouveaux PNG distincts ont été générés et inspectés : **huit poses clés** pour P01, P03, P05 et I02, chacune en préparation d'attaque et en impact ; **trois objets** représentant un relais d'entrave, un reliquaire ancestral fermé et une citerne paria. Ils totalisent 25 035 894 octets. Les poses complètent les silhouettes maîtres et ne les remplacent pas. Les premières tentatives écartées restent séparées des finals dans la provenance.

Le [manifeste du complément](../../../art-source/amengi/20261209/production-v2/manifest.json) et sa [galerie autonome](../../../public/game/amengi-v1/production-v2/index.html) donnent les empreintes, prompts, dimensions et contrôles. Les deux poses par rôle permettent une lecture de la préparation et de l'impact ; elles ne constituent pas une bibliothèque complète de locomotion, récupération, dégâts, mort ou métiers. La validation artistique finale humaine et une certification 1:1 restent en attente.

## Références de l’apparence

- **Statues de Badlands** : les deux statues déjà créées pour le projet restent les références internes des douze silhouettes conservées. Les concepts de The Yard et les propos de Dan Trachtenberg servent au rapprochement documentaire. Les détails fins ajoutés aux statues internes ne sont pas assimilés à une photographie résolue du film.
- **Boss Films, 1987** : les quatre révisions utilisent la maquette et une photographie de la tête du costume abandonné publiées avec l’entretien de Steve Johnson par Stan Winston School. Tête avancée, grands yeux latéraux, cou développé et thorax étroit deviennent lisibles. Ce dessin de fabrication n’est pas le Predator final du film de 1987.
- **Restes portés par Alpha NECA** : les quatre révisions utilisent la photographie du masque isolé et celle de la figurine masquée. Les yeux en amande, les nervures et les arches de carapace guident la reconstruction vivante. La peau blanche et les dreadlocks d’Alpha appartiennent au porteur Yautja ; elles ne sont pas attribuées à l’Amengi. Les plaques pâles fabriquées de l’équipement impérial restent séparées de la chair sombre visible.

Les images effectivement passées à la génération figurent dans `generationReferenceProvenance`. D’autres vues et le concept attribué à David Silva ont servi à l’audit ; ils ne sont pas déclarés comme entrées imagegen. Les photographies tierces ne sont pas redistribuées : leur URL, leur rôle et leur empreinte sont documentés dans `appearance-references.json` et dans la revue des apparences.

Ces familles décrivent des choix artistiques du projet. Elles ne constituent pas trois castes ni trois sous-espèces officielles. Les corps vivants, tissus non montrés, équipements, noms et rôles sont des reconstructions originales. La ressemblance aux éléments visibles a été examinée par les agents ; la validation artistique finale humaine et une certification 1:1 ne sont pas acquises.

## Contrôle technique des vingt maîtres

- 20/20 PNG RGBA de 1024 × 1536 avec vrai alpha et silhouette visible.
- 20 empreintes SHA-256 distinctes ; 46,288,193 octets au total.
- Aucun pixel de bord à alpha ≥ 16. Les silhouettes significatives et équipements restent dans le cadre.
- Marges inférieures à 24 pixels pour : AME-P02, AME-P03, AME-P06, AME-P09, AME-P10, AME-I02, AME-I10. La marge de 6–8 % demandée au générateur n’est pas uniformément respectée ; I02 dispose notamment de 8 pixels du côté de sa hampe.
- Les valeurs RGB invisibles sous alpha zéro peuvent contenir une couleur de fond ; le contrôle porte sur l’image composée avec son alpha.

## Utilisation et portée

La galerie filtre les personnages par époque et par référence visuelle. Les huit fiches révisées proposent une comparaison avec la première version. Les vingt fiches distinguent l’équipement représenté des accessoires de mission à produire, et donnent accès à leur PNG individuel.

Le pack contient les vingt PNG actuels, leurs prompts exécutés, les manifestes, la revue, la bible PDF et Markdown, les données des vingt missions et la galerie autonome. Il inclut aussi le document d'intégration native et une copie autonome de la galerie V2 avec ses onze exports WebP et son manifeste. Les onze PNG sources supplémentaires sont livrés dans l'archive complémentaire distincte ; leurs empreintes restent consultables dans la galerie allégée. Après extraction complète, ouvrir `GALERIE_AMENGI.html` ; les liens des PNG et documents utilisent les chemins du pack. Les vues antérieures de comparaison sont incorporées dans la galerie. Les anciens PNG pleine définition restent dans le dépôt, à côté de la provenance. L'archive complémentaire autonome n'est pas imbriquée dans l'archive principale.

**Les vingt adaptations natives sont implémentées dans HuntCanvas**, avec 128 objectifs requis, sorties comprises, progression présente et mémoire, reprise au début de l'insertion et kit ancien isolé. Le [document d'intégration native](INTEGRATION_NATIVE_V2.md) distingue ce raccord de la mise en scène intégrale prévue dans la bible. Sept cas navigateur réussissent sur le candidat `e571faef19b5c16f725c1b0cf82558fcad90b9ac` : les cinq contrôles du [rapport smoke](../../qa/amengi-native-20261209/final-smoke/report.json), le [parcours P01](../../qa/amengi-native-20261209/final-p01/report.json) et le [parcours A01](../../qa/amengi-native-20261209/final-a01/report.json), avec objectifs, sortie et rapport durable. La portée est de **deux parcours complets sur vingt** dans une fixture réduite ; les dix-huit autres ne sont pas déclarés intégralement pilotés. Ces résultats fonctionnels ne constituent pas une approbation artistique ni une qualification de cycles d'animation complets.

Les cycles complets de marche/course, récupération, dégâts, mort, métiers, rigs et pièces modulaires restent à produire. Les huit poses clés disponibles ne changent pas ce statut. Le raccord Badlands au jeu de base reste décrit séparément dans `docs/BADLANDS_BASE_INTEGRATION_20261209.md`.

## Inventaire actuel

| ID | Personnage | Époque | Référence de l’apparence |
| --- | --- | --- | --- |
| AME-P01 | Éclaireur des cendres | Paria du présent | Statues Badlands |
| AME-P02 | Sentinelle des failles | Paria du présent | Statues Badlands |
| AME-P03 | Récupérateur de reliques | Paria du présent | Boss Films 1987 |
| AME-P04 | Sapeur des citernes | Paria du présent | Statues Badlands |
| AME-P05 | Porte-carapace | Paria du présent | Restes Alpha NECA |
| AME-P06 | Guetteur voilé | Paria du présent | Statues Badlands |
| AME-P07 | Soigne-mue | Paria du présent | Statues Badlands |
| AME-P08 | Maître des tunnels | Paria du présent | Boss Films 1987 |
| AME-P09 | Archiviste dissident | Paria du présent | Statues Badlands |
| AME-P10 | Prétendant de cendre | Paria du présent | Restes Alpha NECA |
| AME-I01 | Garde de procession | Règne ancien | Statues Badlands |
| AME-I02 | Lancier des fosses | Règne ancien | Boss Films 1987 |
| AME-I03 | Vigile à faisceau | Règne ancien | Boss Films 1987 |
| AME-I04 | Rabatteur d'arène | Règne ancien | Statues Badlands |
| AME-I05 | Maître des entraves | Règne ancien | Statues Badlands |
| AME-I06 | Technicien des forges | Règne ancien | Statues Badlands |
| AME-I07 | Assaillant de carapace | Règne ancien | Restes Alpha NECA |
| AME-I08 | Champion de la cour | Règne ancien | Restes Alpha NECA |
| AME-I09 | Prélat des registres | Règne ancien | Statues Badlands |
| AME-I10 | Régent de la fosse | Règne ancien | Statues Badlands |
