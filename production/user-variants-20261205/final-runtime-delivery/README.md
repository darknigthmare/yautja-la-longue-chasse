# Vérification runtime finale — variantes natives et LOT15

**Contrôle terminé le 5 décembre 2026 : 131 tests réussis, aucun diagnostic TypeScript et ESLint réussi.** Ce dossier décrit l'état final après fusion LOT15, correction des canons, intégration du cadrage et correction des masques dans la véritable forge.

La base de fusion est `707b073067d8f2634534aff3f0d8daec131d52a7`. Le contrôle comprend les modifications du répertoire de travail au-dessus de cette base, notamment le correctif `GameClient`. Les empreintes des fichiers identifient précisément l'état vérifié ; les résultats ne sont pas attribués au seul commit de base.

## Résultats finaux

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Passage combiné de 13 fichiers de tests | **131/131 réussis**, aucun échec, abandon ou test ignoré | [Rapport](unit-tests.json), [journal TAP](unit-tests.log) |
| TypeScript 5.9.3 | **0 diagnostic** sur 11 entrées applicatives/fixture, 3 déclarations Next et leur graphe transitif de **2 673 fichiers** | [Rapport consolidé](code-verification.json), [journal](typescript.log), [empreintes des sources](typescript-sources.json) |
| ESLint | **Code de sortie 0** sur 20 fichiers concernés | [Journal](eslint.log) |
| Stabilité | Aucune source ni donnée vérifiée n'a changé pendant les passages ; empreintes encore identiques à la consolidation | Rapports JSON ci-dessus |

Le corps de `GameClient.tsx` et tous ses imports sont inclus dans le contrôle sémantique TypeScript. Les notes Babel sur la taille de `GameClient.tsx` et `HuntCanvas.tsx` sont informatives ; ESLint n'a émis aucun diagnostic de règle.

## Corrections couvertes

### Canons natifs complets

Les 15 canons `user-ref` contiennent leur propre embase. Ils n'ajoutent plus les quatre supports historiques concurrents. Leur pivot natif est attaché à l'épaule côté tir, à l'origine de l'os `armFrontUpper` — point de référence `(161, 126)` — et suit la largeur réelle de chaque personnage. Ce point reste fixé au torse quand le bras tourne. L'orientation reste celle du canon `casterCannon`.

`producedArsenalCasterRegistration` applique la même translation au rendu DOM, au rendu Canvas et à la projection de la bouche de tir. La visée conserve donc son origine réellement dessinée. Le canon complet passe derrière le torse et la tête, à la profondeur 24. Les modèles historiques conservent leur enregistrement et leur ordre antérieurs, y compris le traitement spécifique de Boar.

Les tests vérifient **540 combinaisons internes** : 15 canons, six poses, deux sens et trois angles. Ils comparent le pivot effectivement dessiné à l'épaule, les matrices DOM/Canvas, la bouche projetée et le véritable ordre de peinture Canvas. Ce nombre décrit des cas à l'intérieur des 131 tests ; il ne s'y additionne pas.

### Cadrage d'inspection LOT15

La caméra `contain` mesure les rectangles complets réellement rendus, notamment chaque pièce anatomique et chaque arme native, après leurs transformations. Elle cadre l'ensemble dans le panneau d'inspection sans réduire les dimensions enregistrées de l'arme. Le canon ref10 conserve donc sa taille native de 127.

La fixture d'inspection utilise un panneau de 384 × 576 pixels et attend que la caméra soit prête. Les personnages Homeworld et les autres scènes gardent le cadrage par défaut : leurs matrices, leur échelle et leur contact au sol restent inchangés. Les tests comparent les transformations des pièces des 29 variantes sur six poses dans les deux sens et contrôlent les canons dans des panneaux étroits et larges.

### Masque réellement sélectionné dans la forge

`hunterAppearanceHasMask` consulte la pièce native sélectionnée quand une variante est active, y compris son retrait explicite. Pour un personnage historique, il conserve la règle du biomask historique.

Les deux aperçus de `GameClient`, leurs commandes de masque et les six réinitialisations après confirmation ou chargement utilisent cette règle. Choisir une variante masquée sur un ancien profil sans biomask ne masque donc plus son équipement natif dans la forge. Les tests exécutent les expressions JSX et le véritable handler de confirmation : un refus d'écriture conserve l'état affiché et ne présente pas le changement comme enregistré.

## Restauration des entrées du checkout

L'ajout de `GameClient` au graphe sémantique a révélé cinq manifests JSON historiques absents du checkout partiel, causant huit diagnostics. Leurs octets exacts ont été restaurés depuis le commit de fusion, sans remplacement synthétique ni modification d'index. Le [relevé de restauration](restored-manifests.json) conserve chemins, tailles et empreintes.

Seul TypeScript a été répété après cette restauration et s'est terminé sans diagnostic. Le [diagnostic initial](sparse-missing-inputs/typescript.log) et son [rapport initial](sparse-missing-inputs/code-verification.json) restent archivés séparément. Le [résultat brut du second passage](typescript-repeat-result.json) est conservé également. Les 131 tests et ESLint n'ont pas été relancés pour cette restauration.

## Reproduction et portée

```sh
USER_VARIANTS_GIT_HEAD=707b073067d8f2634534aff3f0d8daec131d52a7 node --max-old-space-size=6144 production/user-variants-20261205/final-runtime-delivery/verify-code.mjs
```

La commande exacte des 13 suites figure dans `unit-tests.json`. TypeScript et ESLint s'exécutent dans des processus successifs pour libérer le graphe du compilateur avant le lint.

Les rapports antérieurs dans `final-runtime/` et les étapes de correction des canons conservent leurs dates et leur périmètre d'origine. Leurs nombres ne sont pas additionnés aux résultats de ce dossier. Les recettes navigateur et l'examen visuel sont consignés séparément, notamment dans `final-weapon-browser-delivery/`.

Cette vérification porte sur les contrats de code et de comportement ciblés. Elle ne constitue pas une compilation complète du dépôt, une partie de chasse achevée ou une certification artistique de fidélité 1:1.
