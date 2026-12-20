# SPEE V8.9 — Tickets Codex

Statut : conception uniquement, aucun ticket implémenté. Sources vérifiées le 18 décembre 2026 : Base `32018b8d4240b2ec550cffc3c40d43a3d111c01f`, jeu `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.

## Règle impérative
Moteur historique par défaut, SPEE facultatif, sauvegardes isolées, aucun remplacement ni synchronisation en écriture sans autorisation. Les chemins ci-dessous sont proposés, à confronter à l’arborescence réelle.

## Tickets P0/P1

| ID | Travail | Dépendances | Chemins candidats | Critère de sortie |
|---|---|---|---|---|
| A01 | Audit Excel, Bible, branches, assets et baseline | — | production/, tests/ | Rapport sourcé et tests historiques distingués des nouveaux |
| A02 | Entrée SPEE facultative et cycle de vie | A01 | app/game/spee/core/ | Moteur historique par défaut; arrêt complet du rendu SPEE |
| H01 | Snapshot Base épinglé et adaptateur lecture seule | A01 | app/game/spee/adapters/base/ | Hash vérifié, IDs locaux inchangés |
| H02 | Contrats et sauvegardes isolées | A02,H01 | app/game/spee/contracts/, persistence/ | Import à blanc; empreinte save native inchangée |
| B01 | Coordonnées ECEF/ENU et globe | A02,H02 | app/game/spee/universe/ | Aller-retour local cible 1 cm, pôles et antiméridien |
| C01 | Terrain et streaming prédictif | B01 | app/game/spee/terrain/, streaming/ | Collision prête avant accès; reprise réseau |
| I01 | Inventaire et pipeline GLB | A01,H01 | scripts/spee/, public/game/spee/ | Provenance, hash, droits et validation séparés |
| D01 | Clan Ship et cockpit | A02,H02,I01 | app/game/spee/vehicles/ | Même instance, accès physique, siège exclusif |
| D02 | Vol et atterrissage | B01,C01,D01 | app/game/spee/physics/, vehicles/ | Entrée et sortie atmosphérique, retour même vaisseau |
| E01 | Jungle Hunter modulaire | H02,I01 | app/game/spee/characters/ | Vues indépendantes, pivots, morphologie, références |
| F01 | FPS/TPS et Predkour | C01,E01 | app/game/spee/characters/, physics/ | Appuis réels et transition caméra sans perte état |
| F02 | Verdant et reconnaissance | D02,F01 | app/game/spee/adapters/legacy/, simulation/ | Parcours complet sans modifier la campagne native |
| G01 | Événements et population | F02 | app/game/spee/simulation/ | Graine stable, pas de duplication ni progrès hors ligne |
| J01 | Diagnostics et tests de cohabitation | A02,H02 | tests/spee/, app/game/spee/diagnostics/ | 20 alternances, aucune corruption ni nouvelle régression |
| J02 | Validation verticale complète | F02,J01 | tests/spee/, production/qa/ | Preuves PC/mobile, captures réelles, résultats et limites |

G01 est P1; les autres tickets sont P0. J01 commence tôt et s’enrichit à chaque lot. F02 est un prototype limité, non une conversion complète de The Isles.

## Discipline de livraison
Chaque ticket : relire les deux dépôts, vérifier le classeur et la bible, annoncer les fichiers possédés, créer une branche dédiée, établir une baseline, produire un diff minimal, exécuter les tests ciblés et historiques applicables, joindre preuves et limites, demander validation avant fusion. Les contrats partagés sont intégrés avant les branches dépendantes. Ne pas modifier simultanément le même fichier sans coordination. Aucun asset provisoire ne peut être déclaré fidèle 1:1.

## Critères ouverts
- COD89-01 — A01 : Rapport sourcé et tests historiques distingués des nouveaux. **Ouvert / non testé.**
- COD89-02 — A02 : Moteur historique par défaut; arrêt complet du rendu SPEE. **Ouvert / non testé.**
- COD89-03 — H01 : Hash vérifié, IDs locaux inchangés. **Ouvert / non testé.**
- COD89-04 — H02 : Import à blanc; empreinte save native inchangée. **Ouvert / non testé.**
- COD89-05 — B01 : Aller-retour local cible 1 cm, pôles et antiméridien. **Ouvert / non testé.**
- COD89-06 — C01 : Collision prête avant accès; reprise réseau. **Ouvert / non testé.**
- COD89-07 — I01 : Provenance, hash, droits et validation séparés. **Ouvert / non testé.**
- COD89-08 — D01 : Même instance, accès physique, siège exclusif. **Ouvert / non testé.**
- COD89-09 — D02 : Entrée et sortie atmosphérique, retour même vaisseau. **Ouvert / non testé.**
- COD89-10 — E01 : Vues indépendantes, pivots, morphologie, références. **Ouvert / non testé.**
- COD89-11 — F01 : Appuis réels et transition caméra sans perte état. **Ouvert / non testé.**
- COD89-12 — F02 : Parcours complet sans modifier la campagne native. **Ouvert / non testé.**
- COD89-13 — G01 : Graine stable, pas de duplication ni progrès hors ligne. **Ouvert / non testé.**
- COD89-14 — J01 : 20 alternances, aucune corruption ni nouvelle régression. **Ouvert / non testé.**
- COD89-15 — J02 : Preuves PC/mobile, captures réelles, résultats et limites. **Ouvert / non testé.**

## Blocages
Excel non inspecté directement, inventaire physique et droits incomplets, ancrage The Isles à valider, performances non mesurées. Aucun nouveau test ingame.
