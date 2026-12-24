# SPEE V12 — Métropoles extraterrestres et chasse aux primes (inspiration Prey 2)
Direction utilisateur : Prey 2 annulé de Human Head Studios, Exodus et carrière de chasseur de primes. Inspiration de design, pas crossover officiel ni copie des assets. Références précises du prototype à vérifier avant reproduction; villes originales SPEE distinctes du canon Alien/Predator.
## Boucle de jeu
Arrivée au spatioport → inspection et permis selon faction → quartier vivant → bureau de primes ou contact clandestin → contrat avec cible individuelle et conditions vivant/mort → enquête biomask, témoignages, filature → poursuite verticale, capture ou combat selon règles → remise à autorité identifiée → reçu unique, réputation, conséquences. Choix de négocier, abandonner ou contester contrat; distinction honneur de chasse et paiement. Civils non assimilés à proies; code d'honneur et règles locales.
## Quartiers originaux proposés
1. Spatioport orbital et ascenseurs de fret.
2. Marché multiculturel, restaurants et commerces.
3. Bas-fonds, contrebande et ateliers clandestins.
4. Quartier industriel, raffineries et conduites.
5. Tours corporatistes, bureaux et passerelles.
6. Résidences verticales et hôtels.
7. Centre judiciaire, bureaux de primes et détention.
8. Enclaves de clans Yautja et salles de trophées.
9. Quartier diplomatique interespèces.
10. Réseaux souterrains, égouts et maintenance.
11. Terrasses, jardins suspendus et toits.
12. Zone abandonnée ou contaminée, isolée du trafic civil.
## Gameplay
Contrats de fugitifs, escorte, récupération de biens, enquête, sauvetage, rivalités de chasseurs, capture de créatures échappées, protection de convois. Cibles avec agenda, identité, témoins, lieux de refuge, moyens de transport, réactions à réputation. Capture non létale, entraves fictives, remise au commanditaire, preuve biomask, prime contestée et alternatives. Déplacements : saut Yautja, escalade, grappin si équipement compatible, passerelles, ascenseurs, transports urbains, speeder. Vie quotidienne PNJ : métiers, repos, commerces, déplacements, langues, réactions à danger, gardes, services. Marchés, forges, soins, logements, garages et contacts.
## Technique AAA
World partition 3D par quartier/étage; HLOD skyline, frustum/occlusion/portal culling, instancing, streaming textures et intérieurs, origine flottante; navigation multi-étages avec liens ascenseur/escalade; simulation population hors écran agrégée, promotion d'individus persistants à proximité; trafic avec voies et réservations; acoustique par portail, réverbération, HRTF optionnel; PBR, enseignes, éclairage indirect, pluie/humidité, LOD; budgets CPU/GPU mesurés, fallback WebGL2. Aucune technologie propriétaire annoncée intégrée. Préserver exoCityPlan.ts/exoCityRules.ts/exoCitySession.ts et campements existants.
## Tickets candidats (non ajoutés au registre 202 avant revue)
CITY-001 inventaire ville actuelle et références Prey 2; dépend LIFE-004.
CITY-002 prototype quartier vertical avec trois niveaux connectés; dépend TERRAIN-002, RENDER-001; test parcours et collision.
CITY-003 navigation multi-étages et trafic; dépend CITY-002; test ascenseurs, congestion, reprise.
CITY-004 population et agenda persistants; dépend LIFE-001, PERSIST-006; test retour après éviction.
CITY-005 registre primes et cible individuelle; dépend QUEST-002, QUEST-003; test substitution et reçu unique.
CITY-006 enquête, filature, capture et remise; dépend CITY-005, COMBAT-003; test vivant/mort, abandon, refus et honneur.
CITY-007 économie, services et logements; dépend ECONOMY-001, BUILD-003; test achat, quota et droits.
CITY-008 factions, juridictions et réputation; dépend FACTION-002; test conséquences et accès.
CITY-009 audio/éclairage/streaming urbains; dépend AUDIO-002, LIGHT-002, STREAM-004; mesures réelles.
CITY-010 catalogue architecture/espèces/tenues; dépend LIFE-005; ID Base, source, droits, variantes, originaux.
CITY-011 prototype vertical complet : arrivée → contrat → enquête → poursuite → remise → retour; dépend CITY-003–010; tests reprise et non-régression.
CITY-012 extension villes multi-planètes; dépend CITY-011; variation déterministe, budgets, aucun doublon.
## Validation
Prototype original d'un quartier, puis extension progressive; aucun remplacement de campagne 2D, SPEE existant, PIT ou RTS. Ne pas certifier 1:1 Prey 2 ni contenu canon sans sources. Aucun test, changement runtime, fusion ou déploiement. 12 candidats hors registre, 202 tickets indexés inchangés.
