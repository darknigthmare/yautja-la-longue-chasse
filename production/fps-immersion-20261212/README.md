# La Longue Chasse · Immersion en FPS

[Accès aux rencontres dans la bible du jeu](../../docs/MODE_FPS_YAUTJA.md#26-gestes-duels-et-mémoire-du-biomask) · [Dossier de la passe précédente](../fps-trails-20261212/README.md)

![Champion de la cour au début de la préparation, étude du moteur en vue mobile](bosses/AME-I08-5.webp)

La vue ci-dessus est une étude de pose avec l’adversaire isolé. Pour découvrir le mode en campagne, ouvrir **Pause** sur la corniche AME-P-M01, choisir **Suivre en FPS mobile**, puis changer de prise. Aux Îles, s’arrêter pour prendre le poste fixe et toucher **Changer**. Les trois planches qui suivent proviennent des deux composants de jeu pilotés dans Chromium avec des profils locaux préparés.

## Séquences jouées

### Jungle · Corniche et soin

![Changement de prise, approche de la corniche, blessure et soin](hosts/prises.png)

Après une blessure, le stock passe de trois doses à deux. La vitalité revient de 152 à 160. Les [images originales et les relevés](hosts/) distinguent l’instant du geste et la mise à jour des compteurs.

### Celtic · Poste fixe

![Sélection au toucher en portrait, changement de prise et prise du capteur](hosts/tactile.png)

[Ordinateur de poignet et réticule dégagé](hosts/celtic-fixed-switch-controls.png) · [Capteur et sélecteur](hosts/celtic-fixed-gear-controls.png). L’essai utilise le tactile émulé à 390 × 844. Le contrôle des silhouettes vérifie aussi la zone centrale à 390 × 638, 390 × 844 et 360 × 740.

### Wolf · Cinder-12

![Arrivée sur Cinder, première marque, consultation et retour](hosts/memoire.png)

Dans **Le dernier rite**, le scan d’une stèle à proximité donne accès à **Lire le biomask** en portant le masque. La simulation reste en pause pendant la consultation. **Reprendre la chasse** rend la main au même endroit. Les trois marques donnent trois cadrages du même paysage. Le porteur reste inconnu.

## Études et comparatifs

Les études isolent une pose, un lieu ou une phase avec le moteur du jeu. Elles ne prouvent pas qu’une mission complète a été achevée.

| Sujet | Images à comparer |
| --- | --- |
| Champion | [Garde](bosses/AME-I08-0.webp) · [Pas](bosses/AME-I08-1.webp) · [Trois-quarts](bosses/AME-I08-5.webp) · [Face](bosses/AME-I08-2.webp) · [Dos](bosses/AME-I08-6.webp) |
| Autres duels amengi | [Maître des tunnels](bosses/AME-P08-1.webp) · [Assaillant](bosses/AME-I07-0.webp) · [Régent](bosses/AME-I10-5.webp) · [Prétendant](bosses/AME-P10-2.webp) |
| Autres identités | [Alpha](bosses/boss-ice-cryostalker-0.webp) · [Bad Blood](bosses/boss-volcano-bad-blood-1.webp) · [Vey](bosses/boss-jungle-vey-5.webp) |
| Porte des galeries | [Fermée](bosses/gate-closed.webp) · [Mi-course](bosses/gate-half.webp) · [Ouverte](bosses/gate-open.webp) |
| Îles, Kost | [Thermique](isles-boss/kost-thermal.png) · [Gaz](isles-boss/kost-gas.png) · [Lame](isles-boss/kost-knife.png) |
| Îles, Hale | [Chasseur](isles-boss/hale-hunter.png) · [Rupture](isles-boss/hale-broken.png) · [Choix final](isles-boss/hale-old-man.png) |
| Doigts et poignets | [Ouverture](grips/classic-2-reach.png) · [Prise](grips/classic-3-clasp.png) · [Fermeture](grips/classic-4-clasp.png) · [Retour](grips/classic-6-rest.png) · [AVP](grips/avp-4-clasp.png) · [Feral](grips/feral-4-clasp.png) |
| Biomasks | [Styles et teintes](masks/comparatif.webp) · [475 signes](masks/catalogue.webp) · [Espaces tactiles](masks/commandes.webp) |
| Relief | [Surface](terrain/surface.jpg) · [Parallaxe](terrain/parallax.jpg) · [Quatre sous-sols](terrain/underground.jpg) |
| Rencontre d’essai, commandes réelles | [Médicomp](rites/medicomp-contact.png) · [Premier signe du trophée](rites/trophy-cue.png) · [Réponse en poste fixe](rites/trophy-response-controls.png) |

### Origine et limites

- Les [huit planches](../../public/game/assets/fps/boss-facing-v1/) sont des adaptations illustrées des portraits du jeu. Le [registre](../../app/game/data/fpsBossFacingV1.json) identifie les huit sources, les empreintes, les découpes et les appuis. Les vues inédites sont interprétées. Les [75 rendus de contrôle](bosses/report.json) montrent les 72 cellules et les trois états de la porte sur terrain simplifié. La porte est une [création pour le jeu](../../public/game/assets/fps/passage-v1/amengi-gate.png).
- Les [modèles de Kost et Hale](isles-boss/report.json) sont des créations articulées en géométrie 3D. L’essai WebGL compare aussi Hale dissimulé derrière un mur au cadre vide. Il ne couvre pas une traversée complète des Îles.
- Les [18 poses des mains](grips/report.json) utilisent les 24 cellules existantes. Les doigts changent par étapes. Les [475 signatures](masks/mesures.json) dérivent des illustrations du catalogue, avec 14 styles optiques et neuf palettes. Les jauges des planches de comparaison utilisent des valeurs de démonstration.
- Les [huit comparaisons de terrain](terrain/report.json) isolent le décor et remplacent les seuls modules indiqués par leurs versions de `4036b7c6`. La surface de démonstration et la dalle abritée sont mises en scène. Les quatre sous-sols viennent des générateurs des Îles. Les voûtes conservent les collisions actuelles. Certaines tranches de plateforme restent anguleuses.
- Pour le [contrôle du rite](rites/report.json), un drone du jeu est isolé en mission de test, avec délai de glyphe illimité et sang réduit. L’essai confirme une réponse directionnelle, puis annule la prise. Le [paysage de mémoire](../../public/game/assets/fps/rites-v1/cinder-echo.png) adapte le [décor volcanique du dépôt](../../public/game/backgrounds/volcanic-depth-v4.webp).
- Les caméras reprennent les intentions des références fournies. Les interprétations de poses et d’optiques ne certifient pas une correspondance image par image avec les œuvres. Les essais ne couvrent ni un téléphone physique ni un paquet PC installé.

## Reproduire les contrôles

Depuis la racine du dépôt à cette révision, avec les dépendances du projet, Chromium et les objets Git de la révision de référence disponibles localement. Les scripts de comparaison sans option conservent leurs captures temporaires. Pour la galerie, indiquer un nouveau fichier HTML.

```sh
bash production/fps-immersion-20261212/regressions-command.txt
node scripts/measure-fps-bosses-20261212.mjs
node scripts/measure-fps-biomask-hud-v1.mjs
node scripts/qa-fps-immersion-20261212.mjs
node scripts/qa-fps-bosses-20261212.mjs /tmp/etudes-boss
node scripts/qa-fps-isles-boss-v1.mjs
node scripts/qa-fps-grips-immersion-20261212.mjs
node scripts/qa-fps-immersion-terrain-20261212.mjs
node scripts/qa-fps-biomask-hud-20261212.mjs
node scripts/qa-fps-rites-20261212.mjs
node production/fps-immersion-20261212/verify.mjs
node production/fps-immersion-20261212/gallery.mjs /tmp/Immersion-FPS.html
```

[Rapport de vérification](checks.json) · [Contrôles des deux hôtes](hosts/report.json)
