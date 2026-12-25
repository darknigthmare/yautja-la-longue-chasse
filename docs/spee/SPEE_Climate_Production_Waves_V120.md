# SPEE V22 — Climat et phénomènes
100 candidats : 80 phénomènes environnementaux, 10 événements écologiques, 10 conséquences. Hors index 202; dédupliquer huit climats historiques, météores et migrations existants. Pas de modèle scientifique validé.

## Précipitations
Bruine, Pluie légère, Pluie torrentielle, Mousson, Grêle, Neige légère, Neige abondante, Pluie verglaçante, Pluie minérale fictive, Précipitation corrosive fictive.

## Vent et tempêtes
Brise, Rafales, Tempête de sable, Tempête de poussière, Blizzard, Cyclone, Tornade, Orage électrique, Tempête de cendres, Tempête ionique fictive.

## Atmosphère et visibilité
Brume matinale, Brouillard dense, Brouillard côtier, Nuages bas, Couverture nuageuse, Nuages volumétriques orageux, Mirage thermique, Voile de particules, Brume bioluminescente fictive, Inversion thermique.

## Température
Canicule, Vague de froid, Gel nocturne, Dégel, Choc thermique fictif, Nuit polaire, Jour polaire, Cycle thermique désertique, Front chaud, Front froid.

## Hydrologie
Crue, Inondation, Marée haute, Marée basse, Houle, Courant violent, Tsunami, Fonte glaciaire, Sécheresse, Remontée abyssale.

## Géologie
Séisme, Réplique sismique, Éruption volcanique, Coulée de lave, Retombée de cendres, Glissement de terrain, Avalanche, Effondrement cavernicole, Geyser, Émission géothermale.

## Espace et rayonnement
Pluie de météores, Impact météoritique fictif, Aurore, Tempête solaire, Éclipse solaire, Éclipse lunaire, Transit planétaire, Passage cométaire, Variation de rayonnement, Perturbation magnétique.

## Atmosphères extraterrestres
Vortex de géante gazeuse, Jet atmosphérique, Nuages multicouches, Condensation exotique fictive, Tempête électrostatique fictive, Précipitation cryogénique fictive, Brume sous-glaciaire, Vent de terminateur, Front de pression, Courant ascendant géant.

## Écologie saisonnière
Floraison, Dispersion de spores, Migration animale, Chute des feuilles, Fructification, Pollinisation, Prolifération algale, Dormance végétale, Reprise de croissance, Déplacement de troupeaux.

## Crises et réactions
Fermeture de spatioport, Interruption de transit, Panne climatique de colonie, Alerte de réserve, Évacuation côtière, Isolement de refuge, Perturbation agricole, Dérive de plateforme, Interruption de collecte, Retour à la normale.

## Pilotes
001 Bruine, 013 Tempête de sable, 023 Brouillard côtier, 031 Canicule, 045 Houle, 053 Éruption volcanique, 063 Aurore, 071 Vortex de géante gazeuse, 081 Floraison, 091 Fermeture de spatioport. 90 extensions.
## Technique
ClimateProfileId, EventId, ParentEventId, WorldId, CellId, seed/version, horloge persistante; champs météo spatiaux, transitions continues, compatibilité atmosphère/gravité, précipitations GPU, nuages volumétriques, scattering, wetness, vent shader, audio spatial, FFT candidate, LOD/culling/streaming, simulation agrégée hors écran. Conséquences liées à un parent et reçus idempotents. Tests proposés : déterminisme, frontière cellule, reprise, absence de pluie sur monde sans atmosphère, transitions, réactions faune/équipements, réduction flashs/secousses, budgets CPU/GPU. Aucun test/runtime/merge/deploy.
