# SYS-09 — Économie — ressources, ateliers, échanges et provenance

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R3 du 8 décembre :** [économie, provenance et ateliers](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md), [quatre filières de conception](SYS09-FILIERES-R3-20261208.json) et [12 recettes non exécutées](SYS09-SCENARIOS-R3-20261208.json). Le complément distingue les réservations, consommations, produits, résidus et livraisons, sans remplacer les monnaies ni les forges existantes. [Raccords communs R3](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md).

> **Périmètre et priorité.** Le marché dépend des prises, des ateliers, des territoires, des convois et des besoins des habitants ; un objet doit avoir une provenance et ne pas apparaître gratuitement.

**Sources et points de raccord à vérifier lors de l'implémentation :** [ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md](../../../docs/campagne/ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [clanLogisticsV108.ts](../../../app/game/systems/clanLogisticsV108.ts) · [clanSupplyRouteV109.ts](../../../app/game/systems/clanSupplyRouteV109.ts). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. generation : gisement, récolte, chasse, fabrication ou approvisionnement de convoyage
2. recovery : extraction concrète du butin avec outils, poids, sécurité et risque de perte
3. transport : cargaison chargée dans une soute, véhicule, caravane ou compagnon porteur
4. storage : coffre, atelier, réserve personnelle/clanique, lieu, capacité, permissions et détérioration éventuelle
5. market : marchand disposant d'un stock, accès par faction/rang, prix et intérêt culturel
6. exchange : achat, vente, troc, cadeau, récompense de mission, succession, rançon, prêt
7. craft : recette, outils, spécialistes, temps de fabrication, pièces et limites de compétence
8. upkeep : entretien de vaisseau, monture, forteresse, armes, soins et garnison
9. scarcity : interruption de route, épuisement d'une ressource, embargo, crise régionale
10. settlement : reçu définitif, inventaires cohérents, réputation, suivi des obligations et bilan

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Définir pour chaque type de ressource : catégorie, poids, volume, lieu d'origine, danger, fragilité, valeur, rareté, usage, restrictions et renouvellement.
- Éviter une économie humaine uniforme sur Yautja Prime : distinguer coutumes, valeur de l'honneur, offrande, service, commerce de matériel et échange utilitaire.
- Marchand = personnalité, réseau, atelier, spécialités, stock, intervalle de réapprovisionnement, relations et accès ; pas menu infini sans source.
- Prix déterminés par base, disponibilité, région, réputation, état, demande/risque et qualité ; plafonds anti-exploit et affichage transparent.
- Les items issus d'une chasse/faction ont un historique et ne deviennent pas du butin neutre à la vente.
- Stocks de territoire/Clan Ship et stocks personnels séparés ; transferts atomiques avec journal et capacité.
- Réparer exige composant, atelier, durée et compétence ; un simple bouton d'achat ne supprime pas les coûts de guerre ou de mobilité.
- Une récompense de mission utilise l'ID unique du résultat ; prévenir les doubles distributions après reload/changement de mode.
- Les marchandises interdites ou d'origine suspecte entraînent risques sociaux/Enforcer seulement selon des règles de code adaptées.
- Les minerais/artefacts extraterrestres ont des catégories propres ; ne pas forcer chaque objet à entrer dans une monnaie artificielle.

## Résolutions, incidents et échecs

- **Issue :** Transaction conclue : stock marchand et inventaire joueur mis à jour en une seule mutation.
- **Issue :** Fabrication abandonnée : ressources réservées/restituées selon l'étape, pas de duplication.
- **Issue :** Marchand absent, mort ou en voyage : boutique fermée et possibilités d'autres routes.
- **Issue :** Convoi intercepté : pénurie réelle, variation du prix, mission de secours ou route alternative.
- **Issue :** Ressource rare consommée : disponibilité restante et ressource de provenance enregistrée.
- **Issue :** Butin perdu à l'extraction : pas de récompense de cargaison alors que le joueur ne l'a pas physiquement ramenée.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- resourceBatchId, provenanceId, weight, volume, spoilage/contamination, itemOwner, containerLocation.
- merchantId, stockSlots, restockTimer, standingRequirements, pricePolicyVersion, regionalSupply.
- transactionId, ledgerEntry, reservedMaterials, craftJob, deliveryRouteId, rewardGrantReceipt.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Marchands avec objets réellement exposés, animations de vente, atelier occupé, préparation de paquets et cargo visible.
- VFX de forge, démontage, refroidissement, réparation et transfert ; audio spécifique par type de matériau.
- UI d'inventaire : coût total, masse transportable, provenance, comparaison sans masque de paiement générique.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Après une conquête, le clan manque de minerai pour une réparation de navire. Le joueur doit sécuriser une carrière et escorter un transport. Le marchand local reçoit alors réellement le minerai ; si le convoi est détruit, le prix grimpe et l'atelier retarde les réparations.

## Recettes de vérification / définition de fini

- [ ] **SYS-09-QA-01 :** Achat puis rechargement conserve un seul item et une seule dépense.
- [ ] **SYS-09-QA-02 :** Deux sessions essayant de récupérer la même récompense unique : la seconde reçoit un refus explicite.
- [ ] **SYS-09-QA-03 :** Un convoi détruit retire uniquement la quantité non livrée et ne crée pas de stock fantôme.
- [ ] **SYS-09-QA-04 :** Un objet massif ne rentre ni dans le sac ni dans la soute sans capacité suffisante.
- [ ] **SYS-09-QA-05 :** Le marché d'une région réagit au blocage de ses routes, puis se remet lors de leur rétablissement.
- [ ] **SYS-09-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-09-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
