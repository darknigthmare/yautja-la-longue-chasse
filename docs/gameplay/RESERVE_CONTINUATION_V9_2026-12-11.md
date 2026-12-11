# Réserve V9 — animaux natifs des Isles et continuité de capture

## Point de reprise

Reprise du 11 décembre 2026 de « Interface de chasse Réserve 6-Old », sur la PR
314 et sa branche `codex/reserve-loadout-deployment-20261210`. Le point publié
précédent est `d51d165e76fbd6731d8d6d38e4ee7270bc70e909` (V8). Les preuves V8
restent attachées à ces sources. Cette continuation possède ses propres recettes
et empreintes ; une réussite ancienne ne qualifie pas les nouveaux raccords.

Le travail porte sur les animaux natifs, leur présentation dans la chasse source,
le registre de stase, le largage, le terrain et le retour. La refonte du pupitre,
des grandes cartes et de la séquence orbitale appartient au chantier parallèle
de la PR 324 ; ce document n'en déclare pas la livraison.

## Intention de jeu

Une prise doit garder son identité depuis la rencontre jusqu'au caisson, puis
pendant une nouvelle chasse et son retour. Son gabarit visuel doit rester cohérent
avec le modèle déjà présent sur sa planète. Le chargement progressif d'un angle
de vue ne suspend pas la simulation lorsque sa représentation de secours est
disponible. Les ressources nécessaires pour lire le terrain et le transport
continuent à conditionner le départ.

Une proie immobilisée ou placée en stase reste vivante. La présentation de cet
état n'utilise plus la cellule de mort de l'ancien terrain. Le résultat réel de
la chasse détermine toujours le statut, les coûts, les munitions, la preuve de
capture et les droits d'admission à bord.

## Lot graphique effectivement raccordé

| Espèce | Longueur native | Sources admises |
| --- | ---: | --- |
| Ours brun | 2,2 m | `isles-fauna-v1/ours-brun` |
| Loup | 1,5 m | `isles-fauna-v1/loup` |
| Cerf | 2,0 m | `isles-fauna-v1/cerf` |
| Sanglier | 1,4 m | `isles-fauna-v1/sanglier`, `isles-verdant-v1/sanglier` |
| Jaguar | 1,9 m | `isles-fauna-v1/jaguar`, `isles-verdant-v1/jaguar` |
| Crocodile | 3,6 m | `isles-fauna-v1/crocodile`, `isles-verdant-v1/crocodile` |
| Lion | 2,4 m | `isles-fauna-v1/lion` |
| Buffle | 2,8 m | `isles-fauna-v1/buffle` |

Les **huit modèles et seize PNG transparents** correspondent donc à **onze
profils exacts**. Le profil et le trois-quarts proviennent de deux caméras
orthographiques sur les GLB existants. Le générateur conserve textures,
géométrie, normalisation et dimensions natives. Le manifeste enregistre les
empreintes GLB/PNG, les rectangles de découpe, le pivot de l'origine au sol et
l'échelle de projection.

Le portrait du registre et les scènes isométriques choisissent le trois-quarts.
Le Canvas de chasse source et les scènes latérales choisissent le profil. Le
retournement horizontal suit la direction du déplacement ; il ne constitue pas
une nouvelle vue ni une nouvelle variante.

Sur le terrain, la présentation utilise **60 unités de monde par mètre natif**.
La taille relative des animaux est ainsi préservée dans les deux vues. Les
proxies de collision et les statistiques existants sont conservés : ce lot
corrige l'échelle de l'image, il ne rééquilibre pas les contacts ou les dégâts.
En trois-quarts, les appuis proches peuvent se trouver sous le pivot projeté,
qui reste au centre de l'empreinte au sol.

Le placement des étiquettes et la découpe des transports voisins utilisent une
enveloppe calculée depuis le véritable rectangle de sprite, son pivot, son
échelle, son miroir et l'inclinaison de la dépose. Cette enveloppe comprend les
appuis sous l'origine projetée. Elle ne déplace ni le corps ni le transport.
Le cas de régression est un groupe de huit animaux sur un écran de 390 × 600 :
avant correction, l'étiquette du sanglier couvrait 302 pixels alpha du crocodile,
dont 224 opaques ; le rendu corrigé ne présente plus cette intersection.

La provenance détaillée, la planche et la reproduction sont dans
[`production/reserve-isles-v9-20261211/README.md`](../../production/reserve-isles-v9-20261211/README.md).

