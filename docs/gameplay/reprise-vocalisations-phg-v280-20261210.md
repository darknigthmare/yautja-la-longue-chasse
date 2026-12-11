# Vocalisations, mimicry et arsenal PHG — continuation V280

## Périmètre livré

Cette passe continue la PR #312 depuis `0d4edafb8f22e1d61247e94b7f127600c6ca77c8`. Elle ferme des défauts de collision, de récupération, de son et de rendu sur le moteur existant, puis intègre trois nouvelles révisions d’armes. Les réglages de pièges mimicry et de leurres sur corps des lots précédents restent le point d’entrée utilisateur.

| Problème observé | Comportement après correction |
| --- | --- |
| Un projectile pouvait parcourir tout le pas de simulation alors qu’il ne lui restait qu’une fraction de ce temps à vivre | Le déplacement et la collision sont bornés par sa durée de vie restante, y compris après un retard de lancement ou une reprise de checkpoint |
| Une arme récupérable pouvait se déposer sur un sol inexistant au-dessus d’un gouffre | Les appuis réels et les ponts sont respectés ; une arme tombée dans le vide ne devient pas un objet posé et ne rend pas sa charge |
| Un couvert détruit pouvait conserver un obstacle dérivé invisible | Les deux parcours de destruction et la restauration éliminent l’obstacle dérivé du couvert détruit ; le cache source de la carte reste intact |
| Le lanceur City disposait encore de dix munitions | Réserve ramenée à huit, avec migration bornée des anciennes réserves au checkpoint |
| Exalted n’affichait qu’une épée correctement | Deux mains, deux instances du kit natif, attache et occlusion propres à chaque côté |
| La chaîne Oni était un simple trait | Maillons métalliques alternés sur le segment natif, adaptés aux visions et au mode mouvements réduits |
| Des boucles The Isles restaient marquées actives après une pause ou un refus de démarrage audio | Les voix courantes peuvent réellement repartir une seule fois après reprise autorisée |
| La stéréo moteur/rotor ne suivait pas l’orientation du joueur | Les panoramiques suivent l’orientation de l’auditeur sans recréer les oscillateurs actifs |
| Les nappes et pulsations étaient liées au volume des effets | Elles utilisent le bus musique ; les anciens appels audio conservent leur bus d’effets par défaut |
| Un ancien événement facial pouvait reparaître après une pause | Les événements périmés, sans présentation valide, ou associés à un acteur mort sont consommés sans rejouer le visage |

