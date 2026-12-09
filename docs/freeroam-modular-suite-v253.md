# V253 — corps cohérents, trois sièges supplémentaires et backpack Feral

Cette suite du 9 décembre 2026 part du commit V252 `a87c9d81f3b6db1194100e0f73f279c155086e2e`. Les changements concernent la continuité de l'apparence sauvegardée, trois compositions de transport et une source d'accessoire déjà présente. Ils prolongent les animations, le suivi autonome des compagnons et les trois corps issus des observations livrés dans V250–V252.

## Résultat dans le jeu

### Le changement de corps emploie la bonne identité

Choisir un corps modulaire retire maintenant les anciennes références morphologiques incompatibles. Le cas constaté était Assassin → Spiked Tail : la référence Assassin pouvait continuer à appliquer son facteur de stature alors que le corps modulaire était déjà visible. La sélection, le calcul du rendu et le chargement d'une ancienne sauvegarde sont corrigés. Une sélection PHG valide retire aussi le corps modulaire qui masquait auparavant le gabarit PHG choisi.

Les trois associations exactes Spiked Tail, Hornhead et Couronne osseuse restent conservées. Les greffes individuelles ne changent pas l'identité du corps. Le choix de l'apparence conserve les couleurs, l'inventaire et l'emport. Les ratios de monde sont des réglages de présentation ; ils ne constituent pas des tailles canoniques en mètres.

### Trois sièges sont mesurés sur leurs images existantes

| Transport | Raccord ajouté | Limite conservée |
| --- | --- | --- |
| Canopy Glider | Pilote sur l'assise en filet de la nacelle, avec les montants proches devant le corps. | Le dessin montre une assise ; le harnais suspendu décrit dans la bible reste à produire. |
| Escape Orb | Occupant sur le siège intérieur ; corps, équipement et mains limités à la bulle visible, puis reprises locales des reflets. | Composition de la source existante, sans reconstruction optique du vitrage ni nouvelle perspective. |
| Arbiter Command Chariot | Titulaire du trône, accoudoirs et partie avant du siège correctement ordonnés. | Ce raccord n'est pas un poste de pilote. Le Chariot reste non possédable et ses gardes ne sont pas ajoutés. |

Les images sources gardent leurs octets, dimensions et proportions. Les longueurs des membres ne sont pas étirées pour atteindre un contrôle. Les commandes et appuis adaptés restent distincts des points du dessin initial ; l'écart maximal des mains dans la matrice V253 est de 5,534 pixels à zoom 1. Il s'agit d'une limite mesurée, pas d'une adhérence parfaite certifiée.

Les 34 véhicules revus comptent désormais 19 profils mesurés plus le transport natif V246, soit 20 véhicules traités, sept cabines fermées sans pilote extérieur, un drone sans équipage, quatre postes non calibrés et deux sources exclues. Le profil de monture Ice Fang s'ajoute à ces véhicules. Les quatre postes encore indéterminés sont Hunt Deployment Skiff, Grand Trophy Hauler, Mobile Forge et Trophy Thief Sled.

### Le backpack Feral devient un choix porté

La référence Feral Camo Reveal possède désormais les commandes de port et de retrait dans le catalogue. Le choix appartient au brouillon de l'atelier : annulation, confirmation et sauvegarde suivent le parcours existant. Le calque suit le torse dans l'atelier, la chasse et le Homeworld, avec l'opacité de son propriétaire. Les rotations des bras ne déplacent pas son attache.

Sur un corps modulaire, Feral remplace visuellement l'ancien module `backpack`, sans effacer sa sélection. Le retrait le révèle à nouveau ; choisir explicitement un autre backpack modulaire reprend la priorité. L'ancien module masqué ne peut plus provoquer de fallback vers un corps natif si son image manque. Golden Angel et une arme active restent indépendants. Aucun objet d'inventaire, bonus ou pouvoir de camouflage n'est accordé.

Si l'image Feral est absente ou présente des dimensions incorrectes, elle n'est pas dessinée. Le corps et la sauvegarde restent conservés ; l'aperçu monté signale l'échec et propose son mécanisme de reprise existant. Hors aperçu monté, il n'y a pas de message spécifique au backpack absent. Le moteur ne lance pas de boucle de rechargement.

## Couverture et travail restant

Le registre de cette branche conserve 406 références : 72 modules natifs, six références modulaires raccordées, 44 références d'arsenal, un accessoire dorsal, 13 études de teinte et 15 études de matière. Parmi les 255 références encore sans raccord jouable, cinq disposent d'une étude fixe et 250 restent à illustrer ou à relier. Ce comptage ne prouve pas l'absence de leurs images dans d'autres productions.

