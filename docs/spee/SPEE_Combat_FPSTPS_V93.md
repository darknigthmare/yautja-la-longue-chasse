# SPEE V9.3 — Combat terrestre FPS/TPS

Statut : conception, aucun code modifié ni test runtime exécuté. 18 décembre 2026.

## Sources natives
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- app/game/data/islesLivingWorldV1.json relu : health 240, regenPerSecond 2, regenDelay 8, strikeDamage 45, strikeRange 2.6, plasmaDamage 55, plasmaRange 34, plasmaNoise 40, plasmaSeconds 0.6, respawnSeconds 3. Valeurs natives, unités et équilibrage 3D à confirmer.
- Références candidates : PHG (TPS, Predkour), AVP 2010 (FPS), Concrete Jungle (combat contextuel). Vérification par séquence et par personnage encore nécessaire.

## Architecture proposée
Conserver le moteur historique et The PIT, sans modifier leurs timings ni sauvegardes. SPEE facultatif. Un seul état de combat SPEE pour les caméras FPS/TPS ; changer de caméra ne réinitialise ni attaque ni dégâts. Rendu FPS dédié si nécessaire, même équipement logique et mêmes volumes de collision autoritaires. Caméra TPS avec obstruction et correction de parallaxe ; aucune attaque à travers une paroi.

CombatAction : id, actorId, definitionId, phase, elapsedTicks, targetId facultatif, hitSet, resourceReservation, animationId. Phases préparation, active, récupération, interruption. Horloge fixe candidate 60 Hz ; animation visuelle interpolée sans modifier la logique. Un impact par cible et fenêtre autorisée, identifiant d'événement stable. Détection balayée des volumes entre deux ticks ; contact avec décor avant cible. Annulation et remboursement selon phase explicite. Saisies synchronisées avec ancrages par morphologie ; échec si espace insuffisant. Pas de téléportation de la victime. Les proies non éligibles ne donnent pas de récompense ; conserver les règles natives d'honneur. Aucun transfert de récompense vers le moteur historique initialement.

## Production
P0 Jungle Hunter : marche, sprint, saut, esquive, frappe légère/lourde, parade, impact, chute, récupération, wristblades et plasma ; deux caméras ; terrain Verdant. P1 Predkour, saisies, projections, attaques aériennes, adversaires et morphologies distinctes. P2 autres armes, DLC, espèces extraterrestres et interactions contextuelles. Les animations 2D ne sont pas étirées en 3D ; rigs dédiés et références multi-angles. Contrôles clavier/souris, manette et tactile configurables. Réduire secousses, FOV réglable, aide à la visée facultative.

## Critères ouverts
- COM93-01 — Moteur historique intact avec SPEE désactivé : ouvert.
- COM93-02 — Même état lors du passage FPS/TPS : ouvert.
- COM93-03 — Aucun double impact lors du changement de caméra : ouvert.
- COM93-04 — Collision balayée à vitesse élevée : ouvert.
- COM93-05 — Obstacle bloque les attaques : ouvert.
- COM93-06 — Interruption respecte la phase : ouvert.
- COM93-07 — Ressources réservées une seule fois : ouvert.
- COM93-08 — Saisie refusée si ancrage incompatible : ouvert.
- COM93-09 — Morphologies et rigs distincts : ouvert.
- COM93-10 — Animation et contact concordants : ouvert.
- COM93-11 — Code honneur préservé : ouvert.
- COM93-12 — Sauvegarde/reprise sans répétition des impacts : ouvert.
- COM93-13 — Contrôles accessibles et focus perdu neutralisé : ouvert.
- COM93-14 — Mesures PC/mobile sur parcours Verdant : ouvert.
- COM93-15 — Captures multi-angles et validation des références : ouvert.

Blocages : Excel non lu, inventaire physique et droits non vérifiés, pas de capture SPEE. Choix de fréquence et équilibrage proposés. Suite V9.4 : armes modulaires et projectiles.
