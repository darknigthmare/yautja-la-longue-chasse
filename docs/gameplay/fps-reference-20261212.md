# Premiers plans FPS · Fusil, commande du canon, lames de poignet et soin

[Comparer les trois familles](../../production/fps-reference-20261212/final/previews/README.md) · [Lire les règles de présentation](../MODE_FPS_YAUTJA.md#21-compositions-subjectives-daprès-les-captures-du-12-décembre) · [Consulter les preuves](../../production/fps-reference-20261212/README.md)

Les [cinq captures fournies](../../production/fps-reference-20261212/reference-audit.md) servent de repères de composition. La vue du fusil donne la position relative des deux mains. Les vues de commande montrent une main sur le boîtier de l’autre poignet, le canon d’épaule hors champ. Les deux autres images distinguent les lames fixées au gantelet des deux outils que le chasseur tient pendant le soin.

Le [registre de premiers plans](../../app/game/data/fpsReferenceViewmodelsV1.json) contient douze images complètes, avec quatre poses par famille. Classic, AvP et Feral se distinguent par la peau, les griffes et la construction des manchettes. Le [manifeste](../../production/fps-reference-20261212/generated-assets.json) conserve les dimensions et l’empreinte des fichiers originaux. Leur statut reste `generated-unvalidated` dans l’attente d’une validation artistique humaine.

## Sélection de la pose

Le [sélecteur](../../app/game/fps/fpsReferenceViewmodelsV1.ts) tient compte de la famille de mains, du modèle, de son point d’attache et de l’action en cours. Les deux modes FPS partagent le [même rendu](../../app/game/fps/fpsHandsV1.ts).

| Pose | Condition | Autres cas |
| --- | --- | --- |
| Fusil | Visuel `broken-tusk-rifle-neca`, arme tenue, montage `hand-grip`, état par défaut. | Emissary, Fugitive et les autres fusils gardent leur silhouette et leurs propres prises. |
| Commande au poignet | Arme sélectionnée `plasma-caster` et montage `shoulder-cannon`. | Le boîtier fait partie du geste. L’inventaire et l’origine du tir restent inchangés. |
| Lames de poignet | Visuel `legacy-blades` dans les trois familles ou `jungle-wrist-blades` en Classic, à l’état par défaut ou déployé. | Une extension inférieure à 0,5 impose le repli, même si l’état transmis indique encore des lames sorties. Les autres gantelets gardent leur propre image. |
| Médicomp | Le jeu signale un traitement actif avec une phase connue et une progression finie comprise entre 0 et 1. | Si le soin est refusé, interrompu ou terminé, le joueur retrouve son équipement. |

Le moteur vérifie les dimensions de l’image chargée et la possibilité de la cadrer. Si l’un des contrôles échoue, il réutilise le rendu existant du même équipement. Le [registre des prises](fps-grips-20261210.md) fournit 98 cellules dans 14 fichiers. Le [contrôle de reprise](../../production/fps-reference-20261212/recovery-audit.json) vérifie que ces fichiers ont conservé leurs octets d’origine.

## Perspective et continuité des bras

Chaque pose réunit l’arme et les deux bras dans une seule image. Le moteur applique une rotation et une échelle uniformes à l’ensemble. Pour le fusil, l’axe apparent du canon passe par le point de visée projeté. Les lames suivent aussi la visée. Le boîtier de commande et les outils de soin restent au contraire attachés au corps pendant les déplacements de la cible.

Les [mesures](../../production/fps-reference-20261212/measurements/measurement-index.json) donnent les 24 points de prise, les poignets, les 46 segments qui délimitent les 24 extrémités d’avant-bras et les trois axes apparents du fusil. Pour chaque main, le moteur vérifie que la prise reste visible et que toute la découpe du bras sort du cadre. Il signale les cadrages sans solution par `unresolved`.

La [première revue Classic](../../production/fps-reference-20261212/visual-review-preflight-01.json) couvre les quatre poses en 4∶3 et deux portraits. La [revue finale](../../production/fps-reference-20261212/visual-review-final.json) couvre huit poses AvP et Feral en 4∶3, deux portraits et les deux vues en charge dans la chasse et les Îles. En portrait, une partie de l’arrière du fusil et des doigts peut sortir de l’écran. Les observations portent sur les contacts visibles. Elles ne certifient pas une reproduction 1:1 de la franchise ni une illustration dédiée à chacun des 235 modèles.

## Charge du canon

La [barre violette du biomask](../../production/fps-reference-20261212/hud-contract.json) lit la charge normalisée de l’arme. À zéro, le fond gradué est vide. En l’absence de charge applicable, quand le masque est retiré ou lorsque le signal est brouillé, la barre disparaît. Les trois points rouges traduisent l’acquisition de la cible indépendamment de la charge.

Le jeu [mesure l’espace occupé](../../production/fps-reference-20261212/hosts-occlusion-checks.json) par les annonces, les sous-titres ou la barre de commandes tactiles. Il convertit ces mesures en pixels du canevas et remonte uniquement la jauge. Les contrôles simultanés des pixels et des rectangles de l’interface ont retrouvé la couleur de charge sur les 87 colonnes échantillonnées en chasse mobile, les 58 à l’affût en portrait et les 83 dans les Îles, sans recouvrement. Les graduations sont exclues de ce décompte.

## Les deux lames du médicomp

Les outils bleus apparaissent seulement lorsque la simulation transmet une action `medicalAction`. Cette adaptation des captures laisse intactes les particularités des [nécessaires de soin décrits dans la bible](../campagne/culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md#blessures-douleur-et-repos).

| Contexte | Durée | Consommation et récupération |
| --- | --- | --- |
| Chasse | 0,65 s de préparation puis 1,25 s d’application | Une dose est engagée au début de l’application. Une reprise après interruption conserve cette dose. Le soin rend jusqu’à 46 % des points de vie maximum. |
| Îles | 2 s | Le jeu débite une dose à la fin et restitue jusqu’à 45 % des points de vie maximum. Un déplacement ou une action incompatible peut annuler le traitement. |

## Vérifications

Les [391 tests ciblés](../../production/fps-reference-20261212/regressions-result.json) dans 38 fichiers ont réussi. La [qualification navigateur](../../production/fps-reference-20261212/final/qualification.json) distingue 52 présentations statiques et 15 contrôles avec commandes réelles. Elle conserve 66 captures brutes distinctes. Les trois planches de comparaison en sont dérivées.

| Parcours | Résultat observé |
| --- | --- |
| [Chasse mobile](../../production/fps-reference-20261212/final/native-mobile/browser-report.json) | Commande, charge visible pendant une annonce, annulation par la pause et tir avec consommation d’énergie. Après une blessure, le joueur lance un soin. Les deux phases sont visibles. La santé passe de 152 à 160 sur 160 et le stock de trois doses à deux. |
| [Affût en portrait](../../production/fps-reference-20261212/final/native-fixed-portrait/browser-report.json) | Commande, charge, pause et tir avec consommation d’énergie. À pleine santé, la demande de soin laisse la pose et le stock inchangés. |
| [Îles](../../production/fps-reference-20261212/final/isles/browser-report.json) | Charge visible au-dessus des commandes, tir avec consommation d’énergie, refus du soin à pleine santé et affichage de l’ordinateur à l’affût. |

Seule la chasse mobile a donné lieu à une guérison complète observée dans l’interface. Les tests de simulation couvrent aussi les règles d’interruption et de consommation propres aux Îles. Ces parcours portent sur les composants du jeu dans des rencontres de test. La validation d’une campagne complète et celle du paquet de distribution restent hors de cette vérification.

Les résultats finaux intègrent deux corrections. Une [première exécution](../../production/fps-reference-20261212/native-mobile-preflight-02/browser-report.json) a révélé une progression de soin invalide. Le calcul borne maintenant la progression entre 0 et 1. La [première série de captures](../../production/fps-reference-20261212/final-attempt-01/qualification.json) montrait ensuite une barre parfois cachée par l’interface. Le calcul de l’espace réservé et les contrôles de visibilité ont précédé la nouvelle exécution complète.
