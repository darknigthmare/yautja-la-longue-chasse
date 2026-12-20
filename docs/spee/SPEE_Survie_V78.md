# SPEE V7.8 — Survie environnementale

Statut : conception proposée, non implémentée. Dépôts actualisés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Aucun changement retourné.

## Existant
[Registre The Isles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesLivingWorldV1.json) : hunter.health 240, regenPerSecond 2, regenDelay 8, respawnSeconds 3. Ces paramètres appartiennent au mode natif, pas à une physiologie canonique. La clé weather à la racine n’a pas été retrouvée lors de cette lecture ; ne pas en déduire une absence de météo. Voir V4.2, V7.4 et V7.7 pour inondations et pression.

## Profils de survie
| Danger | Variable physique | Réponse proposée |
|---|---|---|
| Chaleur/froid | température, durée, humidité | isolation, abri, récupération |
| Atmosphère | pression, composition | réserve respiratoire, équipement compatible |
| Vide | pression externe | combinaison étanche, sas |
| Radiations | dose cumulée | protection et diagnostic |
| Liquides | densité, pression, composition | équipement de plongée, flottabilité |
| Blessures | localisation, gravité | soins, mobilité adaptée |
| Fatigue | effort et repos | récupération progressive |
| Infection | exposition fictive, état | diagnostic et soins fictifs |
| Nutrition | réserves biologiques | mode immersion facultatif |

## Espèces et équipement
Humains : profil de référence de simulation, non conseil médical. Yautja : seuils à calibrer, aucune durée canonique inventée ; biomask standard non assimilé automatiquement à un scaphandre. Ingénieurs : paramètres inconnus sauf preuve par continuité. Xénomorphes : profils par caste et stade, pas de faim/oxygène humains par défaut. River Ghost, Amengi, Arcturiens, Drukathi : données inconnues, profils provisoires explicitement étiquetés. Chaque équipement possède protection par danger, intégrité, réserve et compatibilité morphologique. Une panne ne crée pas de ressource gratuite.

## Contrat candidat
```ts
type HazardSample = { tick: number; temperatureK: number; pressurePa: number; breathable: boolean; radiationRate: number; mediumId: string };
type SurvivalState = { entityId: string; profileId: string; exposure: Record<string, number>; injuries: string[]; fatigue: number; lastTick: number };
```
Les valeurs de radiation doivent porter une unité documentée dans le profil. Le calcul d’exposition utilise le temps de simulation actif et non l’horloge murale. Un état par entité ; transfert de milieu atomique ; aucun cumul double entre sas, véhicule et planète. Échantillonnage candidat 2 Hz hors combat, événement immédiat aux changements de milieu. L’intégration du dommage appartient à la simulation, jamais au rendu. Sauvegarder exposition, réserves, blessures et tick ; migration conservatrice. Pas de progression hors ligne par défaut.

## Modes
Standard : dangers environnementaux lisibles, soins, fatigue simplifiée ; préserver règles natives. Immersion : nutrition et repos optionnels, sans corvées excessives. Accessibilité : alertes visuelles, audio et texte, réduction des flashs. Aucun changement de difficulté ne réinitialise les blessures ni ne duplique les consommables.

## Prototype
P0 Verdant : pluie, abri, fatigue et soin. P1 Frost Isle et Ember : froid/chaleur ; Shallows : pression et respiration ; vaisseau : sas et perte de pression. P2 Nivalis-K, Cinder-12 et Pelagos-M, préserver accès natifs. P3 atmosphères originales. Références de gameplay : No Man’s Sky, Subnautica, Alien Isolation ; références Yautja : films et jeux par continuité, droits à vérifier.

## Critères ouverts
- SUR-01 — Préserver santé native : ouvert.
- SUR-02 — Profils par espèce : ouvert.
- SUR-03 — Provenance des seuils : ouvert.
- SUR-04 — Température et abri : ouvert.
- SUR-05 — Pression et respiration : ouvert.
- SUR-06 — Radiation et unités : ouvert.
- SUR-07 — Liquides et flottabilité : ouvert.
- SUR-08 — Blessures et soins : ouvert.
- SUR-09 — Fatigue et repos : ouvert.
- SUR-10 — Nutrition facultative : ouvert.
- SUR-11 — Intégrité équipement : ouvert.
- SUR-12 — Transition atomique sas/sol : ouvert.
- SUR-13 — Persistance sans double exposition : ouvert.
- SUR-14 — Accessibilité des alertes : ouvert.
- SUR-15 — Tests et captures ingame : ouvert.

## Limites
Excel non inspecté, fichiers physiques non audités, aucune exécution ni modification GitHub. Les profils et priorités sont des propositions. Suite V7.9 : événements dynamiques.