## Association et chargement

L'association vérifie source, identifiant de définition, modèle, URL GLB et
longueur native. Une surcharge de taille, de texture, d'orientation ou de kit
non prévue n'est pas assimilée à ce lot. Un nom voisin ne suffit pas : puma,
morse et espèces originales ne reçoivent pas les pixels du jaguar ou du buffle.

Les deux PNG sont des améliorations de présentation facultatives. La source
procédurale précédente demeure le repli requis. Le Canvas et les écrans DOM
attendent son chargement effectif, puis remplacent l'image lorsque le PNG est
disponible. Un PNG lent ou absent ne bloque donc pas une capture ou un largage
si le repli requis est chargé. Ce repli reste graphiquement générique ; il ne
prétend pas fournir les détails anatomiques du nouveau modèle.

Le contrôle des ressources du terrain réunit les exigences explicites de la
scène et les images observées. Seules les deux URL locales précisément
enregistrées pour ces animaux sont facultatives. Un sol, un vaisseau, une caisse,
un support ou une image étrangère à ce lot reste requis. Une exigence explicite
de la scène gagne toujours, même si son URL figure aussi dans une présentation
facultative.

Le chargement d'une image ne commande ni tick, ni sauvegarde, ni résultat de
capture. Le même individu et sa preuve continuent à travers le rechargement,
l'admission en stase, le départ, la recapture et le retour. Les protections des
personnages uniques et des objectifs de quête ne sont pas élargies.

## États vivants et animations restant à produire

Les huit GLB sources ne contiennent ni skin ni animation. Les deux exports de
chaque espèce sont des **poses fixes**. Ils ne constituent pas des cycles de
marche, de course, d'attaque, d'impact, de contention, de stase ou de mort. Les
indicateurs de captivité suivent le statut vivant ; le manifeste indique
explicitement l'absence de pose dédiée.

Le terrain historique est raccordé au même composant de présentation. Sur les
planches existantes à six cellules, l'immobilisation et la stase sélectionnent
la cellule vivante, tandis que la mort seule sélectionne la dernière cellule.
La réduction des mouvements garde cette distinction.

Le statut artistique des nouveaux exports reste `human-review-pending`.
L'inspection technique garantit la présence des silhouettes et la conservation
des sources ; elle ne vaut ni validation artistique humaine ni certification
canonique à une référence cinématographique.

## Validation et limites des preuves

Les nouvelles régressions couvrent l'identité exacte, la projection, les deux
moteurs de rendu, le préchargement natif, les ressources obligatoires et les états
vivants du terrain historique. Une recette navigateur dédiée joue le parcours
réel du jaguar avec les composants de production et le writer de sauvegarde
canonique. Elle ne remplace pas une navigation complète dans `GameClient`.

Les résultats, commandes, captures et empreintes de cette continuation sont
conservés dans `docs/qa/reserve-continuation-v9-20261211/`. Les tentatives qui ont
détecté des défauts sont identifiées séparément et ne sont pas requalifiées.
Les contrôles CI, l'inventaire runtime officiel et l'état de déploiement sont
rapportés avec leurs identifiants propres. La présence de cette entrée dans la
page développeur n'annonce pas à elle seule une fusion ou un déploiement.

## Suite du périmètre

- Produire et jouer les cycles d'animation des huit espèces, avec poses vivantes
  de contention/stase et transitions vers le retour.
- Poursuivre les autres espèces des Isles uniquement à partir de leur véritable
  modèle, sans réaffectation approximative d'une silhouette déjà exportée.
- Compléter les silhouettes natives Homeworld qui restent distinctes de ce lot.
- Vérifier l'ensemble des nouvelles tailles dans les compositions denses,
  particulièrement les pieds et les étiquettes en projection trois-quarts.
- Réunir ensuite la qualification de ce lot et celle du chantier parallèle des
  cartes, du pupitre et de l'insertion orbitale.

Fiche de relecture culturelle : **référence** — faune terrestre déjà présente
dans les Isles du projet ; **point de vue** — chasseur observant la même prise
au sol et à bord ; **usage du clan** — systèmes de réserve et de capture
existants ; **geste lisible** — immobilisation, transport et libération d'un
individu vivant ; **conséquence** — aucune règle d'honneur ou permission de
capture nouvelle n'est déduite d'un simple changement d'image.
