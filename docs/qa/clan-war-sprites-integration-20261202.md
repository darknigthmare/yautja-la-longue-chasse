# Sprites et guerre de clans — intégration du 2 décembre 2026

## Résultat livré

Ce lot part du main `0a56eb56ed0a59a531c86ce228523ef9488e6b88`, après l'intégration PNJ et les archives de reprise. Les branches ouvertes de personnalisation et de campagne ont été examinées pour les ressources pertinentes ; leurs changements indépendants ne sont pas importés dans cette tranche.

- **Unités** : 30 identités W3, chacune avec ses deux poses sources gauche/droite. Le panneau d'assaut et la grille RTS utilisent la bonne cellule native. Le dessin reste fixe ; le déplacement de la simulation ne crée pas une animation.
- **Terrain** : 12 objets/états natifs remplacent les études vectorielles dans le rendu existant. Les 18 fiches de structures illustrent les sources, dont les 12 ouvrages déjà constructibles. Aucun nouveau bâtiment jouable n'est déduit de la présence d'une image.
- **Garage** : 28 images de catalogue déjà présentes dans les sources artistiques sont publiées et raccordées à leur modèle exact. Les 38 aperçus éligibles comprennent aussi dix images déjà publiques. L'achat, le pilotage et les animations ne sont pas débloqués par cet aperçu.
- **Assaut** : une vague source bloquée attend une ouverture au lieu de disparaître. Au contact d'une formation, un attaquant ne frappe plus aussi le bastion durant le même échange. Les anciennes archives n'émettent pas à nouveau leurs vagues historiquement perdues.
- **RTS** : ordres groupés de deux à quatre formations réellement déployées, destinations distinctes et accessibles, puis défense aux positions courantes. Une confirmation produit une seule écriture sans nouveau débit ni tick ajouté.
- **Outer Ops** : briefing comparatif sur les effectifs, fatigue, route, coût et durée connus. Halte et détour s'enchaînent dans les deux sens sans chevauchement payé ; le rapport n'est émis qu'une fois après reprise.
- **Action classique** : le raid du relais de forge entre dans le vrai moteur HuntCanvas avec un participant apte réservé, son équipement acquis et son apparence de partie dédiée. Déplacement, armes, scan, pause, suspension et reprise utilisent les systèmes natifs. Les callbacks et les transactions restent dans l'archive de guerre. Une fin déjà observée continue après le démontage interne provoqué par un checkpoint ; la sortie reste bloquée jusqu'à sa réponse durable. Les changements de règles ou de pilote qui remplacent ce contexte respectent la même garde.

## Identités et réserves

Le manifeste P0 historique et ses PNG restent identiques. Les empreintes, rectangles, alpha et pivots sont projetés dans les registres de cette tranche. Aucune pose miroir, recoloration, animation ou approbation humaine n'est fabriquée.

Les deux études de mobilité connues comme incorrectes (01/06) sont exclues. Les 99 images de 16 nouvelles identités PIT de la branche auditée restent dans la réserve : les corps ne correspondent pas aux combattants admis et les séries de combat sont incomplètes. Le détail des fichiers et des conditions d'admission figure dans [l'audit PIT](sprites-pit-branch-audit-20261202.md) et dans le classeur.

Le raid est un exercice original utilisant le terrain technique `volcano-bad-blood`. Les noms de carte du gabarit restent visibles dans sa pause native ; cet exercice ne reconstruit pas la géographie W3 ni un lieu canonique. Aucun personnage de campagne mort n'est réintroduit par son libellé de garde renégat.

## Qualification réelle

Commit de code exécuté : **`62ada7b3081348fb2c751cf0037571a9c97e634d`** ; arbre app : **`6724ce45494194a4908225bb6f2ef0b9d37e39c4`**.

