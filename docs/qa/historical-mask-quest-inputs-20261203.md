# Instantané des quêtes pour les contrôles d’art historiques

Les six lots de masques publiés le 13 novembre 2026 protègent les octets d’origine de `docs/campagne/QUETES_VIVANTES_20261109.md`. Sur la source `950954546e35ceb9db99a65c6fa4cdb46f4bc10f`, leurs contrôles s’arrêtent avant l’analyse des images : le document courant a évolué, mais le banc de vérification ne restaurait pas encore sa version historique.

| Lot | Run en échec | Contrôle d’entrée |
| --- | --- | --- |
| Masques nommés | 47085012355 | `ci-mask-inputs.py:139` |
| Sources officielles | 47085012487 | `ci-primary-mask-inputs.py:139` |
| Lots qualifiés | 47085012058 | `ci-mask-lots40-inputs.py:167` |
| Deux versions | 47085012008 | `ci-dual-mask-inputs.py:139` |
| Pixels neutres | 47085011916 | `ci-neutral-mask-inputs.py:160` |
| Extension | 47085011992 | `ci-mask-expansion-inputs.py:142` |

Dans chaque cas, la première erreur réelle est `Input bytes differ from their pin: docs/campagne/QUETES_VIVANTES_20261109.md`. Les contrôles des noms et modes de l’arbre public passent ; aucun résultat de validation des pixels ne peut être déduit de ces échecs précoces.

Le matérialiseur commun ajoute ce chemin à sa liste explicite. Il restaure cet instantané **uniquement dans le checkout temporaire du banc CI historique**, depuis `fc4252e3e50535ec1b7e3b7470c42d29dea51568`, puis son mode `current` remet les octets de `HEAD`. Les workflows appellent déjà ce retour au document courant avec `always()`. Le mode `current` exécute ensuite `git diff --exit-code HEAD --` sur une liste fermée : les chemins restaurés et les huit snapshots de protection P0/masques. Une différence, y compris dans l’index, fait échouer le banc ; le retour au document courant et la conservation des protections deviennent ainsi des conditions contrôlées.

Le pin reste inchangé : 9 079 octets et SHA-256 `eb4e8f25e57fa6cd570f7301d4e7557a69bb378273219497317108f78d830044`. Le blob historique `c390fd9dd7e7ad5f95a8c9169c4b36f715dd19e6` est également celui de main `843c3e21` ; la source `95095454` porte le blob plus récent `90ad101788f12ab20e2c23f5535170dfc6e3fc9f`. Ce premier échec n’était donc pas présent avec les octets de main `843c3e21`.

Cette correction ne modifie aucun texte de quêtes sur la branche ni sur main. Aucun manifeste, pin, statut artistique, critère de pixels ou contrôle d’identité n’est modifié. La nouvelle exécution des workflows doit confirmer la correction ; aucun PASS n’est revendiqué par cette note.

## Vérification de l’union des protections sur C3

Les sept runs C3 `47098267861`, `47098267933`, `47098267472`, `47098267682`, `47098267667`, `47098267790` et `47098267512` atteignent ensuite le pin de `docs/campagne/mobilite/GAMEPLAY_GARAGE_V1.md`. Ils échouent à ce contrôle d’entrée ; leurs vérifications natives des pixels ne sont pas exécutées. Le retour `current` avec son contrôle Git se termine correctement dans les sept runs.

L’union des huit snapshots couvre 871 chemins sans conflit de pin. La comparaison entre C3 `0c0dacd3014fa917122a635607aa65b99505d105` et l’archive figée trouve 862 chemins identiques et neuf différents : six workflows et trois documents (Bible, Quêtes vivantes et Garage). Le matérialiseur gérait déjà les huit premières différences.

Les six documents Markdown historiquement consommés ont tous été téléchargés dans leurs octets d’archive, puis comptés et hachés SHA-256. Chaque préimage correspond exactement aux huit snapshots. Le Garage d’archive est le blob `ef7a83c28abd6a952baa5e4620d730e7f3ac033d`, 11 857 octets, SHA-256 `2da321b2914d5c0071594d51321800f1fd376d1269413dd3ce9e820fb49f39c4`. Son texte courant est le blob `91472b8e08bb840ea98073efde9123aa7948cefe`, 12 150 octets.

Le helper déclare maintenant la liste fermée de ces six documents, y compris les deux avenants et Quêtes retours déjà consommés et actuellement identiques à leur archive. Ils sont restaurés seulement dans le banc historique ; `current` remet leurs vrais octets de `HEAD` et les vérifie avec le guard existant. Les textes de la branche et de main ainsi que les huit snapshots restent intacts.

Le détail des préimages, empreintes, différences et verdicts C3 est conservé dans [la preuve de comparaison](historical-art-inputs-preimages-20261203.json). Ce relevé ne vaut aucun PASS après correction ni validation des pixels.
