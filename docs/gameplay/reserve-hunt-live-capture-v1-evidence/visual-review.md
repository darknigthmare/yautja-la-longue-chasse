# Réserve — revue technique des sept captures finales

## Conclusion et périmètre

**Aucun défaut visuel bloquant n’est relevé dans les sept vues inspectées.**
Le Cryostalker natif, son filet source, sa prise en attente, la reprise de
sauvegarde, sa cage sur le terrain et son bilan de retour sont visibles.
La vue de sélection en stase a une limite de cadrage : la carte du captif
commence au bas de la zone visible et n’y apparaît pas en entier. Le parcours
exécuté a ensuite défilé jusqu’à cette carte et l’a sélectionnée.

Cette revue porte sur les PNG bruts du rejeu local après correction du duel,
le 9 décembre 2026, de **15 h 09 min 43 s à 15 h 10 min 26 s, heure de Paris**
(14:09:43–14:10:26 UTC). Les six vues
sur grand écran mesurent 1440 × 900 ; la vue mobile mesure 390 × 844.
Le [rapport](browser/report.json) consigne Chromium **158.0.8127.0**, le mode
**`dev-shm`**, 25 contrôles réussis, trois scénarios, aucune exception de page
et aucune ressource demandée manquante. Il conserve les 866 empreintes de
sources et les 80 empreintes de ressources restées stables pendant la recette.

Le code exécuté est identifié par le commit local
`42b86b0c568aa22e7248342819212681cac79e11`, équivalent distant
`4fb4b96c6ac7346aa8356d2ce59de3591855e98e`, arbre commun
`6049a4dbed9edbb5aaadd2de4c736303a4f19da5`. La [provenance structurée](source-provenance.json)
détaille cette correspondance. Les images ont été inspectées séparément ;
aucune relance de navigateur ni modification du jeu n’a été nécessaire
pour cette revue.

Le correctif transforme la fonction de rendu du duel Endgame en composant
React. Les sept nouvelles images ont été réinspectées après cette évolution ;
les constats ci-dessous portent donc sur le rejeu **14:09:43–14:10:26 UTC**
sur `4fb4b96c`. Le passage antérieur sur `9c9a8da9`, de 13:58:36 à 13:59:25 UTC,
reste documenté par son [rapport](diagnostics/browser-before-duel-component-report.json),
ses [reçus](diagnostics/browser-before-duel-component-receipts.json) et son
[journal](diagnostics/intake-browser-before-duel-component.log). Son succès
n’est pas reporté sur le nouveau code.

## Constat image par image

| Capture brute | Éléments réellement visibles | Limite de la preuve |
| --- | --- | --- |
| [Capture au filet](browser/desktop-capture-net.png) | Le sprite natif du Cryostalker apparaît sous le filet. Le texte indique une cible vivante ; les deux choix d’embarquement ou de libération sont lisibles et visibles. | Il s’agit de la rencontre Endgame à signaux existante. Le chasseur y garde sa représentation schématique ; cette vue ne montre ni une nouvelle chasse libre sur Nivalis-K ni le cycle d’animation complet d’un acteur. |
| [Prise en attente](browser/desktop-pending-capture.png) | La carte montre le portrait, « Cryostalker de Nivalis-K · prise 1 », l’origine Nivalis-K, la méthode au filet et le bouton « Admettre en stase ». Le texte explique la conservation à bord et le nouveau départ est désactivé. | L’étiquette distingue l’individu à l’écran ; la valeur exacte de son identité persistée se vérifie dans les reçus, pas dans les pixels seuls. |
| [Refus et reprise](browser/desktop-admission-retry.png) | Le portrait et le nom de la même prise restent présents, l’admission est désactivée, le message d’écriture non confirmée est lisible et le bouton « Réessayer l’enregistrement » est visible en bas. Le texte indique que les autres actions sont suspendues. | Le défilement cadre la zone de reprise et coupe le bord supérieur de la carte. La réutilisation de la commande entière et l’admission unique sont établies par les traces d’écriture de la recette. |
| [Sélection en stase](browser/desktop-stasis-selection.png) | L’étape « Stase », le choix « Depuis la stase », les filtres et le manifeste sont affichés. Le haut de la carte « En stase » commence au bas de la zone de contenu. | Le nom et le profil complets du captif sont sous la ligne de flottaison de ce PNG. Cette image atteste l’ouverture du panneau ; elle ne suffit pas à montrer la carte entière. Le vrai clic du scénario l’a atteinte par défilement puis sélectionnée, avant le déploiement réussi. Aucun blocage du parcours n’est établi par ce cadrage. |
| [Recapture physique](browser/desktop-field-recapture.png) | Le contour cyan de la cage et le Cryostalker sont visibles au point de retour. Le compteur affiche « 1 / 1 EN STASE ». La ligne de statut nomme la prise 1 sécurisée vivante ; l’instruction de retour est lisible. Aucun panneau Pause ne recouvre la scène. | Dans cette pose, le chasseur masque une partie du caisson, du corps et le petit cartouche de la cage. La tête et la queue du Cryostalker restent visibles. Des étiquettes aux pieds des acteurs sont aussi partiellement masquées par le décor. Le compteur et la ligne complète de statut sont lisibles ; l’image ne qualifie pas tous les croisements de profondeur ou les animations. |
| [Retour du même individu](browser/desktop-return-same-individual.png) | Le bilan indique une proie en stase, zéro mort et zéro évasion. Il nomme « Cryostalker de Nivalis-K · prise 1 », avec le portrait et le statut « Capturé · en stase ». Le retour est confirmé et le bouton d’archivage est entièrement visible. | L’identité exacte, le compteur de recaptures et l’absence de doublon après archivage/rechargement sont contrôlés par les sauvegardes relues dans la recette. |
| [Stase pleine sur mobile](browser/mobile-full-stasis-pending.png) | La carte tient sur une colonne : portrait intact, nom et description lisibles, raison « Stase pleine — la prise reste à bord » et bouton « Admission en attente » désactivé. L’ensemble reste dans la largeur de 390 pixels. | Le contrôle DOM confirme l’absence de défilement horizontal à cette résolution. Cette seule vue ne constitue pas une qualification de toutes les tailles d’écran, du zoom ou des critères d’accessibilité. |

