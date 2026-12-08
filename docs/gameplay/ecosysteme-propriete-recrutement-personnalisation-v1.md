# Yautja — La Longue Chasse : écosystème de propriété, recrutement et personnalisation (V1)

> **Nature de ce document (7 décembre 2026) :** spécification d'intégration et audit ciblé de l'existant sur la branche **main**, **pas** une déclaration de fonctionnalités livrées. Les PR encore ouvertes sont citées comme dépendances, jamais comme contenu de main. Les nouvelles fonctionnalités ci-dessous sont des exigences proposées, dont la réalisation et la QA restent à faire (voir le backlog compagnon).
>
> **But :** prolonger les systèmes déjà présents plutôt que créer une seconde économie, un second inventaire, un deuxième chenil ou des recrues dupliquées. Séparer **source narrative → droit d'accès → acquisition → possession → affectation → déploiement → personnalisation → sauvegarde → retour**.

## 0. Sources et méthode de réconciliation

Sources de code inspectées : app/game/systems/{companionResidence,clanShipOperations,huntingHoundsV147,houndKennelV147,animalAppearance,justice,honorTribunalV147,honorProgressionV166,residenceV149,shipAppearance,shipAcquisitionV89,clanHullProjectV171}.ts, app/game/systems/mobility/{catalogue,ledger,workshop,mountsV153,mountRidingV156}.ts, app/game/{save,types,shipCatalogue,catalogueRoster,hunterLore}.ts, ainsi que leurs composants et tests référencés ci-dessous.

Documentation inspectée : docs/GAMEDEV_AGENT_GUIDE.md, docs/ship-acquisition-v89.md, docs/clan-ship-operations-residence-qa-20261108.md, docs/v177-phg-complete-customization-audit.md, docs/v112-open-workstreams-audit.md et docs/suivi-production/enforcers-recherche-sources-20261121.md.

Sources tabulaires identifiées dans le dépôt : docs/YAUTJA_V99_SUIVI.xlsx jusqu'à docs/YAUTJA_V112_SUIVI.xlsx, docs/YAUTJA_V111_MECANIQUES_CHASSE.xlsx, docs/YAUTJA_V112_MECANIQUES_CHASSE.xlsx, plusieurs classeurs The PIT et Clan War. Le classeur historique **Yautja_Guerres_Clans_Suivi_Production_V140_2026-10-31.xlsx** (52 onglets, extrait accessible dans le contexte du projet) décrit explicitement : recrutement W3-U payé/différé sans duplication (CW130-ASSAULT-006), validation du gabarit pour renforts/montures/véhicules (CW130-ASSAULT-012), animations et palettes individuelles (CW130-ASSAULT-014), affectations et transferts réels en OUTER OPS. **Important :** nous ne prétendons pas avoir audité exhaustivement toutes les cellules des grands classeurs binaires ni revalidé leurs preuves. Un futur import contrôlé doit noter fichier, feuille, cellule, SHA et statut. La bible V6, mentionnée dans docs/ship-acquisition-v89.md (139 feuilles, source SHA tracée par le lot), est prioritaire pour « Maison et clan », « Honneur, Bad Blood et Enforcer », chantier R2-M021/022/023. Le libellé « canon » d'une autre continuité ne transfère pas automatiquement son droit de recruter dans la campagne principale.

### 0.1. État de l'existant : ne pas refaire les mêmes systèmes

