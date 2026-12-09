# Raccord des pièces indépendantes — série 02

La fusion LOT16 conserve les modèles d’armes déjà raccordés aux variantes et ajoute l’arc PHG, sa flèche en visée et le canon plasma porté. Le catalogue combiné au moment de cette fusion comporte 113 visuels et 94 modèles d’équipement. Ces comptes précèdent la production de la série 02.

## Données acceptées

Le catalogue `userHunterVariants.json` garde `schemaVersion: 1`. Un tableau facultatif `accessoryCollections` décrit les propriétaires de pièces qui ne possèdent pas de corps complet :

```json
{
  "id": "series02-mask-sheet",
  "name": "Biomasks de la planche de référence",
  "referenceId": "series02-mask-source",
  "referenceSrc": "/assets/user-variants/series02-mask-sheet/reference.webp",
  "artStatus": "generated-unvalidated",
  "fidelityNote": "Description des différences et des détails reconstruits."
}
```

Chaque pièce utilise l’identifiant de collection dans `variantId`, tout en gardant le contrat habituel `id`, `slot`, `src`, `bone`, `placement`, `z` et `removable`. Une collection ne peut fournir que de l’équipement amovible ; elle ne crée aucun ensemble anatomique sélectionnable. Les identifiants en double, les sources hors des chemins autorisés et l’injection d’un segment anatomique sont rejetés.

Les pièces s’enregistrent dans `appearance.userVariant.partOverrides`, comme celles des autres personnages. Les calculs DOM et Canvas utilisent le même résolveur. Une pièce de collection est enregistrée dans le bind historique de 256 × 384 ; ses coordonnées ne doivent donc pas être exprimées dans le bind d’un autre personnage. Le masque suit ensuite la tête du personnage sélectionné.

L’emplacement amovible `neck-wrap` (« Étoffe d’épaule ») suit le torse, au plan 66. Il permet de séparer l’étoffe au cou de la cape arrière et du plastron, en conservant la peau visible. Les trois pièces peuvent être retirées ou remplacées indépendamment. Le constructeur série 02 ajoute son mapping uniquement au module d’export importé ; les tables d’emplacements du constructeur historique restent inchangées.

`chest-accent` (« Plaque pectorale ») et `cables` (« Faisceau de câbles ») suivent aussi le torse, au plan 45. Ils gardent leurs sélecteurs et leur persistance propres, sans remplacer le plastron ou la cape.

Les protections `upper-arm-armor-back/front` (« Armure de bras arrière/avant ») suivent respectivement les deux bras supérieurs, au plan 43. Elles se retirent indépendamment des épaulières et des avant-bras. Les cinq nouveaux emplacements partagent le même contrôle de retrait, de conservation des autres pièces et de sauvegarde.

Une variante peut aussi déclarer `mountStudy: { name, src, fidelityNote }`. Cette image est visible sous « Étude de monture » et n’entre pas dans les pièces, les collisions ou la sauvegarde du chasseur. Ce raccord ne déclare aucune monture jouable. Le passage à un personnage sans étude retrouve une comparaison disponible.

## Vérification réalisée

- Fusion : **67 tests réussis** dans six fichiers, avant l’extension des collections.
- Extension : **41 tests réussis** dans trois fichiers, y compris les trois nouveaux scénarios de collections, de sauvegarde et de monture. Ce nombre recoupe les tests de fusion et ne s’y additionne pas.
- Les six poses DOM et Canvas et les deux orientations utilisent désormais un masque autonome dans la fixture. La sauvegarde est écrite et relue avec le vrai sérialiseur de campagne.
- ESLint ciblé : aucune erreur ni avertissement sur les quatre sources/tests/scripts contrôlés.
- TypeScript ciblé : zéro diagnostic sur quatre racines et 1 587 sources/déclarations chargées. Ce contrôle n’est pas un build global ni une vérification sémantique complète de tous les sous-systèmes importés.

Le runner `scripts/qa-user-hunter-variants.mjs` contrôle également les collections et les études lorsque les images réelles sont installées. Il vérifie le choix des pièces, leurs sources dans les deux scènes, la sauvegarde après rechargement et l’ouverture de la vue de monture sans changer le personnage. Les journaux initiaux de ce dossier concernent les tests de code et le typage, avec des fixtures pour les nouveaux accessoires. La passe complémentaire sur les masques natifs est détaillée ci-dessous ; la revue des corps série 02 reste distincte.

### Passe navigateur des masques natifs

Les résultats complémentaires sont dans `../browser-masks-final/verification.json` : **10 scénarios réussis** dans Chromium **153.0.8010.0**, sur les **11 masques natifs réellement reçus**, avec le personnage historique `ref11-silver-reference-sheet`. Les six poses et deux orientations portent sur ce corps de contrôle ; chaque masque est sélectionné, vérifié dans le DOM et le monde natal, puis sauvegardé et rechargé. Cette passe ne qualifie pas les corps série 02 encore non compilés à son lancement.

Le dessin « Predator Skull » reste absent après refus de génération. Son identifiant figure dans `masks/manifest.json` sous `missing`, sans pièce sélectionnable. Les noms et les différences visuelles des autres masques restent liés à la planche d’origine.

Deux essais antérieurs sont conservés : le premier a révélé un sélecteur incorrect du banc navigateur, corrigé ; le second a rencontré un combistick historique absent du checkout partiel. Le fichier a été restauré avec le blob exact `60b011d2ff3a100405378a936a2169909228b767`, sans remplacement graphique. Le reçu est dans `checkout-restoration.json`. La passe finale ne signale aucune ressource manquante ni erreur JavaScript.

## Fichiers modifiés