## Ce que les captures et les traces établissent ensemble

Les [reçus navigateur](browser/browser-receipts.json) complètent l’inspection
des pixels : ils conservent les commandes, les décisions de persistance et
les primaires relus. Les contrôles du [rapport](browser/report.json) vérifient
la même identité pendant la reprise de capture, l’admission, le rechargement,
le déploiement, la recapture physique, le retour et l’archivage. Ils vérifient
aussi le maintien du reçu en stase pleine, le refus de quota et la
réconciliation d’un primaire déjà écrit sans seconde écriture.

La recapture est montrée avant la pause. La recette ouvre ensuite la pause
et vérifie l’état durable du captif ; le changement de placement de la capture
d’écran n’a supprimé ni cette vérification ni les contrôles du retour. Les
images ne remplacent pas ces assertions d’identité et de persistance.

Le nouveau passage conserve le filet, les cartes d’attente et de reprise, le
bilan et la disposition mobile observés précédemment. La pose relative des
acteurs sur le terrain diffère au moment de la capture d’écran : le chasseur
recouvre davantage le caisson. Cette revue décrit ce recouvrement et n’affirme
pas une identité pixel par pixel entre les deux exécutions. La limite de
cadrage de la sélection en stase reste inchangée.

Le [dossier de preuves](README.md) conserve séparément les passages Node,
les interruptions locales de vérification statique, le contrôle TypeScript CI
et les diagnostics des tentatives navigateur antérieures. Après le correctif
du duel, les [23 tests ciblés](node-duel-component-replay.log) et le
[lint ciblé du panneau](eslint-duel-component-replay.log) ont réussi.
La CI initiale sur `9c9a8da9` a réussi ses 400 tests, son graphe TypeScript et
ses quatre recettes, avec un échec du job causé par les quatre diagnostics
lint du duel, conservés dans le [journal initial](ci-initial-reserve.log).
Ces résultats sont datés et attribués à leur code. L’état courant de la
validation distante appartient aux [contrôles de la PR #300](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300/checks).

## Limites techniques et artistiques conservées

La recette monte les composants de production Endgame et Réserve avec le
writer canonique dans une fixture. Elle ne monte pas GameClient entier ;
la navigation de la fixture et son retour à Endgame au rechargement restent
distincts des contrôles unitaires des vraies fonctions de GameClient.

Les [checkpoints](browser/played-checkpoints.json) déclarent le rang, l’honneur,
le solde, les succès planétaires précédents et la prospection archivée.
La fondation du clan et l’acquisition V161 sont jouées avant l’ouverture de
la page. Le pilote du terrain consulte les coordonnées complètes des proies,
y compris hors perception, puis envoie de vraies touches à la simulation.
Il n’injecte pas de déplacement ou de résultat dans l’état vivant. La recette
ne démontre donc pas une découverte humaine des pistes ou une progression
complète depuis une nouvelle partie.

Cette inspection vérifie le rendu chargé, la présence du Cryostalker natif,
les états de transfert visibles et la lisibilité des commandes nécessaires
dans les vues conservées. **Elle ne prononce aucune validation artistique**
du chasseur schématique de la rencontre source, du rig Réserve, des proportions,
des animations, du décor ou de leur conformité à une référence canonique.
Le statut artistique de ces éléments reste distinct du succès technique de
la recette et de cette revue.
