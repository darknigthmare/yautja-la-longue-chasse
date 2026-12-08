# SYS-01 — Chasse — de la rumeur au trophée

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R6 — 8 décembre 2026 :** [Chasse, pistes, prélèvement et retour](SYS01-CHASSE-PISTES-PRELEVEMENT-RETOUR-R6-20261208.md). Quatre parcours originaux et douze travaux développent proie et observation distinctes, accès réel à la dépouille, dépôt unique, capture située et réception de la cargaison. Les [recettes SYS-01](SYS01-SCENARIOS-R6-20261208.json) et les [raccords communs](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md) restent à exécuter. Cette extension documentaire conserve les livraisons natives et branches voisines à leurs révisions épinglées ; elle ne les déclare pas nouvellement implémentées.

**Quatrième raccord de code (R5A, PR à qualifier) :** [réutilisation du terrain régional après une chasse inachevée](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md). Ne prétend pas conserver les blessures des Alphas instanciés ni les déplacer entre régions.

**Troisième raccord de code (R4, PR à qualifier) :** [poursuite de Vey à travers le passage réel du camp à la clairière](SYS01-POURSUITE-INTERSECTEURS-R4.md), dernière position connue et repère biomask. Les régions instanciées et voyages spatiaux restent non implémentés.

**Second raccord runtime (R3, PR à qualifier) :** [continuité des proies Apex, blessures, fuite annoncée et dépouilles non récupérées](SYS01-PROIES-PERSISTANTES-R3.md). Les captures de cible ne sont pas encore transportées entre planètes ; le chantier global reste **partiel**.

