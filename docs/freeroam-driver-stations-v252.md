# V252 — Treize postes de conduite supplémentaires

## Raccord réalisé

Les véhicules ci-dessous utilisaient le point de placement générique du catalogue. Ils disposent désormais de coordonnées propres pour leur assise, leurs appuis et les surfaces qui passent devant le pilote. Le corps conserve l’apparence modulaire, la stature et l’équipement du joueur.

| Véhicule | Centre de l’assise dans le PNG de 1536 × 1024 | Surface proche réutilisée devant le pilote |
|---|---|---|
| Blade Fighter Viper | 1100, 411 | Rail et flanc du cockpit. |
| Hunter Hoverbike | 1063, 395 | Rebord latéral de la selle reculée. |
| Thunder Fang Warbike | 1161, 357 | Flanc de la grande assise à dossier. |
| Swamp Skimmer | 1030, 390 | Rail tubulaire et flanc du cockpit. |
| Ice Skimmer | 1067, 345 | Rebord du berceau sur la coque gelée. |
| Jungle Strider | 951, 269 | Flanc de l’assise haute du marcheur. |
| Cliff Crawler | 977, 218 | Carénage proche du cockpit ouvert. |
| Burrower Tunnel Rig | 1009, 336 | Flanc et branche proche de l’arceau. |
| River Manta | 1203, 342 | Rail de l’assise située derrière les ailes. |
| Blood Runner | 1060, 352 | Rail et protection de flanc. |
| Bone Grinder | 1011, 442 | Plaque latérale devant le siège du conducteur. |
| Scavenger Raider | 1040, 499 | Rail et mât proches. |
| Enforcer Pursuit Bike | 1045, 330 | Rebord du berceau de selle. |

Les coordonnées détaillées, les dimensions et les SHA-256 sont conservés dans `app/game/data/homeworldTraversalProfilesV252.json`. Les PNG du dépôt ne sont pas modifiés. Le helper `homeworldTraversalProfilesV252.ts` normalise les données V251 et V252 pour le même chemin de rendu stationné ou conduit.

Le Burrower possède bien un siège **ouvert** sous son arceau. Il reçoit son pilote visible. Le premier classement de travail en cabine opaque a été corrigé avant la livraison ; il ne constitue pas un résultat artistique à conserver.

## Anatomie et profondeur

Le bassin se place sur le coussin observé. Les membres gardent leurs longueurs ; le solveur retient les appuis compatibles avec la stature choisie. Les supports de pied raccourcis pour un jeune personnage restent reliés au transport. Le gabarit d’un Super Predator n’est pas ramené à celui d’un corps classique.

Les prises de commande utilisent les rails ou pommeaux visibles. Une courte liaison rejoint la main atteinte par le solveur lorsque la portée anatomique l’exige. L’écart par rapport au point original reste dans le diagnostic `contactError` : il ne devient pas artificiellement nul. Pour ce lot, cet écart reste inférieur à 6 pixels à zoom 1 sur la matrice des corps contrôlée.

Le rendu superpose le côté éloigné du pilote, le véhicule, le côté proche, puis les pixels des surfaces proches et enfin les mains. Les surfaces occultantes proviennent de l’image du véhicule, découpées à l’exécution. Ce traitement ne crée pas une nouvelle perspective ni une nouvelle animation du transport.

Les appuis de pieds et les prises non intégralement visibles restent des adaptations indiquées dans `contactProvenance`. Leur appartenance au châssis visible est contrôlée, mais la géométrie des faces cachées n’est pas certifiée.

## Couverture du catalogue des machines

Les 34 machines possèdent une entrée de diagnostic. Leur répartition après ce lot est la suivante :

| État de présentation | Nombre | Portée |
|---|---:|---|
| Nouveaux postes V252 | 13 | Assise et occultations spécifiques. |
| Postes V251 conservés | 3 | Clan Hoverbike, Scout Grav-Sled et Trophy Carrier. |
| Repères natifs V246 conservés | 1 | Sand Skimmer. |
| Occupant intérieur sans silhouette extérieure | 7 | War Skiff, Siege Crawler, Medivac Scarab, Drop Spear Capsule, Enforcer Interceptor, Enforcer Prison Skiff et Barrier Carrier. |
| Machine explicitement sans pilote | 1 | Tracker Drone Sled, toujours non pilotable dans le catalogue. |
| Placement non calibré, diagnostic conservé | 7 | Cas détaillés ci-dessous. |
| Source toujours exclue | 2 | Blade Fighter K-93 et Hunter Speeder. |

