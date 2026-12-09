# Reprise — montage des poignets et lecture du gameplay

Date : 7 décembre 2026. Travail dans la branche isolée `feat/yautja-arsenal-continuation-20261207`.

## Montage de Viper

Le contrat `ProducedArsenalRegistration` accepte le champ optionnel `wristSide`, uniquement pour l’ancre `wrist-blades`. Les seules valeurs autorisées sont les chaînes exactes `left` et `right`. Les valeurs invalides écartent le visuel et son entrée du catalogue ; les anciens fichiers sans ce champ conservent leur montage droit historique.

| Modèle | Métadonnée | Os du rig | Profondeur |
| --- | --- | --- | --- |
| `viper-wrist-gauntlet-left-neca` | `left` | `armFrontLower` | 48 + ordre local des pièces |
| `viper-wrist-gauntlet-right-neca` | `right` | `armBackLower` | 31 + ordre local des pièces |

Le côté est anatomique : retourner le chasseur reflète son rig entier sans déplacer l’équipement sur l’autre bras. La rotation gauche suit l’axe coude–main de l’avant-bras avant. Le pivot du master se place au centre du même avant-bras, avec les décalages de morphologie déjà utilisés pour ce poignet. Les pièces ne reçoivent aucune échelle supplémentaire. Le gantelet droit et les anciens modèles gardent la matrice V145 existante.

Les mêmes fonctions de montage sont appelées par `HunterRigPreview` et par les deux peintres de chasse : corps standard et variantes utilisateur. Le boîtier complet d’un kit remplace le boîtier générique ou la pièce de gantelet native du même côté. La coque reste visible lorsque les lames se rétractent ; le mouvement reste géré par les articulations des pièces natives.

La profondeur droite historique est conservée, y compris pour les variantes utilisateur qui ont leur propre ordre de calques (torse à 25 dans la variante de test, lames historiques à 31). Cette reprise n’effectue pas de réorganisation générale des anciens corps.

Aucun changement de compilateur n’a été nécessaire : le compilateur recopie déjà `registration`. Le solveur de pièces reçoit la transformation de montage du visuel complet et conserve les coordonnées communes du master. Aucune recompilation de spec ou de catalogue n’a été lancée pendant ce travail UI/rendu.

## Actions et valeurs dans l’inspection

Le composant partagé `WeaponModelGameplayDetails` apparaît sur les fiches du catalogue et dans l’inspecteur des pièces. Il lit les fonctions déjà utilisées par le combat : `effectiveWeaponStats`, `resolveWeaponModelAttack` et `resolveWeaponModelGameplay`.

Les valeurs affichées suivent le modèle choisi et le niveau d’amélioration de la sauvegarde : dégâts, récupération, allonge, portée, vitesse du projectile, coûts d’énergie et d’endurance, munitions, chargeur/recharge, chauffe/refroidissement, déploiement, salves, contrôle de la cible et saignement selon le profil. Pour les armes à charge, les valeurs variables indiquent le tir simple puis la charge maximale. Le niveau d’amélioration et l’absence de bonus d’armure/situation dans ces valeurs sont indiqués. Le côté de montage apparaît aussi pour les modèles qui le déclarent.

Le composant n’ajoute ni multiplicateur de combat ni pouvoir de référence : il présente les valeurs de jeu existantes.

## Vérification

- `node --test tests/produced-arsenal-wrist-side.test.mjs` : **3/3 réussis**. Journal : `continuation-wrist-side-tests.log`.
- Le test de rendu exécute les fonctions Canvas extraites du vrai `HuntCanvas.tsx`, les vrais solveurs de rig/pièces et le rendu DOM React. Les effets cosmétiques et les bitmaps du corps sont remplacés par des enregistreurs ; les transformations des armes et leur ordre de dessin sont exécutés réellement.
- **64 cas équipés** : deux gantelets Viper, deux types de corps, quatre poses, deux orientations et deux états de déploiement. Chaque matrice de pièce est comparée entre DOM et Canvas. Les pivots, axes coude–main, échelles et boîtiers non dupliqués sont contrôlés.
- Les six morphologies historiques conservent leur matrice droite exacte, pour les kits complets et les lames sans coque.
- Le contrôle de données rejette aussi tableaux, objets, nombres, valeur nulle et côté utilisé sur une autre ancre.
- Les valeurs UI changent avec les améliorations et affichent charge complète, saignement et côté du Viper attendu.
- `node --test tests/produced-arsenal-aim.test.mjs` : **20/20 réussis**, incluant les trajectoires des armes existantes et la correspondance des bouches de tir DOM/Canvas.
- `git diff --check` sur les fichiers concernés : réussi.

La tentative de typecheck global avec la limite Node par défaut a épuisé le heap d’environ 2 Go ; elle ne vaut pas validation TypeScript. La vérification globale doit être relancée avec un heap adapté après les écritures parallèles de la famille `laser-mine`. ESLint n’est pas installé dans le `node_modules` de ce checkout.

## Limites artistiques

Les deux PNG Viper ont été inspectés pour confirmer leur axe source +X. L’affichage brut du PNG droit présente un voile coloré, mais les contrôles alpha effectués par la tâche principale indiquent que les grandes zones correspondantes sont transparentes. Aucun seuil destructif ni autre modification de pixels n’a été appliqué par cette tâche. L’inspection du composite final reste distincte des tests de matrices.

Le statut artistique des masters reste `generated-unvalidated` et `not-certified-1-to-1`. Les tests garantissent le montage et la cohérence des pièces disponibles ; ils ne certifient pas la fidélité de la projection générée aux références.
