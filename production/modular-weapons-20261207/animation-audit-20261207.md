# Audit des mouvements natifs et raccord des canons

État contrôlé le 7 décembre 2026 : **53 kits et 196 pièces**. L’inventaire par modèle, lié au SHA-256 exact de `spec.json`, se trouve dans `qa/animation-20261207/capabilities.json`.

## Capacité réelle

| Capacité déclarée | Nombre de pièces | Portée |
| --- | ---: | --- |
| Fixe | 112 | Séparation native et assemblage ; pas de mécanisme interne annoncé |
| Charnière | 41 | Rotation rigide autour du pivot et dans les bornes écrites dans la spec |
| Glissière | 32 | Translation rigide suivant un axe, avec héritage des parents |
| Chaîne | 11 | Segments du fouet Wolf et du tentacule Clan Leader ; oscillation pilotée par la phase d’attaque |
| Recul interne | 0 | Le recul du porteur est distinct des joints internes du kit |

**33 kits** possèdent au moins un mouvement écrit dans la spec ; **20 kits** sont entièrement fixes. Ce comptage ne certifie ni un repli complet, ni le mécanisme de l’accessoire d’origine. Le solveur conserve l’unité du pixel source et compose les transformations des parents ; il ne crée ni face cachée, ni épaisseur, ni articulation intermédiaire.

Deux vues alternatives sont des images complètes distinctes : le gantelet Jungle ouvert et le bouclier Feral replié. Elles ne constituent pas à elles seules une transition articulée entre leurs états. L’inspecteur peut montrer l’assemblage, l’écartement des pièces et les pivots ; son déploiement agit sur les glissières et charnières déclarées. Une arme fixe ne gagne pas un mécanisme parce que ses composants sont exportés séparément.

## Wolf : limites conservées

Le [combistick](specs/wolf-combistick-avpr.json) possède neuf pièces. Les quatre glissières appliquent 130 puis 140 pixels source à chaque côté, soit 270 pixels cumulés pour chaque pointe avec l’héritage des parents. C’est une démonstration de rétraction partielle. Le master ne contient pas les sections cachées nécessaires pour revendiquer un état entièrement compact exact.

Le [shuriken V2](specs/wolf-shuriken-avpr.json) possède treize pièces : moyeu, six supports fixes et six lames. Chaque lame tourne de −12° à 0° autour de son propre rivet visible. Les ajours des supports sont transparents. Ce mouvement borné ne doit pas être présenté comme la fermeture complète du prop. Les références et les réserves sont conservées dans `continuation-wolf.md` et la revue artistique associée.

Les six nouveaux kits NECA restent fixes, conformément aux preuves disponibles. En particulier, les accessoires ouvert et fermé du disque Golden Angel ne démontrent pas un mécanisme continu entre les deux états. Le rapport `next-wave-second.md` détaille ce choix.

## Défaut de rendu corrigé

L’aperçu repliait les charnières des canons complets Wolf, Scar, Celtic et Chopper dans les poses `climb` et `extract`. Les trois chemins de dessin Canvas passaient auparavant une pose modulaire vide et conservaient donc l’état déployé. Leur point de départ de tir restait aussi celui du master au repos.

Le rendu partagé utilise maintenant la pose réelle du rig pour calculer le déploiement, dans l’aperçu comme dans les deux peintres de chasse. Le point `muzzle` existant subit la matrice de la pièce `barrel`, y compris les charnières de ses supports parents, avant le placement natif et la transformation du corps. Le calcul de visée utilise ce même point déplacé. Aucun pivot, angle, course ou dessin du kit n’a été modifié.

L’ajout du long fusil Scout a aussi exposé une convergence insuffisante de la visée sur une cible proche après retournement. La limite du solveur est passée de 24 à 128 itérations avec la même sortie anticipée. Sur 272 trajectoires finales vérifiées, l’écart maximal au rayon de cible est passé de 1,665 pixel dans le cas reproduit à **0,000228 pixel** après correction. Ce résultat est une mesure des scénarios de test, pas une mesure de performance ou de fidélité artistique.

## Preuves

- `render-tests.log` : 5 tests réussis, dont **128 cas de canons / 384 matrices de pièces** comparant le DOM réel et les deux peintres Canvas. Quatre poses, deux corps, deux orientations et deux angles ; maintien des 64 cas de poignets Viper.
- `aim-tests.log` : 21 tests réussis, dont **64 cas de visée compacte** sur les quatre canons. Les tirs réels en grimpe partent de la bouche de la pièce effectivement dessinée et atteignent le pointeur. L’extraction est contrôlée comme pose de rendu et de visée, sans modifier son autorisation de tir.
- Les tests existants d’origine, de chargement des pièces, de rendu en chasse et de corps personnalisés sont consignés séparément dans `runtime-tests.log`.

La revue des 53 fiches décrit leurs capacités écrites. Elle ne constitue pas un contrôle exhaustif de toutes les séquences d’attaque, de rangement ou d’occultation pour les 53 armes. Les bras articulés autonomes gardent leur contrôleur `weaponMechanics` ; les transitions complètes de rangement et les états cachés restent à documenter avec des références spécifiques. Les statuts artistiques demeurent `generated-unvalidated` et `not-certified-1-to-1`.
