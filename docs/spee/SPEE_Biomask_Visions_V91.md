# SPEE V9.1 — Biomask, visions et HUD immersif
Statut : conception uniquement, 18 décembre 2026. Aucun test runtime.

## Sources et limites
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189, vérifiés via GitHub. Reprise de SPEE_HUD_Interfaces.md, SPEE_Personnages_Modulaires_V54.md et SPEE_Contrats_Communs_V83.md. Le code natif des visions et Excel restent à inspecter. Références candidates : Predator 1987, Predator 2, AVP 2010, Concrete Jungle, PHG ; captures multi-angles et scènes à documenter avant certification. Ne pas confondre licence et continuité canonique.

## Contrat proposé
VisionProfile : id, referenceIds, continuity, compatibleMaskIds, sensorChannels, rangeM, responseCurve, occlusionPolicy, noiseProfile, energyCost, hudLayoutId, transitionClipId, audioIds, verification. MaskInstance : instanceId, definitionId, condition, attached, damageZones, activeVisionId, energy, ownerId. Les valeurs inconnues restent nulles ; aucun chiffre canon inventé. Les identifiants locaux sont conservés. Une définition peut avoir plusieurs représentations indépendantes 2D et 3D. Le profil de sauvegarde SPEE reste isolé.

## Rendu et simulation
Thermique : température simulée par matériau et état, contraste avec fond, inertie thermique, pluie et eau, occlusion réelle ; pas de vision à travers les murs par défaut. Les signatures des Xenomorphes et autres espèces dépendent du profil documenté, pas d'une température universelle. Les spectres spécialisés utilisent leurs propres canaux et filtres. Les modes sous-marins, extraterrestres et diagnostic sont originaux proposés, non canon. Séparer simulation de détection et post-traitement. HUD FPS attaché à la caméra, TPS lisible sans masquer la silhouette ; glyphes et réticules par œuvre. Réduire flash, aberration et scintillement via options accessibles. Aucune information hors portée du capteur.

## Cycle physique
attached -> releasing -> detached-held -> dropped -> recovered -> attaching -> attached. Une seule instance, transaction atomique pour transfert main/sol/tête, interruption reprend au dernier état valide. Animation de déconnexion et fuite d'air seulement si modèle compatible ; son et transition synchronisés au marqueur d'animation. Dégâts localisés, fissures, bruit, panne de canal ; masque détruit ne donne pas de vision active. Masque au sol récupérable avec position persistante. Sans masque : profil perceptif propre à l'espèce et à la référence. Pas de respiration universelle accordée par le biomask. Compatibilité morphologique vérifiée, modèle dédié si nécessaire.

## HUD et commandes
Santé, énergie, mode, verrouillage, statut équipement, objectif, alertes environnementales, traces et qualité capteur. Valeurs indisponibles signalées, pas de fausse télémétrie. Sélection cyclique et roue facultative, clavier/manette/tactile remappables ; perte de focus neutralise les commandes. Son de changement et transitions distincts selon profil. Le HUD ne modifie pas directement la sauvegarde. Pas de traduction canonique inventée des glyphes.

## Lots
P0 Jungle Hunter : thermique, sans masque, mise/retrait, récupération, dommages, FPS/TPS à Verdant. P1 City Hunter, Wolf, Feral et profils AVP/PHG selon preuves. P2 espèces rares et équipements originaux explicitement étiquetés. P3 variantes et accessibilité avancée. Préserver le moteur historique et son HUD ; pas de remplacement ni synchronisation de sauvegarde sans accord.

## Critères ouverts
- VIS91-01 — Identifiants natifs conservés : ouvert.
- VIS91-02 — Compatibilité morphologique vérifiée : ouvert.
- VIS91-03 — Profil par œuvre et biomask : ouvert.
- VIS91-04 — Occlusion thermique testée : ouvert.
- VIS91-05 — Réponse pluie/eau testée : ouvert.
- VIS91-06 — Signatures espèces documentées : ouvert.
- VIS91-07 — Transitions FPS/TPS cohérentes : ouvert.
- VIS91-08 — Mise/retrait synchronisés : ouvert.
- VIS91-09 — Instance unique après chute : ouvert.
- VIS91-10 — Récupération après rechargement : ouvert.
- VIS91-11 — Dommages et panne persistants : ouvert.
- VIS91-12 — Vision sans masque distincte : ouvert.
- VIS91-13 — Commandes et accessibilité : ouvert.
- VIS91-14 — Budget GPU mesuré : ouvert.
- VIS91-15 — Non-régression moteur historique et preuves ingame : ouvert.
