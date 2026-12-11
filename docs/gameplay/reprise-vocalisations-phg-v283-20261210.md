# Reprise vocalisations / PHG — V283 — 10 décembre 2026

## Point de départ vérifié

Cette continuation part du commit publié `2d498d035e70fd456f2ab68c42fe43edf84d16bf` de la PR #312. Le lot V282 était déjà présent sur GitHub : pièges sur corps transportés, continuité des reçus faciaux et composant de carreau Crossbolt. Le travail V283 corrige des défauts reproduits sur cette base et raccorde les profils PHG existants au simulateur de The Isles.

## Voix et état individuel du visage

Le port du biomask agit maintenant pendant la voix, avec une transition acoustique de 30 ms. Retirer puis remettre le masque conserve l'enregistrement ou les oscillateurs actifs, la prise choisie, l'heure de départ, la durée et le reçu qui anime le visage. La distance, la stéréo, l'obstruction des parois et le mix général gardent leurs propres étages. Une action sur le masque pendant le silence ne crée pas de son. Le Feral à visage ouvert n'acquiert pas un étouffement de masque fermé.

Le raccord existe dans la chasse native, dans la scène locale Isles et dans le récepteur des autres chasseurs. Le récepteur utilise la présentation courante du masque ; aucun champ réseau ni nouvelle autorité de combat distante n'est ajouté. La preuve PCM fait fonctionner le vrai moteur Web Audio avec un signal diagnostique déclaré, puis la synthèse originale. Elle ne présente pas ce signal comme un enregistrement de film.

Les vues temporaires des ennemis Yautja et des compagnons reçoivent aussi leur propre état vital. Un joueur mort ne fige plus le visage d'un compagnon vivant ; une cible morte ne reprend plus la phase vivante du joueur. Un compagnon à terre reste vivant et secourable. Le test facial appelle le mélangeur natif à la frontière de peinture avec une tête découverte de fixture. Il ne prétend pas avoir vu cligner les quatre cibles NBP produites, dont les têtes sont actuellement couvertes.

## Crossbolt : le carreau suit son véritable chargeur

La réserve portée et le chargeur sont deux informations distinctes. Le carreau visible dépend désormais du mécanisme du modèle : il reste absent après le troisième tir, pendant le réarmement et après une interruption, même s'il reste des munitions en réserve. La fin effective de la recharge le rétablit. Pause, changement d'arme et restauration d'un checkpoint ne remplissent pas gratuitement le chargeur.

Ce correctif ne change ni le PNG, ni ses pivots, ni la capacité, ni les dégâts, ni le coût du tir. Le Crossbolt n'a pas de délai de déploiement : son champ d'animation de déploiement n'est donc pas transformé en interdiction de tirer.

## Modèles PHG dans The Isles

La scène construit la table des modèles à partir de l'apparence équipée validée. La session en conserve une copie figée, limitée aux familles portées et aux lames de secours. Le même profil partagé fournit les statistiques, les chargeurs, la chauffe et les techniques. Les apparences distantes restent des données de présentation.

| Élément | Comportement raccordé |
| --- | --- |
| Crossbolt Feral | Trois tirs dans le chargeur, réserve finie, réarmement réel, guidage en trois dimensions à vitesse angulaire bornée. |
| Guidage | Visée active, masque porté et fonctionnel, même arme et même modèle encore actifs, acteur disponible, trajets visibles. Changer d'arme conserve le projectile déjà lancé mais arrête sa correction de trajectoire. |
| Trident Gladiator | Un exemplaire physique lancé, lames de secours lorsque le trident est absent, récupération unique bornée à la capacité. |
| Fouet Oni | Projectile réel ; traction et immobilisation appliquées à la cible effectivement contactée. |
| Lanceur City | Réserve du modèle de huit projectiles ; pas de charge plasma ni double coût thermique. |
| Canon portatif et Œil de Râ | Tirs immédiats, courbe de projectile et chargeur énergétique avec son propre réarmement. |
| Exalted | Profil des techniques et fente lourde transmis au déplacement natif, avec ses collisions et sans invulnérabilité d'esquive ajoutée. |
| Contacts et récupération | Première intersection physique déterminante ; un retour bloqué se dépose au sol. Une paroi, la mort ou l'expiration empêchent un remboursement inaccessible. |

Le HUD affiche le nom du modèle, la réserve totale, les tirs prêts dans le chargeur et le réarmement. Les jauges et les effets thermiques lisent le mécanisme de l'arme concernée, y compris séparément le canon d'épaule. La présentation réseau reprend ces mêmes valeurs. La campagne et son inventaire ne sont pas modifiés par une session Isles.

La collision des armes utilise maintenant un parcours exact des colonnes de terrain à la hauteur du projectile. L'ancien échantillonnage de visibilité sautait les segments horizontaux courts et les chutes verticales. La reproduction a notamment montré un vrai projectile City payé, au pas de `1/60 s`, conservé à l'intérieur d'un mur natif de cinq mètres. Le correctif arrête ce projectile et laisse passer le même tir au-dessus du mur. Il traite aussi les diagonales, les sols relevés, les cartes chargées à la demande et le fond de l'eau. Le feuillage bas reste traversable au-dessus de son sol. Les règles séparées de perception IA et d'obstruction acoustique restent celles de leurs moteurs.

## Vérification et provenance

