# SYS-15 — Progression Yautja — rangs, rites et responsabilités

**Approfondissement R4 — 8 décembre 2026 :** [chapitre détaillé](SYS15-RANGS-RITES-RESPONSABILITES-R4-20261208.md) et [raccords carrière/rangs/époques](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md). Quatre parcours originaux en six phases, douze tâches et douze recettes de vérification complètent cette fiche. Les audits distinguent code inspecté, rapports de branches non fusionnées et conception à produire.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** La progression est une reconnaissance sociale et rituelle, pas seulement des XP : une promotion change responsabilités, contacts, accès et défis tout en préservant la cohérence de la campagne.

**Sources et points de raccord à vérifier lors de l'implémentation :** [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [README.md](../../../docs/campagne/README.md) · [note-rangs-2022-06-27.jpg](../../../docs/campagne/note-rangs-2022-06-27.jpg) · [EliteRitesActionV1.tsx](../../../app/game/EliteRitesActionV1.tsx). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. initiate : situation de départ, clan, mentors, profil et restrictions sociales
2. learn : entraînements, outils, premières chasses, codes et démonstrations
3. qualify : exigences de rang : preuves de chasse, aptitude, services, épreuves spécifiques
4. challenge : rite, duel, recherche, mission de clan ou protection d'une équipe
5. review : preuves, témoignages, état d'honneur, avis d'un instructeur et éventuelles conditions manquantes
6. ceremony : remise d'insigne/masque, reconnaissance et nouveaux droits
7. responsibility : commandement d'équipe, droit de former, missions complexes et accès à territoires
8. setback : rite raté, sanction, contestation ou nouvelle épreuve, sans rétrogradation arbitraire
9. mastery : maîtrise d'arme, de biome, de rôle, d'artisanat et d'exploration parallèles au rang
10. succession : mentorat, haut rang, mémoire des chasses et transmission de savoir

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Les jalons L-01 à L-10 de la campagne révisée priment sur les anciens chiffres de rang divergents ; respecter les séquences de déblocage liées au vaisseau personnel et au Clan Ship.
- Distinguer XP/compétence technique, réputation de clan, certificats rituels, responsabilités commandement et accès à la chronologie.
- Aucune visite d'un temple, ouverture de menu ou lecture de codex n'attribue un rang.
- Un rite possède des objectifs joués, des conditions visibles, un rapport et une cérémonie ; en cas d'échec, nouvelle tentative adaptée.
- Les armes, montures, vaisseaux, équipages, contrats et zones ont leurs propres conditions d'accès ; ne pas confondre rang suggéré et verrou absolu.
- La spécialisation permet divers styles (traqueur, armurier, explorateur, meneur) sans casser le coeur du personnage ni le gabarit d'origine.
- Le monde réagit au rang : PNJ, gardes, marchands, Enforcers, adversaires, compagnons et rituels de clan.
- Le rang peut apporter obligations : missions de protection, jugement, formation, gestion de garnison et cadeaux diplomatiques.
- Les anciens restent des personnages situés dans le temps ; leur disparition et remplacement ne détruit pas les épreuves déjà validées.
- Les variantes de difficulté ajustent exigences et risques, jamais la cohérence de l'identité Yautja.

## Résolutions, incidents et échecs

- **Issue :** Promotion : privilèges accordés par cérémonie et certificat unique avec témoin/date.
- **Issue :** Rite manqué : progression conservée, conditions à retenter et critiques contextualisées.
- **Issue :** Titre contesté : mission de preuve ou duel, résolution sociale plutôt que baisse d'XP.
- **Issue :** Ancien devenu mentor : nouvelles missions de formation et devoirs envers son clan.
- **Issue :** Faute d'honneur : restrictions SYS-06 compatibles avec titres acquis, non effacement de la chronique.
- **Issue :** Rang supérieur : accès aux zones Elite, chefs de clan et boss de haut niveau à la bonne étape.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- rankTimeline, riteCertificates, riteAttempts, witnessIds, qualifyingActs, mentorId, prerequisitesVersion.
- masteryAxes, clanTitles, serviceAssignments, standingFlags, restrictedRights, availableMissions.
- ceremonyViewed, rankUnlockReceipts, rankHistoricalEvents, rankLegacy.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Animations de remise de biomask, révérence rituelle, marques de rang, mascarade des anciens et gestes de mentor.
- Épreuves avec arènes, terrains, props et adversaires propres ; aucune cérémonie par écran texte seul quand le lieu existe.
- UI de progression distinguant objectifs atteints, preuves à rapporter, statut social et compétences techniques.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Une chasse spectaculaire donne au joueur les preuves pour être reconnu Blooded, mais il doit rentrer au clan, présenter sa prise et terminer le rite. Des anciens le reconnaissent ensuite différemment, tandis qu'un autre mentor lui propose une spécialisation de traque.

## Recettes de vérification / définition de fini

- [ ] **SYS-15-QA-01 :** L-01 à L-10 restent dans leur ordre de progression sur nouvelle et ancienne sauvegarde.
- [ ] **SYS-15-QA-02 :** Une réussite de combat sans cérémonie ne délivre pas prématurément le nouveau rang.
- [ ] **SYS-15-QA-03 :** Un rang déjà certifié ne se réattribue pas après nouvelle visite du temple.
- [ ] **SYS-15-QA-04 :** Un joueur sanctionné voit droits restreints selon sa faute sans disparition des titres du journal.
- [ ] **SYS-15-QA-05 :** Un accès Elite vérifie réellement rang/rite/équipement requis, et propose une raison lisible de refus.
- [ ] **SYS-15-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-15-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
