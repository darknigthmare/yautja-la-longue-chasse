# Les Îles — récompenses et matériaux (suite de la Bible, 13 décembre 2026)

Décision A de l'utilisateur. Sources : `ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md` §3.3 (composants, os et cuir servent à améliorer le repaire), `ISLES_FICHES_MISSIONS_20261122.md` (récompenses des I-AN, 50 fragments de l'autel, 12 épreuves), `ISLES_ARCHIPEL_ZONES_20261128.md` (un repaire par île).
Code : `app/game/isles/islesBibleSuiteRewardsV1.ts` ; données : `app/game/data/islesBibleSuiteRewardsV1.json`.

## Identifiants de repaires corrigés

Le registre des repaires est `islesHunterTravelV1.json`, conforme à la fiche des zones :

| Mission | Ancien id | Id canonique | Source |
| --- | --- | --- | --- |
| I-AN-04 | `meridian` | `shallows-meridian` | 10.3, cabine du commandant |
| I-AN-10 | `saltmarsh-raffinerie` | `saltmarsh-cabane` | 12.1, « Repaire : une cabane de chasse sur pilotis » |
| I-AN-21 | `ember-grottes` | `ember-tunnel` | 3.1, « Repaire : un tunnel de lave fermé au public » |

Écart signalé : `ISLES_PRODUCTION_COMPLETE_20261121.md` l. 391 nomme encore « réservoir de la raffinerie » comme repaire de Saltmarsh ; la fiche des zones (plus récente) et le registre retiennent la cabane. I-AN-10 se joue à la raffinerie mais **gagne** le repaire de l'île, la cabane.

## Matériaux (sources)

| Proie (classe de `islesLivingWorldV1.json`) | Os | Cuir | Chance d'une unité de plus (chacun) |
| --- | --- | --- | --- |
| apex | 3 | 3 | 50 % |
| prédateur | 2 | 2 | 40 % |
| gros gibier | 1 | 2 | 30 % |
| petit gibier | 0 | 1 | 30 % (cuir) |
| venimeux | 1 | 0 | 50 % (os) |
| oiseau, bétail, dressé, nuisible | 0 | 0 | — |

- Mise à mort à la lame : + 1 cuir (peau intacte) — récompense la manière, pilier d'honneur.
- Légendaire : tout × 2.
- Humain **armé** : 1 composant (+ 1 à 35 %) ; spécialiste (ARGOS, mercenaire, chasseur engagé, sécurité privée, militaire) : 2 (+ 1 à 50 %). Désarmé : rien (pas d'incitation à tuer l'indigne). Enfants (`lyceen`, `enfant`) : jamais rien. Faute : rien.
- Missions : I-AN-03 et I-AN-09 (3), I-AN-15 (4) composants ; I-AN-02 un fragment (compteur sur 50).
- Tirages déterministes : graine du monde + id de la mise à mort.

Espérances : apex 3,5 os / 3,5 cuir ; prédateur 2,4 / 2,4 ; humain armé 1,35 composant.

## Améliorations des repaires (puits)

| Niveau | Os | Cuir | Composants | Service ajouté |
| --- | --- | --- | --- | --- |
| 0 (ouvert) | — | — | — | voyage (si le vaisseau s'y pose ; jamais Calder) |
| 1 | 4 | 4 | 2 | soin |
| 2 | 8 | 7 | 5 | recharge |
| 3 | 14 | 12 | 9 | trophées (+ 1 socle, vaisseau appelé × 0,75) |

Coûts × 1,8 environ par niveau. Un repaire complet : 26 os, 23 cuir, 16 composants ; les 14 repaires : 364 os, 322 cuir, 224 composants.

Rythme estimé (à mesurer en jeu) : une heure de chasse ≈ 8 bêtes dignes et 12 humains armés → ≈ 18 os, 20 cuir, 16 composants. Premier niveau 1 en 15 à 20 min ; un repaire complet en 1 h 30 ; tout l'archipel en 18 à 20 h, cohérent avec l'ouverture des îles par la réputation.

**Puits épuisable** : une fois les 14 repaires au niveau 3, les matériaux s'accumulent (plafond de stock 999). La Bible prévoit un second puits, la fabrication des cosmétiques (capes, tapis de peaux) : à concevoir avant de déclarer l'économie équilibrée.

## Autres récompenses

- `lair` : le repaire s'ouvre (niveau 0) et devient destination du vaisseau.
- `trial` : l'id d'épreuve est débloqué (`passes-des-shallows`, `telepherique-de-hollowpine`, `blizzard-de-frost-isle`) ; les parcours chronométrés relèvent d'un autre module (B).
- `revealMap` : dévoile l'île de la mission ; du cratère d'Ember (I-AN-20), tout l'archipel (`reveal.from.ember = ["*"]`), comme la fiche : « vue de tout l'archipel ».