Les preuves V283 sont regroupées dans `production/phg-mimicry-arsenal-20261210/v283/`. Les rapports détaillent leurs sources et leur périmètre ; les essais interrompus ou infructueux restent conservés séparément. Aucun reçu V282 n'est remplacé.

- Audio : 69 cas ciblés réussis et 11 contrôles Chromium avec mesure PCM native.
- Crossbolt et mécanismes : 55 cas ciblés réussis. Une compilation initiale interrompue est conservée ; le seul fichier concerné a été repris et a passé ses 14 cas.
- Rendu Crossbolt : 17 contrôles, 34 états portés et quatre visions du projectile, avec les véritables images natives. Les silhouettes, l'ancrage et l'absence de carreau pendant les états vides ont été inspectés.
- Adaptateur Isles et support : 43 cas ciblés réussis, dont 18 nouveaux scénarios PHG. La fente utilise le vrai déplacement contre une paroi.
- Visages par acteur : cinq échecs reproduits sur la base publiée, cinq succès après correction.
- Collision physique Isles : neuf cas ciblés réussis, avec quatre défauts reproduits sur la base et un contrôle libre conservé ; helper typé et relu indépendamment.
- Scène complète Isles, avant le dernier raccord de collision : huit contrôles par boutons et clavier, du kit équipé à la sortie, avec tirs, chargeur vide, interruption, changement d'arme, recharge et rugissement pendant le retrait du masque.

Les 172 cas ciblés audio, Crossbolt, Isles et visages sont distincts et vérifiés dans `test-count-review.json`. Les neuf cas de collision supplémentaires portent le total à **181 cas dans 16 fichiers**. Ils proviennent de plusieurs exécutions, pas d'une prétendue suite globale unique. La qualification finale est consignée dans le bilan V283. Le rapprochement des ressources de la scène complète et des manifestes de CI figure dans `isles/ci-asset-coverage.json`.

Deux premiers essais de la scène sont conservés : attente insuffisante du montage du hub, puis ressource Crossbolt absente du serveur de fixture. Le serveur final sert l'arme et le carreau à partir de leurs octets Git publiés. Aucun remplacement visuel n'a été fabriqué pour faire réussir le contrôle.

**La recette complète après le dernier raccord de collision reste à confirmer en CI.** Son lancement a subi des interruptions du compilateur local, puis un plantage Chromium avant le premier contrôle. Le passage 8/8 antérieur est conservé dans `isles/browser-before-collision/`, le plantage dans `isles/browser-after-collision-crash/` ; ils ne sont pas additionnés ni présentés comme une réussite sur la source finale. Une expérience de serveur à faible rétention mémoire n'a pas franchi la compilation et n'est pas livrée : le script a été restauré aux octets exacts de la recette 8/8. Le nouveau parcours de collision est séparément couvert par ses neuf tests natifs et son contrôle TypeScript strict.

## Qualification à conserver ouverte

La recette historique `isles-parity-v268.test.mjs` donne 39/43 sur la base V282 intacte et sur V283. Les quatre mêmes assertions attendent une attaque de famille de support alors que ces familles utilisent déjà les lames dans la base. Elles n'ont pas été modifiées pour rendre le résultat vert.

Les grands fichiers `HuntCanvas.tsx` et `IslesModeV1.tsx` ont rencontré des limites mémoire lors du lint local, y compris isolés. Leurs interruptions restent visibles dans `root/`. Les petits modules et recettes disposent de leurs contrôles ciblés ; le lint et le typage des graphes complets restent des conditions de la CI. Aucun build global vert n'est revendiqué à partir des seules preuves navigateur.

La dernière observation distante V282 est fournie dans `ci-v282-observed.json`. Aucun inventaire officiel n'a été admis par anticipation. Le refus Vercel observé concerne son quota de déploiement ; il ne constitue pas un diagnostic d'erreur de compilation. La publication du code dans la PR ne vaut pas déploiement du jeu.

## Travail encore ouvert dans ce domaine

Les têtes des variantes utilisateur quittent encore le rendu avant l'échantillonnage facial V62. Leur animation demande des repères anatomiques propres aux véritables images ; réutiliser arbitrairement les repères d'une autre tête ne prouverait pas une fidélité 1:1.

Dans The Isles, la chaîne complète des brûlures et saignements, le sonique Jotun, les boucliers, les drones, le ciblage et certains dispositifs restent à raccorder. Le passage du nom et des statistiques d'un modèle ne suffit pas à les déclarer jouables. Le rendu des projectiles 3D reste celui du mode existant.

Les éléments artistiques encore non validés, dont la pointe Oni, la faucille Alpha, les pièces de réarmement City, la lance Feral complète et certains corps PHG, conservent leurs statuts antérieurs. Cette version ne crée aucune nouvelle identité d'équipement pour une couleur ou un composant du même modèle ; le carreau Crossbolt demeure un composant visuel. Les étiquettes `generated-unvalidated` et `not-certified-1-to-1` restent inchangées.

## Relecture du cadre de production

Les guides locaux du projet et de culture Yautja, la documentation Next présente dans le dépôt et les références `custom-engines` / `game-feel` au commit épinglé ont été consultés. Aucun nouveau fait de lore n'est affirmé : les durées, angles, coûts, acoustiques et distances restent des conventions explicites du jeu existant. Les corrections portent sur l'état individuel d'un acteur, la lisibilité d'une action et la cohérence entre simulation et présentation.
