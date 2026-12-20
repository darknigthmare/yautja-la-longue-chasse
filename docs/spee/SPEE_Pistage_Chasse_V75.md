# SPEE V7.5 — Chasse immersive et pistage

Statut : conception, aucun test exécuté. Sources relues : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. [Registre natif](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesLivingWorldV1.json).

## Identités natives
| ID | Espèce | Zone | chance déclarée | multiplicateurs santé/dégâts/honneur |
|---|---|---|---|---|
| hales-pride | lion | 14.1 | .5 | 2.5/1.5/4 |
| vieille-griffe | ours-brun | 2.2 | .34 | 2/1.4/4 |
| roi-des-glaces | ours-polaire | 13.3 | .34 | 2/1.4/4 |
| fantome-des-canyons | puma | 1S.1 | .34 | 2.5/1.5/4 |
| machoire-noire | alligator | 12.1 | .34 | 2/1.5/4 |
| seize-cors | cerf-des-landes | 7.1 | .34 | 2.2/2/4 |
| solitaire-des-garrigues | sanglier | 11.3 | .34 | 2.4/1.8/5 |
| sultane-de-bayview | fauve-du-zoo | 6.2 | .34 | 1.8/1.4/3 |
| molosse-de-l-abattoir | chien-de-garde | 5.3 | .34 | 2.5/2/4 |
| bouc-de-basalte | chevre-sauvage | 3.1 | .34 | 2.5/2.2/4 |
| dent-de-corail | requin | 8.2 | .34 | 2/1.5/4 |

honorBase=8 pour seize-cors, molosse et bouc. Ne pas interpréter chance comme fréquence temporelle sans lire le moteur. Ne pas transférer automatiquement les multiplicateurs au mode 3D. Hunter natif : santé 240, régénération 2/s après 8 s, frappe 45 portée 2.6, plasma 55 portée 34 bruit 40 durée .6, respawn 3 s. Unités à confirmer dans le moteur. Aucun nouveau droit de chasse déduit de ces valeurs.

## Boucle proposée
Mandat facultatif → reconnaissance → observation → identification → évaluation d'honneur → confrontation facultative → documentation ou trophée autorisé → extraction → rapport. Une proie peut s'échapper, être observée ou abandonnée. Les traces proviennent de la simulation et non d'un chemin prédéfini. Les civils ne deviennent pas des cibles automatiques. Les espèces protégées et les animaux dressés conservent leurs restrictions natives.

## Contrats candidats
TraceRecord : id, worldKey, entityId, kind, position locale, gameTick, confidence, substrate, expiryTick. HuntRecord : id, targetId, mandateId nullable, stage, evidenceIds, eligibility, outcome, rewardTransactionId nullable. Evidence et identité sont distinctes : une trace ancienne ne prouve pas une position actuelle. Les traces sont agrégées hors écran ; proposition de plafond 256 traces détaillées par cellule active, à mesurer. Horloge de jeu monotone, pas de progression hors ligne par défaut. Pluie et substrat modifient la persistance ; les visions ne révèlent pas automatiquement tout. Trophées et récompenses idempotents, sauvegarde avant/après extraction. Le biomask affiche une estimation et son incertitude, sans modifier la règle d'honneur.

## Prototype
P0 Verdant : observer une proie native, suivre des indices, abandonner ou terminer une chasse admissible, revenir au même vaisseau. P1 Tallgrass Hale's Pride puis Hollowpine. P2 réserves Oseris-IV et Pelagos-M, avec leurs identités et règles propres. Réutiliser les fichiers avant toute génération. Références de gameplay : Predator Hunting Grounds (visions, observation), theHunter Call of the Wild (indices), sans copier les ressources.

## Critères ouverts
- HTR-01 — Identité native conservée : ouvert.
- HTR-02 — Trace liée à une entité réelle : ouvert.
- HTR-03 — Vieillissement déterministe : ouvert.
- HTR-04 — Pluie et substrat cohérents : ouvert.
- HTR-05 — Aucune révélation omnisciente : ouvert.
- HTR-06 — Incertitude affichée : ouvert.
- HTR-07 — Éligibilité honneur indépendante : ouvert.
- HTR-08 — Abandon sans récompense dupliquée : ouvert.
- HTR-09 — Observation non létale possible : ouvert.
- HTR-10 — Fuite persistante : ouvert.
- HTR-11 — Simulation hors écran cohérente : ouvert.
- HTR-12 — Trophée unique et autorisé : ouvert.
- HTR-13 — Rechargement sans duplication : ouvert.
- HTR-14 — Compatibilité 2D et 3D : ouvert.
- HTR-15 — Captures et mesures sur prototype : ouvert.

Blocages : Excel non lu, modèles et animations non contrôlés, tests non exécutés, droits à vérifier. Priorités et budgets proposés.