[Exécution complète GitHub Actions](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46925972793) · [recette CI exacte](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9f9e498fc988db9850afa5835bcf2b34e1b35557/.github/workflows/clan-war-final-20261202.yml).
Le reçu de qualification et son manifeste identifient chaque commande, rapport, capture et source montée. Le contrôle final porte sur **517 tests Node réussis**, ESLint, TypeScript ciblé, le build Next de production et les parcours navigateur réellement exécutés.

Le combiné termine 36 contrôles et 42 captures sur desktop, touch-390 et touch-320. Le raid natif termine 12 contrôles et 14 captures sur desktop/touch-390, avec deux vrais verrous IDB pris au clic de recrutement puis libérés par une perte de focus réelle. Le GameClient servi par le build Next termine 13 contrôles et trois captures : entrée par le conseil, mouvement, Escape, réglages, suspension durable, sortie et retour depuis le menu principal. Ces trois rapports n'enregistrent aucune erreur de page ou de ressource. Les parcours V147/V151/V152, les ordres groupés et le garage ont également réussi.

Les exports JSON/CSV et le XLSX à sept feuilles ont été générés depuis ces preuves, rouverts et comparés à leurs données, puis vérifiés par les commandes `--check`. Les octets des ressources natives demandées et la sélection de fichiers runtime sont gelés et recontrôlés. Les fichiers de distribution ajoutés ensuite conservent le même arbre app qualifié. Les rapports et captures restent sur leur [commit de preuves](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/e037da0e12c62c6b01266860d488743bb13a6cb6/outputs) ; le [reçu de distribution](../../production/CLAN_WAR_SPRITES_20261202.receipt.json) relie ces chemins à leurs objets Git et aux exports.

Le premier run [46908138870](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46908138870) conserve ses échecs de recettes : anciennes commandes de panneaux et comparaison centre/coin du personnage. Ils ne sont pas réécrits en succès. Les recettes actuelles ouvrent les vrais dialogues et attendent la confirmation durable. Les relances suivantes conservent aussi leurs résultats réels : le contrôle natif désactive explicitement l'émulation de focus de Playwright 1.63.0, puis exige le focus exclusif sur le bon onglet avant d'observer les vrais événements de perte de focus. Aucun événement DOM de perte de focus n'est fabriqué pour ce contrôle.

Les captures du harnais natif isolé attestent ses contrôles et ses ressources ; elles n'importent pas la feuille globale de Next. La mise en page de production du HUD mobile utilise déjà les règles `.hunt-top-bar` et `.hunt-resource-grid` des [styles globaux](../../app/globals.css). Le parcours GameClient couvre le build de production sur desktop.

## Limites conservées dans le suivi

La guerre demeure une session dédiée, conformément à la décision de la Bible de campagne : aucun résultat n'écrit les trophées, le rang ou la progression de la campagne d'origine. Le multijoueur distant et l'autorité serveur restent ouverts. Une entrée/reprise native n'est pas une victoire native complète ; les règlements Node utilisent des résultats synthétiques explicitement séparés. Les tests ne certifient ni manette physique ni fidélité canonique 1:1.

Les sept exigences historiques du suivi restent **PARTIEL**. Les 1 200 variantes de conception ne sont pas comptées comme niveaux jouables. Le classeur est un avenant ; il n'écrase aucun Excel historique.

## Distribution

- [Classeur Excel](../../production/CLAN_WAR_SPRITES_20261202.xlsx)
- [Données JSON](../../production/CLAN_WAR_SPRITES_20261202.json)
- [Export CSV](../../production/CLAN_WAR_SPRITES_20261202.csv)
- [Mode de reproduction](clan-war-integration-export-20261202.md)
- [Contrat du raid natif](../clan-war-native-action-20261202.md)

Les fragments JSON de `production/clan-assault-20261202` et `production/patches/clan-war-outer-integration-20261202.json` sont conservés comme traces de l'intégration déjà appliquée. Les recettes utilisent le code final ; ces fragments ne doivent pas être réappliqués.
