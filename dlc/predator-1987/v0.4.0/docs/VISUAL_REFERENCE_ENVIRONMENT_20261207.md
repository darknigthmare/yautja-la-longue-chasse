# Références et ressources de décor — 7 décembre 2026

Trois PNG candidats sont ajoutés au DLC à partir de captures inspectées : les photographies aériennes du briefing, un câble suspendu du poste et une pile de caisses de stockage du camp. Les PNG natifs sont conservés sans retouche. Les contrôles techniques passent ; la fidélité artistique 1:1 et la validation humaine restent à `false`.

Base de travail : `8dc01e07f908471b53771f6e02831dd48223b324`, branche `feat/predator-1987-scenes-20261207`. Cette note couvre les images, les références et les ancrages proposés. Les vérifications du rendu et du parcours dans le DLC sont consignées séparément par l'intégration runtime.

## Ressources produites

| Ressource | Référence inspectée | Dimensions natives | Bounds alpha > 16 | Fonction |
| --- | --- | --- | --- | --- |
| [recon-photographs](../assets/recon-photographs.png) | [Plan 023](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-023.jpg) | 1536 × 1024 | x261, y36, 1012 × 938 | Tirages aériens à bord noir, superposés sur une surface de table. |
| [briefing-hanging-cable](../assets/briefing-hanging-cable.png) | [Plan 010](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-010.jpg) | 1024 × 1536 | x459, y91, 144 × 1351 | Câble fin du haut droit du poste de commandement. |
| [camp-storage-crates-stack](../assets/camp-storage-crates-stack.png) | [Plan 173](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-173.jpg) | 1774 × 887 | x66, y61, 1640 × 761 | Contenants fermés olive dans l'espace de stockage. |

Les prompts complets, sources, empreintes et limites sont conservés dans les trois fichiers de provenance : [photographies](../art-source/recon-photographs.json), [câble](../art-source/briefing-hanging-cable.json), [caisses](../art-source/camp-storage-crates-stack.json). Le [rapport JSON](VISUAL_REFERENCE_ENVIRONMENT_20261207.json) rassemble les observations et décisions.

## Ce que les captures permettent d'affirmer

Le plan 023 montre les bordures noires, les recouvrements et la dominante mauve/brun de la photographie supérieure. Le groupe est coupé à droite ; le nombre exact de tirages, les bords cachés et les reliefs imprimés fins doivent être reconstruits. Les petits repères saumon ne sont pas identifiés comme des punaises.

Le plan 010 situe le câble dans le poste du briefing. La matière exacte, les attaches et les extrémités sont masquées ou hors champ. Le sprite reste dépourvu de prises ou de connecteurs inventés ; sa partie basse est une reconstruction.

Le plan 173 confirme des piles de contenants rectangulaires olive. Leur disposition exacte, leur matière et leur contenu restent incertains à cette échelle. La ressource est du stockage générique et ne ferme pas le manque `ammo_boxes`.

## Raccords proposés

| Ressource | Point mesuré sur le PNG | Coordonnées relatives aux bounds | Raccord attendu |
| --- | --- | --- | --- |
| Photographies | Centre de surface : (767, 505) | u0,5 ; v0,5 | Surface libre du bureau ou insert de consultation. |
| Câble | Départ visible : (466,5 ; 91) | u0,052083 ; v0 | Extrémité supérieure raccordée ou masquée par l'architecture. |
| Caisses | Bord frontal bas : (819, 821) | u0,459146 ; v0,998686 | Contact avec le sol de l'espace de stockage. |

Sur `command-desk.png`, le point de plateau proposé est (390, 420), soit u0,175408 et v0,402240 dans ses bounds existants. Cette zone est à gauche des papiers déjà intégrés au bureau. La photographie générée conserve une vue assez plongeante : sa pose sur le plateau exige une projection cohérente, ou l'emploi d'un insert de consultation. Ce contrôle évite de lire les feuilles comme un panneau dressé.

Le câble est fin : le contraste mural et sa visibilité à l'échelle effective doivent être examinés. La pile de caisses est réservée au stockage du camp ; sa répétition dans toute la jungle ne serait pas soutenue par la référence.

## Manques conservés et doublons évités

- `fallen_gear` : les plans 090, 095, 100, 105 et 110 inspectés ne permettent pas d'identifier un objet abandonné distinct. Aucun équipement n'est inventé à partir du seul nom de l'audit.
- `fuel_can` : le plan 123 ne prouve pas un jerrycan distinct ni du carburant. Le plan 135 montre une sacoche souple déjà représentée par `camp-satchel`.
- `ammo_boxes` : le contenu des caisses de stockage n'est pas démontré.
- Le récipient métallique à nervures du plan 026 existe déjà dans `briefing-interior-background.png` ; aucune nouvelle copie n'est produite.
- Les demandes historiquement bloquées ne sont pas relancées dans cette série.

## Contrôles effectués

Trois appels builtin `image_gen.imagegen` ont produit les trois ressources. Les copies dans `assets` ont la même empreinte que les sorties natives. Elles totalisent 4 519 347 octets.

Le [rapport de contrôle raster](QA_ENVIRONMENT_ASSETS_20261207.json) conserve les commandes `asset_report.py` avec dimensions attendues et `--require-alpha --json` : les trois commandes terminent avec le code 0. Les PNG possèdent des pixels réellement transparents et une silhouette visible.

La [planche de contrôle](ENVIRONMENT_CONTACT_20261207.png) a été inspectée sur damier. Les photographies et le câble ont un alpha maximal de 254 ; les caisses atteignent 255. Les faibles franges natives des photographies et des caisses touchent certains bords du canevas brut, mais leur silhouette au seuil alpha > 16 garde une marge. Les fichiers ne sont ni nettoyés ni rééchantillonnés.

Aucun JPEG du film n'est ajouté au DLC. Ce dossier de production ne constitue pas une attestation de validation artistique humaine, de fidélité exacte ni de comportement en jeu.