- `app/game/userHunterVariants.ts`
- `app/game/UserHunterVariantEditor.tsx`
- `app/game/UserHunterVariantEditor.module.css`
- `tests/user-hunter-variants.test.mjs`
- `scripts/qa-user-hunter-variants.mjs`

Les collections n’ajoutent aucun déblocage, aucune statistique de combat ni nouvelle sauvegarde de production.

## Export de la série 02

`scripts/build-user-variants-series02.py` importe l’extracteur historique en lui donnant les sources de la série 02. Il n’appelle jamais son agrégateur historique. Les lignes des autres séries, les armes précédentes et leur ordre sont conservés par comparaison d’identifiants et d’empreintes des objets JSON. La première agrégation fige `baseline-retention.json` : 29 variantes, 837 pièces, 113 images d’arsenal et 94 modèles d’équipement.

```sh
python scripts/build-user-variants-series02.py --only series02-bronze-archer
python scripts/build-user-variants-series02.py --aggregate-only
python scripts/build-user-variants-series02.py --check
```

`--only` accepte plusieurs occurrences ou des identifiants séparés par des virgules. `--no-aggregate` exporte les pièces sans modifier les catalogues du jeu. `--detect` fournit les boîtes de composants comme aide de calage. `--check` vérifie sans modifier les catalogues l’agrégation, la conservation de la base et les empreintes des fichiers réellement utilisés. Un changement du kit, du layout, d’une sous-couche ou d’un équipement source impose sa recompilation.

Les masques sont lus depuis `masks/manifest.json` : leurs fichiers natifs ne sont pas redimensionnés ou découpés. Les placements du masque utilisent une échelle uniforme. Un élément déclaré manquant ne devient pas une pièce sélectionnable. La portion d’arme à feu coupée sur la référence du chasseur bleu cornu ne peut pas recevoir une arme complète inventée : cette registration est explicitement refusée.

Les tests `tests/user-hunter-variants-series02.test.mjs` portent sur les fichiers réellement installés, leurs octets, alpha, proportions, sauvegarde, transformation de tête et conservation des catalogues. Le rapport d’agrégation énumère séparément les corps encore non compilés ; un contrôle technique réussi ne les déclare pas terminés.

### Rectangles explicites et silhouettes jointes

L’exporteur historique contient un correctif isolé : les champs `full` et `body` explicitement fournis ne déclenchent plus l’évaluation immédiate d’un composant de secours absent. Cela permet d’exporter les kits dont les silhouettes se touchent. Le test de régression effectue réellement l’export dans un dossier temporaire avec un puis zéro candidat pleine hauteur : les 15 segments sont présents et la reconstruction RGBA reste exacte. Sans rectangles de revue, le même kit est toujours refusé. Ce correctif n’a pas reconstruit les assets historiques.

## Dernière publication historique et contrôle des données finales

La continuation historique `2c54585584c4a1fcf20ea74f4330f3c504234106` (tree identique à la publication `5627493e47a7d757a4066da1f2fd59608a7f51db`) a été fusionnée avant la passe finale. Elle apporte les contrôles du biomask en mission, la cohérence des checkpoints, la relance d’un chargement de pièce et les deux protections natives des pieds de ref11. Les 454 chemins de sa modification ont été comparés : 449 ont exactement le même blob et cinq contiennent une fusion intentionnelle avec les extensions série 02 ; aucun chemin n’est perdu. Les détails figurent dans `latest-prior-preservation.json`.

La baseline d’origine est conservée intégralement dans `../baseline-retention-before-latest-prior.json`. Sa révision documentée protège désormais **29 variantes, 839 pièces, 113 images d’arsenal et 94 modèles d’équipement**. Seuls les deux pieds ref11 sont ajoutés ; sur la variante ref11, les identifiants par défaut et la note de fidélité reprennent la nouvelle publication. Les 837 anciennes pièces restent identiques, comme l’ordre relatif de toutes les lignes préexistantes. Ce contrôle figure dans `latest-prior-baseline-update.json`.

L’agrégation reçue contient **16 nouveaux personnages, 240 segments anatomiques, 224 équipements amovibles, 16 modèles d’armes, 11 masques natifs et deux études de monture**. `series02-red-marked-blades` et `series02-radiant-dreads` restent indiqués comme absents ; ils ne sont pas déclarés intégrés. Le masque Predator Skull reste également absent.

La vérification après agrégation comprend **52 tests réussis**, zéro diagnostic TypeScript sur les quatre racines concernées et aucune erreur ESLint sur les huit fichiers contrôlés. Les preuves sont `final-runtime-tests.log`, `final-catalogue-check.json`, `final-typescript.json` et `final-eslint.log`. Le typage charge explicitement les déclarations Next officielles installées, car le checkout partiel ne contient pas le fichier généré `next-env.d.ts` ; ce n’est toujours pas un build global de production. La nouvelle passe navigateur est documentée séparément de ces tests.

La passe finale `../browser-final/verification.json` est **PASS** : **12 scénarios, 192 combinaisons de six poses et deux orientations pour les 16 nouveaux corps, 428 captures**, Chromium **153.0.8010.0**, aucune erreur JavaScript et aucune ressource manquante. Elle contrôle aussi les 11 masques natifs, les deux études de monture, les pieds historiques ref11, la sauvegarde et l’arme associée. La panne simulée du torse bronze est récupérée sans recharger le document dans les trois aperçus (rig, monde natal et éditeur), avec sélection conservée.

La revue visuelle `../browser-final/visual-review.json` couvre les 16 silhouettes au repos et 14 captures de mouvement choisies. Aucun nouveau défaut d’assemblage bloquant n’y a été observé. Les mouvements restent ceux d’un rig 2D de pièces frontales, avec étoffes attachées aux bones ; la passe ne certifie pas la fidélité artistique 1:1, toutes les vues cachées ou une mission entière jouée.
