# SPEE V12 — Interfaces Yautja et encyclopédie

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer #455, #459, #463, #466, #473, #475 et #484; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les interfaces attestées sont reproduites par variante; les extensions modernes restent ORIGINAL et ne remplacent pas les HUD officiels.

### UICONT12-01 — Menu SPEE
**Action :** Entrée distincte et coexistence modes historiques.

**Acceptation :** Réutiliser #475 après audit. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-02 — HUD Jungle Hunter
**Action :** Reproduire éléments attestés de 1987.

**Acceptation :** Comparaison scène par scène. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-03 — HUD City Hunter
**Action :** Glyphes et visions propres à Predator 2.

**Acceptation :** Variante indépendante. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-04 — HUD AVP
**Action :** Profils des masques par personnage.

**Acceptation :** Sources et variantes distinctes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-05 — HUD PHG
**Action :** Recenser interfaces et états du jeu licencié.

**Acceptation :** Ne pas fusionner avec films. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-06 — HUD Feral
**Action :** Vérifier dispositifs et affichages attestés.

**Acceptation :** Inconnues signalées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-07 — Bracelet holographique
**Action :** Outils, carte et communications.

**Acceptation :** Réutiliser #459/#463. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-08 — Carte galactique
**Action :** Systèmes, routes, territoires et signaux.

**Acceptation :** Même destination que cockpit. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-09 — Cockpit
**Action :** Vitesse, énergie, capteurs et avaries.

**Acceptation :** Valeurs issues de simulation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-10 — Diagnostic naval
**Action :** Compartiments, modules et réparations.

**Acceptation :** Réutiliser #466. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-11 — Inventaire
**Action :** Objets, conteneurs et compatibilité.

**Acceptation :** Pas de duplication. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-12 — Forge
**Action :** Recettes fictives, coûts et prévisualisation.

**Acceptation :** Transaction atomique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-13 — Customisation
**Action :** Presets officiels verrouillés et créations distinctes.

**Acceptation :** Reprise exacte. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-14 — Codex Yautja
**Action :** Personnages, armes, clans et culture.

**Acceptation :** ID Base et provenance. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-15 — Codex Alien
**Action :** Espèces, castes, vaisseaux et technologies.

**Acceptation :** ID Alien_Base. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-16 — Atlas
**Action :** Planètes, biomes et découvertes.

**Acceptation :** Coordonnées persistantes. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-17 — Trophées
**Action :** Collection physique et historique.

**Acceptation :** Objet unique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-18 — Tableau de chasse
**Action :** Mandats, preuves et honneur.

**Acceptation :** Récompense unique. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-19 — Flottes
**Action :** Équipages, affectations et missions.

**Acceptation :** État partagé. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-20 — Diplomatie
**Action :** Relations, traités et statut juridique.

**Acceptation :** Historique local. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-21 — Économie
**Action :** Stocks, prix et routes.

**Acceptation :** Données réelles de simulation. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-22 — Archives
**Action :** Campagnes et cinématiques rejouables.

**Acceptation :** Sauvegardes isolées. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-23 — Mode photo
**Action :** Caméra et export si supporté.

**Acceptation :** Aucune mutation campagne. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

### UICONT12-24 — Options
**Action :** Qualité, commandes, audio et accessibilité.

**Acceptation :** Réglages persistants. Documenter source, droits, fichiers, dépendances, coûts, fallback et rollback.

## Coordination
Une source d'état par domaine, composants UI sans mutation implicite, actions validées et journalisées. Parcours : menu→hangar→carte→vol→HUD→chasse→trophée→codex; personnalisation→prévisualisation→sauvegarde; diagnostic→réparation. Tester clavier, manette et tactile si supportés, contraste et mouvements réduits. Préserver 2D/3D/PIT/RTS. Aucun test runtime effectué.
