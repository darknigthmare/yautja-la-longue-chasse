# Suite V270 — gestes, trophées et capture sonore

## Résultat

Ce complément prolonge la première livraison de la [PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290), publiée au commit `f48df1835a975ef3e56cf69f1f40afa3742d86f7`. Il corrige les écarts constatés dans les parcours réels et conserve les preuves initiales. Le code de la première livraison, ses deux sprites anatomiques et les améliorations du médicomp font toujours partie de la PR.

## Gestes adaptés au personnage chargé

Le solveur de terrain calculait auparavant les articulations avant d'appliquer les proportions personnalisées. La main pouvait alors s'éloigner du point de coupe et les pieds glisser. Le dépeçage et le prélèvement mesurent maintenant les segments du personnage chargé avant de résoudre le contact. Les pieds gardent leur position et leur orientation ; les membres gardent leur longueur. Une flexion supplémentaire limitée permet aux bras courts d'atteindre le point de travail.

Le contrôle de portée utilise exactement cette même anatomie. Deux cas discriminants vérifient que l'admission peut changer dans les deux sens par rapport au corps standard : une portée de 58 px est refusée pour le personnage au bouclier, tandis qu'une portée de 69 px est admise pour le personnage aux bras longs. L'apparence utilisée reste cosmétique : elle n'entre pas dans le checkpoint et une reprise utilise le personnage actuellement chargé.

Pendant les gestes, le bouclier et le trophée cosmétique sont rangés puis restaurés sans modifier leur sélection. Le scalpel s'efface avant la levée de la tête, entre 31 % et 44 % de progression. La nouvelle tête et ses huit segments de colonne suivent la prise réelle de la main.

La revue des captures a révélé une occultation au milieu du prélèvement : le crâne était dessiné avec le cadavre au sol, donc derrière le genou du chasseur. La prise levée possède désormais son calque dans le rendu du chasseur, après le corps et l'armure ; la main est redessinée au-dessus pour refermer la prise. Le crâne conserve la signature visuelle de la proie morte et les vertèbres encore dans le corps restent masquées par le sol.

## Catalogue et conservation

Le prélèvement humain est étendu de quatre à **34 identifiants de combattants connus**, issus des vagues historiques et des catalogues V7/V8. La dignité, la protection de la proie, l'appui, la portée, l'outil et la capacité du sac restent vérifiés. Les autres humanoïdes ne sont pas automatiquement transformés en prises humaines.

Le nouveau spécimen `skull` doit conserver son espèce connue, son nom, sa masse, son volume et son identité de prélèvement. Le dépôt exige le reçu correspondant. Le cycle testé traverse le retour, le nettoyage, le traitement, le séchage, le montage et la réserve, avec export/import après chaque geste. Un retour répété ne recrée pas une prise archivée. Le menu et l'atelier affichent quatre points d'usure pour l'outil renforcé, cinq pour l'outil standard.

Le [complément catalogue et conservation](human-skull-conservation-v270.md) donne les sources exactes, les exclusions et les contrôles de compatibilité. Les objets d'équipement V18 conservent leurs identités et leur parcours.

## Sang attaché aux événements et aux surfaces

La classification ne confond plus l'exobiologiste avec un Xénomorphe, ni le gardien mercenaire avec l'automate du sanctuaire. Les machines explicitement identifiées n'émettent pas de sang organique ; les synthétiques gardent leur fluide blanc. Le halo bioluminescent demeure réservé au sang Yautja.

Les projections du travail partent du véritable point de coupe. Après un reçu de prélèvement du crâne, les gouttes du corps suspendu partent du cou restant. Les gouttes rapides rencontrent une corniche au point où elles traversent sa hauteur, sans être téléportées sur une plateforme atteinte seulement en fin de pas.

Une tache conserve son décalage sur sa plateforme mobile. Si le support disparaît ou ne peut plus la porter, elle retombe depuis sa dernière position. Un nouvel impact ne renouvelle pas sa durée de vie. La pause, les budgets de 240 particules et 56 taches, et l'absence de particules dans la sauvegarde restent inchangés.

## Capture sonore continue et interrompable

La banque Congo conserve la capture liée aux vrais MP3 et à la progression confirmée par le jeu. La capture comme la relecture permettent une pause manuelle et une reprise au même instant. La trace et le chronomètre suivent également un changement de position pendant la pause.

En mouvements réduits, la capture ne révèle que les échantillons déjà atteints. Sur la fréquence B, la sélection et la transcription suivent le fichier réellement lu. Si le premier extrait manque, son nom est affiché et le second est tenté ; la mémoire confirmée reste disponible. Une lecture tardive ne redémarre pas un son pendant un blocage du jeu ou dans un onglet masqué.

## Vérification

Les preuves de cette suite sont dans [`production/hunt-feedback-v270/followthrough`](../production/hunt-feedback-v270/followthrough/). Elles sont distinctes des rapports initiaux, qui décrivent le premier commit publié.

- **230 tests Node réussis sur 17 fichiers**, sans échec, annulation ni test ignoré. Le lot inclut les 76 anatomies dans les deux orientations, les raccords du runtime, l'ordre des calques de l'extraction, le cycle de conservation, les reçus, les récompenses coopératives, la reprise, les fluides et la capture vocale.
- **TypeScript strict ciblé : 19 fichiers, 927 fichiers de dépendances résolus, aucun diagnostic.** Les empreintes vérifient que les sources n'ont pas changé pendant le contrôle. Ce résultat ne constitue pas un build de production ni un contrôle TypeScript complet du dépôt.
- **ESLint : aucune erreur sur les 32 fichiers du lot.** L'avertissement historique `next/no-img-element` demeure sur les vignettes vocales.
- **Chasse dans Chromium : 12 contrôles réussis, 114 textures chargées, aucun fichier manquant ni erreur JavaScript.** Les planches utilisent les deux variantes personnalisées et le personnage natif, avec une inspection du détachement à 62 %, du médicomp, du corps suspendu et des fluides. Les 616 sources de la fixture sont identifiées par leur empreinte.
- **Biomasque dans Chromium : 9 contrôles réussis**, sans erreur JavaScript ni média requis manquant, hors pannes volontairement injectées. Les vrais MP3, le réducteur de terrain, les pauses, les deux extraits B et la vue de 390 px sont exercés.

Le [rapport consolidé](../production/hunt-feedback-v270/followthrough/verification.json) relie les commandes, les contrôles et les empreintes des fichiers. Les [planches de chasse](../production/hunt-feedback-v270/followthrough/qa/README.md) et le [rapport biomasque](../production/hunt-feedback-v270/followthrough/biomask/report.json) permettent la revue visuelle. Un lancement concurrent du contrôle strict a été interrompu avec le code 137 ; sa relance isolée a réussi. Les premiers lancements navigateur avaient rencontré des textures absentes du chargement partiel et un rendu automatique redondant de la fixture ; les captures finales ont été produites après remise en place des ressources et déclenchement explicite des planches.

Les références Movie Screencaps fournies n'ont pas pu être récupérées. Cette suite améliore l'adaptation jouable ; elle ne certifie pas une reproduction temporelle ou anatomique plan par plan du film. Les scènes navigateur contrôlées emploient le code de production et ses ressources, mais ne remplacent pas une partie complète de campagne.
