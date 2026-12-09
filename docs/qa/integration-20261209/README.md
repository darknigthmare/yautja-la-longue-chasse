# Intégration des PR — 9 décembre 2026

Cette fiche décrit la préparation locale issue des PR recensées et les corrections apportées à leur combinaison. Le premier candidat regroupe 25 PR sources ; l’actualisation ajoute la PR #296 et les suites publiées entre-temps. Elle ne constitue pas encore une fusion sur `main` ni une validation de production. Le relevé du premier candidat est conservé dans [verification-prepublication.json](verification-prepublication.json), sans lui attribuer les validations des suites ultérieures.

## Ce qui a changé

Les six têtes nouvelles par rapport à `b0c64bb…` sont #267, #270, #290, #292, #294 et #295. Les autres 19 têtes sont déjà présentes dans son ascendance. Les fusions locales conservent les fonctions d’abordage, de Medicomp, les corps modulaires, les pigments, le camouflage, les armes et les sauvegardes. Une revue indépendante a ensuite corrigé deux raccords physiques : signature d’équipement du sac Feral et signature vivante de la nouvelle pose captive V17.

L’atelier médical sélectionne d’abord une blessure traitable. Le rapport d’une chasse régionale attend désormais l’acquittement de sa sauvegarde ; ses réessais ne doublent pas les gains et ne remplacent pas une progression sociale plus récente. Les règles médicales conservent les soins essentiels gratuits, le poste physique, le consentement à l’électif et une défiance de clan locale, distincte de l’honneur, du rang et du statut Bad Blood.

L’audit V24 distingue les fichiers absents de Git des fichiers simplement non matérialisés par un checkout partiel. Les 487 images de 475 masques ont été décodées ; les anciens «442 manquants» étaient un faux diagnostic. Le nouveau classeur conserve les 68 lignes de campagne et ajoute dix priorités avec leurs preuves et limites.

## Actualisation à 26 lots sources

La seconde préparation conserve également les suites publiées pendant la qualification : habitat des 28 secteurs de Réserve (#295), portage/visibilité/voix V277 (#290), continuité optique et vocale V272/V273 puis rendu des ombres V274 (#267), et raccord côtier Badlands avec ses dossiers Amengi (#296). Les conflits de rendu sont réconciliés en conservant les imports d’abordage, les propriétaires distincts des performances faciales, les règles de circulation et les nouveaux états de mouvement.

Le candidat complet V272/V273 est conservé avec ses tests et ses preuves ; les commits de publication de la branche sont aussi raccordés à l’ascendance. Ses résultats partiels de scènes complètes ne deviennent pas des réussites. Les vingt missions Amengi sont des spécifications illustrées, et la nouvelle sortie côtière n’a pas encore de reprise au milieu du parcours. Les apparences originales issues des statues restent distinctes des références attestées.

Le correctif du téléchargement partiel lit maintenant les `sourceInputs` dans le blob Git exact de la déclaration courante et les matérialise avant le générateur. Les contrôles de chemins, de fichiers réguliers, d’octets Git et de pins publics restent actifs. Les 16 tests incluent un vrai dépôt partiel dans lequel le fichier nouvellement déclaré manque à l’ancien inventaire. [Preuves de matérialisation](source-materialization/README.md).

## Preuves disponibles

- [Audit, Bible, Excel et dix priorités](../../audit-global-20261209/README.md).
- [Panneau médical et portée de sa recette](../../gameplay/evidence/prosthetics-triage-20261209/verification.json).
- [Retour régional et écritures incertaines](../../gameplay/homeworld-region-return-v1.md).
- [Signatures physiques après fusion](../../gameplay/physical-signatures-integration-v1.md).
- [Corrections des recettes, du Worker Next et de la mémoire](ci-repairs/README.md).
- [Docking : corrections vérifiées, recette globale encore ouverte](../clan-ship-docking-20261209/README.md).
- [Périmètre V113, preuve distincte d’abordage V17 et doctrine médicale](v17-scope-review/README.md).
- [Matérialisation des nouvelles sources déclarées](source-materialization/README.md).
- [Persistance, Badlands et habitats Réserve après consolidation](badlands-reserve-review/README.md).
- [Revue des fusions optiques, voix et carcasses](v273-v277-review/README.md).

Les recettes de pigments et de gantelets observent désormais les ressources et placements du renderer actuel. Les fixtures de sauvegarde et de rendu ont été raccordées aux contrôles et fonctions de production réellement présents. Aucun de ces correctifs ne supprime les assertions de géométrie, de sauvegarde ou de présence des fichiers.

## Réception encore requise à cette étape

Le générateur officiel V113 doit produire son candidat sur le commit distant exact. Une revue indépendante contrôlera les octets du ZIP, le reçu, les différences de l’inventaire et leurs blobs Git avant son admission. Les reçus précédents resteront conservés sans réécriture.

La première tentative officielle sur `4be0fc43143527d56f9b1b6400baa9640f840259`, run `48281112313`, échoue sur un fichier Badlands déclaré mais non matérialisé dans le checkout du runner. Le ZIP d’échec est intègre et ne contient aucun candidat à admettre. La revue V17 précise séparément que ses sources `app/` entrent dans le périmètre V113, tandis que ses cinq PNG et recettes propres restent hors des déclarations ; sa recette navigateur historique ne qualifie pas la tête consolidée.

Les checks GitHub et le build Vercel doivent ensuite être observés sur cette nouvelle tête. Les plantages du navigateur local et l’arrêt du typecheck par l’hôte ne sont pas déclarés comme des validations. Le plafond de mémoire et le pool natif borné sont des corrections à mesurer sur le build réel.

La présence d’un fichier, son décodage, une interaction testée et une validation artistique 1:1 restent quatre preuves distinctes. Aucun nouveau visuel n’est déclaré artistiquement validé par cette intégration.
