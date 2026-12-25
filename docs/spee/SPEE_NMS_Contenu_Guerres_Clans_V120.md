# SPEE V12 — Guerres des clans et conflits galactiques

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #474, #473, #455, #457, #466 et systèmes de factions/économie existants; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Tous les combats et sièges sont des mécaniques fictives. Ne pas importer un second moteur RTS; préserver 2D/3D/PIT.

### WARCONTENT12-01 — Clans attestés
**Action :** Inventaire par continuité, emblème et source Base.

**Acceptation :** Aucun clan inventé présenté comme canon. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-02 — Clans originaux
**Action :** Identité, traditions et territoires distincts.

**Acceptation :** Label ORIGINAL. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-03 — Conseil de guerre
**Action :** Briefing, objectifs et choix diplomatiques.

**Acceptation :** Journal persistant. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-04 — Commandants
**Action :** Personnages nommés ou originaux, rang et fonction distincts.

**Acceptation :** Identité et équipement stables. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-05 — Escouades Yautja
**Action :** Composition selon morphologies et équipements compatibles.

**Acceptation :** Pas de fusion de variantes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-06 — Enforcers
**Action :** Mandats et interventions fictives selon continuité.

**Acceptation :** Statut juridique et bilan distincts. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-07 — Bad Blood
**Action :** Groupes rivaux et objectifs narratifs.

**Acceptation :** Aucune assimilation automatique à une race. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-08 — Super Predators
**Action :** Groupes distincts selon références.

**Acceptation :** Morphologies et comportements sourcés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-09 — USCM
**Action :** Unités et véhicules selon époque et Alien_Base.

**Acceptation :** Équipements attestés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-10 — Xénomorphes
**Action :** Ruches, castes et expansion biologique.

**Acceptation :** Pas de diplomatie humaine imposée. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-11 — Ingénieurs
**Action :** Rencontres rares et objectifs sourcés ou originaux.

**Acceptation :** Continuité explicite. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-12 — Forteresse de clan
**Action :** Zones, accès, objectifs de siège fictifs.

**Acceptation :** Réutiliser #474. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-13 — Défense de colonie
**Action :** Protection, évacuation et réparation.

**Acceptation :** État des habitants persistant. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-14 — Bataille de réserve
**Action :** Conflit interclans et faune autonome.

**Acceptation :** Conséquences écologiques. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-15 — Bataille orbitale
**Action :** Flottes, escortes et objectifs de jeu.

**Acceptation :** Coques et avaries persistantes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-16 — Abordage
**Action :** Transition coque→intérieur→extraction.

**Acceptation :** Même équipage et cargaison. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-17 — Conquête
**Action :** Contrôle territorial selon objectifs.

**Acceptation :** Pas de transfert implicite de propriété. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-18 — Ravitaillement
**Action :** Convois et besoins de campagne.

**Acceptation :** Stocks non négatifs. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-19 — Retraite
**Action :** Extraction et regroupement.

**Acceptation :** Survivants et équipements conservés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-20 — Diplomatie
**Action :** Trêve, alliance et médiation.

**Acceptation :** Accords versionnés. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-21 — Honneur
**Action :** Conséquences des choix et preuves.

**Acceptation :** Journal unique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-22 — Archives de bataille
**Action :** Rejouer scénarios historiques ou originaux isolés.

**Acceptation :** Sauvegarde principale intacte. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-23 — Mode commandant
**Action :** Ordres RTS et passage au combat direct.

**Acceptation :** Même état partagé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### WARCONTENT12-24 — Campagne galactique
**Action :** Événements autonomes et résolution hors écran.

**Acceptation :** Revisite cohérente. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
BattleId, UnitId, faction, escouade, ordre, état, position et révision; résolution agrégée déterministe, réconciliation sans duplication. Tranches : conseil→déploiement→RTS/TPS→retrait→bilan; flotte→avarie→abordage→extraction; siège→trêve→revisite. Objectif 1000 unités à qualifier par paliers sur GPU réel, pas une capacité acquise. Aucun test runtime effectué.