La comparaison avec la consolidation PR291 retrouve les 49 corps de cette branche et 34 corps supplémentaires, mais aucun remplacement modulaire compatible explicitement identifié comme Assassin/Upgrade. Des film-plates et PNJ augmentés anciens existent ; ils ne fournissent pas directement les segments et articulations du personnage jouable. Assassin conserve donc son proxy déclaré. Cette suite empêche son profil de déformer les autres corps ; elle ne produit pas son anatomie dédiée.

Le PNG Feral conserve son statut `generated-unvalidated` et une seule vue arrière. Les prises, raccords cachés, nouvelles perspectives et contours entre membres exigent encore une revue artistique. Aucun de ces correctifs techniques n'accorde une validation 1:1.

## Vérification et provenance

Le registre [verification.json](../production/freeroam-continuation-v253/verification.json) réunit les résultats finaux, les commandes, les empreintes des sources et les rapports des recettes. Les rapports de tentatives intermédiaires sont conservés distinctement.

| Contrôle local | Résultat et portée |
| --- | --- |
| Régressions regroupées | 106 tests réussis dans 12 fichiers, aucun échec fonctionnel. Un ancien cas navigateur V251, non demandé dans cette passe Node, reste explicitement ignoré. |
| Raccords de transport | 1 206 nouvelles configurations sur 67 apparences ; 5 226 configurations V252 conservées. |
| Transport dans Chromium | 30 compositions, 14 comparaisons de pixels avec le renderer V252, deux contrôles de clip avec témoins sans clip et quatre gros plans ; zéro erreur JavaScript ou ressource manquante. |
| Feral | 1 400 configurations d'attache ; les 743 215 pixels source d'alpha au moins 128 sont conservés dans le détourage. |
| Atelier et rendu Feral dans Chromium | Six scénarios et 25 cas de pixels réussis, avec confirmation/rechargement des deux parcours d'identité ; zéro erreur JavaScript ou ressource manquante. Les 596 fichiers source suivis sont restés identiques. |
| TypeScript | 19 modules de production modifiés et leurs imports ; options du projet conservées. |
| ESLint de production | Aucune erreur ; trois avertissements `no-img-element` conservés pour les images de l'atelier. |
| Registre | CSV reproduit et vérifié par son générateur, sans reclassement artistique. |

Le diagnostic du cas de main le plus éloigné a été ajouté à un test pendant la passe regroupée, sans modifier ses assertions. Les octets antérieurs ont été reconstruits et vérifiés contre leur empreinte ; les quatre tests de ce fichier ont ensuite été exécutés sur sa version finale. Aucun code de production n'a changé pendant ces contrôles. La fixture navigateur distincte possède ses propres empreintes et son propre rapport.

Le contrôle TypeScript utilise [tsconfig.freeroam-v253.json](../tsconfig.freeroam-v253.json), qui hérite des options réelles du projet et couvre les 19 modules de production modifiés ainsi que leurs imports. Il ne remplace pas un build global Next. La première tentative ne trouvait pas un manifeste inchangé absent du checkout partiel ; ce fichier a été restauré octet pour octet depuis V252, puis le contrôle a réussi.

Les recettes de navigateur exécutent les composants et fonctions de rendu réels dans des scènes contrôlées. Elles ne constituent pas un parcours complet de campagne. Les preuves historiques V252 ne sont pas réattribuées à V253.

Sur les huit poses/orientations du Spiked Tail frontal, le contour fort du backpack est entièrement occulté par le corps. La recette vérifie sa silhouette isolée et son composite dorsal ; elle ne force pas un débordement artificiel pour le rendre visible. Les captures DOM/Canvas n'ont pas le même état de masque : la comparaison porte sur l'accessoire et ses transformations, pas sur une égalité de tous les pixels du personnage.

## Intégration avec les autres travaux

La PR291 observée à `b0c64bb598737da206af4458fe145f2de8c39362` contient déjà V252 dans son ascendance. Elle présente encore des contrôles en échec au moment de la reprise. V253 est donc produit depuis la tête V252 de la branche dédiée et doit être repris par la consolidation. La base actuelle de la PR292 est `main`, après retarget externe ; aucun changement de base, fusion ou déploiement n'est effectué par ce lot.

## Documents détaillés

- [Identité des corps et rapprochement des catalogues](hunter-body-identity-v253.md).
- [Sièges et compositions V253](freeroam-driver-stations-v253.md).
- [Backpack Feral, source et limites](feral-backpack-v253.md).
- [Registre des 406 références](customisation-yautja-v249-coverage.csv).
- [Bilan V252](freeroam-modular-suite-v252.md).
