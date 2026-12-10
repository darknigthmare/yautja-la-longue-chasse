# V263 — Deux références retrouvant leurs modèles existants

Ces deux fiches du catalogue officiel ne proposaient que leur référence alors
que le même équipement, de la même édition, disposait déjà d’une illustration
et d’un montage dans l’arsenal. Le raccord permet de choisir ces apparences
depuis **Forge → Catalogue des pièces**.

| Fiche | Modèle existant | Édition |
| --- | --- | --- |
| `v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches` | `feral-gauntlet-neca` | NECA Feral Camo Reveal 2024 |
| `arme-necadek-neca-dek-fouet-de-razor-grass` | `dek-whip-neca` | NECA Dek Bone Bison |

## Source et contrat

Les fiches et les masters portent exactement la même URL fabricant pour leur
édition. Ces identités et leurs octets ont été relus au commit immuable
`d9338db893c5ac937aed83f5053fc651f95e2572`. Le lot n’ajoute aucun PNG.

- [Feral Camo Reveal 2024 — NECA](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive)
- [Dek Bone Bison — NECA](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure)

| Master inchangé | Dimensions | Octets | SHA-256 |
| --- | --- | ---: | --- |
| `feral-gauntlet-neca.png` | 1076 × 1462 | 2 318 251 | `11b5c00caf3a77445e37ae24f2a069e1fb095ca19a714e562fc9f2510b7017ef` |
| `dek-razor-grass-whip-extended-neca.png` | 1372 × 1147 | 1 052 627 | `4b16664e6012e4d67b09d3bb45ebe3b3ecc5d87e650750c22119d3a1dd2ea8ba` |

`officialArsenalReferenceLinksV263.json` conserve les identifiants historiques
des sources. Le module V263 appelle le contrat strict V260 : modèle unique,
binding, master par défaut, état, identifiant source, URL et empreinte doivent
correspondre. Le catalogue V251 utilise ensuite son action d’apparence existante.
Les choix n’accordent aucune arme, aucun déblocage, aucune statistique ni aucun
nouveau propriétaire de sauvegarde. Le corps et l’emport restent ceux du joueur.

Le gantelet Feral garde ses trois surfaces visibles fixes, son montage de travail
et sa projection trois-quarts. Son côté anatomique et ses surfaces cachées ne sont
pas établis. Ce raccord ne lui attribue ni charnière, lame, fonction canonique
supplémentaire ni identité commune avec le detonator. L’édition PHG reste séparée.

Le fouet garde son identité unique et ses états déployé/enroulé déjà présents.
La nouvelle fiche retrouve le master déployé ; elle conserve le comportement de
sélection des états de l’arsenal. Elle ne produit aucune animation supplémentaire.

Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent inchangés.
Deux fiches raccordées ne représentent ni deux nouveaux modèles ni deux créations
graphiques. Une vue inverse, une surface cachée et une fidélité de franchise 1:1
restent hors de cette qualification.

## Vérification à exécuter sur le candidat composé

`tests/hunter-official-references-v263.test.mjs` exerce les deux actions de
catalogue, la reprise par le normaliseur sur Classique/Super/Hornhead,
l’indépendance de l’inventaire et de l’emport, le refus d’une arme verrouillée,
les sources périmées, les octets et l’alpha des deux masters, et le comptage
dédupliqué des seules fiches concernées.

Commande ciblée :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-references-v263.test.mjs
```

Le contrôle d’alpha distingue les résidus natifs 1/2 du contour visible et ne
modifie pas les images. Il ne constitue pas une revue artistique humaine.

Ce document accompagne le code préparé pendant l’indisponibilité du Cloud.
À ce stade, aucune exécution locale de ces tests ni nouvelle recette navigateur
n’est attestée. Les résultats du candidat composé doivent être consignés
séparément avec ses empreintes ; les preuves historiques restent intactes.
