# Réserve V6 — chasseur de campagne, captifs lisibles et faunes originales

## Résultat et périmètre

Cette continuation part du lot V5 publié dans la PR #314, commit `08ac600fe0c50058381ec134e019a19f912e2fc9`. Elle traite trois manques visibles : le chasseur schématique des affrontements Endgame, les captifs peu lisibles sur la végétation sombre et l’absence de marche/contention/stase propre aux six faunes originales introduites en V5.

Les nouveaux dessins sont des **adaptations des espèces originales du projet**, générées à partir de leurs références V5. Leur statut reste **human-review-pending**. Le raccord technique et les recettes navigateur ne constituent pas une certification de fidélité canonique 1:1, une validation humaine de l’anatomie ou un cycle d’animation complet.

## Chasseur modulaire dans Endgame

Le parcours `GameClient → EndgamePanelV213 → EarthDuelSceneV208 → EarthDuelHunterV6` transmet maintenant l’apparence de campagne, le nom, l’armure, les armes, les équipements utilitaires, le gantelet sélectionné et l’usure des pièces au véritable `HunterRigPreview`. Les quatre types d’affrontement Endgame utilisent la même présentation : capture, défense, arène et fronts de la Reine Mère.

Le port du masque reste décidé par le contexte existant et la présence réelle d’un masque dans la tenue. Retirer un masque classique ou modulaire révèle le visage déjà défini pour le personnage. Le système ne réintroduit pas un masque absent sous prétexte qu’un ancien identifiant subsiste dans l’apparence.

Le corps et ses pièces gardent leurs proportions mondiales, leur pivot au sol et l’ancre historique `170:150` du cadre `600×180`. Les six gabarits, le profil Assassin existant et le corps modulaire Rhino sont vérifiés dans la recette dédiée. La représentation Assassin conserve le statut de son art existant ; cette modification ne produit pas un nouveau corps de franchise.

Pour une capture au filet, les armes restent équipées mais rangées, les lames sont rétractées et la visée reste inactive. Le rig ne possède pas encore de clip natif de lancer de filet. Il utilise donc une variation de sa pose d’attente, échantillonnée à partir des échanges réellement confirmés. Aucune horloge de combat n’est ajoutée. Les interpolations de pièces s’arrêtent lorsque la vue est bloquée ou le mouvement réduit.

Les autres appelants d’EarthDuel qui ne fournissent pas de présentation conservent leur schéma historique avec la limite `presentation-not-supplied`. Cette continuité ne prétend pas avoir converti toutes les scènes terrestres du jeu.

## Lisibilité des captifs

Un liseré fixe de 1,25 px suit l’alpha réellement décodé du corps en contention ou en stase. Il n’existe pas pour une proie active, une pose de mort ou une image indisponible. Le terrain l’active uniquement pour les contacts réellement visibles ; les contacts partiels de capteur en sont exclus.

Le DOM calcule le liseré sur une couche alpha distincte derrière le sprite original. Appliquer le filtre directement au corps modifiait des pixels opaques sur mobile ; la séparation corrige cette cause. Le portrait SVG découpe également la source alpha sur sa cellule avant le flou, afin de ne pas afficher une cellule voisine. Le Canvas conserve les règles de composition, d’alpha, de découpage et de profondeur de l’appelant et restaure le contexte après dessin.

Les mesures portent sur un anneau de trois pixels autour des contours : le gain de valeur lumineuse pondérée est d’environ 4,16 niveaux pour le traqueur ambre immobilisé et 4,20 en stase. Ce n’est pas un ratio WCAG. Les contrôles négatifs sont identiques avant/après, notamment dans le demi-plan occulté. Le cas Xeno ne contient pas de pixel d’alpha 255 dans la projection testée ; l’assertion de pixels opaques intacts est effective sur le traqueur natif, et les fichiers Xeno conservent leurs empreintes exactes.

## Six faunes : 24 dessins de marche et 12 poses vivantes

| Espèce originale | Identité de Réserve | Contenu V6 |
|---|---|---|
| Fouisseur des dunes | `serekh-dune-burrower` | 4 phases de marche, contention, stase recroquevillée |
| Rôdeur de canopée | `oseris-canopy-prowler` | 4 phases de marche, contention basse, repos en stase |
| Salamandre des cendres | `cinder-ash-salamander` | 4 phases de marche basse, contention, stase |
| Jeune hydre de vase | `naraka-mire-hydra-young` | 4 phases de marche, 3 têtes conservées dans les 2 poses vivantes |
| Porteur de spores | `mycora-spore-bearer` | 4 phases de marche, 6 membres de référence, contention et stase |
| Sentinelle d’obsidienne | `acheron-obsidian-sentry` | 4 phases de marche, avant-bras à lames conservés, 2 poses vivantes |

