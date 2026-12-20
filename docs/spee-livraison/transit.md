# SPEE · Navigation interplanétaire

## Exemple de mission Terre → Lune → Terre

Depuis la carte ou l’orbite terrestre, ouvrir **Système solaire**, choisir **Lune** puis **Préparer une mission**. Le jeu privilégie un repère éclairé à l’arrivée prévue. Le lieu, la date et l’insertion restent modifiables avant de partir. Les coordonnées libres des [29 mondes](mondes.md) sont planétocentriques, avec la longitude positive vers l’est. La Terre conserve le repère WGS84.

1. Choisir **Tsiolkovski** et **Vaisseau**. Rejoindre le hangar, avancer sur la rampe et prendre les commandes avec **E**. **E** quitte le hangar. La carte montre la destination envisagée. Le vaisseau se trouve encore en orbite terrestre.
2. **E** lance le transfert. **F** accélère la traversée. **X** permet un demi-tour en vol. L’horloge, l’avancement et le point de déroutement sont enregistrés pour la reprise.
3. En orbite lunaire, ajuster la zone de pose. **E** amorce la descente. En vol libre, **R** rejoint le site, **E** pose l’appareil quand le sol le permet et **E** ouvre la rampe.
4. Suivre la flèche et le plan. Le blanc indique l’extraction et l’ambre le prochain prélèvement. **R** guide jusqu’au dépôt. Un mouvement manuel rend la main. Regarder le dépôt à moins de 7 m puis utiliser **E**. Répéter aux deux autres stations. Le sac affiche les témoins de collecte.
5. Le masque reste verrouillé pendant une sortie extravéhiculaire. La réserve de la combinaison correspond à 1 200 secondes au repos à 288 K. La température et le sprint modifient la consommation. Une réserve épuisée coupe le sprint, la vision thermique, le camouflage et les prélèvements. La marche et le retour de secours restent disponibles. La charge du masque est distincte.
6. **R** guide vers la rampe après la troisième collecte ou en réserve épuisée. **E** remonte à bord, puis **E** décolle. Une récupération anticipée reste possible avec **H** sur sol dégagé ou par la rampe. Un départ anticipé à bord se commande avec **X**. Pour une capsule, rejoindre son sas avant de demander le treuil.
7. **E** en orbite lance le retour vers la Terre et l’amarrage. Suivre la flèche jusqu’à la borne du hangar et déposer le rapport avec **E**. Le journal distingue un retrait, un à deux prélèvements et une série complète. Les missions indépendantes restent séparées de la campagne.

## Hypothèses et limites

Les éphémérides [du système solaire](systeme-solaire.md) et les rayons moyens servent aux calculs de `cruise.ts`. Un trajet relie les sphères d’orbite du départ et de l’arrivée dans le repère héliocentrique J2000. Le calcul itère sur le temps de vol pour viser le centre futur du corps. Le tracé est une courbe quadratique déportée vers l’extérieur du système. Sa longueur intégrée et sa dérivée déterminent la distance restante et la vitesse affichées.

La propulsion du jeu est fictive. La durée simulée en secondes est égale à 900 plus la longueur en mètres divisée par 2 500 000. Le paramètre de parcours varie selon une interpolation cubique à vitesse nulle aux extrémités. En cas de retour, un nouveau trajet commence à la position instantanée. Le changement de vitesse au déroutement est une simplification. Le système ne résout ni la dynamique à plusieurs corps ni les collisions avec tous les objets sur une trajectoire. Les transferts théoriques de Hohmann présentés dans le catalogue sont indépendants du pilotage.

La vue de poursuite agrandit la destination et ajoute des filets lumineux pour matérialiser le mouvement. Les distances affichées proviennent du modèle en mètres. Le vol dure environ 14 s à vitesse de jeu et 3 s en accéléré. **Temps réel ×1** laisse s’écouler les secondes simulées à vitesse normale sur une machine capable de maintenir le rythme. L’horloge s’arrête pendant les pauses, sur l’atlas ou en arrière-plan. Les missions partent du Clan Ship terrestre et y reviennent. Aucun saut direct entre deux lunes n’est proposé.

Les [vols locaux](vol-hors-terre.md) utilisent les profils d’atmosphère et la pesanteur de chaque monde. Les [reliefs](surfaces-geologiques.md) hors Terre et leurs gisements sont générés. Les cartes ne fournissent aucune mesure minéralogique réelle. Le Soleil et les quatre planètes géantes restent en observation.

## Rejouer les vérifications

```sh
node --test --test-isolation=none tests/spee-cruise.test.mjs tests/spee-world-trip.test.mjs
node scripts/build-spee-offline.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-worlds.mjs out/spee/SPEE.html
SPEE_QA_MARS=1 SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-worlds.mjs out/spee/SPEE.html
```

Le navigateur reçoit le fichier HTML depuis une adresse locale interceptée, sans accès réseau. Le scénario lunaire recharge la page durant le transit et après le premier prélèvement. La variante martienne teste la capsule et le treuil. Les deux contrôlent le rapport final par l’interface.
