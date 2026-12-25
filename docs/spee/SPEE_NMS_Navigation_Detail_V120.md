# SPEE V12 — Navigation et pilotage : spécifications détaillées

Avenant de conception, non preuve d'absence. Réutiliser #455, #457, #462, #466, #484 et V87; contrôler état actuel des PR et chemins réels. Les IDs ci-dessous sont des sous-tickets proposés à rapprocher du backlog atomique et des 150 critères V11. Référence fonctionnelle NMS : https://www.nomanssky.com/release-log/. Toute interface ou technologie non attestée dans Predator/AVP est une adaptation originale, pas du canon 1:1.

## SPEE12-NAV-01 — Atlas galactique

**Gameplay et UI :** Carte holographique manipulable depuis bracelet ou passerelle; zoom galaxie/secteur/système, filtres clan, danger, ressources, proies et découvertes. Sélection sans téléportation.

**Production 3D / VFX / SFX :** Glyphes, lignes holographiques, sons de sélection; source visuelle par interface film ou original.

**QA :** Destination inaccessible, route interrompue, reprise du marqueur.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-02 — Carte locale

**Gameplay et UI :** Projection 3D des astres, lunes, stations, épaves, contacts mobiles et ceintures; coordonnées stables et distances actualisées.

**Production 3D / VFX / SFX :** Icônes distinctes, orbites et panneau de contact.

**QA :** Même contact dans carte, radar et scène; aucune duplication.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-03 — Cockpit

**Gameplay et UI :** FPS/TPS partageant état de vol; instruments vitesse, cap, altitude, énergie, bouclier, chaleur, avaries, cible et ETA. Réutiliser #455.

**Production 3D / VFX / SFX :** Cockpit spécifique à chaque coque sourcée; commandes animées, alarmes, réacteur.

**QA :** Changement de vue sans changement de trajectoire; manette, clavier, tactile.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-04 — Propulsion

**Gameplay et UI :** États arrêté, manœuvre, croisière, accélération, FTL, freinage; inertie réglable; limitations selon masse, énergie et dégâts.

**Production 3D / VFX / SFX :** Jets, distorsion thermique, vibrations et audio par moteur.

**QA :** Refus FTL près d'un astre; panne d'un propulseur; retour de secours.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-05 — Hyperespace

**Gameplay et UI :** Route validée, coût et réserve affichés, départ et arrivée dans le même appareil; événements optionnels, interruption sûre.

**Production 3D / VFX / SFX :** Effet original cohérent avec les références Yautja; mouvements réduits.

**QA :** Recharger pendant transit, arrivée unique, aucun double débit.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-06 — Atmosphère

**Gameplay et UI :** Réutiliser #484 après audit; couches, pression, température, densité, vent, visibilité, chaleur de coque; effets selon planète et appareil.

**Production 3D / VFX / SFX :** Halo, nuages, condensation, plasma et grondement.

**QA :** Montée et descente sur trois types de mondes, dégâts cohérents, reprise.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-07 — Atterrissage

**Gameplay et UI :** Scan du relief, pente, obstacles, zone autorisée, train d'atterrissage, approche et arrêt; manuel ou assisté.

**Production 3D / VFX / SFX :** Animation par coque, poussière, neige, eau, ombre et contact sol.

**QA :** Refus pente excessive; position persistante; redécollage même coque.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-08 — Capsules

**Gameplay et UI :** Sélection de zone, préparation physique, séparation, descente, impact contrôlé, sortie et balise de récupération.

**Production 3D / VFX / SFX :** Capsules AVP sourcées; variantes originales séparées.

**QA :** Capsule et vaisseau persistent; extraction alternative si capsule perdue.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-09 — Amarrage

**Gameplay et UI :** Demande d'accès, identification, approche, alignement, vitesse relative, verrouillage et sas; réutiliser V87 si compatible.

**Production 3D / VFX / SFX :** Anneaux, grappins, feux et signaux sonores.

**QA :** Refus sans autorisation ou vitesse excessive; désamarrage et reprise.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-10 — Camouflage spatial

**Gameplay et UI :** Activation selon énergie et avaries; signature optique, thermique et radar distinctes; détection par observateurs et capteurs.

**Production 3D / VFX / SFX :** Distorsion optique, transitions et effets de panne inspirés des films.

**QA :** Camouflage ne rend pas invulnérable; détection cohérente en duel.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-11 — Scan orbital

**Gameplay et UI :** Balayage terrain, météo, structures, signatures de vie et signaux; précision selon capteurs; marqueurs de chasse.

**Production 3D / VFX / SFX :** Onde holographique, glyphes, sons et surbrillance biomask.

**QA :** Capteur endommagé réduit précision; découverte conservée.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-12 — Navigation de secours

**Gameplay et UI :** Panne, réserve, balise, remorquage, pilote assisté et secours clan; aucun téléport gratuit ni récompense fictive.

**Production 3D / VFX / SFX :** Alarmes, éclairage secours et état visible des composants.

**QA :** Épuisement énergie, secours, récupération de cargaison et reprise.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-13 — Anomalies

**Gameplay et UI :** Nébuleuses, champs de débris, tempêtes magnétiques et anomalies gravitationnelles originales; risques annoncés et routes alternatives.

**Production 3D / VFX / SFX :** Particules et perturbations instruments accessibles.

**QA :** Traversée, contournement, dégâts et retour.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## SPEE12-NAV-14 — Trafic

**Gameplay et UI :** Patrouilles, convois, marchands, Bad Blood, USCM et contacts inconnus selon région; simulation hors écran déterministe.

**Production 3D / VFX / SFX :** Silhouettes et signatures propres aux factions.

**QA :** Contact persistant après changement de vue ou système; interception sans duplication.

**Données :** identifier propriétaire, coque, système, astre, coordonnées, état de vol, révision et événements associés; adapter aux types natifs. État initial : à auditer.

## Parcours de référence
Hangar → inspection → cockpit → décollage → scan orbital → carte locale → FTL → approche → atmosphère → atterrissage → chasse → extraction → retour au même appareil → amarrage → dépôt de trophée. Tester interruption à chaque étape, absence de doublons et sauvegarde historique intacte. Aucun changement de runtime dans cet avenant.
