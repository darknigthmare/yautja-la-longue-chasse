# Preuves de l’audit borné des producteurs DLC

Base examinée : `c452d231de2a7b9f6fc230d3723c43e55bad164e` de la PR #256. Les têtes productrices sont le relevé réalisé pendant l’audit du 5 décembre 2026 ; leur conservation ici ne constitue pas un nouveau contrôle de fraîcheur après cette passe.

| Fichier | Contenu |
| --- | --- |
| [REPORT.md](REPORT.md) | Conclusion, périmètre, sélections conservées et limites. |
| [branch-heads.json](branch-heads.json) | Huit PR, branches, commits, URL GitHub et dates de mise à jour observées. |
| [film-members.json](film-members.json) | Reçus d’archives concordants et **446 membres contrôlés : 414 KOK, 32 Predator 2**, sans divergence de blob. |
| [comparisons.json](comparisons.json) | **145 comparaisons ciblées** : 121 identiques et 24 écarts documentés ; trois catalogues complets identiques, avec empreintes et ordre des tableaux conservé. |
| [reader-wiring.json](reader-wiring.json) | Chemins et blobs des lecteurs inspectés, avec leurs raccords relevés dans le code. |

Les 24 écarts concernent les enveloppes d’archives, la documentation et les treize portraits V200 remplacés. Les décisions correspondantes sont décrites dans `comparisons.json`. Aucun de ces écarts n’établit un nouveau lot sélectionnable à importer dans le périmètre examiné.

L’égalité d’un arbre Git prouve l’égalité de ses descendants sans dupliquer tous leurs chemins. Les catalogues JSON ont été comparés intégralement ; leurs empreintes s’obtiennent en sérialisant les objets avec clés triées, tableaux dans leur ordre d’origine, UTF-8 et séparateurs compacts. Leurs contenus complets ne sont pas recopiés dans ces reçus.

Les images de référence et les catalogues d’autres chantiers ne sont pas inclus. Le catalogue PIT élargi reste explicitement hors périmètre. Aucun téléchargement ni extraction d’archive, nouveau parcours navigateur, test de combat ou certificat artistique n’est revendiqué par cet audit.
