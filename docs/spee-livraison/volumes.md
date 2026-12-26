# SPEE 16 · Forage libre et grottes

Depuis une [galerie interstellaire](galeries.md) ou un [chantier du système solaire](extraction-solaire.md), on peut désormais diriger le forage vers une paroi, monter ou descendre par paliers, ouvrir une branche et traverser une cavité naturelle. La Terre reste protégée.

## Entrer, creuser et ressortir

| À pied | Système solaire | Mondes interstellaires |
| --- | --- | --- |
| Ouvrir la rampe et le premier tronçon droit | J | B |
| Percer dans la direction du regard | O | I |
| Provoquer un éboulement dans une cavité | L | Retour arrière |
| Déblayer les gravats | N | G |

1. Quitter la navette et s’éloigner des installations. Sur un monde solaire, désactiver le guidage et garder le masque actif. Ouvrir la rampe et descendre sous le premier arceau ambré.
2. Avancer à moins de 3 m du front de taille et viser le fond. Le premier tir ouvre le passage à hauteur du plancher. Une fois le forage libre amorcé, la galerie se prolonge uniquement avec cet outil.
3. Entrer dans la cavité. Pour ouvrir une branche, tourner le regard et percer. Incliner la visée vers le haut ou vers le bas pour créer une pente en marches de 25 cm. Quand une paroi cède sur une poche naturelle, le panneau indique « Grotte ».
4. Pour faire tomber de la roche, viser un passage ouvert sur 3,2 m devant soi. Les gravats obstruent le niveau atteint. Se rapprocher à 4,8 m ou moins et déblayer avant de reprendre le forage.
5. Pour ressortir, remonter les branches en suivant les repères cyan, retrouver les arceaux puis la rampe. La distance à la sortie est mesurée à vol d’oiseau.

Sur les 29 mondes solides du système solaire ouverts à l’extraction, le tir coûte 5 unités de charge, l’éboulement 4 et le déblaiement 3. Conserver assez de charge pour dégager le retour. Les refus laissent la réserve et la sauvegarde intactes.

## Volume et sauvegarde

La partie droite conserve sa rampe de 12 m et ses tronçons de 7 m. Au-delà du dernier tronçon, chaque galerie dispose de 64 m en profondeur horizontale, de 32 m de chaque côté et de 8 m en hauteur. Les cellules mesurent 80 × 80 × 25 cm. Le plancher initial est à 5,2 m sous le relief local. Les parois suivent le terrain et le toit reste fermé en dehors de la rampe.

Le jeu enregistre une graine, jusqu’à 64 tirs par galerie et un éboulement actif. Il rejoue les tirs pour reconstruire les cellules d’air et les poches découvertes. Les poches intactes restent hors mémoire. La forme de la cavité, les collisions et le passage de la caméra utilisent la même grille. Les gravats bloquent la marche. Les éclats animés sont décoratifs. Une ancienne galerie droite reste utilisable.

La visée comporte 32 directions horizontales et trois pentes. Chaque entrée garde son propre volume. Le jeu refuse les tracés trop proches de la navette ou d’une autre galerie. Les cités et vestiges interstellaires sont protégés, y compris si le forage vient du sous-sol. Les zones de retour et les dépôts scientifiques du système solaire restent réservés. La déformation couvre les chantiers locaux. La silhouette orbitale, les fichiers de relief et la Terre restent inchangés.

## Vérification

Depuis la racine du dépôt avec les dépendances installées, ajuster le chemin de Chromium selon la machine.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-voxel.test.mjs tests/spee-exo-galeries.test.mjs tests/spee-solar-excavation.test.mjs tests/spee-earth-cuts.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-solar-excavation-view.test.mjs
```

Le contrôle WebGL hors ligne compare les images de Mars et d’Europe au percement et à l’éboulement. Il exporte la partie sous terre, la réimporte, dégage la galerie et vérifie le retour à l’altitude de départ. Pour contrôler le parcours complet par les commandes du jeu sur une édition autonome déjà construite, utiliser le scénario suivant.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_VOXELS=1 node scripts/qa-spee-mondes.mjs out/spee/SPEE.html
```
