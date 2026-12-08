# LOT16 — contrats de personnalisation et flèche de l’arc natif

Base : `45845eb08af6ce519908d1ceaf51d68af15e278c`.

## Corrections limitées

La sélection d’une référence PHG remplace le gabarit jouable par son approximation déjà installée et retire le profil nommé précédent. Elle conservait cependant une corpulence interdite pour ce nouveau corps. Super/Colosse → Valkyrie produisait ainsi un brouillon `huntress/colossal`, sans étude dédiée visible, puis la sauvegarde supprimait `colossal` et faisait apparaître l’étude équilibrée. Classic/Sec → Berserker PHG gardait de la même façon une corpulence non prise en charge par Super.

`applyPhgBodyReferenceV177` utilise maintenant le même garde `hunterBuildAllowedV180` que les autres sélecteurs anatomiques. Seule une corpulence incompatible est retirée. L’absence de valeur conserve le défaut Athlétique (`balanced`) existant ; aucun réglage PHG ne force une corpulence au nom d’une prétendue fidélité canonique. Les corpulences compatibles, pièces, couleurs, assemblages, sacs et sélections d’arsenal restent conservés.

L’arrivée du premier arc natif révélait un autre défaut : le chemin de rendu d’une arme produite supprimait la flèche encochée et le préchargeur cessait de la charger. `HunterRigPreview` et `HuntCanvas` réutilisent maintenant la flèche existante avec la même matrice de main et de visée que l’arc natif. Le helper partagé `producedArsenalNockedArrowRegistration` place son talon sur un point visible de corde, sans changer l’échelle de la flèche. Le préchargeur conserve la flèche lorsqu’il remplace uniquement le corps de l’arc. Le chemin de l’arc historique garde ses matrices et ses conditions d’affichage.

La calibration projette le point natif de corde `(368, 775)` par le placement réel du PNG, puis aligne le talon du sprite de flèche `(124, 229)`. Le fit du modèle utilise ses bornes visibles de 1 473 pixels de haut, avec un grand côté de 205 unités rig ; la translation locale obtenue vaut environ `(80,50034, 0)`. Les deux renderers composent main × visée × correction de flèche ; le modèle d’arc garde son propre fit natif. Les repères ont été inspectés dans les images inchangées (`bow-contact-landmarks.json`) et restent des calibrations visuelles de travail, pas des dimensions canoniques ni une animation de corde. Les modèles sans calibration dédiée gardent la position précédente.

## Contrats de sélection conservés

- Une référence PHG explicite prend priorité dans le choix d’étude. Une sélection fraîche de profil nommé retire la référence PHG ; une sélection PHG retire le profil nommé.
- L’étude doit correspondre exactement à l’identité, au corps et à la corpulence. Une étude Athlétique ne représente pas un corps Puissant. L’absence de référence explicite permet seulement les études déclarées génériques.
- Le changement explicite de corps retire la référence PHG et tout profil devenu incompatible ; il conserve les corpulences encore autorisées.
- Les études restent des images fixes séparées du corps animé. Le choix local d’étude et de vue dans le composant n’ajoute aucun nouveau champ de sauvegarde.
- Une vue demandée indisponible renvoie la première vue réellement reçue. Le composant affiche son vrai libellé et sa vraie source ; aucune vue arrière ni aucun profil opposé ne sont synthétisés.
- Cleopatra LOT16 est dédiée à `cleopatra`, `huntress/balanced`, en trois quarts. Samurai n’a reçu aucune image et ne gagne aucune entrée de catalogue ; sa référence PHG existante reste sélectionnable avec le repli vide documenté.

## Vérification ciblée

Les journaux `runtime-phg-before.log` et `runtime-bow-before.log` enregistrent chacun quatre échecs réels et une régression déjà passante, avant leur correction. Après le premier raccord de présence, `runtime-bow-calibration-before.log` démontre encore deux écarts de contact : environ 80,5003 pixels dans le rig et 24,3178 pixels à une échelle de 0,302083. La version calibrée passe les cinq tests d’arc dans `runtime-bow-calibration-after.log`. Les JSON associés conservent les commandes et les empreintes des fichiers lors des reproductions. Les journaux bruts ne sont pas nettoyés ; les espaces du reporter Node sont conservés.

