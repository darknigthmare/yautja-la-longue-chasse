## Pourquoi

Les variantes issues des 19 références utilisateur étaient encore locales. Cette PR récupère le lot complet et le raccorde au LOT16 de #257 pour utiliser les personnages et leurs pièces dans la personnalisation, la chasse et le monde natal.

## Contenu

- **29 personnages complets et 839 pièces modulaires** : 435 segments anatomiques et 404 équipements. Ensembles, retrait des pièces, mélange de variantes et sauvegarde utilisent les composants de production.
- **49 armes associées** raccordées à l’arsenal. Les 45 entrées et 64 images existantes de LOT16 sont conservées ; le catalogue commun atteint 94 entrées et 113 images.
- **Deux plaques de pieds ref11 ajoutées** d’après la référence et son kit équipé. PNG RGBA indépendants, copiés octet pour octet, retirables et sauvegardés séparément. Le placement compense leurs marges transparentes et laisse les griffes visibles.
- **Masque en mission corrigé** : commande, HUD, verrouillage plasma et checkpoints suivent la pièce réellement disponible. L’ancien masque sous-jacent ne bloque plus le contrôle et ne crée plus de masque invisible.
- **Reprise après échec de chargement** : « Réessayer les pièces » restaure les aperçus sans recharger la page ni perdre la sélection.
- **Récupération complète** : références originales, kits générés, pièces séparées, manifestes, code, tests et rapports inclus. L’arbre distant `601112dbb6befa1fc8d22a2c99cc081348f46fcb` est identique à l’arbre local de `c813407`. Commit de récupération : `f44b26a74efe45d42ee5ea1231395a3feaa2feb5`.

## Vérification

- **170 tests ciblés réussis dans 19 fichiers**, entrées stables et aucun test ignoré.
- **10 parcours navigateur réussis** : 29 personnages, 839 pièces et **120 combinaisons de poses et orientations sur dix personnages**, sans erreur JavaScript ni ressource manquante non provoquée.
- Retrait indépendant des nouvelles plaques, sauvegarde/recharge, restitution dans le monde natal et restauration du personnage complet vérifiés.
- Reprise sans rechargement du document vérifiée dans trois aperçus, avec conservation de la sélection.
- **20 captures examinées visuellement** parmi 298 captures de la passe.
- **TypeScript ciblé : zéro diagnostic**, sémantique sur 11 racines et syntaxe du graphe réel de 2 673 sources ; **ESLint réussi sur 22 fichiers**.
- Les 837 anciennes pièces gardent leurs métadonnées et PNG. Les 19 références, les 49 armes et les données de LOT16 ont les empreintes attendues. Le constructeur officiel valide les 113 PNG d’arsenal.

## Documents

- [Livraison et utilisation](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feat/user-reference-variants-lot16-20261205/docs/USER_REFERENCE_VARIANTS_20261205.md)
- [Dossier de continuation et limites](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feat/user-reference-variants-lot16-20261205/production/user-variants-20261205/continuation-lot16/README.md)
- [Rapport consolidé](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feat/user-reference-variants-lot16-20261205/production/user-variants-20261205/continuation-lot16/verification.json)
- [Ref11 avec ses deux plaques de pieds](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feat/user-reference-variants-lot16-20261205/public/assets/user-variants/ref11-silver-reference-sheet/full.png)

## Portée

PR en brouillon, ciblant `feat/customisation-arsenal-lot08` (#257). Les ressources restent `generated-unvalidated`, sans certification artistique humaine de fidélité 1:1. Les zones cachées restent des reconstructions. Le rig frontal conserve ses limites de croisement des jambes ; ce lot n’ajoute pas de nouvelles images de locomotion. Le cadre fixe du Canvas de comparaison coupe certaines extrémités de sauts larges ; l’aperçu DOM avec cadrage contient le personnage entier.

La vérification sémantique TypeScript porte sur les 11 racines, avec de vrais imports. Les tentatives sur tous les corps des dépendances ont été interrompues par la mémoire et restent archivées comme incomplètes. Aucun parcours complet de campagne, build global Next ou déploiement n’est revendiqué.
