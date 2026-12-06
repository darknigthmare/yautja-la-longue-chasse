# V213 · Le biomask et la meute

![Tracker, Unblooded avant et après la reprise, et quatorze biomasks équipés](planche.webp)

| Où jouer | Ce qui change |
| --- | --- |
| Chasse de campagne, biomask porté | L’indicateur montre la coque équipée. Les quatorze coques de référence utilisent des vignettes de 80 × 80 issues de leurs propres sprites V62. Les masques de clan et les concepts utilisent la miniature de leur inventaire. Retirer le masque rétablit le signe de vision directe. [Catalogue des modèles](../../../app/game/biomaskCatalogueV62.ts) · [Vignettes](../../../public/game/interface/v213/biomasks) |
| Mausolée → Galerie interdite → Predators → Tracker | Au rang Elite, approcher le piédestal, examiner le dossier, sélectionner Tracker et revêtir sa reproduction d’étude. La pièce reste un objet du mausolée. [Capture mobile](tracker-390.webp) · [Capture ordinateur](tracker-1280.webp) |
| Terre → Sorties du pack, T-CT-P1 à P6 | Les jeunes prennent le pas ou se ramassent à couvert. Leurs deux orientations accompagnent le meneur et les flancs. Sélectionner une recrue affiche sa silhouette agrandie, sa position, sa discipline et son trophée. [Capture mobile](pack-390.webp) · [Capture ordinateur](pack-1280.webp) |
| Naraka-Delta → Fosse aux trois remous | L’Hydre adulte possède neuf mouvements de combat et de prélèvement. Le projectile part de la lèvre de Bile et chaque tête neutralisée disparaît séparément. [Neuf mouvements rendus en jeu](../hydre-adulte-v213/README.md) |
| Terre → Registre des Anciens | Consulter les vingt sites, rapporter les dix-huit marques historiques et poser la première à Alang. La fiche de Norilsk indique que le site est nouveau. [Collecte, sauvegarde et deux captures](../terre-archives-v211/README.md#collection-des-dix-neuf-marques) |
| Terre → Norilsk → Don au guerrier | Cinq objets peuvent être acquis, extraits puis consultés dans la salle. Mira peut recevoir un seul objet provenant d’une époque antérieure à la sienne. Le don crédite 40 points d’honneur une fois. [Provenance et choix des cinq gages](../terre-gages-v213/README.md) |

## Références et décisions de dessin

**Tracker**. La pièce du mausolée suit le masque de tournage photographié dans le lot 302. La forme du dôme, les entailles asymétriques, les évents de joue et les deux défenses ligaturées sont visibles sur les vues de face et de trois quarts. L’illustration reprend le masque porté avec les défenses dressées. L’éclairage, le cadrage et la patine ont été interprétés pour le jeu. [Accessoire de tournage chez Propstore](https://propstore.com/product/predators/lot-302-trackers-carey-jones-predator-costume-with-light-up-photo-matched-bio-mask/) · [Maître détouré](../../../art-source/v213/mausolee/tracker.png)

**Unblooded**. Le modèle V212 laissait la mâchoire presque droite, avec deux éléments minces sous le visage. La reprise fait apparaître les mandibules charnues, les crocs, les reliefs du front et la bouche centrale dans les vues de trois quarts. La figurine sous licence du Jungle Hunter fournit la référence anatomique adulte. La recrue, la tunique brune et la ceinture rouge appartiennent au jeu. Les quatre poses tiennent sur un même maître et gardent une échelle commune dans le HUD, y compris à couvert. [Référence anatomique NECA](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure) · [Maître des quatre poses](../../../art-source/v213/pack/unblooded.png)

**Hydre**. Le détourage conserve les pixels des trois cous du maître V212. Les pattes, le dessous du corps et la queue étaient immergés dans cette peinture. Leur dessin a été complété pour la nage, le balayage et le prélèvement. Le jeu anime les pièces indépendamment. [Maître et méthode de découpe](../hydre-adulte-v213/README.md)

**Récompense des Anciens**. T-AN-30 demande vingt marques. Le tableau des sites permet d’en obtenir dix-neuf. Norilsk reste consultable et le compteur affiche le nombre de marques réellement obtenues. Le seuil de l’arme ancienne reste celui de la bible. [Table des sites](../../../app/game/earthArchiveSitesV211.json) · [Fiche de production](../../campagne/TERRE_PRODUCTION_COMPLETE_20261121.md)

## Vérifications

Chromium a exercé les composants du jeu à 390 et 1 280 pixels. Les quatorze vignettes se décodent sur le HUD actif et le signe de vision directe revient au retrait. Les contrôles du pack font passer les recrues en couverture et ouvrent la fiche individuelle. Dans le mausolée, une sauvegarde de test au rang Elite permet d’approcher le piédestal, de sélectionner Tracker puis de déclencher le rituel. Les fiches du registre, des gages et de l’Hydre précisent leurs parcours. [Tests HUD](../../../tests/hunt-field-hud.test.mjs) · [Tests du mausolée](../../../tests/mausoleum.test.mjs) · [Tests de l’Hydre](../../../tests/hydra-heads-v211.test.mjs)

Les 200 tests du périmètre passent, répartis dans 34 fichiers. TypeScript 5.9.3 a contrôlé les 20 fichiers TypeScript modifiés et n’y a relevé aucun diagnostic. Le contrôle global du compilateur sur toutes les dépendances a atteint la limite mémoire. [Décompte par fichier et périmètre](verification.json)