Chaque espèce dispose d’une planche PNG transparente de 1536×1024, avec six fenêtres individuelles. Le Porteur de spores a été régénéré pour laisser des marges suffisantes entre les corps. Les PNG sélectionnés sont conservés sans retouche des pixels. Le manifeste enregistre les fenêtres, les points d’appui, les dimensions de référence et les empreintes des fichiers. Les prompts complets, les sources V5 exactes et les mesures d’alpha se trouvent dans la provenance.

La marche avance à 6 dessins par seconde à partir des ticks existants de simulation à 30 Hz : les ticks 0, 5, 10 et 15 sélectionnent les quatre poses ; le tick 20 revient à la première. La pause conserve le même échantillon et le mouvement réduit tient la première pose. La mise en miroir respecte le côté natif. Une échelle uniforme et les pivots mesurés maintiennent l’appui au sol et l’empreinte externe de la source V5. Le repos et le repli de chargement des six images V5 utilisent eux aussi le bas solide mesuré, afin d’éliminer le petit décalage d’environ 1,2 px que leur ancienne marge transparente introduisait au passage vers la marche. Cette correction ne s’applique pas à une autre fenêtre du même PNG.

**L’empreinte externe stable ne signifie pas une hauteur de silhouette inchangée.** À largeur 180, le rôdeur passe d’environ 73 px visibles au repos à 90–92 px en marche ; l’hydre passe d’environ 90 à 114–118 px. Les membres plus déployés et les cous plus verticaux expliquent une partie de cette hausse, sans valider la continuité anatomique. Les plaques, griffes et articulations se redessinent légèrement entre les phases, et les pattes/barbillons du Porteur de spores se superposent. Ces observations restent inscrites dans la revue artistique.

La contention et la stase sont deux poses **vivantes, distinctes et statiques**. Leur position dans la planche n’est jamais interprétée comme l’index de mort d’un atlas V7. Les nouvelles poses se lient uniquement à leur URL source V5 exacte, pas au nom d’une espèce ou à une famille de gameplay.

La nouvelle planche reste optionnelle : un chargement lent ou un échec conserve le corps original, sans bloquer la reprise ni le départ. L’attente, l’attaque, l’impact et la mort conservent la source V5 ; les actions dépourvues de dessin restent déclarées comme telles. Ce lot n’invente ni animation d’attaque, ni chute, ni mort, ni capacité de créature.

## Règles, sauvegarde et continuité

Ce lot ne change aucune permission de capture, aucun coût, aucun témoin de combat, aucun reçu, aucun identifiant de captif, aucune collision et aucune écriture de sauvegarde. Les protections des personnages uniques, les règles de mobilité, les chargements V3/V4 et les reprises historiques V5 restent en place.

Le rendu partagé bénéficie à la Réserve et aux affichages qui le consomment. Les duels Endgame conservent leur animation propre de cible ; le remplacement de leur chasseur ne transforme pas cette rencontre à échanges en déplacement physique libre.

## Vérification et limites

Le dossier [QA V6](../qa/reserve-continuation-v6-20261210/README.md) distingue les tests Node, le typage strict ciblé, les recettes de composants réels, la capture Endgame jouée en mémoire et l’état des contrôles distants. La recette Endgame utilise le véritable réducteur, mais ne prétend pas ouvrir une sauvegarde personnelle et parcourir toute la campagne depuis son menu.

Les contrôles CI Réserve gardent leurs suites et barrières existantes ; les fichiers, ressources et trois recettes V6 y sont ajoutés. Le délai global du job de recettes passe de 35 à 45 minutes pour ces contrôles supplémentaires. Les règles d’admission de l’inventaire officiel restent inchangées.

Il reste notamment à produire/revoir les cycles d’attaque, d’impact, de chute et de mort de ces six espèces, leurs transitions artistiques plus longues, le geste natif du filet pour le chasseur, les portraits complets des soutiens dans les préparatifs et les dettes graphiques recensées dans l’audit V5. Les 75 contours Homeworld et 81 projections admissibles des Isles signalés par cet audit ne sont pas remplacés par ces six planches.

## Sources du lot

- [Manifeste des six planches](../../app/game/data/reserveOriginalFaunaMotionV6.json)
- [Provenance, prompts et mesures d’alpha](../art/reserve-original-fauna-v6-provenance.json)
- [Raccord des cycles et poses](../../app/game/systems/reserveOriginalFaunaMotionV6.ts)
- [Chasseur modulaire Endgame](../../app/game/EarthDuelHunterV6.tsx)
- [Dossier de preuves V6](../qa/reserve-continuation-v6-20261210/README.md)
