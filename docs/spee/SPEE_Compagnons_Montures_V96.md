# SPEE V9.6 — Compagnons, acolytes, montures et drones

Statut : conception, aucun code modifié ni test runtime exécuté. Cohabitation obligatoire, sauvegardes isolées.

## Sources natives relues le 18 décembre 2026
- Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- Jeu : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- [Catalogue V56](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/companionCatalogueV56.json) : onze entrées, une pose et zéro clip déclarés par entrée, pivots et SHA-256. Ne pas extrapoler à tout le dépôt.

| ID natif | Nom | Rôle candidat (non canon) |
|---|---|---|
| original-companion-01 | Kharok | garde |
| original-companion-02 | Drash | escorte |
| original-companion-03 | Threk | défense |
| original-companion-04 | Vrashak | intimidation |
| original-companion-05 | Skaarn | pistage |
| original-companion-06 | Neshk | reconnaissance basse |
| original-companion-07 | Kreshar | garde |
| original-companion-08 | Vashrok | éclaireur |
| original-companion-09 | Rhazhek | protection |
| original-companion-10 | Khaaz | escorte |
| user-preddog-2018 | PredDog | interprétation utilisateur, non certifiée film |

## Contrats proposés
CompanionDefinition : ID natif, origine, morphologie, capacités, références, représentations par moteur. CompanionInstance : UUID, définition, propriétaire, santé, loyauté, position WorldKey, état, équipement, ordre courant. MountSeat : ID monture, socket, limites de masse et morphologie, occupant unique. DroneState : énergie, liaison, capteurs, position, retour. ApprenticeState : rang, compétences, relation, mission, autonomie. Ne pas confondre drone et animal. Aucun rôle inventé ne devient canon.

## Simulation
Ordres suivre, attendre, revenir, observer, protéger, chercher. Navigation selon espèce, obstacles et gravité ; pas de téléportation silencieuse. Hors écran : agrégats déterministes au temps actif, pas de progression hors ligne par défaut. Réconciliation des identités au streaming. Le chenil possède des places, ressources et soins ; transfert atomique entre chenil, vaisseau et terrain. Avertissement avant mission à risque ; perte permanente uniquement selon mode choisi. Aucun gain du bac à sable vers la campagne. Monture : montée/descente synchronisée, collision et dégagement vérifiés, siège unique, caméra indépendante. Vol et nage uniquement si capacité validée. Drones : perte de liaison, retour ou arrêt sûr selon profil. Acolytes : apprentissage, refus selon honneur, progression distincte, pas de recrutement automatique de personnages morts dans la continuité.

## Production
P0 : un compagnon V56, chenil, suivre/attendre/retour, sauvegarde et extraction. P1 : dix originaux, PredDog interprété, Hell Hounds 2010 et chiens 2018 séparés, drone Falconer. P2 : apprentis, montures et variantes, Bud candidat documentaire. Références film/jeu à recouper, vues face/profil/dos, dimensions non inventées, rig dédié si nécessaire. Clips repos, marche, course, virage, arrêt, alerte, interaction, blessure, repos chenil ; monture montée/descente et allures. Les sprites existants ne sont jamais écrasés.

## Critères ouverts (non testés)
- COMP96-01 — IDs natifs préservés : ouvert.
- COMP96-02 — Origines séparées : ouvert.
- COMP96-03 — Aucun doublon d’instance : ouvert.
- COMP96-04 — Ordres déterministes : ouvert.
- COMP96-05 — Navigation sans traversée de collision : ouvert.
- COMP96-06 — Retour au chenil : ouvert.
- COMP96-07 — Transfert atomique vaisseau : ouvert.
- COMP96-08 — Sauvegarde/reprise : ouvert.
- COMP96-09 — Loyauté persistante : ouvert.
- COMP96-10 — Siège unique : ouvert.
- COMP96-11 — Montée/descente sans clipping : ouvert.
- COMP96-12 — Drone et liaison : ouvert.
- COMP96-13 — Acolyte et honneur : ouvert.
- COMP96-14 — LOD sans disparition logique : ouvert.
- COMP96-15 — Non-régression historique : ouvert.

Blocages : Excel non inspecté, inventaire physique 3D, références primaires, droits et tests à contrôler. Prochaine passe V9.7 : prothèses et blessures.
