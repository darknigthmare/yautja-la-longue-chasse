# Yautja — point de reprise des lots de 50

Livraison du 3 novembre 2026 pour **Yautja : The Long Hunt / La Longue Chasse**.

## Résultat

Les trois lots ouverts sont terminés : **150 sprites indépendants sélectionnés**, avec **zéro identifiant manquant**. Les 83 sélections précédentes sont conservées octet pour octet. Ces deux packs réunissent **233 sprites sélectionnés**.

| Secteur | Identifiants du lot terminé | Nouveau lot | Précédents | Cumul |
| --- | --- | ---: | ---: | ---: |
| Marché | HWM162-S26 à S75 | 50 | 25 | 75 |
| Montures | HWM162-M27 à M76 | 50 | 26 | 76 |
| Chenils | HWM162-K33 à K82 | 50 | 32 | 82 |
| **Total** | | **150** | **83** | **233** |

La reprise a récupéré 25 fichiers de l’interruption précédente et complété les 125 autres identifiants. Parmi les 25 récupérés, 24 sélections sont restées identiques ; S33 a été corrigé nativement, et son original est conservé dans les tentatives archivées.

## Contenu des lots

- **Marché :** modules de halle, ventilation et collecte d’eau, quai et manutention, supports d’équipement, outils, pesée, conditionnement et fournitures.
- **Montures :** sellerie, abris et stalles, eau et alimentation, entretien et soins, harnachement, portage et parcours d’entraînement.
- **Chenils :** quarantaine, lavage et évacuation, rations et distribution d’eau, soins, conduite, sécurité, dressage et manutention des cages.

Chaque sélection possède son PNG natif, son identifiant, son brief, son reçu, son empreinte SHA-256 et ses dimensions proposées. Les sorties non sélectionnées sont conservées dans `attempts/` et ne sont jamais comptées comme sprites supplémentaires du lot.

## Vérifications réalisées

- 150 sélections RGBA possédant une transparence réelle ; 150 empreintes distinctes.
- Comparaison exacte des 150 fichiers sélectionnés avec leurs sorties natives de génération.
- Silhouettes entièrement contenues dans le cadre au seuil alpha > 24.
- Revue par l’assistant des 150 sprites composés sur un fond opaque, sans modifier les PNG sources.
- Vérification des empreintes des 83 sélections historiques et des fichiers récupérés.
- Correction native du collecteur S33, du cadrage du manche K42, de la plateforme M69 produite initialement en deux vues et du tunnel K73 produit initialement avec deux loges côte à côte.

M27 et K80 gardent un cadrage serré mais complet. S50 montre une pince légèrement ouverte et S58 un crochet ouvert. M71 possède une traverse basse arrière à prendre en compte lors du placement. Les autres remarques propres aux objets figurent dans les revues sectorielles.

Les sprites restent des **sources graphiques à intégrer**. Les dimensions en mètres et la caméra sont des cibles de conception, pas des mesures d’un modèle 3D. L’échelle, les pivots, les raccords, les collisions, les accès et la compatibilité du harnachement avec chaque créature restent à vérifier en scène. Les nouveaux objets civils sont des adaptations originales du jeu, sans certification canonique 1:1. Les statuts de validation humaine et d’intégration au jeu restent distincts de la production terminée.

## Fichiers utiles

L’archive `YAUTJA_HOMEWORLD_233_SPRITES_20261103.zip` contient les deux packs complets, l’historique des tentatives et les 21 images de référence nécessaires aux liens de l’ancienne galerie. Ces références ne sont pas comptées parmi les 233 sélections.

Après extraction, ouvrir `OUVRIR_GALERIE.html`. Le classeur `YAUTJA_LOTS50_MARCHE_MONTURES_CHENILS_20261103.xlsx` suit les 233 sélections : inventaire, dimensions, chemins, empreintes, sources et états de validation.

Dans `production/homeworld-batch50-20261103/`, les fichiers `REPRISE.json`, `manifest.json`, `catalogue.json`, `technical-report.json`, `visual-review.json`, `native-provenance-verification.json` et les trois plans sectoriels constituent le point de reprise vérifiable.

## Continuer sans recommencer

1. Repartir de cette archive ou du même dossier de production dans le dépôt.
2. Relire `REPRISE.json` et vérifier les empreintes des sélections existantes.
3. Ne pas régénérer les identifiants terminés ci-dessus : les trois listes d’attente sont vides pour ce lot.
4. Avant un autre lot de 50, comparer les besoins du secteur avec le catalogue existant. Si de nouvelles pièces sont ajoutées dans ces mêmes séries, les prochains numéros disponibles sont S76, M77 et K83.
5. Conserver séparément les états prévu, généré, revu, intégré et testé en jeu.

## Publication GitHub

Destination préparée : [PR #99](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/99) du dépôt `darknigthmare/yautja-la-longue-chasse`, branche `codex/homeworld-v158-urban-props-intake-20261102`.

La continuation est préparée sur la branche locale `codex/homeworld-batch50-resume-20261103`, depuis la base `0fb86b4cddb0ddc9a7a6e22ed2b2a019e790b4d6`.

**Ces nouveaux fichiers n’ont pas été envoyés sur GitHub.** Le contrôle automatique d’approbation a refusé le push, estimant que la demande courante n’autorisait pas assez explicitement la transmission de ces fichiers vers ce dépôt précis et la modification de sa branche. La livraison privée et les vérifications ont été terminées. L’autorisation d’envoyer les sprites, le classeur et leur suivi dans cette PR reste à obtenir avant l’écriture distante ; le refus ne doit pas être contourné avec un autre transport.