| Domaine | Code réellement repéré dans main | Statut observé / limite à améliorer |
| --- | --- | --- |
| Membres et recrutement de bord | clanShipOperations.ts, companionResidence.ts, tests/clan-ship-operations.test.mjs, tests/companion-residence.test.mjs | Six recrues de bord avec contrats prérequis, accord explicite et attribution ultérieure des quartiers. Le recrutement n'installe PAS automatiquement à un poste : conserver réserve, capacité et transaction. |
| Alliés narratifs | COMPANION_RECRUITMENT dans companionResidence.ts | Six contacts scénarisés à preuves, étapes et consentement, dont Brèche, Silex, Rhazor, Éclisse, Lance-Fendue et Opale ; un simple succès de chasse ne confère pas un allié. |
| Chiens de chasse | huntingHoundsV147.ts, houndKennelV147.ts, tests/hunting-hounds-v147.test.mjs | Chenil des Pisteurs **CITY-28**, limite 12, lien 0–100, blessures/mort et identité persistantes. Les aptitudes du catalogue ont un ordre signature au lien 100 : `houndOrdersV147` le définit et `stepHoundFieldV147` applique piste prolongée, rabattage rapproché ou attaque renforcée. Seules les anciennes entrées sans aptitude identifiée conservent le repli « à définir ». Pas de clonage ou résurrection d'une identité morte. |
| Couleurs animales | animalAppearance.ts, AnimalAppearanceEditor.tsx | Trois paramètres réels : robe, motif (origine/bandes/taches), harnais. Ni ADN morphologique complexe ni génétique héréditaire actuellement prouvés. |
| Mobilité, garages, véhicules | mobility/catalogue.ts, mobility/ledger.ts, mobility/workshop.ts, MobilityGarage.tsx | Catalogue avec modes acquisition distincts (achat, quête, prêt, faction, etc.) ; registres de propriété et d'usure, devis, modules, permis. Les modèles faction/narratifs NON pilotables ne sont pas automatiquement achetables ; beaucoup d'arts non validés. |
| Montures | mobility/mountsV153.ts, mountRidingV156.ts, MountRidingYardV156.tsx | Épreuves de confiance, adoption conditionnelle, lien, fatigue, blessures, équitation, terrain et limites. Pas de changement arbitraire de squelette ni de monture gratuite. |
| Vaisseaux individuels | shipCatalogue.ts, shipAcquisitionV89.ts, shipAppearance.ts | Catalogue de types, chantier de droits R2-M021 ; trois zones de peinture par **type de vaisseau**, pas encore une personnalisation par coque unique ni un configurateur de propulsion libre. |
| Clan Ship | clanShipOperations.ts, clanShipInterior.ts, clanShipDocking.ts, clanHullProjectV171.ts | Navire de clan, zones, personnel, affectations et projet de coque ; droits explicites et choix partagé/personnel. Ne jamais convertir le Clan Ship de campagne en simple bien marchand sans droits narratifs. |
| Habitations | residenceV149.ts, residenceLifeV150.ts, residenceScenesV154.ts, HouseMaterialsPanelV158.tsx | Droits locaux gagnés par mission, une **résidence active globale**, pièces et emplacements de meubles avec objets originaux uniques ; l'achat universel, l'éditeur libre et des maisons actives simultanées ne sont pas établis. |
| Honneur, justice, rang | justice.ts, honorTribunalV147.ts, honorProgressionV166.ts, clanChronicle.ts | Déclarations de justice : recognized, exiled, accused, bad-blood, conditional. **Enforcer n'est pas une valeur de cette déclaration** : nécessite un mandat/affiliation indépendant. Exilé ≠ automatiquement Bad Blood ; accusé ≠ condamné. |
| Personnalisation Yautja | hunterCustomizationV146.ts et modules PHG ; docs/v177-phg-complete-customization-audit.md | Morphologies, teintures, pièces et registres déjà présents ; fidélité 1:1, visages, attaches et poses multi-gabarits encore à certifier. Réutiliser les interfaces et palettes existantes. |
| Campagne guerre des clans | clanWarOperationsV115.ts et états campagne, suivi V140 | AP, stocks, missions, assignations, recrutement et présence source à réconcilier ; pas d'unités tactiques invoquées depuis un simple cosmétique. |

La PR #252 (consolidation), #231 (personnalisation), #265/#266/#267 (variantes, couleurs, visage) et #268 (arsenal) restent des travaux **ouverts** à rebaser/vérifier au moment du raccord. Éviter d'écrire une intégration qui suppose leur fusion.

## 1. Architecture commune : un bien / individu = une identité, un propriétaire, une localisation

### 1.1. Objets et personnes ne doivent pas partager des droits de propriété abusifs

L'interface commune gère les **droits d'accès et les affectations** de cinq natures :
- Individu Yautja ou allié sensible : **accord, fidélité, contrat de service, tutorat** ; un personnage nommé ne devient pas un objet vendable.
- Animal : **garde, soins, entraînement, origine, espèce**, contraintes de bien-être et de génétique.
- Machine / véhicule : **propriété, permis, usage, réparation, module, assurance ou récupération**.
- Vaisseau personnel / Clan Ship : **droits sur la coque et sur le rôle du navire**, équipage et capacité physique.
- Immobilier : **droit de résidence local** ou acquisition juridiquement admise ; meubles à identifiants uniques.

Ne pas substituer un tableau universel autoritaire aux registres déjà existants. Concevoir une **vue de synthèse en lecture seule** (OwnedEntityIndex V1) construite depuis leurs propriétaires : clanShipOperations, companionResidence, huntingHoundsV147, mountsV153, mobilityV1, shipAcquisitionV89, clanHullProjectV171 et residenceV149. Chaque ligne affiche : kind, canonicalId, instanceId (si propre à une instance), ownerCreatedAt, source/continuity, sourceReceiptId, acquisitionMode, status, homeLocation, deploymentLease, customizationRef, lastRevision. Les écritures retournent aux réducteurs propriétaires, avec validation de version et de propriétaire.

### 1.2. Cycle et invariant transactionnel

**Catalogue/rencontre → vérification narrative et d'alignement → devis → mission/épreuve/accord ou paiement → reçu durable → réserve/garage/quartier/chenil/écurie/chantier → attribution physique → déploiement → retour → personnalisation/entretien.**

