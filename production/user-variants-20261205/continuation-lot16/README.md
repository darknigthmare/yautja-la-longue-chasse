# Variantes Yautja — reprise et continuation sur LOT16

## Livraison

Cette livraison reprend les travaux locaux de la série « Intégration variantes Yautja » et les raccorde à la branche de personnalisation LOT16. La récupération complète de l’état précédent a produit l’arbre distant `601112dbb6befa1fc8d22a2c99cc081348f46fcb`, identique à l’arbre du commit local `c813407af93d665ae0023ff71edbc135f4a88237`. Le commit distant de récupération est `f44b26a74efe45d42ee5ea1231395a3feaa2feb5`.

La continuation conserve la base LOT16 `d351b99fe70e43692714ef9e720a93b8c1b62eca` de la PR #257. Les personnages sont accessibles dans **Personnalisation → Variantes** ; leurs armes s’équipent depuis l’arsenal avec les règles de progression et de capacité existantes.

| Contenu actuel | Nombre |
|---|---:|
| Références utilisateur originales | 19 |
| Personnages complets | 29 |
| Segments anatomiques | 435 |
| Pièces d’équipement | 404 |
| Pièces modulaires de personnage | 839 |
| Armes associées aux variantes | 49 |
| Entrées du catalogue d’arsenal commun | 94 |
| Images natives du catalogue d’arsenal | 113 |

## Changements visibles

### Deux protections de pieds rétablies

La référence 11 et son kit équipé montrent deux plaques argentées sur les cous-de-pied, omises dans l’assemblage antérieur. Deux sprites indépendants les rétablissent sur `footBack` et `footFront`, avec une échelle uniforme, leurs propres positions et le retrait indépendant dans l’éditeur. Les doigts et griffes ne font pas partie des plaques.

Les deux PNG 1254 × 1254 conservent leurs octets natifs, y compris leur transparence. Le nouveau chemin `preserveNativeCanvas` du constructeur utilise les contours visibles uniquement pour le placement. Il refuse un recadrage, un polygone, une rotation ou un traitement d’alpha sur ces sources. Les faibles pixels d’alpha de bord sont conservés ; la boîte de placement utilise alpha > 16.

[Prompts et empreintes des générations](generation-review.json) · [Conservation des éléments précédents](preservation.json) · [Assemblage actuel](../../../public/assets/user-variants/ref11-silver-reference-sheet/full.png).

### Masque réellement porté

L’action de mission, le HUD, le verrouillage plasma et le chargement des checkpoints se basent sur le masque réellement disponible dans l’apparence chargée. L’ancien biomask sous-jacent ne bloque plus le retrait d’un masque natif et ne crée plus de masque invisible sur une variante dont le masque a été retiré.

### Réessayer les pièces sans perdre le personnage

En cas d’échec de chargement, l’aperçu conserve la sélection et propose « Réessayer les pièces ». L’aperçu cadré, l’acteur du monde natal et l’inspecteur retrouvent leur personnage sans recharger la page. Seules les erreurs des pièces actives sont réinitialisées.

### Compatibilité avec la personnalisation LOT16

Cleopatra, l’arc PHG, le canon plasma porté et le raccord de sa flèche sont conservés. Les 45 entrées et 64 images de l’arsenal LOT16 restent identiques. Les 837 anciennes pièces modulaires gardent leurs métadonnées et PNG ; seules les deux nouvelles plaques et l’assemblage complet de ref11 complètent le personnage.

## Vérification de cette continuation

- [Tests runtime](runtime-verification.json) : **170 tests réussis dans 19 fichiers**, aucun échec ou test ignoré, entrées stables pendant la passe. Les tests exécutent les chemins de sélection, de sauvegarde, de tir, de visée, de masque, de cadrage et de composition.
- [Parcours navigateur](browser/verification.json) : **10 scénarios réussis**, 29 personnages chargés, 839 pièces, 120 combinaisons de poses et d’orientations sur dix personnages. Aucune erreur JavaScript ni ressource manquante non provoquée. Les retraits des deux nouvelles plaques persistent dans la campagne et le monde natal.
- [Reprise après panne](browser/verification.json) : les trois aperçus récupèrent leurs images et la même sélection sans rechargement du document, vérifié par `performance.timeOrigin`.
- [Revue visuelle](browser/visual-review.json) : 20 captures examinées parmi 298 captures de la passe. Les plaques suivent les pieds au repos, en course et en saut dans les deux orientations ; les griffes restent visibles.
- [Préservation](preservation.json) : les 19 références et 49 armes ont les empreintes attendues ; les 837 anciennes pièces et les 45 entrées / 64 images de LOT16 sont inchangées. Les deux PNG publics ajoutés correspondent exactement aux sources natives.
- [TypeScript ciblé](targeted-typescript.json) : zéro diagnostic sur les 11 racines sémantiques et la syntaxe des 2 673 sources chargées, sans stub ni remplacement des imports. [ESLint](code-verification.json) : les 22 fichiers sélectionnés passent en lots de deux. Les premières tentatives globales interrompues pour mémoire ou effectuées avec cinq manifestes historiques omis du checkout partiel restent archivées ; une validation sémantique de tous les corps des dépendances n’est pas revendiquée.

Reproduire les contrôles :

```bash
node production/user-variants-20261205/continuation-lot16/verify-runtime.mjs
node --max-old-space-size=3072 production/user-variants-20261205/continuation-lot16/verify-typescript-targeted.mjs
python3 scripts/build-produced-arsenal-manifest.py --check
```

Le runner navigateur `scripts/qa-user-hunter-variants.mjs` permet de refaire le parcours avec `USER_VARIANTS_REPORT_DIR` et un Chromium indiqué par `USER_VARIANTS_BROWSER_PROVIDER` ou `USER_VARIANTS_CHROMIUM_PATH`. Ses composants et son sérialiseur sont ceux du jeu ; la fixture ouvre son propre inventaire pour les essais, sans modifier les déblocages de la campagne réelle.

## Portée artistique et limites

Les images restent `generated-unvalidated` ; aucune validation humaine de fidélité 1:1 n’est attribuée par ces contrôles. Les sources visibles guident la reproduction ; les parties cachées restent des reconstructions. La nouvelle géométrie des plaques est contrôlée dans le montage, mais leurs micro-usures ne constituent pas une copie pixel à pixel de la référence.

Le rig frontal existant fait se croiser fortement les jambes dans la phase de course examinée. Ce lot n’ajoute pas de nouvelles images de locomotion. Le cadre fixe du Canvas de comparaison coupe certaines extrémités dans les sauts larges ; l’aperçu DOM avec cadrage `contain` montre le personnage entier. Ce constat concerne la fixture, sans établir un défaut du Canvas de mission.

La validation couvre les composants, les règles ciblées et les parcours décrits. Elle ne constitue pas un parcours complet de campagne, un build global Next, une qualification de performances ou un déploiement de production.
