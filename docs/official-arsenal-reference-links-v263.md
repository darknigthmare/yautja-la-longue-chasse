# V263 — Deux références retrouvées et un raccord Crossbolt rétabli

La Forge propose désormais le gantelet **Feral Camo Reveal 2024** et le
fouet **Dek Bone Bison** depuis leurs fiches officielles déjà présentes.
Le même lot rétablit le choix du **Crossbolt PHG** après le remplacement de
son master par la révision V280. Aucun nouveau PNG ni modèle n’est produit.

| Fiche | Modèle conservé | Master utilisé |
| --- | --- | --- |
| `v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches` | `feral-gauntlet-neca` | `feral-gauntlet-neca` |
| `arme-necadek-neca-dek-fouet-de-razor-grass` | `dek-whip-neca` | `dek-razor-grass-whip-extended-neca` |
| `v184-feral-arme-feral-crossbolt-gun` | `feral-crossbolt-gun-phg` | `feral-crossbolt-gun-phg-v280` |

## Identités et provenance

Les deux nouveaux raccords portent exactement la même URL fabricant que leurs
masters : [Feral Camo Reveal 2024 — NECA](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive)
et [Dek Bone Bison — NECA](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure).
Les identités et les octets existaient déjà au commit
`d9338db893c5ac937aed83f5053fc651f95e2572`.

| Master inchangé | Dimensions | Octets | SHA-256 |
| --- | --- | ---: | --- |
| Gantelet Feral | 1076 × 1462 | 2 318 251 | `11b5c00caf3a77445e37ae24f2a069e1fb095ca19a714e562fc9f2510b7017ef` |
| Fouet Dek déployé | 1372 × 1147 | 1 052 627 | `4b16664e6012e4d67b09d3bb45ebe3b3ecc5d87e650750c22119d3a1dd2ea8ba` |
| Crossbolt PHG V280 | 2172 × 724 | 913 133 | `d12932916f1fe79fa17d402deedb8767c7065cfa0506e48da4f9b560bfb78fd4` |

Le contrat strict V260 vérifie modèle unique, binding, master par défaut,
état, identifiant source, URL et empreinte. Les actions V251 changent
l’apparence dans le brouillon de la Forge puis sa confirmation habituelle.
Elles n’accordent aucune arme, aucun déblocage, aucune statistique ni aucun
nouveau propriétaire de sauvegarde. Corps, inventaire et emport sont conservés.

Le gantelet Feral garde ses trois surfaces visibles fixes, son montage de travail
et sa projection trois-quarts. Son côté anatomique et ses surfaces cachées restent
inconnus. Aucune charnière, lame, fonction canonique supplémentaire ou identité
commune avec le detonator n’est déduite. L’édition PHG reste séparée.

Le fouet garde son identité unique et ses états déployé/enroulé déjà présents.
La nouvelle fiche retrouve le master déployé et conserve la sélection normale
des états. Aucun mouvement supplémentaire n’est produit.

## Pourquoi le Crossbolt avait disparu du catalogue