Invariants :
1. Pas d'acquisition grâce à un aperçu, une figurine/catalogue, un PNJ vu, un prêt ou une quête jamais effectuée.
2. Paiement, reçu, registre propriétaire et éventuel nouveau solde commitent **ensemble** ; un échec ne débite rien.
3. Identifiants de campagne, d'individu et de coque stables ; une même recrue ne peut occuper deux missions simultanément ni être répliquée par un second onglet.
4. Devis, preuve et version attendue vérifiés juste avant commit ; rejets « périmé », « droit absent », « emplacement occupé », « accès interdit ».
5. Les anciennes sauvegardes se relisent sans perte, les versions futures se préservent/refusent sans réécriture destructrice, sans régénérer une unité morte ou un bien vendu.
6. La suppression d'un droit d'alignement suspend l'accès aux postes/magasins liés et lance une gestion explicite des contrats existants : **pas de disparition silencieuse ni duplication**.
7. Chaque action a une source d'autorité, un contexte de lieu réellement atteint, et une preuve visible dans l'UI.

## 2. Affiliation et commerce selon la culture Yautja

### 2.1. Deux axes indépendants (essentiel)

**Statut juridique existant (justice.ts) :** recognized, conditional, accused, exiled, bad-blood. Les warrants et les sanctions du Tribunal restent des faits autonomes.

