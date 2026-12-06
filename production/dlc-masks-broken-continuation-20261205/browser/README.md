# Recette navigateur — leçon de Silex

**PASS : 10 scénarios, aucune erreur de page, aucune requête ou réponse HTTP inattendue.** Le passage final utilise Chromium **153.0.8010.0** et les vrais composants `PitExperienceV79`, `PitMasksBrokenPrologue`, `PitMasksBrokenLesson` et `PitCanvas`.

## Résultats

| Vérification | Résultat observé |
| --- | --- |
| Accès depuis le Pit | Le bouton de production ouvre le prélude ; le râtelier reste nécessaire avant l’épreuve. |
| Neuf poses | Les neuf PNG natifs sont décodés et leurs dimensions et SHA-256 correspondent aux fichiers servis. |
| Cadrage commun | Origine gauche/haut commune, hauteur constante et largeur de 256/384 pour les six poses étroites. Aucun miroir ni recentrage ajouté. |
| Commandes | Les quatre passages, précédent/suivant au clavier, lecture, pause, reprise et fin sur la neuvième pose fonctionnent. Aucun bouclage automatique. |
| Mouvement réduit | Respecté à l’ouverture et lors d’un changement de préférence ; les commandes pas à pas restent disponibles. |
| Erreur d’image | Un HTTP 503 volontaire sur `idle_00.png` affiche le message et le bouton de reprise ; le vrai PNG est ensuite servi et décodé intact. |
| Formats | Vérifications à 1 440 × 1 100, 390 × 844 et 320 × 844 ; aucun débordement horizontal. Les commandes ont au moins 44 px de hauteur. |
| Progression | La démonstration n’écrit aucun reçu. L’observation du râtelier persiste et reste isolée entre les deux propriétaires. |
| Aller-retour natif | L’entrée et le retour depuis le vrai `PitCanvas` fonctionnent sans attribuer de pratique à la garde. |
| Épreuve réelle | **Quatre ripostes, zéro erreur, 552 ticks — 9,2 secondes de simulation.** Le seul changement de stockage est le reçu `guard-practised` du propriétaire concerné. Aucun résultat de duel ni transition de campagne n’est transmis. |

La réussite de l’épreuve est produite par les touches publiques : garde basse (`KeyO`), approche (`KeyD`) et frappe légère (`KeyJ`). Le harnais lit les indicateurs DOM de l’épreuve ; il ne modifie aucun état de combat, compteur d’objectif ou résultat. Un navigateur frais est ouvert avant ce parcours pour libérer les caches des nombreux remontages précédents. Son râtelier est examiné à nouveau par le bouton de production ; aucun stockage n’est copié ou préinitialisé.

## Preuves

- [report.json](report.json) : les dix scénarios, les huit transitions observées de riposte, les dimensions des neuf sources, 16 relevés de géométrie, les fichiers natifs servis et les empreintes des 29 captures.
- [bundle-inputs.json](bundle-inputs.json) : chemins, tailles et SHA-256 des sources réellement regroupées par esbuild. Le SHA-256 du **fichier exact** est enregistré dans `report.json` ; les sources sont relues à la fin pour refuser une modification concurrente.
- [required-native-paths.txt](required-native-paths.txt) : inventaire natif préalable, complété des deux ressources historiques demandées pendant la découverte du parcours.
- [missing-before-restoration-native-paths.txt](missing-before-restoration-native-paths.txt) : les 88 absences du checkout ciblé **avant restauration** ; ce fichier ne décrit pas l’état final.

Les reçus de restauration sont conservés dans le [dossier natif adjacent](../native-restoration/). Ils rattachent les octets au parent `2a93898daf2e49abcd4a7c38d040a684fa0d3979`. Le rapport final ne signale aucun asset manquant.

### Captures à consulter

- [Vue d’ensemble du prélude](desktop-prologue-overview.png).
- Les neuf figures `desktop-frame-0-idle_00.png` à `desktop-frame-8-special_1_02.png`, une figure complète par pose, avec sa surface et sa légende.
- [Statut candidat et source originale](desktop-source-status.png).
- [Estoc entier à 320 px](mobile-320-frame-7-special_1_01.png) et [à 390 px](mobile-390-frame-7-special_1_01.png), plus leurs commandes et liens dans les captures mobiles correspondantes.
- [État d’erreur d’image](desktop-image-error.png) et [commande de reprise](desktop-image-retry-control.png).
- [Briefing natif](desktop-native-trial-briefing.png), [quatre ripostes réussies](desktop-native-trial-success.png) et [reçu authentique au retour](desktop-authentic-guard-receipt.png).

Les figures desktop sont des captures complètes du composant `figure`. Les vues mobiles et les contrôles utilisent le viewport réel, sans assemblage ni retouche. La vue d’ensemble couvre le prélude complet. Les dimensions et le mode de chaque capture sont consignés dans `report.json`.

## Portée précise

Le Chromium headless fourni conserve toutes les pages en état visible/focalisé, même après activation d’un second onglet. La recette vérifie donc les gestionnaires avec un événement `blur` contrôlé, puis avec `document.hidden` temporairement émulé pendant `visibilitychange`. Le descripteur initial est restauré. Elle confirme la pause et l’absence de reprise automatique, **sans revendiquer un changement d’onglet système réel**. Cette émulation ne concerne pas le moteur, ses ticks ou la progression.

Le statut DLC provient du générateur de production, exécuté sur le checkout ciblé : son résultat local de 0/18 packs présents n’est pas une conclusion sur les archives disponibles dans le dépôt. La recette porte sur le prélude et l’épreuve du kit natif existant. Les neuf poses restent des illustrations candidates ; elle ne leur attribue ni validation artistique humaine, ni fidélité canonique certifiée, ni admission comme combattant jouable.

Le premier passage interrompu a été conservé hors du lot publié. Il avait identifié deux ressources historiques absentes du checkout et une fermeture de navigateur pendant l’épreuve. Après restauration, le passage final complet ci-dessus réussit ; ses seules fermetures de navigateur sont les deux fermetures explicitement demandées par le harnais.

## Reproduction

Depuis la racine du dépôt, avec les dépendances verrouillées, les assets natifs présents et le runtime Chromium local déjà installé :

```sh
node scripts/qa-masks-broken-lesson-20261205.mjs
```

Le script accepte un dossier de sortie en premier argument. `DLC_BROWSER_RUNTIME` peut désigner le runtime Chromium installé ; `CHROMIUM_EXECUTABLE` peut sélectionner son exécutable. Le serveur lit uniquement les fichiers locaux : il ne télécharge aucun blob Git pendant une requête image. Aucun fichier applicatif ni état de production réservé aux tests n’est créé.
