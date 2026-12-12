# FPS fixe et mobile · Du repos au geste

[Lire la bible, section 23](../../docs/MODE_FPS_YAUTJA.md#23-le-chasseur-au-repos-et-en-action) · [Comparer les gantelets](qa/classic-poses-1.png) · [Suivre le réticule](qa/feral-visee.png) · [Comparer les shurikens et la lance](qa/avp-poses-3.png)

En chasse à l’affût, le chasseur voit la face intérieure du bouclier de Feral et son poing gauche. Le réticule reste visible pendant la garde. Cette capture provient de la mission AME-P-M01.

![Garde du bouclier de Feral dans la chasse native](hosts/native-shield-fixed-shield-canvas.png)

## Ce que voit le joueur

Les essais au clavier et à la souris passent par les deux composants de jeu. Ouvrir les liens en séquence permet de suivre le même geste dans la chasse et les Îles. Lors des gestes brefs, les captures isolent le canevas de la chasse ou la couche transparente des mains des Îles à l’instant du dessin. Les poses stables montrent toute la fenêtre.

| Cycle | Chasse | Îles |
| --- | --- | --- |
| Lames de base | Mobile · [Repos](hosts/native-jungle-mobile-rest.png) → [Geste](hosts/native-jungle-mobile-wristblades-canvas.png) | Affût · [Repos](hosts/isles-jungle-fixed-rest.png) → [Geste](hosts/isles-jungle-fixed-wristblades-overlay.png) |
| Gantelet Jungle | Mobile · [Fermé](hosts/native-jungle-mobile-jungle.png) → [Ouvert](hosts/native-jungle-mobile-jungle-open-canvas.png) | Affût · [Fermé](hosts/isles-jungle-fixed-jungle.png) → [Ouvert](hosts/isles-jungle-fixed-jungle-open-overlay.png) |
| Bouclier Feral | Affût · [Replié](hosts/native-shield-fixed-shield-folded.png) → [Garde](hosts/native-shield-fixed-shield-canvas.png) | Mobile · [Replié](hosts/isles-shield-mobile-shield-folded.png) → [Garde](hosts/isles-shield-mobile-shield-overlay.png) |
| Appareil au poignet | Mobile · [Assassin](hosts/native-assassin-mobile-assassin.png) | Mobile · [City Hunter](hosts/isles-city-launcher-mobile-city-launcher.png) |
| Shuriken | Affût · [Wolf](hosts/native-wolf-star-fixed-wolf-star.png) | Affût · [Alpha en portrait](hosts/isles-alpha-fixed-alpha.png) |

Les [contrôles en jeu](hosts/report.json) suivent les six retours au repos, la dépense d’énergie de l’Assassin et la diminution du stock de City Hunter, d’Alpha et de Wolf. Le [profil de test isolé](../../tests/browser/fps-field-20261212.fixture.tsx) déclare les étapes déjà franchies, applique les règles d’équipement et vérifie que la partie enregistrée reste intacte. La progression jusqu’au déblocage de ces modèles reste à tester dans une campagne entière.

## Comparer les trois familles

Les 11 nouvelles poses par famille ajoutent **33 illustrations** aux 39 précédentes, soit **72 vues complètes**. Ces prises concernent huit modèles du catalogue et les lames de base au repos. Deux modèles ont chacun deux états illustrés. Les autres équipements gardent leurs propres images assemblées par le moteur.

| Planche | Classic | AvP | Feral |
| --- | --- | --- | --- |
| Repos, clavier et bouclier | [Voir](qa/classic-poses-1.png) | [Voir](qa/avp-poses-1.png) | [Voir](qa/feral-poses-1.png) |
| Deux appareils au poignet et lance-filet de City Hunter | [Voir](qa/classic-poses-2.png) | [Voir](qa/avp-poses-2.png) | [Voir](qa/feral-poses-2.png) |
| Shurikens et lance d’Ahab | [Voir](qa/classic-poses-3.png) | [Voir](qa/avp-poses-3.png) | [Voir](qa/feral-poses-3.png) |
| Visée centrale et décentrée | [Voir](qa/classic-visee.png) | [Voir](qa/avp-visee.png) | [Voir](qa/feral-visee.png) |
| Écran en portrait | [Voir](qa/classic-portrait.png) | [Voir](qa/avp-portrait.png) | [Voir](qa/feral-portrait.png) |

Les planches de poses et de portrait comparent la révision `f8f9f64e` à gauche et le nouveau rendu à droite. Les planches de visée montrent deux positions du réticule dans la nouvelle version. Sur fond neutre, Chromium a dessiné 333 vues par révision aux formats 640 × 480, 1280 × 720 et 390 × 844, dont 117 décentrées. Les [mesures de projection](qa/report.json) portent sur la visée manuelle. Les [33 images sources](generated-assets.json) sont des interprétations de l’équipement du jeu et des poses fournies. Leur fidélité artistique exacte reste à apprécier.

![Prises d’Alpha, de Wolf et d’Ahab en Classic](qa/classic-poses-3.png)

## Mesurer le mouvement en portrait

Pour chaque pose alignée sur la visée, le réticule parcourt 44 % de la largeur en 100 pas égaux à quatre hauteurs. Le calcul est répété sur cinq écrans. Les valeurs suivantes sont les plus grands écarts entre deux pas successifs. Les deux premières lignes mesurent exactement les mêmes illustrations.

| Échantillon | Positions | Déplacement d’une main | Rotation | Variation d’échelle |
| --- | ---: | ---: | ---: | ---: |
| 21 poses historiques avant | 42 420 | 105,382 px | 20,610° | 20,219 % |
| 21 poses historiques après | 42 420 | 5,625 px | 0,853° | 1,598 % |
| 30 poses actuelles avec axe de visée | 60 600 | 6,537 px | 0,853° | 1,598 % |

Le [relevé horizontal](portrait.json) couvre les abscisses de 28 % à 72 % et les hauteurs de 39 % à 56 %. Le [test de déplacement](../../tests/fps-portrait-sweep-v3.test.mjs) ajoute 30 300 positions verticales ou diagonales. Le moteur peut encore revenir aux calques près des bords extrêmes. Ces mesures décrivent la géométrie des poses. La fréquence d’affichage dépend de la machine.

## Reproduire les vérifications

Depuis la racine du dépôt avec Node 24, les dépendances installées, Chromium et le commit de référence disponibles, les commandes suivantes contrôlent les fichiers et rejouent les essais. Les deux derniers scripts enregistrent les nouveaux résultats dans des dossiers temporaires.

```sh
node production/fps-field-20261212/verify.mjs
node production/fps-field-20261212/measure-portrait.mjs
bash production/fps-field-20261212/regressions-command.txt
node scripts/qa-fps-field-20261212.mjs
node scripts/qa-fps-field-hosts-20261212.mjs
```

[Résultats des contrôles](checks.json) · [Registre des poses](../../app/game/data/fpsReferenceViewmodelsV1.json) · [Passe précédente sur le Burner et le sol](../fps-materials-20261212/README.md)

La compilation web a utilisé une copie isolée du dépôt partiel avec les ressources nécessaires à la préparation des DLC, du son et des décors. Les 72 fichiers du registre ont été retrouvés dans la sortie du client avec les mêmes empreintes. Cette vérification exclut l’installateur PC et l’inventaire intégral des médias de campagne.