**Voie ou service de faction proposé :** hunter (chasseur reconnu), enforcer (mandat d'application du code), bad-blood (réseau renégat dans la branche scénarisée adéquate). Ne pas créer un booléen « enforcer = good / badblood = evil ». Enforcers peuvent agir sous une autorité de clan sans être une classe biologique ; les Bad Bloods sont définis par leurs actes/rupture, non par une espèce ou une simple teinture rouge. Les neutres, les exilés sans infraction confirmée et les accusés conservent leurs nuances.

Un **mandat Enforcer nominatif, signé et révocable** doit prouver l'autorisation de recruter du personnel de justice. La possession d'un biomask Enforcer ou la sélection d'un preset « enforcer » ne donne aucun mandat.

| Voie demandée / boutique | Conditions proposées | Exemple d'offre | Ce qui est refusé |
| --- | --- | --- | --- |
| Chasseur | Déclaration recognized (ou conditional après règle expresse), rang/rite, réputation du clan, contrat prouvé | Acolytes honorables, pisteurs, bêtes, ateliers du clan | Demandeur Bad Blood actif ou mandat d'arrêt incompatible ; équipement réservé à un autre clan sans accord |
| Enforcer | Mandat valide et non révoqué, déclaration recognized, tribunal compatible, preuve d'une mission d'application de la loi | Unité de poursuite, surveillant de prison, matériel d'interception autorisé, spécialistes du confinement | Achat d'un titre Enforcer, mandat « cosmétique », recrutement de criminels recherchés comme gardes officiels |
| Bad Blood | Déclaration effective bad-blood et branche de refuge/contacts clandestins réellement débloquée, réputation au sein du réseau et preuve contractuelle | Mercenaires renégats, contrebandiers, machines clandestines, équipement modifié | Un simple exilé non condamné, PNJ loyal obtenu gratuitement, unité Enforcer vendue sans défection scénarisée |
| Exilé / accusé / conditionnel | Contenus civils/neutralité selon juridiction et faits ; missions de réhabilitation ou de contestation | Services neutres, prêt contrôlé, refuge provisoire si autorisé | Conversion automatique en Bad Blood, sanction automatique avant verdict, accès universel à toutes les boutiques |

Unité de **rang élevé, rare ou puissante** = réputation + compétence + coût d'opportunité + preuves, pas seulement 20 000 Marques fictives. Les « achats de personnel » représentent honoraires, matériel d'installation ou contrat de service, jamais l'acquisition d'une personne. Certaines offres n'ont **aucun prix** et passent exclusivement par une quête, un duel admis, un sauvetage, une recommandation ou une décision du conseil.

### 2.2. Changement de voie et sauvegarde des conséquences

- Déclencheur : actes et choix effectivement joués (justice/tribunal/progression), pas un bouton de cosmétique libre.
- Enforcer → rupture/Bad Blood : mandat suspendu/révoqué, unités loyalistes rapatriées ou deviennent neutres après scène, équipement officiel réclamé/saisissable selon contrat ; ne pas effacer l'historique.
- Chasseur → Enforcer : passage par tribunal/autorité légitime, dossier de missions, formation/serment ; l'ancienne troupe reste sauf conflit explicitement scénarisé.
- Bad Blood → amnistie/réhabilitation : procédure narrative rare, preuves, conséquences conservées ; les unités renégates décident individuellement de partir/rester ; éviter le changement « sans coût ».
- Un allié au statut indépendant peut refuser un ordre contraire à son code ; les systèmes d'IA et de fidélité doivent porter ces règles, pas seulement une icône d'équipe.

## 3. Recrues Yautja : Acolytes, compagnons connus et unités d'élite

### 3.1. Trois canaux, sans recréation de l'existant

**A. Acolyte original générique**, débloqué par rang, rites, réputation et contrat du mentor. Génération à partir des 6 gabarits de base existants, puis équipement et teintes déjà possédés. Il conserve son apparence d'origine, ses points d'attache et la possibilité d'utiliser l'éditeur du joueur dans un onglet secondaire à permissions limitées.

**B. Recrues originales déjà écrites**, conserver exactement : ash-scar, star-watch, iron-claw, cold-trace, black-suture, threshold-guard (contrat source + accord + réserve), et le vétéran Lance-Fendue (son arc narratif et son accord). Ne pas rebaptiser leurs IDs, écraser leurs preuves ou les ajouter une seconde fois au marché. Leurs fonctions stratégiques sont déterminées par leur poste **effectivement installé**.

**C. Personnages identifiables déjà présents dans les films, comics, jeux et gammes licenciées** : catalogue de candidats **non recrutables par défaut**. Chaque candidature suit : source précise, version du personnage, période/canon, statut vivant à la date du jeu, présence sur la planète, loyauté, lien avec le joueur, rang réel, rôle pertinent, contrat/déblocage, assets validés. Un personnage historiquement mort, un chef de clan incompatible ou un profil purement cosmétique ne peut PAS apparaître vivant comme soldat ordinaire. **Nouvelle voie V2 : un autre individu original issu de la même tribu, d'un clan allié, d'une lignée prouvée ou détenteur d'un serment personnel peut chercher à venger sa mort, récupérer sa mémoire ou honorer un duel.** Cet héritier possède un ID distinct, un passé et un équipement personnels ; son lien au défunt n'est jamais présenté comme canonique sans source. Le personnage d'origine reste mort dans sa continuité. Autres formes : archives, flashback, duel d'entraînement ou apparition dans The PIT hors chronologie. Un combattant nommé confirmé vivant, libre et consentant peut être une **unité unique d'élite**, exigeant sa propre chaîne de quêtes, un rite, un pacte ou un service rendu. Les versions issues de continuités incompatibles restent séparées.

### 3.2. Rareté et puissance sans casser le jeu

| Niveau de recrutement | Origine / disponibilité | Conditions cumulées | Limite suggérée |
| --- | --- | --- | --- |
| Acolyte commun | Jeune original et mentor du village | formation et accord, budget de quartiers | faible spécialisation, progression longue |
| Spécialiste | pisteur, technicien, médecin, navigateur | mission prouvée, place et ressources | rôle mesuré, pas de cumul infini |
| Elite | vétéran original, chasseur renommé vérifié vivant | rang minimum, plusieurs missions, épreuve personnelle, confiance | **personnage unique**, coût de déploiement, cooldown/blessure |
| Légendaire / dirigeant | personnage notable de franchise, autorité de clan | cohérence chronologique, sources validées, reconnaissance exceptionnelle, choix narratif | le plus souvent **allié de mission/mentor**, pas combattant achetable |

Ne pas réduire un personnage iconique à un achat en monnaie ; rareté ≠ « tous les héros du roster peuvent être achetés ». Pour The PIT, utiliser une **fiche de sélection du combattant distincte** de la possession du compagnon en campagne.

### 3.3. Personnalisation de chaque Acolyte

Réutiliser les contrôles PHG/Yautja : peau, pigment, motif, yeux, mandibules, dreads, biomasks, armures/pièces, visière, armements individuels (y compris canons, bras, gauntlets, wristblades), trophées. Autoriser des presets originaux enregistrés par recrue ; conserver les marqueurs d'identité du personnage canonique et éviter les changements destructeurs qui le rendraient méconnaissable. Le vétéran/personnage historique peut refuser des modifications hors de son statut ; le jeune original a plus de latitude.

Chaque emport doit s'aligner sur le corps/gabarit réel ; états d'équipement, pivot rig, vue avant/dos/profil, palettes, animation de tir et de camouflage réellement liés aux pièces. Portage via les mêmes contrats de rendu rig que le joueur, pas un copier-coller d'image non animable. Protéger les performances des escouades.

### 3.4. Gameplay et ordres

Suivre, couvrir, se camoufler, traquer, retenir le feu, capturer vivant si mandat, retrait, sauvegarder un blessé, garde de seuil, riposte, retour au navire ; risque, bruit, visibilité, honneur, compatibilité du terrain. Les compétences (jeune → Blooded → Elite) restent acquises par ses missions et défis : pas de génération d'XP en réserve sans source. Le mentor ou l'Enforcer peut refuser une exécution déshonorante et initier un événement de loyauté.

## 4. Compagnons animaux / chenil (CITY-28)

Conserver HuntingHoundsV147 comme registre propriétaire et companionResidence pour logements/présence, sans double adoption. Catalogue avant acquisition : espèces, art **validé**, rôle, période/planète, profil de chasse, équipement légal, conditions d'adoption. Après adoption : Chenil des Pisteurs CITY-28, soins, activité, préparation, retour. Conserver les liens 0–100, les ordres à seuil, le décès permanent et les quotas existants.

**Personnalisation ADN V2 proposée** : pigment, sous-teinte, motifs, yeux, excroissances, crêtes, pelage/carpace, formes compatibles, variation de stature bornée par espèce ; héritage/pedigree facultatif et consentement narratif de l'éleveur. Distinction stricte entre **pigments cosmétiques** (aucun gain de stats) et **traits d'aptitude** (définis, plafonnés, obtenus par élevage/entraînement/quête, pas une couleur gratuite qui augmente les dégâts). Pas de création anatomiquement impossible ; preuve de provenance du modèle et formes 2D validées.

**Accessoires** : collier, harnais, protection de tête, plastron, badge/insigne, balise, sac, dispositif de rappel ; chaque variante tient compte de l'anatomie, pivots, collisions, animations et HUD.

**IA et interactions** : piste, flair, bond, poursuite, rappel, attaque non automatique d'une cible neutre, repli si blessure. Les ordres signature des aptitudes connues sont déjà implémentés dans `huntingHoundsV147.ts` (`houndOrdersV147`, `issueHoundOrderV147`, `stepHoundFieldV147`) et rattachés au catalogue de `houndKennelV147.ts` ; `tests/hunting-hounds-v147.test.mjs` vérifie le seuil de lien, les effets propres aux trois rôles et la persistance. Le repli sans signature concerne les anciennes entrées non identifiées. Il reste à qualifier séparément les animations, le retour visuel/sonore et la fidélité artistique de chaque animal : ces tests comportementaux ne constituent pas une recette artistique complète.

## 5. Montures / écurie / chevauchée

Conserver le flux V153 (épreuves et confiance / adoption de Kha-Rha et autres montures) et V156 (chevauchée, endurance, terrains et refus). Les montures ne sont pas forcément des véhicules du registre MobilityLedger : une **vue commune** les recense, mais leurs cycles d'acquisition conservent leurs autorités propres.

**Écurie** : parc physique, individus, attribution, soins, nourrissage, formation, sellerie, entraînement monté, réservation pour la prochaine sortie, emplacement/largeur réelle du passage. **ADN** limité à chaque espèce, pigmentation, marques, crêtes, oreilles, cornes, queue, yeux, traits d'endurance/tempérament documentés. **Equipement** : sellerie, harnais, protections, sacoches, ornements, panneaux et modules de transport. Les 6 gabarits Yautja et montures du jeu ont besoin de poses de montée/descente, main/jambe, appui, grip, attaque montée et chute cohérentes.

La possession ne donne PAS capacité de franchir un sas trop étroit, le droit de monter toute créature, ni de la déployer en planète incompatible.

## 6. Véhicules / garage / atelier

Conserver mobilityV1 : rang, permis, propriétés, frais, énergie, usure, module drive/armor/cargo/cooling, prêt de formation séparé du véhicule personnel. L'offre de marché doit afficher mode d'obtention réel **purchase / quest / faction / craft / training-loan / clan-service / narrative**, avec refus clair plutôt que bouton « acheter » inerte.

**Customisation future par instance** : matériaux, peinture, livrée de clan, numéros, phares, lumière/propulsion, carrosserie modulaire, garde-boue, protections, jantes/chenilles/anti-grav selon modèle, décoration cabine/cargo, accessoires, usure. Les upgrades fonctionnels restent liés aux 4 modules existants puis extensibles avec compatibilité stricte (capacités, risque thermique, consommation, terrains). Tout sprite, parent/pivot, bruit et VFX suit le composant réellement monté.

**Alignement** : véhicules faction Enforcer uniquement avec mandat et droit d'emploi ; modèle clandestin Bad Blood seulement via réseau et preuve ; si perte du droit, l'engin déjà possédé entre dans un état contractuel explicite (saisie, garage interdit, contrebande utilisable avec risque) au lieu d'être effacé.

## 7. Vaisseaux personnels : du type vers la coque individuelle

Conserver shipCatalogue, shipAcquisitionV89 (droits réels R2-M021) et shipAppearance (peinture hull/banner/trophyLight). **Point technique à corriger : les peintures sont actuellement indexées par ShipId de modèle** ; introduire en V2 un identifiant de **coque individuelle** pour permettre deux exemplaires du même type avec des configurations différentes. Migrer les sauvegardes V1 avec choix de couleur d'origine et relecture non destructive ; ne pas déplacer les droits de propriété sans reçu.

Configurer, avec compatibilité validée par modèle : coque/plaques, tuyères, nombres/positions de réacteurs, intensité/couleur/forme des effets, ailerons, trappes, antennes, capteurs, armement, hangars, camouflage, blindage, consoles, lumière intérieure, racks, espace de trophées. Pas de « couleur réacteur » qui change le modèle de tir ou les stats sans module causal. Modes propulsion/fonctionnement/protections séparés des matériaux cosmétiques.

Les lieux restent : chantier → hangar → contrôle de droits → atelier → mission → entretien. Les scènes doivent conserver leur masse/perspective 2D/2,5D, décollage, entrée atmosphérique et docking sans vaisseau téléporté.

## 8. Clan Ships : chef, équipage, salles et droits de clan

Respecter la différence **navire individuel / flotte collective / promesse de projet de coque** et l'existant clanHullProjectV171 (« shared-watch » / « personal »). L'achat d'une classe de Clan Ship ne signifie pas que le nouveau venu détient automatiquement l'autorité d'un Elder ; droits de clan, équipage, finance et conseil doivent être explicités.

Créer progressivement : catalogues de classes de coque **source vérifiées**, droits de chantier, grande personnalisation extérieure, modules de salles, postes d'équipage, tableaux de disponibilités, ravitaillement, armurerie/forge, infirmerie, archives, salle de trophées, chenil, éventuelle écurie et hangar dimensionnés, barres de capacité et routes réelles.

**Recrutement personnel** : les six NPCs existants restent uniques et contractuels. Ajouter spécialistes et services par dossier (formation, réputation, lieu, place, compétences, source, salaire/entretien si retenu). Enforcer du personnel de justice uniquement sous mandat ; Bad Blood recrute des agents renégats dans des zones compatibles, sans mettre automatiquement un criminel dans les postes de garde d'un Clan Ship honorable. Affectation au poste après installation réelle, retrait si blessure/mort/rupture, missions concurrentes interdites. Bonus de rôle appliqué uniquement si PNJ présent, poste opérationnel et droit du navire valide.

## 9. Habitations et ameublement

Conserver residenceV149 : droit acquis via action/mission, choix, emplacements P1/P2/P3, transfert, objets uniques, **une résidence active globale**. Étendre l'interface et les catalogues marchands uniquement dans les régions où un vendeur/accord autorisé existe ; ne pas remplacer rétrospectivement les droits de la bible par un paiement fictif.

Permettre : acheter une propriété **seulement si** la source narrative le prévoit (sinon gagner le droit), découvrir une demeure, la visiter, activer une résidence (une à la fois), prévisualiser meubles, acheter/fabriquer une pièce, poser/retirer/retourner et sauvegarder le plan. Pièces visibles, murs/sols, lumière, trophées sur piédestaux, supports biomask/armure, coffre, établi, lit, bannière, décor/clan. Collision, largeur, sortie de secours, angle de vue, cohérence des lieux. Le changement de résidence doit faire passer les meubles par le système de transfert déjà en place, jamais par clonage.

## 10. Éditeur universel de personnalisation (UI, mais propriétaires de données séparés)

Écran **catalogue avant acquisition** : maquette sans transfert de propriété, variantes disponibles, statut authentifié, prérequis exacts, comparaison de configuration, devis indicatif, verrou clairement expliqué, sources de l'asset.

Écran **atelier après acquisition** : sélectionner bien **réellement possédé ou contrat actif**, prévisualiser, palettes/pigments, pièces séparées, statistiques avant/après, limites anatomiques et spatiales, coût, sauvegarder preset, réinitialiser, confirmer transaction atomique. Interfaces dédiées : Acolytes → forge/personnalisation ; animaux → Chenil CITY-28 ; montures → écurie ; véhicules → garage ; vaisseaux → chantier/hangar ; Clan Ships → salle des plans ; habitation → seuil/éditeur.

Distinguer :
- Canal visuel (teinte, matériau, éclairage, motif, usure) ;
- Composant physique (coque, selle, corne, gauntlet, armure, mobilier) : besoin d'asset et pivot ;
- Module de gameplay (réacteur, propulsion, arme, compétence, tempérament) : besoin de stats, états, règles et tests.
- Référence licenciée, concept original ou extrapolation : ne jamais appeler « fidélité 1:1 validée » un simple prompt ou une silhouette non certifiée.

## 11. Économie, alignement, capacité et déploiement

Prix et ressources : réutiliser profile.clanMarks, coûts existants et devis de services. **Aucun prix universel ni valeur prétendument canonique n'est fixé par ce document.** Les prix futurs seront définis dans une table d'équilibrage sourcée comme design local. Rare = conditions + nombre d'exemplaires + loyauté + maintenance, pas seulement un prix. Paiement d'un humain/Yautja : contrat, logistique ou formation, pas vente de l'individu.

Les contrats d'alignement portent : offerId, factionPolicyId, requiredJusticeStatus, minimumRank, requiredMandate/mission/rite, sourceProof, instanceLimit, availability, stationId, dialogueResponse, refundPolicy. Les objets peuvent posséder un coût d'installation/entretien distinct de leur droit d'usage.

Un Acolyte, chien, monture, véhicule ou pilote ne peut être physiquement simultanément :
1. En mission de campagne ;
2. Dans une armée Clan Wars / Outer Ops ;
3. Réservé par un autre joueur/onglet ;
4. Dans un hangar fermé ou service de soin.

Déploiement : réservation/lease et contrat, pathfinding et capacités (largeur du sas, poids, soute, rang, planète), repli/retour physique, pertes persistantes. Toute incompatibilité est refusée **avant** transfert, avec explication.

## 12. Sources, rendu modulaire et QA 1:1

Chaque fiche production doit avoir :
- source exacte (film/minutage, comics page/édition, jeu capture/version, figurine référence sous **aspect vivant**, ou création originale clairement identifiée) ;
- silhouette complète et pièces séparées à la même perspective/échelle 2D ;
- gabarit de référence (les 6 corps de base), pivot/grip/z-index et point de liaison ;
- sorties : face, dos, latérales nécessaires, marche, attente, attaque, tir, esquive, montée, descente, blessures, mort, réactions, visage/yeux/mandibules, VFX/SFX ;
- compatibilité couleur par sous-partie et détection du masque/camouflage/armure ;
- état de preuve distinct : catalogué / référencé / art candidat / alignement rig / runtime / test moteur / QA artistique / certifié 1:1.

Ne pas faire passer une fiche NECA pour une texture de plastique : reconstruire un rendu organique/cinématographique tout en respectant l'anatomie/équipement. Pas d'affirmation automatique de sprites 1:1 pour les lots #231/#265/#266/#267 tant que ces PR ne sont pas intégrées et artistiquement approuvées.

## 13. Découpage d'intégration sans casse

**M0 — Audit & traçabilité** (ce lot) : réconciliation des modules, règles lore/alignement, statut de chaque hypothèse, backlog par source, aucun bouton fictif.

**M1 — Invariants/autorité** : catalogue d'offres source validé, gardes légaux/faction, identification unique et états de réserve, transactions atomiques avec expectedRevision, migration sauvegarde en mode additif. Tests et reprise.

**M2 — Recrutement** : contrats des Acolytes originaux, rareté/proofs, légendes source vérifiées, choix d'alignement sans contournement du Tribunal, recrutement depuis vrais lieux et gestion des places.

**M3 — Personnalisation** : éditeur universel réutilisé, animal ADN cosmétique/aptitude compatible espèce, montures, machines, peinture par coque, équipage, mobilier. Production des morceaux réellement montables et tests pivots.

**M4 — Monde et intégrations** : hangars/écuries/chenil/ateliers/maisons réellement accessibles, déplacements et collisions, interactions et PNJ vivant, remise physiquement vérifiée, bataille/Outer Ops sans duplication.

**M5 — Certification** : jeu compilé, navigation manette/clavier, sauvegarde ancienne/future, CI, duel multi-onglets, recrutement prouvé/refus, équité d'alignement, tests de chaque modèle et contrôle art VFX/SFX 1:1.

## 14. Scénarios de validation bloquants

1. Recruter ash-scar **sans** ship-training-circuit → refus avec cause ; compléter contrat → recrutement → **réserve**, pas de compétence active tant qu'aucun quartier/poste valide.
2. Finir jungle-vey sans accord/étapes du gardien → Brèche ne rejoint pas automatiquement ; validé → chenil CITY-28 et identité persistante.
3. Chien mort : une autre acquisition avec le même ID/visage n'autorise ni résurrection ni duplication.
4. Réclamation d'un héros de film déjà mort dans la continuité principale → pas de recrue vivante ; proposer archive/entraînement si cohérent.
5. Justice « accused » avec mandat actif : refuser une équipe Enforcer sans jugement et droits ; justice « exiled » : **ne jamais** marquer automatiquement bad-blood.
6. Enforcer recruté avec mandat valide ; sanction/rupture : mandat révoqué, état d'affectation résolu, aucune copie de l'unité.
7. Bad Blood sans accès au contact clandestin → pas d'offre. Enforcer et Bad Blood exclusifs selon la politique du vendeur ; contenu neutre accessible selon juridiction.
8. Acheter un véhicule catégorisé faction/narrative/non-pilotable → refus sans débit ; seul un purchase réellement autorisé dans mobilityV1 produit un bien.
9. Deux instances de même vaisseau repeintes différemment après V2 → deux peintures persistantes ; ancienne sauvegarde V1 conserve son rendu.
10. Objet meuble transféré : jamais simultanément dans deux maisons, sortie du bâtiment physiquement praticable.
11. Une monture au lien insuffisant et un chenil/garage non accessible : pas de téléportation, de chevauchée ou de customisation à distance non autorisée.
12. Deux onglets tentant le même achat/recrutement : **un seul** débit, **un seul** reçu ; le second reçoit un refus « révision périmée ».
13. Un compagnon déjà affecté à Outer Ops est indisponible pour le combat de campagne ; son XP/équipement restent les mêmes au retour.
14. Une pièce de rig sans asset validé ou pivot connu ne peut pas être présentée comme option terminée.
15. Ancienne sauvegarde et version future : aucun effacement, aucune résurrection d'un chien et aucun nouvel actif gratuit.

## 15. Ne pas surdéclarer la livraison

**Historique V1 :** cette section décrivait la PR avant l'ajout du code V3. **La PR #269 contient désormais des changements d'application ciblés** : deux Acolytes originaux recrutables en réserve après une nouvelle chasse et trois épreuves, puis déployables en trio seulement après alcôve installée, palettes cosmétiques des chiens/montures et des vaisseaux, plans d'upgrade du garage, plan d'occupation de maison, état du personnel du Clan Ship et registre consolidé en lecture seule. La totalité de la liste des fonctions V1/V2 n'est **pas** réalisée ; pas encore de vraie génétique, coque/réacteur modulaire, quêtes de loyauté jouables, marchands de factions complets ni images certifiées 1:1. Les tests Node et le parcours navigateur restent à vérifier. Lire **[Livraison code intermédiaire V3](livraison-code-intermediaire-v3.md)** avant toute affirmation « livré » ; le CSV demeure le backlog des fonctions finales.

## 16. Extension V2 — Héritiers distincts, quêtes de loyauté et relations

**Rectification approuvée le 7 décembre 2026 :** les Yautja connus qui meurent dans leur œuvre peuvent laisser **un membre original de leur tribu, un frère d'armes, un apprenti, un héritier rituel ou un descendant dont l'existence serait sourcée**. Cette nouvelle recrue peut chercher vengeance ou justice, hériter d'une arme après une quête, honorer le masque au mausolée et développer une relation profonde avec le personnage joueur. **Jamais de résurrection, clone, parenté canonique inventée ni remise automatique des pouvoirs du défunt.**

**Chaque Acolyte et chaque compagnon recruté avec personnalité** — y compris un personnage connu quand il est réellement disponible et vivant dans la continuité retenue — reçoit une **suite de missions de loyauté** avec rencontres, moments de crise, combats et conséquences. Un personnage vétéran ne devient pas artificiellement un « Acolyte » du joueur : il est un partenaire ayant sa propre histoire. Inspiration de rythme Mass Effect ; écriture et gameplay originaux Yautja.

La loyauté est fondée sur les **preuves et actes** (mission acceptée, présence au terrain, objectif et débrief, serment, rite, décision), pas un bouton donnant +20. Déploiements exclusifs entre Hunt/Outer Ops/RTS, mécanismes de justice/mandats applicables. Suite d'un héritier : piste de mémoire → confrontation au clan → chasse → conflit moral → duel, capture ou restitution → rite de fin. Un meurtre de vengeance non justifié reste potentiellement déshonorant.

**Livrables V2 associés à cette PR documentaire :**
- [Bible narrative, technique, dialogues et critères QA V2](acolytes-loyaute-heritage-narration-v2.md) ;
- [Index des 20 arcs / 120 missions prévues](acolytes-quetes-loyaute-v2.json) ;
- [8 arcs d'héritiers originaux / 48 missions scénarisées](arcs-heritage-v2.json) ;
- [12 arcs de compagnons, Acolytes et factions / 72 missions](arcs-loyaute-compagnons-v2.json).

**Frontière de preuve :** écriture scénaristique et données `design-only` ne constituent ni PNJ runtime, ni quête jouable, ni dialogue vocalisé, ni sprite 1:1, ni preuve de survie/parenté canonique. Les IDs des acteurs existants restent attachés à leur registre d'origine. Les nouvelles scènes et régions sont des **propositions de production**, et non des lieux déjà jouables.

## 17. État de la livraison V3 (source active : branche de PR)

Les livrables de code V3 ne substituent pas le contrat intégral ci-dessus. Ils réutilisent les save owners existants au lieu de créer un deuxième droit de propriété :
- Ships : sept livrées sur `shipAppearance` (3 zones réellement prises en charge).
- Chiens/montures : sept palettes V1 via `animalAppearance` ; mutation ADN V2 non implémentée.
- Véhicules : quatre plans de préparation qui invoquent les vraies transactions de `mobility/ledger`, un module par achat.
- Clan Ships : les six spécialistes d'origine et les locaux réellement occupés sont consultables ; le vaisseau de clan demeure collectif.
- House : plan d'aménagement P1/P2/P3 fondé sur les objets V149 et leurs capacités.
- Acolytes : deux nouvelles identités Yautja originales `cadet-sable` et `cadet-cendre`, trois préparatifs après chasse source et accord ; `fieldReady=true` ouvre uniquement le combat de base du roster natif après accord et quartier (sans talents ni quêtes personnelles encore).
- Index : registre en lecture seule `ownershipRegistryV1` et panneau dans le Clan Ship ; aucune propriété générée à partir d'un catalogue.

**[État de preuve et manquants de la PR V3](livraison-code-intermediaire-v3.md).** Cette section ne décrit ni une fusion sur `main`, ni un déploiement, ni une campagne de loyauté jouable. Toutes les quêtes de loyauté restent des fiches de design jusqu'à mise en production.

## 18. V4 — Acquisition multimodale et leveling

Après la V3, la PR contient maintenant **un catalogue de consultation** qui recense 15 façons d'obtenir des biens/compagnons et associe à chaque modèle une rareté (T1–T5), un niveau cible d'équilibrage (1/11/21/31/41, plafond proposé 50) et des statistiques classées par preuve. Ce n'est pas un niveau d'XP encore enregistré, une boutique universelle ni un nouvel événement jouable. L'ancien BOND des chiens/montures, les quatre modules de véhicules, l'honneur, les droits de propriétés et le rang Yautja restent des axes distincts. **[Spécification complète V4](economie-acquisitions-niveaux-statistiques-v4.md)** ; 50 tâches supplémentaires dans le suivi CSV, total **220**.
