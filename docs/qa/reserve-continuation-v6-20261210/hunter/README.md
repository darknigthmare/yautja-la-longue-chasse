# Réserve V6 — recette navigateur du chasseur Endgame

## Résultat final

**139 assertions réussies, 18 captures.** Exécution Chromium 158.0.8127.0 du 10 décembre 2026, 13:28:37–13:28:59 UTC (14:28 à Paris), avec Node 22.24.0.

Le rapport `report.json` identifie HEAD `08ac600fe0c50058381ec134e019a19f912e2fc9` et les modifications V6 présentes dans le répertoire de travail. Il conserve les empreintes des **940 sources exécutées** et des **291 ressources servies** ; toutes ont été revérifiées à la fin sans changement. Parmi ces ressources, 57 viennent du répertoire de travail et 234 des blobs exacts de ce HEAD. Aucun remplacement graphique n’est servi.

Zéro exception JavaScript, erreur HTTP, requête échouée ou ressource manquante dans cette passe finale. Le lint des deux nouveaux fichiers de recette est sans diagnostic. Le typage strict ciblé de la fixture est sans diagnostic, avec 1 606 fichiers résolus ; ce contrôle n’est pas un typage complet du dépôt.

## Parcours réellement exécuté

La fixture monte les composants de production `EndgamePanelV213`, `EarthDuelSceneV208`, `EarthDuelHunterV6` et `HunterRigPreview`. Elle utilise leurs styles, les vraies images et le réducteur `actEndgameV213`. Les prérequis de campagne, le costume et l’équipement sont déclarés dans la fixture. La commande initiale `capture-start` ouvre une rencontre légitime du fouisseur des dunes ; ensuite, les actions proviennent des vrais boutons du panneau et des raccourcis clavier.

Deux dimensions d’affichage ont été testées : bureau 1 000 × 980 et mobile 390 × 844 avec préférence système de mouvement réduit.

Les assertions couvrent :

- Les six corps natifs, avec six ensembles de découpes distincts : classic, elder, super, feral, huntress et young.
- Le plus grand cas super/colossal avec le profil Assassin, explicitement signalé comme proxy anatomique.
- Le corps modulaire Rhino Rider, avec masque puis visage découvert. Retirer son masque modulaire fonctionne même si l’ancien `biomaskId` reste renseigné.
- Le masque natif porté, retiré et absent de la sélection ; le visage et l’usure du masque suivent cet état.
- Deux équipements réellement chargés : armure berserker/lames/combistick/capteur/leurre, puis armure scout/disque/plasma/filet/piège. Le gauntlet City Hunter et l’usure sont relayés.
- La scène conserve son `viewBox` exact 600 × 180, son rapport responsive et son ancre 170:150. Le corps et son équipement restent dans le cadre, y compris le gabarit maximal sur mobile ; aucune largeur de page supplémentaire n’est créée. La comparaison CSS tolère uniquement l’arrondi Chromium à 1/64 de pixel.
- Pendant la capture, le combistick ou le disque restent portés/repliés ; les lames sont rétractées, aucune visée laser n’est activée et aucune arme de main létale n’est dégainée.
- Les commandes de parade, feinte, poursuite et tension du filet font progresser le réducteur. La tension du filet réduit la santé cible sans incrémenter le compteur d’échange, conformément au moteur existant.
- Le dialogue du panneau correspond exactement à l’état natif. La saisie dans un champ, les raccourcis modifiés et le blocage des actions ne déclenchent pas de commande.
- La posture reste immobile lorsque seul le temps passe. Les surfaces du corps, des plaques et de l’usure partagent la même interpolation ; le blocage et le mouvement réduit la suppriment.
- Les deux affichages atteignent réellement la décision au filet avec cible vivante et sans action létale/trophée disponible. Sur bureau, « Laisser repartir vivant » ferme la rencontre sans ajouter de captif, d’admission en attente ou de déshonneur.

## Captures à consulter

- `desktop-classic-equipped.png` : panneau de production, chasseur et équipement initiaux.
- `desktop-native-face.png` : visage natif après retrait du masque.
- `desktop-body-assassin-proxy.png` : gabarit maximal, statut de proxy conservé dans le rapport.
- `desktop-modular-rhino.png` et `desktop-modular-rhino-bare.png` : vrai corps modulaire, avec et sans masque.
- `desktop-alternate-kit.png` : second équipement avec canon d’épaule au repos.
- `desktop-live-net-decision.png` : décision réelle après les échanges de capture.
- `desktop-released-alive.png` : libération par le bouton de production.
- `mobile-reduced-largest-reduced.png` : plus grand gabarit dans le cadre mobile.
- `mobile-reduced-live-net-decision.png` : même décision vivante sur mobile, Rhino sans masque.

Revue visuelle effectuée sur ces scènes à leur échelle de capture : acteurs visibles, aucun découpage du chasseur par le cadre, aucun membre ou équipement détaché observé dans les poses capturées. Les captures n’attestent pas à elles seules la qualité anatomique ou artistique canonique.

## Portée et limites

Cette recette exerce une vraie UI de production et le moteur de rencontre natif en mémoire. Elle **ne traverse pas une campagne GameClient complète**, ne charge pas une sauvegarde utilisateur et ne passe ni par l’écriture persistante ni par l’admission en réserve. Aucun service réseau ou rédacteur d’inventaire simulé n’est introduit dans le parcours exécuté ; les conditions initiales restent des données de fixture déclarées.

Le chasseur utilise une posture native de maintien. Aucun clip de lancer de filet n’est disponible. Le profil Assassin conserve sa limite de proxy anatomique. Le chargement des images et le respect du cadre ne valent pas certification de fidélité canonique 1:1, validation artistique humaine, réussite CI, admission d’inventaire ou autorisation de déploiement.

## Reprise après alignement au sol

La recette complète a été rejouée après le gel du manifeste et du resolveur des six faunes originales. Leurs pivots idle/fallback ont été ajustés par le travail principal ; le chasseur, la scène EarthDuel, les images et leur échelle sont inchangés. Cette reprise fournit les 139 assertions, les 18 captures et les 940 empreintes de sources finales présentées ici. Le rapport réussi précédent de 13:18 UTC est remplacé par celui de 13:28 UTC. `alignment-replay.json` identifie les trois sources modifiées entre les deux passes.

## Historique de mise au point de la recette

- `attempt-01-command-counter` : assertion de harnais corrigée ; un geste de tension ne compte pas comme un nouvel échange.
- `attempt-02-space` : interruption d’espace disque après 42 assertions ; les deux fichiers de diagnostic restés vides et les captures existantes sont conservés. La passe suivante a utilisé `/tmp` pour ses sorties.
- `attempt-03-resource-router` : le serveur de recette hérité ignorait `/assets/user-variants`. Le repli de production a été détecté puis le routage QA corrigé pour servir les fichiers natifs.
- `attempt-04-css-rounding` : 117 assertions passaient ; la comparaison de rapport responsive était trop stricte pour l’arrondi CSS subpixel. Elle a été remplacée par une comparaison de hauteur à 0,02 pixel près.

Ces essais restent historiques. Seul `report.json` à la racine de ce dossier est le reçu final réussi. Les fichiers sources de la recette se trouvent dans `tests/browser/reserve-endgame-hunter-v6-fixture.tsx` et `scripts/qa-reserve-endgame-hunter-browser-v6.mjs`. Aucun fichier gameplay, workflow ou admission d’inventaire n’a été modifié par ce sous-travail.
