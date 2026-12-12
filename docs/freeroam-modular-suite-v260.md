# Personnages modulaires — continuation V260

## Point de reprise

La continuation reprend le lot V259 de « Corrections personnages modulaires
5 ». Le lot V259 est publié dans la
[PR #318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318),
toujours en brouillon. Son commit distant
`76ded985b29cce942602337da14e3d2c520f4672` possède exactement l'arbre
`34b5650910d262817411a2ce005eeb7393628b1d` du commit local
`bb9fe046ad30edc0f4ad23c6c9e3e71fca956718`.

La publication a également conservé les deux parents du commit qui avait
intégré `main`. Le reçu de cette publication est dans
`production/freeroam-continuation-v260/verification/v259-publication.json`.
Les résultats V259 restent des résultats V259 ; les nouveaux contrôles sont
conservés dans le dossier V260, avec leurs échecs de recette et leurs reprises.

## Commandes adaptées au pilote

Les cinq postes Clan Hoverbike, Scout Grav Sled, Trophy Carrier, Swamp Skimmer
et Jungle Strider possèdent maintenant des prises réglées à la portée réelle
du porteur. Le problème mesuré était une cible encore hors de portée, malgré
la liaison déjà dessinée entre le véhicule et la main. Le nouveau réglage
recalcule réellement la pose sur la prise adaptée.

L'assise, les pieds et la longueur des membres restent conservés. Le
diagnostic garde la source, la cible demandée, la cible ajustée, l'erreur
antérieure et l'erreur résiduelle. Les trois utilitaires dont aucun poste de
commande fiable n'est identifié ne reçoivent pas de point de pilotage inventé.

Le mode d'inspection sans équipement retire aussi les gants, bottes, masques,
filets, armes et accessoires avant le calcul des contacts. Les quinze segments
du corps et ses appendices anatomiques restent visibles. Ce mode utilise une
copie de l'apparence et ne réécrit pas la sauvegarde.

Voir [freeroam-driver-grips-v260.md](freeroam-driver-grips-v260.md).

## Harnais Canopy raccordé

Quatre PNG existants du projet sont récupérés à l'identique et intégrés avec
leurs propres assise, poignées, étriers et masques de premier plan. La
présentation suit l'entrée et la sortie du véhicule : ailes ouvertes au repos
lorsque le pilote est monté, repli au stationnement, ouverture à la reprise.
Elle respecte la pause et le réglage de mouvements réduits.

Le chargement est atomique : une pose manquante conserve l'ancienne nacelle
complète avec ses propres points d'appui. Le nouveau harnais n'est activé
qu'avec ses quatre images valides. Une panne 503 puis la récupération de la
même URL après rechargement sont exercées en navigateur.

Il s'agit d'une création originale, avec quatre poses fondues entre elles.
Le fondu laisse des contours intermédiaires visibles. Le paquet dorsal
compact, les gestes d'installation et l'articulation réelle des ailes restent
ouverts ; le lot ne revendique ni simulation de vol ni réplique canonique.

Voir [canopy-glider-v260.md](canopy-glider-v260.md).

## Arsenal, profondeur et canon City Hunter

Neuf lignes documentaires retrouvent huit modèles déjà produits : épée
Father, gantelet Jotun dans ses deux catégories, katana Samurai PHG, Chain
Whip Oni, Crossbolt PHG, marteau Valkyrie, Smart Disc Golden Angel et canon
d'assaut/grappin Lasershot. Les identités, éditions et empreintes sont
vérifiées explicitement. Les liens ne donnent aucune arme au joueur et ne
contournent pas les acquisitions de campagne.

La recette de la Forge a aussi révélé des valeurs de profondeur CSS
fractionnaires invalides. Chaque arme modulaire forme maintenant un groupe
de profondeur entier ; ses pièces gardent leur ordre local. Une même arme
ne se répartit donc plus accidentellement de part et d'autre du personnage.

L'inspection du canon City Hunter a révélé un écart entre son dessous et le
berceau. Son point d'appui est maintenant envoyé sur le pivot du berceau
existant. La translation est commune aux rendus DOM et Canvas ainsi qu'à
la bouche de tir, sur toutes les morphologies ; l'image et son échelle ne
sont pas étirées pour cacher le décalage. Le support reste générique : ce
recalage ne produit pas le support articulé City spécifique encore absent.

Voir [official-arsenal-references-v260.md](official-arsenal-references-v260.md).

## Catalogue et limites d'avancement

| Indicateur | V259 | V260 |
| --- | ---: | ---: |
| Références officielles uniques | 407 | 407 |
| Références reliées à l'arsenal | 48 | 57 |
| Références à illustrer ou relier | 243 | 234 |
| Poses Canopy récupérées, suivies séparément | 0 dans ce raccord | 4 |

Les quatre poses originales du Canopy ne réduisent pas artificiellement le
nombre de références officielles restantes. Les neuf raccords de catalogue
ne sont pas comptés comme neuf nouvelles armes. Les 234 entrées restantes
ne signifient pas toutes « image absente » : certaines demandent un raccord,
une pièce séparée ou une vue exploitable encore non produite.

L'export courant est produit par :

```sh
node scripts/audit-modular-recovery-v258.mjs --version=260
```

Il conserve le CSV complet, les comptes JSON, les références restantes,
les raccords V260 et la provenance séparée des poses Canopy dans
`production/freeroam-continuation-v260/catalogue/`. La note actuelle du
raccord est séparée de la note historique « à produire ».

## Vérification et périmètre des preuves

Les commandes, leurs codes de sortie et les empreintes des fichiers finaux
sont dans `production/freeroam-continuation-v260/verification/`.

Le bilan consolidé valide **73 tests distincts dans 12 fichiers**. Le premier
passage de 70 tests en a réussi 68 ; deux anciens tests de chasse ne chargeaient
plus les helpers d'équipement nécessaires à leur extraction. Le harness a été
corrigé avec les véritables fonctions, puis son fichier complet a réussi
25/25 tests. Les trois tests du propriétaire Canopy passent séparément. Les
logs gardent ces recouvrements : il ne s'agit pas d'une unique exécution de
73 tests après la dernière modification du harness.

Le TypeScript ciblé passe. ESLint couvre les 25 fichiers JavaScript/TypeScript
modifiés avec zéro erreur et un avertissement `<img>` préexistant. Les trois
recettes navigateur finales sont postérieures au dernier changement runtime ;
leurs 830, 796 et 796 empreintes de dépendances correspondent au code final.
Aucun build complet ni déploiement de production n'est revendiqué.

| Domaine | Contrôle de ce lot |
| --- | --- |
| Cinq postes de conduite | 9 630 configurations de contacts et 120 compositions Chromium |
| Harnais Canopy | 1 926 configurations de contacts et 64 compositions Chromium |
| Catalogue et Forge | 20 scénarios de sélection, confirmation, sauvegarde et rechargement |
| Canon City | 108 configurations de raccord DOM/Canvas et régression des bouches de 41 canons |
| Renderer racine Canopy | Contrôle distinct de l'état de présentation par canvas |
| Code | Tests ciblés, TypeScript ciblé et ESLint des fichiers JavaScript/TypeScript modifiés |

Les matrices contrôlent des demandes d'apparence, dont certaines sont
normalisées vers leur gabarit autorisé ; elles ne représentent pas autant
d'anatomies inédites. Les recettes navigateur emploient des composants de
production isolés et des sauvegardes témoins. Le contrôle du renderer racine
observe son vrai câblage de présentation avec des dépendances de monde
minimales. Ni l'un ni l'autre ne prouve un parcours complet de campagne.

Les captures vérifient les compositions ciblées. Les images conservent leur
état artistique à valider. La fidélité 1:1, toutes les vues inédites et la
qualité de chaque combinaison ne sont pas déclarées acquises par un test de
géométrie ou par le succès d'un chargement.

## Restant ouvert dans ce chantier

- Anatomie complète propre à Assassin/Upgrade, avec ses pièces et ses gestes.
- Support articulé City spécifique et sources montrant ses attaches.
- Trois postes utilitaires dont les commandes ne sont pas identifiées.
- Canopy compact porté au dos, installation/retrait, vues inédites et ailes
  articulées ou davantage d'images cohérentes entre les quatre poses.
- Les 234 références du catalogue restant à illustrer ou raccorder, dont
  les doubles épées Exalted, la chaîne Oni déployée et certaines vues ou
  munitions distinctes.

## Relecture culturelle

Le chasseur conserve son corps et adapte son poste ou sa sélection de pièces.
Les sources officielles restent rattachées à leur édition. Les solutions
ergonomiques et le Canopy sont identifiés comme créations du projet. Aucun
rite, bonus d'honneur, droit de faction ou équipement gratuit n'est ajouté
par une correction de rendu.
