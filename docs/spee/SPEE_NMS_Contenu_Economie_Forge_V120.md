# SPEE V12 — Commerce, forge et contrats Yautja

Norme impérative SPEE_NORME_FIDELITE_AAA_V120.md. Auditer inventaires, artisanat, soute, missions #464, avaries #466 et guerre #474; consulter Yautja_Base et Alien_Base avec SHA et IDs. Exigences proposées, pas absences confirmées. Les recettes et économies non attestées sont ORIGINAL, exclusivement fictives.

### TRADE12-01 — Marchands de clan
**Action :** Stocks, réputation et accès selon rang.

**Acceptation :** Identité et stock persistants. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-02 — Forgerons
**Action :** Fabrication et entretien d'équipements attestés.

**Acceptation :** Recettes fictives distinctes du canon. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-03 — Troc
**Action :** Échanges de ressources et services.

**Acceptation :** Valeur et propriété explicites. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-04 — Monnaies
**Action :** Vérifier usages attestés; monnaies originales étiquetées.

**Acceptation :** Pas de devise universelle inventée canon. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-05 — Minerais
**Action :** Gisements selon géologie et provenance.

**Acceptation :** Épuisement et récupération cohérents. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-06 — Matériaux organiques
**Action :** Ressources fictives par espèce et habitat.

**Acceptation :** Prélèvement et inventaire uniques. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-07 — Récupération spatiale
**Action :** Débris, épaves et cargaisons.

**Acceptation :** Manifeste et propriété. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-08 — Forge modulaire
**Action :** Pièces compatibles par arme et morphologie.

**Acceptation :** Preset officiel intact. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-09 — Réparation
**Action :** Coût, pièce et état d'avarie.

**Acceptation :** Réutiliser #466. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-10 — Prothèses
**Action :** Atelier, compatibilité et maintenance.

**Acceptation :** Membre et état persistants. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-11 — Atelier biomask
**Action :** Modules de vision et entretien.

**Acceptation :** Variantes sourcées. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-12 — Commerce humain
**Action :** Colonies, fabricants et restrictions par époque.

**Acceptation :** Continuité respectée. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-13 — Marché Bad Blood
**Action :** Contrats et conséquences fictives.

**Acceptation :** Statut juridique distinct. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-14 — Convois
**Action :** Routes, cargaisons et escorte.

**Acceptation :** Même convoi sur carte et scène. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-15 — Contrats de chasse
**Action :** Mandat, proie, preuve et bilan.

**Acceptation :** Récompense unique. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-16 — Contrats de récupération
**Action :** Objet identifié, livraison et choix.

**Acceptation :** Pas de duplication. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-17 — Contrats de secours
**Action :** Signal, intervention et retour.

**Acceptation :** État des survivants persistant. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-18 — Contrats artisanaux
**Action :** Commande, matériaux et livraison.

**Acceptation :** Recette et coût vérifiables. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-19 — Guerre des clans
**Action :** Ravitaillement et pénuries locales.

**Acceptation :** Réutiliser #474. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-20 — Catastrophes
**Action :** Ruptures de routes et besoins de secours.

**Acceptation :** Effets bornés. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-21 — Tableau de commerce
**Action :** Prix, stocks, provenance et routes.

**Acceptation :** Données réelles de simulation. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-22 — Collection et trophées
**Action :** Exposition et échanges autorisés selon règles.

**Acceptation :** Pas de vente implicite d'objet unique. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-23 — Économie de réserve
**Action :** Permis, entretien et ressources selon règles originales.

**Acceptation :** Population et honorabilité cohérentes. Documenter source, droits, fichiers, coûts, fallback et rollback.

### TRADE12-24 — Progression
**Action :** Déblocages par rang, recherche et preuve.

**Acceptation :** Aucun achat ne contourne un rite obligatoire. Documenter source, droits, fichiers, coûts, fallback et rollback.

## Coordination
Catalogue immuable, instances et conteneurs persistants, journal transactionnel idempotent, stocks non négatifs et sources/puits explicites. Tranches : extraction→transport→forge→équipement; contrat→chasse→preuve→bilan; convoi→crise→secours→livraison. Tester concurrence, annulation, reprise et régression 2D/3D/PIT/RTS. Aucun test runtime effectué.