**Premier raccord runtime (PR #272, à qualifier) :** [repli physique et cargaison récupérée](SYS01-REPLI-PHYSIQUE-R1.md). Ce lot implémente uniquement un chemin de repli sans victoire Apex. L'ensemble du système SYS-01 reste **partiel** et ses recettes de validation doivent être exécutées avant qualification. Les proies fugitives inter-régions/planètes, rivaux et événements différés restent ouverts.

> **Périmètre et priorité.** La chasse n'est pas un niveau qui finit à zéro point de vie : c'est une opération de terrain dont la proie, le terrain, le clan et la mémoire changent jusqu'au retour du trophée.

**Sources et points de raccord à vérifier lors de l'implémentation :** [HuntCanvas.tsx](../../../app/game/HuntCanvas.tsx) · [activeHuntSave.ts](../../../app/game/systems/activeHuntSave.ts) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [AVENANT_REPRISE_CHASSE_BIBLE_20261109.md](../../../docs/campagne/AVENANT_REPRISE_CHASSE_BIBLE_20261109.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. rumor → intelligence : acquérir une piste via archive biomask, témoin, contrat, traces ou réputation ; préciser si l'information peut mentir
2. preparation : choisir biome, fenêtre temporelle, outils, quotas de charges, équipe/monture et point d'extraction
3. insertion : trajet réel, reconnaissance et établissement de routes de repli
4. tracking : signatures thermiques, empreintes, odeurs, sons, sang, restes et traces de véhicules soumis aux conditions météo
5. contact : la proie observe, fuit, tend un piège, négocie par geste, affronte ou appelle des alliés selon son espèce
6. pursuit : poursuite verticalisée entre sous-régions, galeries, véhicules, structures et éventuellement autre zone/planète
7. resolution : mise à mort, capture, fuite définitive, rival gagnant, interruption ou objectif requalifié
8. harvest : prélèvement en interaction réelle, temps d'action exposé, état de la dépouille, qualité des trophées, objets de preuve
9. evacuation : portage, véhicule, allié transporteur, balise et retrait depuis le lieu réel jusqu'au sas
10. conservation → hearing : nettoyage / préparation / exposition et témoignage au clan ; le trophée est une possession et une histoire distinctes

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Une piste possède source, fiabilité, horodatage, fraîcheur et secteur ; les traces disparaissent progressivement, sauf mémoire/scellé.
- L'IA de proie gère fatigue, blessures, perception, faim, panique, stratégie, protection des jeunes, territoire, interactions avec d'autres prédateurs ; le type de proie détermine les réactions.
- Le camouflage, biomask, vision, vocalisations et armes ont des émissions audibles/visibles distinctes ; le joueur peut induire un adversaire en erreur.
- La cible ne se régénère pas hors écran : sa position et ses ressources sont persistantes, avec une simulation simplifiée hors champ.
- Une proie évadée peut se déplacer via couloir, véhicule ou navire si la fiction et les moyens le permettent ; poursuite reportée avec rumeur requalifiée et coût réel.
- Les trophées volumineux ont masse, dimensions, état, risque biologique, transport admissible et intérêt culturel ; aucune téléportation gratuite.
- Toute chasse produit une chronique : identité de la cible, contexte, témoins, armes, conduite, dégâts, date/lieu, résultat et dossier d'honneur.
- Le jeu distingue une chasse d'honneur, une opération militaire, une cible hostile intelligente et une capture d'étude ; ne pas appliquer une règle morale unique.
- Une météo changeante modifie traces, surfaces, vision, sons, accès et chemins de retour ; elle ne doit pas rendre un objectif obligatoire mathématiquement impossible.

## Résolutions, incidents et échecs

- **Issue :** Victoire avec trophée intact : reconnaissance possible après présentation et validation du rite, pas à l'instant de l'élimination.
- **Issue :** Victoire sans trophée : preuve ou enregistrement éventuellement recevable selon le contrat, butin réduit et récit différent.
- **Issue :** Capture vivante : transport sécurisé, possibilité d'évasion et mission ultérieure ; jamais collection inerte.
- **Issue :** Cible échappée : contrat suspendu, nouvelle piste, rivalité ou conséquence sur la faune ; le succès n'est pas attribué.
- **Issue :** Joueur blessé : repli/soin/abandon d'objet ; les compagnons peuvent couvrir le retrait.
- **Issue :** Trophée volé / endommagé : récupération ou réparation limitée ; provenance inviolable et contestation possible par un témoin.
- **Issue :** Chasse interdite ou rupture de code : ouvrir le dossier SYS-06 avec preuves, pas une condamnation arbitraire.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- huntId stable, targetId stable, targetWorldPosition, clueLedger, scentAge, trackingState, woundState, panicState.
- activeSquad, extractionPoint, lootCargo, trophyProvenance, witnessIds, rivalClaim, honorEvidence.
- worldTime, environmentSeedVersion, mapDiscovery, contractOutcome, nextHookId.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Sprites par frame de piste, saignement, immobilisation, portage, prélèvement et animation de trophée à l'échelle de chaque gabarit.
- SFX de respiration, feuillage, résonance biomask, vocalisations spécifiques et indices binauraux lisibles sans audio.
- HUD biomask avec niveaux de fiabilité des pistes ; carnet de chasse et trajectoire de retour sans révéler l'intégralité de la carte.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Une proie forte quitte un ravin, atteint un camp puis s'enfuit sur un transport local. Le Yautja découvre le départ, récupère une trace de départ, et peut reprendre sa poursuite à une autre date. Si elle est abattue, le trophée doit physiquement rentrer au navire avant l'audience.

## Recettes de vérification / définition de fini

- [ ] **SYS-01-QA-01 :** Aucune récompense de trophée si la dépouille n'a pas été prélevée et ramenée ; test de chargement entre prélèvement et cérémonie.
- [ ] **SYS-01-QA-02 :** Une proie fuyant deux régions reste unique et les deux instances ne coexistent jamais.
- [ ] **SYS-01-QA-03 :** L'interruption, la mort et la reprise conservent les positions et blessures ; un indice invalidé ne réapparaît pas.
- [ ] **SYS-01-QA-04 :** Une chasse avec météo et compagnons ne bloque jamais toutes les voies de sortie sans secours explicitement prévu.
- [ ] **SYS-01-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-01-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
