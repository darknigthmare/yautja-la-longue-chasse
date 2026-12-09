# Preuves des foyers d’enfance V2

## Parcours navigateur observés

`birth-report.json` provient de `node scripts/qa-birth-clans-v2.mjs` sur le composant
réel `NurseryPrologueScreen`, avec les vrais atlas Youngling Classic/Feral/Super
V214 et les six nouveaux fonds. Le callback de persistance du navigateur est une
fixture localStorage ; les tests du propriétaire réel sont distincts.

Six scènes ont été parcourues jusqu’au retour à la nurserie : Canopée, Falaises,
Basalte, Crêtes, Galerie et Marées. Dans chacune, l’outil a été préparé sur son
appui, le checkpoint rechargé, les trois gestes terminés et la transition confirmée.
Le rapport vérifie que chaque fond a été décodé et réellement transmis au rendu
Canvas (`verifiedCanvasArt: plate`), pas seulement trouvé sur disque.

Canopée : déplacement clavier qui ne valide pas le choix ; écriture refusée
qui conserve la position ; préparation clavier de la corde. Marées : parcours
sur viewport tactile 390 × 844, préparation et attente tactiles, boutons de
44 px minimum et absence de débordement horizontal. Les autres vues sont en
1280 × 900. Aucune exception JavaScript de page n’a été observée.

Le navigateur QA utilise un rendu Canvas logiciel (`--disable-gpu`) et un nouveau
processus par foyer. Plusieurs passages avec SwiftShader ont interrompu un
processus de page dans cet environnement chargé ; ils ne sont pas présentés
comme des réussites. La recette logicielle finale est passée sur les six scènes.
Ce contrôle n’est ni une mesure de performances GPU ni un parcours complet de
création via GameClient.

`birth-cavern.png` montre la lampe effectivement attachée à l’ancrage de main du
sprite après sa prise. `birth-mobile.png` montre l’interface portrait et le foyer
des Marées. Les captures des six scènes ont été inspectées ; les fichiers
complémentaires sont reproductibles par le même script.

## Comportement et sauvegarde

`birth-regressions.log` conserve les 24 tests passés :

- six tests V2, dont les 72 combinaisons de six foyers, six origines et deux choix ;
- six tests des anciens journaux V1 ;
- trois tests de l’ouverture native ;
- neuf tests du propriétaire de campagne et de l’écriture de sauvegarde.

Ils couvrent portée des préparations, conditions de franchissement, attentes,
rejeu des gestes, origine/morphologie/corpulence scellées, maintien du V1,
prévention des identités étrangères, faux journaux importés et 2 000 attentes
sans saturation. Les dix contrôles de continuité V72 ont également réussi après
restauration du PNG historique absent du checkout partiel.

ESLint ciblé n’a trouvé aucune erreur ; l’avertissement historique de portrait
`<img>` de la cohorte reste présent. TypeScript complet relève du contrôle CI
commun de cette livraison.

## Limites artistiques et de contenu

Les six foyers sont des créations du jeu. Les atlas Youngling V214 existants
sont réutilisés ; ce lot ne produit pas 25 enfants distincts pour les 25 profils
morphologiques de référence. Les objets de préparation et appuis sont dessinés
par le moteur à partir des données de traversée, sur les fonds générés.

La naissance reste une mémoire narrative suivie d’une ellipse vers l’enfance
jouable. La fin de ce parcours rejoint explicitement une cohorte interclans ;
elle ne constitue ni une adoption forcée ni six campagnes complètes séparées.
