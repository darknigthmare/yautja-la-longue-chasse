# Audit borné des producteurs — aucun nouveau lot artistique

**Conclusion : aucun nouveau lot artistique ni archive à raccorder** depuis les trois pins déjà suivis. Cet audit compare les producteurs à la branche d’intégration de PR #256 au commit `2a93898daf2e49abcd4a7c38d040a684fa0d3979`.

## Têtes vérifiées

| Producteur | Pin précédent | Tête consultée | Delta |
| --- | --- | --- | --- |
| [PR #257 — Customisation](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257) | `f00bf1bae2ece08ede1d08aafee3474b5228ea6b` | Identique | Aucun |
| [PR #254 — ClanWars](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/254) | `009c81d9b7de0b621eb12cb4933600f6e1c44703` | Identique | Aucun |
| [PR #255 — Homeworld](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/255) | `8c17e18d6163161177bd68afeecbd65bb13ea7cb` | `4cf6730892774c20d75b8b4a4e376c7f7a7f8141` | Un commit V244 |

Les trois PR sont ouvertes au moment de la consultation. Le JSON joint conserve les références, les dates de mise à jour renvoyées par GitHub et la liste complète des chemins du delta.

## Delta Homeworld V244

La [comparaison immuable des deux commits](https://github.com/darknigthmare/yautja-la-longue-chasse/compare/8c17e18d6163161177bd68afeecbd65bb13ea7cb...4cf6730892774c20d75b8b4a4e376c7f7a7f8141) contient **77 chemins : 61 ajouts et 16 modifications**.

| Classification | Chemins |
| --- | ---: |
| JSON des quêtes régionales | 10 |
| Code du moteur et raccords de quêtes | 20 |
| Documentation d’auteur des quêtes | 14 |
| Documentation de campagne et du moteur | 3 |
| Rapports QA | 13 |
| Captures QA JPEG | 8 |
| Scripts de construction et de vérification | 5 |
| Tests et fixture | 3 |
| Workflow CI | 1 |
| **Total** | **77** |

Le delta ne contient **aucun chemin `art-source/` ou `public/`**, aucune nouvelle archive et aucun nouveau PNG/WebP de production. Ses huit images sont des captures de recette dans `docs/qa/homeworld-v244/` ; elles ne constituent pas un lot artistique.

Le [document de livraison V244](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/4cf6730892774c20d75b8b4a4e376c7f7a7f8141/docs/homeworld-quests-v244.md) précise que les décors, les pièces des lieux et les créatures utilisent les ressources existantes.

## Quantités relues dans les JSON

Les dix fichiers `app/game/data/quests-v244/*.json` ont été lus directement au commit producteur, puis leurs contenus comptés indépendamment. Ils représentent **887 205 octets**, **200 identifiants de quêtes uniques**, **1 140 actes**, **200 décisions**, **400 alternatives**, **40 séries** et **80 quêtes autonomes**. Chaque région contient 20 quêtes : 8 de surface, 8 souterraines et 4 Élite. Tous les préalables référencent un identifiant présent.

Les dix noms de fichiers, tailles, SHA de blobs Git et compteurs régionaux figurent dans [audit.json](audit.json). Ces dix chemins sont absents de l’arbre d’intégration examiné. Toutes les quêtes déclarent le statut culturel `original-compatible` ; les durées sont des estimations de conception. Les reçus QA du producteur sont identifiés comme tels : cet audit n’a pas réexécuté ses tests ni ses scénarios navigateur.

## Borne de la continuation

Le chantier de quêtes Homeworld V244 est suivi dans une autre conversation et reste **explicitement hors de cette continuation**. Aucune fusion, extraction de runtime, insertion de quêtes ni modification applicative n’est proposée ou effectuée ici. Plusieurs dépendances de son moteur V241–V243 sont d’ailleurs absentes de l’arbre d’intégration ; leur inventaire borné est conservé dans le JSON.

L’action issue de cet audit est de conserver les raccords artistiques actuels : **zéro asset, zéro archive et zéro nouvelle fiche de sprites à importer depuis ces trois producteurs**. Les variantes et la modularité suivies ailleurs n’ont pas été réauditées. Seuls ce rapport et son reçu JSON sont ajoutés au dépôt.
