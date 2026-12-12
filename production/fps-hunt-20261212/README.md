# FPS fixe et mobile · Les gestes de chasse

[Lire la bible, section 24](../../docs/MODE_FPS_YAUTJA.md#24-du-premier-plan-aux-ennemis) · [Comparer le passage](hosts/comparatif-passage.png) · [Comparer les Îles en portrait](hosts/comparatif-portrait.png)

La main gauche tient l’arc de Dek. Les griffes droites pincent la corde rouge et la pointe du trait passe au-dessus du pouce. La charge atteint 100 % alors que les trois points cherchent encore un contact. Ce sont deux indications indépendantes.

![Arc de Dek à pleine tension dans la mission AME-P-M01, en déplacement](hosts/native-dek-mobile-dek-drawn.png)

## Dans le jeu

Ces captures viennent des composants de campagne et des Îles, pilotés dans Chromium. Les neuf scénarios utilisent des profils préparés avec les mécanismes de sélection du jeu. La chasse utilise la mission **AME-P-M01**. Les images dont le nom finit par `-canvas` montrent la surface peinte par le jeu, les autres incluent aussi les boutons de commande.

| Vue | Action observée | Captures |
| --- | --- | --- |
| Chasse mobile | Arc de Dek | [Repos](hosts/native-dek-mobile-dek.png) → [Tension](hosts/native-dek-mobile-dek-drawn.png) |
| Chasse à l’affût | Arc PHG | [Repos](hosts/native-phg-fixed-phg.png) → [Tension](hosts/native-phg-fixed-phg-drawn.png) |
| Chasse mobile | Fouet de Wolf | [Garde](hosts/native-wolf-mobile-wolf.png) → [Courbe en mouvement](hosts/native-wolf-mobile-wolf-canvas.png) |
| Chasse à l’affût | Bras Jungle en haut à gauche | [Repos](hosts/native-arm-fixed-arm.png) → [Stabilisation](hosts/native-arm-fixed-arm-deployed.png) |
| Chasse mobile | Lames et ordinateur de poignet | [Repos](hosts/native-jungle-mobile-rest.png) → [Lames](hosts/native-jungle-mobile-wristblades-canvas.png) · [Fermé](hosts/native-jungle-mobile-jungle.png) → [Ouvert](hosts/native-jungle-mobile-jungle-open-canvas.png) |
| Chasse à l’affût | Bouclier de Feral | [Replié](hosts/native-shield-fixed-shield-folded.png) → [En garde](hosts/native-shield-fixed-shield-canvas.png) |
| Îles mobiles | Lanceur de City Hunter et vision naturelle | [Surface et ciel](hosts/isles-city-launcher-mobile-city-launcher.png) |
| Îles en portrait | Shuriken Alpha et sélecteur d’objet | [Affût](hosts/isles-alpha-fixed-alpha.png) · [Déplacement](hosts/isles-alpha-mobile-alpha.png) |

Les [32 contrôles en jeu](hosts/report.json) portent entre autres sur les ressources consommées, les gestes acceptés, le retour au repos et l’espace réservé aux commandes. Sur un écran émulé de 390 × 844, la surface du jeu mesure 390 × 638 entre les deux bandes de commandes.

### Comparer avec la version précédente

[Passage](hosts/comparatif-passage.png) · [Gantelet](hosts/comparatif-gantelet.png) · [Bouclier](hosts/comparatif-bouclier.png) · [Garde](hosts/comparatif-garde.png) · [Îles](hosts/comparatif-ile.png) · [Portrait](hosts/comparatif-portrait.png)

Les images de gauche proviennent de `f5e3425e`. Les parties ont été jouées séparément. L’instant de la simulation et le chargement des textures peuvent différer, particulièrement dans les Îles. Le portrait mobile est présenté à côté de l’affût pour montrer les commandes supplémentaires.

## Études des mains

Chacune des neuf planches utilise le moteur de dessin de la chasse, dans un cadre 4∶3 avec un fond neutre. Les onze équipements sont représentés à quatre instants pour chacune des trois familles de mains, soit **132 poses**. Les deux états de Dek utilisent des sources distinctes. Les planches servent à examiner la continuité des poignets et les prises. Elles ne constituent pas 132 illustrations ajoutées au catalogue.

| Famille | Deux arcs | Quatre fouets et tentacules | Cinq bras articulés |
| --- | --- | --- | --- |
| Classique | [Arcs](poses/arcs-classic.webp) | [Fouets](poses/fouets-classic.webp) | [Bras](poses/bras-classic.webp) |
| AvP | [Arcs](poses/arcs-avp.webp) | [Fouets](poses/fouets-avp.webp) | [Bras](poses/bras-avp.webp) |
| Feral | [Arcs](poses/arcs-feral.webp) | [Fouets](poses/fouets-feral.webp) | [Bras](poses/bras-feral.webp) |

![Analyse des deux arcs, de la prise au relâchement](poses/arcs-classic.webp)

## Trois ennemis sur le même passage

Cette scène contrôlée place trois adversaires du catalogue à des distances connues. Le rendu de campagne conserve le premier sur l’axe et écarte légèrement les deux suivants. Les libellés de relevé quittent le centre. La dernière image impose un échantillon de lumière maximale pour examiner le reflet sur les mains. Ces trois vues illustrent le rendu et ne prouvent aucun déclenchement de vague en campagne.

[Approche](formation/approche.webp) → [Annonce de l’attaque](formation/annonce.webp) → [Impact et éclairage](formation/impact.webp)

![Étude de la formation, avec les repères déplacés sur les côtés](formation/approche.webp)

## Limites visibles

Les sprites des ennemis restent de profil. Wolf garde une longueur de chaîne visible au repos et Oni conserve sa seule illustration enroulée. Les supports d’épaule passent derrière les jauges du masque. À 568 × 320, le rappel du mode dans l’en-tête des Îles peut être tronqué, le masque affiche encore le mode complet. Les glyphes sont originaux. Les illustrations de profil et les captures de référence laissent des faces cachées, ce qui empêche de certifier une fidélité absolue.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Node 24, les dépendances du projet et Chromium installé, utiliser les commandes ci-dessous. La variable `CHROMIUM_PATH` permet d’indiquer un autre emplacement du navigateur.

```sh
node production/fps-hunt-20261212/verify.mjs
bash production/fps-hunt-20261212/regressions-command.txt
node scripts/qa-fps-hunt-20261212.mjs
node scripts/qa-fps-gestures-20261212.mjs /tmp/gestes-fps
node scripts/qa-fps-crowd-20261212.mjs /tmp/formation-fps
```

Le contrôle des hôtes s’exécute dans un dossier temporaire. Après la compilation web, ajouter le chemin du répertoire `dist/client` en argument de `verify.mjs` pour comparer les empreintes des 135 ressources auditées, dont les 72 illustrations complètes. Les [résultats de la recette](checks.json) précisent le périmètre et les avertissements. La campagne entière, l’installation PC et le fonctionnement sur un téléphone physique restent à vérifier.