Les sept cas non calibrés sont Canopy Glider, Hunt Deployment Skiff, Grand Trophy Hauler, Mobile Forge, Escape Orb, Trophy Thief Sled et Arbiter Command Chariot. Ils nécessitent respectivement un harnais suspendu, l’identification du rôle parmi plusieurs sièges, un poste de conduite identifiable pour le transport de charge, un poste distinct des opérateurs d’atelier, une composition derrière le vitrage, un poste distinct du piège à trophée et une composition frontale du titulaire du trône. Leur repli n’est pas déclaré conforme.

La politique de cabine supprime uniquement le pilote extérieur qui serait posé sur une coque fermée. Elle ne produit ni vue intérieure ni nouveau mode de commande à distance. Le catalogue, l’acquisition des véhicules, les scènes, les collisions et les sauvegardes ne sont pas modifiés.

## Vérification après reconstruction du 8 décembre 2026

Les preuves et résultats de travail perdus lors de l’interruption de l’environnement ne servent pas d’attestation au présent lot. Les contrôles ci-dessous ont été relancés sur le checkout reconstruit.

| Contrôle | Résultat et portée |
|---|---|
| Suite V252 | 3 tests réussis : sources et identité, contacts anatomiques, couverture du catalogue et politique de visibilité. |
| Sources d’images | 17 PNG contrôlés : les 13 nouveaux profils et les 4 profils V251, dont Ice Fang. Dimensions, SHA-256 et alpha au poste vérifiés depuis les octets du dépôt. |
| Matrice des contacts V252 | 5 226 configurations : 13 véhicules × 67 apparences × 2 orientations × 3 vitesses. Pieds à moins de 0,01 pixel ; bassin sur le coussin ; longueurs des segments conservées. Écart maximal des mains : 5,71743672 pixels à zoom 1. |
| Régression V251 | 2 tests de comportement réussis : assise et appuis des quatre profils antérieurs, stature debout et réduction des animations. Leurs vérifications de sources sont incluses dans le nouveau contrôle des 17 PNG. |
| Canvas de production | 52 compositions réussies : les 13 véhicules avec Classic, Super, Young et Spiked Tail. Tous les calques choisis sont chargés. Les deux sens de présentation sont représentés ; zéro ressource manquante et zéro erreur JavaScript. |
| Cabines et drone | 8 comparaisons de pixels réussies : la demande d’occupant ne peint aucune silhouette extérieure sur les 7 cabines concernées et le drone. Le rendu est identique au véhicule seul ; l’apparence sauvegardée reste inchangée. |
| Analyse statique ciblée | ESLint sans diagnostic sur le helper V252, le module rider, la nouvelle suite et le script de recette. |

Les quatre planches et la capture des politiques de visibilité ont été examinées : [planche 1](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-contact-sheet-1.png), [planche 2 incluant le Burrower](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-contact-sheet-2.png), [planche 3](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-contact-sheet-3.png), [planche 4](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-contact-sheet-4.png) et [cabines/drone](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-pilot-visibility.png).

Le [rapport final](../production/freeroam-modular-presence-20261208/profiles-v252/canvas-report.json) contient les observations de chaque composition, dix empreintes de sources prises avant compilation et l’empreinte du bundle réellement exécuté. Le script vérifie que ces sources n’ont pas changé pendant la recette. Ce passage a été recompilé après le raccord Golden Angel effectué dans les renderers centraux ; les armes sélectionnées dans cette recette sont wristblades, plasma-caster et combistick.

Une tentative intermédiaire a échoué à l’écriture du rapport par manque d’espace disque. Elle a été suivie d’une exécution complète réussie : le JSON final a été relu et contient bien les 52 compositions, les 8 politiques, les 5 captures et aucune erreur. Le rapport tronqué de la tentative échouée n’est pas utilisé.

La vérification ne certifie pas des vues de profil, de dos ou de dessus du personnage qui n’existent pas dans les images de corps. Les silhouettes, les échelles biologiques en mètres, les faces cachées et tous les raccords restent soumis à la revue artistique prévue par le projet. Aucun statut `validated` n’est attribué par ces tests.

## Reproduction

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-profiles-v252.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  --test-name-pattern='standing feet|standing balance' \
  tests/homeworld-traversal-profiles-v251.test.mjs

CHROMIUM_PATH=/path/to/chromium node scripts/qa-traversal-profiles-v252.mjs
```

Dans un checkout sparse, le test des sources et le serveur de recette peuvent lire les octets de `HEAD:public/...` sans extraire l’ensemble des images. Le script ne télécharge pas de navigateur. Les captures et le rapport final sont enregistrés dans `production/freeroam-modular-presence-20261208/profiles-v252/`.
