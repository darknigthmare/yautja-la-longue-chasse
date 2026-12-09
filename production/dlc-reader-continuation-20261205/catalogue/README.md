# Conservation du catalogue après le parent 94ad9f3

Ce reçu couvre l’union du lot historique PHG V182, publié dans `94ad9f3acb31019c7f137a23d1da52a05fb186c3`, et du portrait candidat de Harrigan. Les deux raccourcis et les deux lots sont conservés dans la galerie. Le fichier du codex reste exactement celui du parent 94ad.

| État | Fiches | Préférées | Packs | Entrées du codex |
| --- | ---: | ---: | ---: | ---: |
| Baseline historique c452 | 3 158 | 2 784 | 78 | 3 158 |
| Parent exact 94ad, avant Harrigan | 3 168 | 2 784 | 79 | 3 168 |
| Union vérifiée | 3 169 | 2 785 | 80 | 3 169 |

## Fichiers de preuve

- [parent-baseline-94ad9f3.json](parent-baseline-94ad9f3.json) : copie exacte de la capture indépendante réalisée par root, à partir de 40 sources lues dans l’arbre Git 94ad et exécutées par le chargeur SSR.
- [union-verification.json](union-verification.json) : empreintes complètes du catalogue fusionné, résultats des deux projections, chemins et empreintes des fichiers réellement exécutés.
- [tests-and-lint.txt](tests-and-lint.txt) : sortie du passage des dix tests ciblés, puis résultat ESLint et contrôle des espaces.

Les baselines historiques [V182](../../dlc-v182-recovery-20261205/baseline.json) et [Harrigan](../../harrigan-portrait-recovery-20261205/baseline.json) restent inchangées. Les anciens reçus Harrigan décrivent leur vérification antérieure sur c452 ; ils ne sont pas présentés comme des preuves du catalogue après 94ad.

## Contrat de conservation

Chaque test conserve les tableaux réels dans leur ordre courant et les filtre par les identifiants de sa baseline. Les empreintes portent sur les objets entiers, sérialisés dans cet ordre. Il n’y a ni tri ni reconstruction de l’ordre attendu : une suppression, un doublon, une mutation de valeur ou un réordonnancement d’une fiche existante échoue.

Les préférences utilisent elles aussi cette projection par identifiant. Le test Harrigan vérifie que les compteurs et les empreintes des deux reçus c452 concordent avant d’utiliser les identifiants du reçu V182. Une seconde vérification conserve l’intégralité du parent 94ad, dont les dix entrées V182 et leur ordre.

Les compteurs globaux du tableau ci-dessus documentent cette exécution. Les tests autorisent de futurs lots distincts ; chaque lot concerné conserve en revanche sa sélection exacte dans les assets, le codex et les packs. Les identifiants globaux de fiches et de packs doivent rester uniques. PHG V182 conserve dix fiches historiques et zéro préférée ; Harrigan conserve un portrait préféré.

## Périmètre du passage

Les dix tests couvrent les octets et les dimensions des images, les segments ZIP V182 et leur aperçu historique, l’alpha et la référence officielle de Harrigan, les limites de provenance, l’exclusion du gameplay et des corps jouables, les deux raccourcis SSR ainsi que les deux baselines complètes. ESLint passe sur les deux fichiers applicatifs et les deux tests avec zéro avertissement.

Les vérifications navigateur et TypeScript sont conduites séparément par root et pending_art ; ce reçu ne leur attribue aucun résultat. Aucun stage, commit ou déplacement de référence Git n’a été effectué par producer_delta.