Le modèle PHG avait déjà reçu le master V280, référencé depuis les
[captures officielles du DLC Steam](https://store.steampowered.com/app/3189160/Predator_Hunting_Grounds_Feral_Predator/).
Le raccord V260 épinglait encore l’ancien master V275 et son ancienne empreinte.
Le contrôle strict refusait donc correctement ce raccord périmé.

Seul cet enregistrement V260 est actualisé vers le master V280 déjà installé,
son identifiant source `phg-feral-crossbolt-official-v280` et sa provenance
Steam. Identité de l’arme, famille `spear-gun`, prise, bouche de tir V280 et
conditions d’acquisition restent celles du modèle existant.

Les anciens **8 751 octets exacts** du JSON sont conservés dans
[le fichier historique](qa/bible-continuation-20261210/historical/officialArsenalReferenceLinksV260.before-crossbolt-v263.json)
avec [leur reçu de source et d’empreinte](qa/bible-continuation-20261210/historical/officialArsenalReferenceLinksV260.before-crossbolt-v263.receipt.json).
SHA-256 : `01ad4c28150b4b79427eb5d745156d0dc3e55409037eeb456fa2cd72bc648eb5`.
L’ancien master n’est pas réhabilité. La régression ajoutée refuse son
identifiant et son empreinte lorsqu’ils remplacent les pins V280.

## Vérification locale du candidat composé

Le 10 décembre 2026, de **19:22:30 à 19:22:44 UTC**, les suites ciblées passent
**22/22**, sans échec, cas ignoré ou annulation : six cas V263, dix V251 et six
V260. Elles couvrent les actions réelles de sélection, la normalisation sur
Classique/Super/Hornhead, l’indépendance de l’inventaire et de l’emport, le refus
d’une arme verrouillée, les sources périmées, les octets et l’alpha.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-references-v263.test.mjs tests/hunter-official-arsenal-v251.test.mjs tests/hunter-official-arsenal-references-v260.test.mjs
```

Le contrôle d’alpha conserve les résidus natifs 1/2 et distingue leur présence
du contour visible. Les trois masters restent inchangés. ESLint passe sur les
deux modules TypeScript concernés et les trois suites, sans diagnostic.

La recette Chromium locale, de **19:26:20 à 19:26:56 UTC**, exerce les trois fiches
dans les véritables composants de la Forge sur **Classique et Hornhead** :
choix en brouillon, confirmation, conservation du corps/de l’emport/de
l’inventaire, rechargement et restitution du choix. Les **six scénarios** et
**six captures** passent, avec **58 ressources**, **855 sources stables**,
aucune ressource manquante ni erreur de page.

La présentation utilise une copie d’inspection V260, désactive l’armure native
et conserve le gantelet sélectionné. Les six portraits extraits des captures
ont été ouverts pour la lecture technique : corps entier, pièce visible à la
main ou au poignet, absence d’armure séparée couvrant le raccord et contour
dans le cadre. Les JPEG originaux sont conservés. Le relevé distingue les
portraits WebP de lecture des captures originales.

Les preuves de cette recette restent locales dans
`outputs/qa-bible-continuation-20261210/` :
`sprites-v263-regressions-attempt03.*`, `sprites-v263-eslint.*`,
`sprites-v263-browser/latest-report.json`, `sprites-v263-pixel-audit.json`
et `sprites-v263-final-review.json`.
Cette mention ne prétend pas publier leurs octets ni attribuer ces résultats
à une nouvelle exécution GitHub Actions.

Le catalogue de ce candidat contient **407 références**, **59 raccords
d’arsenal**, **237 références seules**, dont cinq études, et **232 éléments
manquants**. Ce sont les résultats de la composition fondée sur d933 avec
V263 ; elle ne comprend pas les ajouts City V261/V262 de la PR 318.

## Recette reproductible publiée

Le port de la recette est livré dans
[le runner](../scripts/qa-official-arsenal-v263.mjs) et
[sa fixture](../tests/browser/official-arsenal-v263.fixture.tsx).
Les références, les six scénarios, la copie d’inspection et les assertions
de la recette locale sont conservés. Les chemins correspondent maintenant
aux dossiers normaux du dépôt ; Chromium utilise `CHROMIUM_PATH` si fourni,
sinon `chromium.executablePath()`, sans dépendance à l’ancien `/tmp/chromium`.

```bash
node scripts/qa-official-arsenal-v263.mjs
```

Ce port doit recevoir son propre reçu sur le candidat publié. La preuve locale
précédente n’est pas présentée comme l’exécution de ce nouveau chemin CI.

## Échecs conservés et limites

Le premier test a été arrêté avant les cas par trois manifestes absents de la
copie sparse. Le deuxième passage a réellement terminé avec le code 1 : il
exposait notamment le pont Crossbolt périmé et des ressources encore absentes.
Le statut du fournisseur avait tardé à le refléter ; le reçu terminal et la
réconciliation sont conservés sans requalifier cet essai en réussite.

La première recette navigateur échouait avant tout scénario : son ancien chemin
`/tmp/chromium` n’existait pas. Son rapport FAIL reste conservé. La relance
emploie le Chromium effectivement installé. Des commandes légères ont aussi
subi des arrêts 137 dans l’environnement initial de 2 Gio ; la preuve finale
est exécutée après migration vers 8 Gio. Ces interruptions ne remplacent pas
les échecs fonctionnels effectivement enregistrés.

Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent inchangés.
La lecture des portraits est une revue technique par l’agent, sans validation
artistique humaine. Les vues inversées utilisent le rendu existant ; elles
n’établissent pas de nouvelles surfaces canoniques. Toutes les animations,
les autres corps et un parcours complet de campagne ne sont pas couverts.
Aucun build global, admission d’inventaire, fusion ou déploiement n’est attesté
par ce seul lot.