La réserve de huit du Wrist Launcher est explicitement documentée par [IllFonic, patch 2.39 du 19 avril 2022](https://forum.predator.illfonic.com/t/patch-notes-2-39/27316). L’application à ce modèle ne revendique pas un audit exhaustif de tous les équilibrages ultérieurs. Les autres valeurs de combat demeurent celles de La Longue Chasse.

## Sauvegarde et inventaire

La correction City vérifie huit tirs réels, le refus du neuvième, le changement d’emplacement et la reprise. Une ancienne réserve de neuf ou dix est bornée à huit ; une réserve déjà consommée, par exemple trois ou zéro, n’est pas remplie. Les identifiants d’arme et d’emplacement ne changent pas.

Le catalogue garde ses **235 identités d’équipement** et leurs familles. Les trois PNG V280 sont des révisions sélectionnées pour les mêmes objets. Les **255 images natives historiques** sont préservées à l’identique. Le registre de gameplay est reconstruit depuis le code de production, notamment pour refléter la réserve City.

Les projectiles récupérables conservent la logique de restitution unique. Une disparition dans un gouffre ne crée pas de remboursement, d’objet fantôme ou de résurrection au chargement.

## Son et visage dans The Isles

Les tests distinguent la préparation d’un canal, son démarrage réel et sa fin. Ils ne considèrent plus qu’une clé présente dans une collection suffit à prouver qu’une boucle joue. La reprise utilise l’état courant de la scène, ce qui empêche le retour d’une ancienne voix déjà invalidée.

Le moteur et le rotor gardent leur oscillateur pendant le déplacement de l’auditeur ; seul leur panoramique est actualisé. Les nappes et les pulsations passent par le gain musique. Une musique coupée peut donc rester silencieuse pendant que les effets du monde continuent, et réciproquement.

La preuve Chromium audio applique un vrai geste utilisateur, suspend et reprend le contexte natif, puis mesure la stéréo PCM et le niveau du bus musique. L’inventaire des enregistrements facultatifs y est volontairement vide pour isoler la synthèse originale : ce contrôle ne prétend pas faire écouter tous les enregistrements du jeu ni monter toute l’interface The Isles.

## Rendu des armes

Les trois nouveaux sprites concernent **Elder Sword**, **War Club** et **Feral Crossbolt Gun**. L’orientation de port d’Elder et la marge transparente du Crossbolt ont été contrôlées sur le corps complet. La largeur du plan Three de The Isles suit désormais celle du canevas pour conserver les proportions du chasseur.

Les deux épées d’Exalted suivent chacune leur main, sans multiplier les statistiques de combat. La chaîne Oni utilise le projectile existant ; sa représentation ne modifie pas les dégâts, la traction, les entraves ou l’occlusion par les murs.

La [note artistique V280](phg-art-v280-20261210.md) expose les sources, les coordonnées de calage et les limites. Aucun résultat de test ne transforme une révision générée en sprite certifié 1:1.

## Qualification et reproduction

Le reçu principal est `production/phg-mimicry-arsenal-20261210/v280/qualification.json`. Il associe les résultats aux empreintes réelles des sources. Les reçus intermédiaires de physique et du canevas Crossbolt documentent leurs états avant le raccord final Oni ; le lanceur complet et les preuves natives finaux qualifient la composition.

| Contrôle local final | Résultat |
| --- | --- |
| Lanceur PHG | 348/348, aucun échec ni test ignoré, 35 fichiers |
| TypeScript strict | Aucun diagnostic, graphe réel de 1 693 fichiers |
| Lint | 30 fichiers, zéro avertissement |
| HuntCanvas monté avec commandes réelles | 18/18 ; 249 ressources, aucun manque ni erreur JavaScript |
| Personnages et armes natifs | 26 poses ; 61 ressources ; 10 contrôles réussis |
| Chaîne Oni dans Chromium | 8 vues et 8 contrôles, plus deux comparaisons de simulation |
| Audio The Isles dans Chromium | 13/13, geste utilisateur et mesures PCM réels |
| Catalogue et aperçus | 235 équipements, 258 PNG et 258 aperçus vérifiés ; 20 tests ciblés réussis |

Les suites ciblées recoupent le lanceur complet et ne s’additionnent pas à son total. Un premier essai de l’interface a été interrompu par un crash de la cible Chromium ; son reçu incomplet est conservé séparément. La relance complète, sans changement de code jeu, a passé les dix-huit contrôles.

```bash
node scripts/test-phg-continuation-v276.mjs
python3 scripts/build-produced-arsenal-manifest.py --check
node scripts/build-produced-arsenal-previews.mjs --check
node scripts/qa-hunt-mimicry-management-v276.mjs
node scripts/qa-phg-native-art-v280.mjs
node scripts/qa-phg-oni-chain-v280.mjs
node production/phg-mimicry-arsenal-20261210/v280/audio/verify-isles-audio-v280.mjs "$CHROMIUM_PATH"
```

Le lanceur PHG comprend 35 fichiers, dont les huit nouveaux fichiers V280. Les tests de projectiles, de couvert et d’audio possèdent des reproductions de l’échec sur le comportement antérieur. Les anciennes recettes AST ont uniquement reçu les dépendances natives qui leur manquaient ; leurs assertions ne sont pas affaiblies pour accepter les nouvelles sorties.

Le contrôle TypeScript final applique tous les diagnostics pré-émission stricts au graphe réel des dix modules de production modifiés, et non uniquement à leurs lignes modifiées. Il ne constitue pas un build de tout le dépôt.

Les workflows Assets et Modular incluent les nouvelles sources, les PNG, les aperçus, les tests et les recettes navigateur. Le checkout reste borné aux ressources effectivement nécessaires. V113 déclare vingt nouveaux chemins d’entrée ; les rapports et captures de sortie ne sont pas utilisés comme sources de génération.

## Essai dans le jeu

1. Dans une chasse, ouvrir **Échap → Programmer les pièges** et choisir une voix disponible. Le choix vaut pour les prochains dispositifs. Vérifier la préécoute, son retour à **Écouter**, puis une relecture avec un clic.
2. Avec un leurre chargé, sélectionner la pose au sol, le lancer ou la fixation sur un corps utilisable. Vérifier que le dispositif garde sa programmation après suspension/reprise et qu’un dispositif neutralisé reste détruit.
3. Équiper le modèle City et compter ses huit tirs. Reprendre une partie partiellement consommée : la réserve restante ne doit pas être remplie.
4. Équiper successivement Elder, War Club, Exalted et le Crossbolt. Contrôler repos, marche, course et les deux orientations. Avec Exalted, suivre chaque main ; avec le Crossbolt, vérifier la longueur entière du rail.
5. Utiliser Oni face à une cible dégagée puis protégée par un mur. Comparer les visions et l’option de mouvements réduits : les maillons restent attachés au même trajet.
6. Dans The Isles, interrompre puis reprendre le son après un geste utilisateur. Tourner autour d’une source moteur/rotor et comparer séparément les volumes musique et effets.

Cette recette manuelle complète les scènes automatisées. Elle ne constitue pas une attestation d’exécution sur toutes les cartes ni sur une manette physique.

## Publication et travaux encore ouverts

Le lot est destiné à la branche de la **PR #312**. Sa publication est distincte d’une fusion, d’un déploiement et de l’admission d’un nouvel inventaire officiel. Les preuves et inventaires QA historiques restent conservés ; un ancien succès CI n’est pas attribué à cette nouvelle source.

Les manquants de référence visuelle restent explicitement ouverts dans la note artistique : trait chargé Crossbolt, pointe Oni, mécanisme City, détails Alpha Sickle, lance Feral assemblée et morphologies PHG individuelles. Ils demandent leurs sources et leur raccord propres ; ils ne sont pas marqués terminés parce que le modèle figure déjà dans le catalogue.
