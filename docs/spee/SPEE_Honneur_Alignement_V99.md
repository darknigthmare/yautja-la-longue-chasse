# SPEE V9.9 — Honneur, réputation et alignement

Statut : conception, aucun test runtime. Sources contrôlées : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Registre natif app/game/data/islesLivingWorldV1.json, people.code, people.alert, people.types.

## Existant
faultHonor=-100, faultAlert=2, provokedStruckHonor=0, dogHonor=0. Une personne armée mais non menaçante du type provoked reste interdite jusqu'à menace ; si le chasseur frappe en premier, aucun honneur. Personne désarmée en fuite ou se rendant interdite. Bad Blood : valeur honor 60 dans le profil natif, pas une récompense universelle. Alerte locale 1–5, niveau 5 persistant jusqu'au retour vivant au repaire ; mort 5→3 ; aucun renfort sur îles sans service. Ne pas confondre alerte et réputation de clan.

## Contrats proposés
HunterStanding : hunterId, rankId, clanId, roles[], legalStatus, honorLedgerId. ClanRelation : clanId, hunterId, trust, evidenceIds, lastGameTick. HonorEvent : eventId, actorId, targetId, contextId, ruleVersion, eligibilityAtAction, outcome, witnesses, delta, reason. Ledger append-only, résolution idempotente ; aucune récompense double au changement de caméra, au rechargement ou au retour de mission. Évaluation des actes et non de la seule présence d'une arme. Mineurs exclus des interactions violentes SPEE. Refus de chasse et sauvetage possibles. Les animaux et espèces inconnues ont des règles distinctes, sans déduire leur valeur du seul danger.

## Progression proposée
Youngling, Unblooded, Young Blood, Blooded, Elite, Elder : nomenclature à vérifier par continuité, pas de hiérarchie universelle. Chef, mentor, Enforcer sont des fonctions distinctes. Exil et Bad Blood sont des statuts juridiques distincts, pas des rangs. Accès aux marchands, réserves, cérémonies et mandats via prérequis explicites. Une faute n'impose pas automatiquement un statut irréversible : enquête, décision de clan, possibilité de réparation selon règles narratives. Réputation par clan, informations transmises par témoins ou archives, pas d'omniscience galactique. Mentor et apprenti ont des identités propres ; héritage volontaire, pas de transfert automatique de statistiques.

## Intégration
P0 Verdant : observer, évaluer, renoncer ou conclure une chasse autorisée, retour au vaisseau, rapport unique. P1 réputation locale et mandats ; P2 mentorat, exil et arbitrage ; P3 diplomatie interclans. Adaptateur en lecture seule vers données natives ; sauvegarde SPEE séparée ; aucune modification du moteur historique ou PIT. Excel et inventaire à contrôler. Les règles numériques nouvelles restent à équilibrer.

## Critères ouverts
- HON99-01 — Préserver règles natives : ouvert.
- HON99-02 — Séparer rang et fonction : ouvert.
- HON99-03 — Séparer exil et Bad Blood : ouvert.
- HON99-04 — Évaluer menace contextuelle : ouvert.
- HON99-05 — Exclure mineurs des interactions violentes : ouvert.
- HON99-06 — Aucun gain pour provocation initiale : ouvert.
- HON99-07 — Renoncement possible : ouvert.
- HON99-08 — Identité stable de la proie : ouvert.
- HON99-09 — Événement idempotent : ouvert.
- HON99-10 — Alerte locale distincte : ouvert.
- HON99-11 — Réputation par clan : ouvert.
- HON99-12 — Transmission de preuves : ouvert.
- HON99-13 — Accès conditionnel explicite : ouvert.
- HON99-14 — Sauvegarde isolée et reprise : ouvert.
- HON99-15 — Non-régression des deux moteurs : ouvert.
