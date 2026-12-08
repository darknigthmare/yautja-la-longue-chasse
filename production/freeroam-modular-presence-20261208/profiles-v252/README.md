# Preuve Canvas des postes V252

Recette finale exécutée le 8 décembre 2026 après reconstruction du checkout et intégration du raccord Golden Angel. Les captures précédant l’interruption de l’environnement ne sont pas utilisées ici.

- [Planche 1](canvas-contact-sheet-1.png) : Blade Fighter Viper, Hunter Hoverbike, Thunder Fang Warbike et Swamp Skimmer.
- [Planche 2](canvas-contact-sheet-2.png) : Ice Skimmer, Jungle Strider, Cliff Crawler et Burrower Tunnel Rig.
- [Planche 3](canvas-contact-sheet-3.png) : River Manta, Blood Runner, Bone Grinder et Scavenger Raider.
- [Planche 4](canvas-contact-sheet-4.png) : Enforcer Pursuit Bike.
- [Cabines et drone](canvas-pilot-visibility.png) : sept cabines sans pilote extérieur et le Tracker Drone Sled sans pilote au catalogue.
- [Rapport JSON](canvas-report.json) : observations des 52 compositions et 8 politiques, provenance du code et erreurs navigateur.

Chaque véhicule est rendu avec Classic, Super, Young et Spiked Tail, à zoom 1,55. Les sens gauche et droit sont représentés entre les colonnes. Les équipements sélectionnés sont wristblades, plasma-caster, combistick, armure berserker et gantelet City Hunter.

Les 52 compositions chargent tous leurs calques. L’erreur maximale des pieds mesurée dans ces compositions est de `2.2737367544323206e-13` pixel. L’écart maximal de contact rapporté est de `5.698687963603965` pixels à ce zoom ; les commandes restent reliées aux mains atteintes. Ce sous-ensemble visuel de quatre corps est distinct de la matrice géométrique des 67 apparences décrite dans la documentation.

Pour les huit politiques de visibilité, la comparaison avec le véhicule sans occupant donne zéro pixel différent et zéro calque de pilote. Elle démontre l’absence de silhouette sur la coque, sans produire de vue intérieure ou de nouvelle commande de drone. Le Burrower est un siège ouvert et apparaît avec son pilote dans la planche 2.

La recette termine avec zéro ressource manquante et zéro erreur JavaScript. Les dix sources consignées ont été hachées avant compilation et sont restées identiques pendant l’exécution. SHA-256 du bundle exécuté :

`a8708e5b709390a74ec5e5cdbc3adcedf9adb9a375944f772e7b9180ad038262`

Une tentative précédente a rencontré `ENOSPC` lors de l’écriture de son rapport. La recette a été exécutée à nouveau après libération d’espace ; le présent JSON est intégral, a été analysé et remplace ce résultat incomplet.

Les PNG de transport conservent leurs octets d’origine. Les images du personnage restent frontales ou en trois quarts : la réflexion ne crée pas une anatomie de profil, de dos ou de dessus. Les faces cachées, les échelles biologiques et la fidélité artistique 1:1 ne sont pas certifiées par cette recette. Aucun état de validation artistique humaine n’est attribué.

Voir [la documentation V252](../../../docs/freeroam-driver-stations-v252.md) et lancer depuis la racine du dépôt :

```bash
CHROMIUM_PATH=/path/to/chromium node scripts/qa-traversal-profiles-v252.mjs
```
