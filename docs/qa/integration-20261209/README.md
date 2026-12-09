# Intégration de 25 PR — 9 décembre 2026

Cette fiche décrit la préparation locale issue des 25 têtes de PR recensées, et les corrections apportées à leur combinaison. Elle ne constitue pas encore une fusion sur `main` ni une validation de production. Les révisions complètes et les résultats effectivement obtenus sont dans [verification-prepublication.json](verification-prepublication.json).

## Ce qui a changé

Les six têtes nouvelles par rapport à `b0c64bb…` sont #267, #270, #290, #292, #294 et #295. Les autres 19 têtes sont déjà présentes dans son ascendance. Les fusions locales conservent les fonctions d’abordage, de Medicomp, les corps modulaires, les pigments, le camouflage, les armes et les sauvegardes. Une revue indépendante a ensuite corrigé deux raccords physiques : signature d’équipement du sac Feral et signature vivante de la nouvelle pose captive V17.

L’atelier médical sélectionne d’abord une blessure traitable. Le rapport d’une chasse régionale attend désormais l’acquittement de sa sauvegarde ; ses réessais ne doublent pas les gains et ne remplacent pas une progression sociale plus récente. Les règles médicales conservent les soins essentiels gratuits, le poste physique, le consentement à l’électif et une défiance de clan locale, distincte de l’honneur, du rang et du statut Bad Blood.

L’audit V24 distingue les fichiers absents de Git des fichiers simplement non matérialisés par un checkout partiel. Les 487 images de 475 masques ont été décodées ; les anciens «442 manquants» étaient un faux diagnostic. Le nouveau classeur conserve les 68 lignes de campagne et ajoute dix priorités avec leurs preuves et limites.

## Preuves disponibles

- [Audit, Bible, Excel et dix priorités](../../audit-global-20261209/README.md).
- [Panneau médical et portée de sa recette](../../gameplay/evidence/prosthetics-triage-20261209/verification.json).
- [Retour régional et écritures incertaines](../../gameplay/homeworld-region-return-v1.md).
- [Signatures physiques après fusion](../../gameplay/physical-signatures-integration-v1.md).
- [Corrections des recettes, du Worker Next et de la mémoire](ci-repairs/README.md).
- [Docking : corrections vérifiées, recette globale encore ouverte](../clan-ship-docking-20261209/README.md).

Les recettes de pigments et de gantelets observent désormais les ressources et placements du renderer actuel. Les fixtures de sauvegarde et de rendu ont été raccordées aux contrôles et fonctions de production réellement présents. Aucun de ces correctifs ne supprime les assertions de géométrie, de sauvegarde ou de présence des fichiers.

## Réception encore requise à cette étape

Le générateur officiel V113 doit produire son candidat sur le commit distant exact. Une revue indépendante contrôlera les octets du ZIP, le reçu, les différences de l’inventaire et leurs blobs Git avant son admission. Les reçus précédents resteront conservés sans réécriture.

Les checks GitHub et le build Vercel doivent ensuite être observés sur cette nouvelle tête. Les plantages du navigateur local et l’arrêt du typecheck par l’hôte ne sont pas déclarés comme des validations. Le plafond de mémoire et le pool natif borné sont des corrections à mesurer sur le build réel.

La présence d’un fichier, son décodage, une interaction testée et une validation artistique 1:1 restent quatre preuves distinctes. Aucun nouveau visuel n’est déclaré artistiquement validé par cette intégration.