Les suites ajoutées couvrent cinq tests PHG, cinq tests de flèche et quatre tests d’étude Cleopatra/Samurai. Le passage PHG couvre 782 combinaisons valides corps/corpulence vers les 34 références. Le test de flèche exécute les fonctions Canvas et la boucle de préchargement réelles extraites du source, les solveurs de rig et matrices réels, et le composant React réel rendu en HTML. Il vérifie le contact des repères réellement dessinés et la concordance DOM/Canvas dans les deux orientations, plusieurs angles et plusieurs échelles. Il ne prétend pas simuler un navigateur complet. Le contrôle navigateur intégré appartient à la preuve commune LOT16.

Le test de préservation PHG final vérifie le véritable champ `missionProgress`. Ce renforcement intervient après le premier journal PHG après correction ; la passe commune qualifie cette version finale du test. Le nombre de tests ne change pas.

La passe commune finale qualifie **204 tests sur 29 fichiers**, dont les 14 nouveaux tests de ce chantier ; les passages ciblés se recouvrent et ne sont pas additionnés. La fixture historique de repli vide utilise désormais Samurai, car Cleopatra dispose réellement d’une étude.

La qualification TypeScript réussit sur six racines réelles : `phgCustomizationReferencesV177.ts`, `producedBodyStudies.ts`, `producedArsenal.ts`, `HunterRigPreview.tsx`, `HuntCanvas.tsx` et le fixture navigateur LOT16. Elle charge **617 fichiers projet / 1 590 sources et déclarations**, sans diagnostic, en 8 197 ms. Les options du projet sont conservées, à l’exception de `noEmit: true` et `incremental: false` en mémoire. Les déclarations Next/CSS/images sont celles installées. Les corps sémantiques des dépendances transitoires ne font pas l’objet d’une compilation générale.

L’audit de résolution couvre 2 051 imports littéraux : 2 032 résolutions normales et 19 correspondances ambiantes des déclarations Next réelles, sans import manquant. L’audit des nouveaux liens runtime trouve uniquement PHG → garde de corpulence, sans chemin de retour. ESLint qualifie les quatre sources modifiées et les quatre tests nouveaux ou adaptés, sans erreur ni avertissement ; une note informative Babel sur la taille historique de `HuntCanvas.tsx` est conservée dans son stderr. Le rapport `runtime-verification.json` renseigne les commandes, périmètres et empreintes exacts.

La preuve navigateur finale pilotée par le root passe **25 scénarios**, avec **60 mesures de cadres et une comparaison** entre acteur et aperçu, quatre mesures du contact de flèche et trois contrôles des couleurs du caster. L’écart maximal talon/corde mesuré par les positions CSS réelles vaut **0,0275687092 pixel**, sous la tolérance de 0,25 pixel. Les 31 entrées restent stables ; aucune erreur JavaScript ni ressource manquante n’est relevée. Les 26 captures et planches appartiennent au dossier `browser/`. Cette vérification de composants et de sauvegarde ne constitue pas un parcours de campagne complet ni une mesure de FPS.

## Limites conservées

L’ajout de la flèche encochée ne crée aucune animation de corde, aucun nouveau projectile, aucune statistique, ni aucune nouvelle règle de charge, de tir ou de récupération. Le Canvas conserve les conditions historiques : visée ou bref refroidissement au-delà de 0,08 seconde, et absence de projectile allié vivant de cet arc. L’aperçu n’a pas d’état de projectile et affiche la flèche pendant la visée. Le mode de cadrage `contain` inclut cette couche enregistrée comme les autres images visibles ; les acteurs de scène gardent leur cadrage précédent.

La première revue indépendante de `body_sources_lot14` confirmait l’ordre des matrices, les conditions d’affichage et la préservation des réglages, mais signalait l’absence de contact entre le talon et la corde. Cette observation a conduit à la calibration partagée décrite plus haut. Le contact de ces deux repères de travail est vérifié ; aucune corde tendue, déformation du PNG ou nouvelle animation n’est créée. Le point de lancement des projectiles et les statistiques existantes ne changent pas.

Les nouvelles images et études restent `generated-unvalidated` et `not-certified-1-to-1`. Les corrections de sélection et les contrôles techniques ne certifient pas l’exactitude artistique des personnages ou des armes.
