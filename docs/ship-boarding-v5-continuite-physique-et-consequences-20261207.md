# V5 — Continuité physique de l'abordage, équipages, extraction et sort des coques

**Mise à jour V13, 8 décembre 2026 :** le premier volet du bloc P0 est raccordé : même instance `HuntCanvas`, IA/projectiles/acteurs conservés et reprise native pendant la décision et le retour. Voir [changements et preuves V13](ship-boarding-v13-validation-20261208.md). Le contrat ci-dessous garde les exigences plus larges : ascenseurs, navigation globale, populations, propriété/remorquage et art final ne sont pas déclarés livrés par cette continuité.

**Projet :** Yautja — La Longue Chasse · **Date :** 7 décembre 2026
**Suivi :** PR #270 (brouillon) · **Nature de ce document :** contrat de développement des chantiers ouverts, pas affirmation de livraison.
**Systèmes de départ vérifiés :** `ShipBoardingV1`, `HuntCanvas`, `shipBoardingResolutionV2`, `shipBoardingResumeV4`, `shipBoardingJournalV2`, `GameClient` et route V159.

## 1. Principe non négociable

Chaque conséquence doit être produite par un **acteur**, une **interaction** ou un **événement** existant dans la même instance de vaisseau. La description d'une scène ou une entrée de bible ne fait ni apparaître un captif, ni changer la propriété d'une coque. Ne jamais afficher « tous les membres sauvés », « vaisseau intégré à la flotte » ou « épave visitable » sans source et transaction correspondantes. Ne jamais inventer un acte de déshonneur en l'absence de victime enregistrée.

Les missions d'abordage sont une **chasse Yautja**, pas une opération militaire humaine systématique : le camouflage, la ruse, les pièges et le retrait peuvent être honorables; la destruction aveugle d'un civil sans défense n'est pas un trophée. La défense d'un Clan Ship a ses propres droits de protection et de riposte. Les chasseurs Bad Blood ou autres clans peuvent appliquer leurs doctrines sans imposer leur conduite au joueur.

## 2. Cycle de mission complet, sans coupe magique

1. **Approche spatiale :** identification ou cible non identifiée, scans, alerte, classe de coque, distance, chance d'embuscade et état du navire du joueur. Ce sont les faits du combat/itinéraire, pas des valeurs rétro-inventées.
2. **Accostage :** grille d'amarrage, sas accessible, portée du grappin, pression et joints, collisions et possible détection du bruit. Aucune téléportation de l'équipage à travers une cloison.
3. **Infiltration ou assaut :** même plan de ponts, réactions différentes des capteurs, sentinelles, renforts, verrouillages et chemins. L'échec de furtivité n'est pas une défaite automatique mais change l'état du bord.
4. **Objectif et retour :** rapport du maître de bord, objectifs vraiment atteints ou abandonnés, positions réelles des survivants, des équipements endommagés et des ascenseurs. Les ennemis morts ne réapparaissent pas au retour.
5. **Décision :** sortie intacte, prise revendiquée sous réserve de validation, sabotage, désarmement physique du sabotage (V5.1) ou repli. Aucune victoire depuis un écran de décision tant que le sas n'est pas atteint.
6. **Retour à travers les mêmes ponts :** dégâts dynamiques, portes déjà forcées, capteurs encore actifs, secours possibles pour les personnages physiques ; poursuites éventuelles.
7. **Sas et départ :** à portée de la vraie trappe, cycle de pressurisation, comptage des équipiers présents, désamarrage, poussée du bon vaisseau jusqu'à distance de sécurité; perte possible pendant toute l'opération.
8. **Dehors :** scénario visuel conditionné par la situation réellement obtenue : coque laissée entière, explosion, capture en attente, navire du joueur touché, mission perdue, poursuite ennemie.
9. **Résolution atomique :** état du voyage, journal, code d'honneur, pertes réellement observées, prise/épave **si réellement acquise**, puis suppression du checkpoint. Une seule résolution par rencontre.

## 3. BLOC P0 — Une seule instance de pont et d'IA du départ au retour (non livré)

**État présent :** `HuntCanvas` exécute l'aller; le retour utilise un mini-moteur 1D sur la géométrie projetée des mêmes ponts, avec quelques survivants réels. Les collisions exactes, les ascenseurs et l'IA native ne sont pas conservés entièrement.

**Implémentation attendue :**
- Introduire un identifiant immutable d'instance d'abordage (`tripId/contactId/shipClassId/seed`), associé à un registre d'acteurs et à l'état des objets de la coque. Création unique, aucune réinitialisation lors du passage aller → retour.
- Remplacer progressivement la fugue simplifiée par un mode `HuntCanvas` d'extraction sur la **même topologie** : murs, plateformes, couvertures, pièges, ladders, lifts, sas, collisions et couche verticale. La position reste `(x,y,pont)` et les liens entre ponts ont une traversée concrète.
- Ascenseur : arrivée, appel, porte, embarquement, déplacement, ouverture, sortie; alimentation électrique et panne enregistrées. Échelle/trappe alternative seulement si le plan en comporte réellement une, et sans contourner les portes scellées.
- Chaque ennemi conserve identifiant, position, santé, état d'alerte, cible connue, blessures, patrouille et statut neutralisé/actif. Les combattants refoulés continuent à vivre mais ne fournissent pas une seconde récompense à la remontée.
- Les incendies, zones de vide, givre et fumée sont reliés à des compartiments, vannes et portes ; la simulation atmosphérique respecte la séparation des zones. L'éclairage de secours et le son ne remplacent pas cette simulation.

**Recette :** boucle aller → intervention → retour en sens inverse; porte forcée reste forcée; garde blessé reste blessé; ascenseur en panne toujours en panne; impossible de traverser une cloison par le décor de retour; checkpoint après chacun de ces actes.

## 4. BLOC P0 — Équipiers, captifs et civils réellement présents (non livré)

**Sources :** un acolyte doit provenir d'un roster **déjà recruté et disponible pour l'époque**; sa présence sur ce navire exige un départ explicite et une réservation de groupe. Le système `huntInsertion` planétaire ne doit pas faire apparaître son dropship dans un bord hostile. Un captif, civil, cargo vivant ou prisonnier ne peut être créé qu'à partir de sa propre instance de scène authored/seeded, avec référence de classe et identité stable. Un simple nombre de personnes indiqué par le briefing n'autorise aucune attribution de sauvetage.

**Registre par acteur :**
- Identifiant unique, affiliation/clan, lien de campagne, groupe et rôle (acolyte, prisonnier, équipage neutre, proie désarmée, ennemi armé).
- Statuts physiques : `present`, `wounded`, `restrained`, `following`, `carried`, `embarked`, `left-behind`, `dead`. Aucun retour arbitraire `dead → present`.
- Position, étage, vitesse, collision, points de vie, douleur/saignement, résistance au vide/température, panique, fatigue, équipement, taille et charge portée.
- Ordres : suivre, rester, se cacher, regagner le sas, couvrir, tenir un mécanisme, porter ou relâcher. Ordres disponibles selon fidélité et capacité, pas par téléportation.
- Interactions : briser de vrais liens, soigner sur place avec consommable, porter un blessé (course/armes limitées), le poser, le replacer dans une capsule si disponible.
- Les acolytes peuvent paniquer, refuser, être séparés, manquer d'oxygène ou revenir sauver un camarade selon leur personnalité/loyauté, en gardant des résultats explicites.

**Séquence évacuation :** rejoindre le membre, l'identifier, ouvrir sa cellule, choix d'ordre, escorte avec cheminement réel, comptage à l'embarquement, verrouillage final. Le sas distingue **partis**, **encore vivants à bord**, **perdus constatés** et **sort inconnu**. Le joueur peut choisir de partir sans eux ; pas de « sauvetage automatique ».

**Honorabilité :** appliquer une sanction ou récompense uniquement sur événement sourcé (ex. témoin désarmé effectivement tué). Une entité inconnue ou non chargée ne prouve ni présence, ni mort. Le système de loyauté des compagnons doit recevoir l'événement spécifique sans changer leur identité, leur époque ou leur mort canonique.

**Recette :** acolyte valide recruté → fait réellement le trajet → sauvé; acolyte blessé absent au sas → non sauvé; fermeture pendant escorte → refus/avertissement selon politique; civil non généré → aucun faux meurtre ou bonus; ancienne sauvegarde sans registre → aucun acteur fictif ajouté.

## 5. BLOC P1 — Choix de fin : arbre et conséquences

| Issue réellement constatée | Sort de la coque | Résultat chasseur | Suite |
| --- | --- | --- | --- |
| Retour normal | Intacte | Extraction achevée | Quitte la zone, témoins réels possibles |
| Revendication | Intacte, **prise déclarée** | Extraction achevée | Inspection/clan/remorquage nécessaires |
| Surcharge puis fuite | Détruite seulement si détonation constatée | Victoire ou perte selon distance | Trace de débris/épave si instanciée |
| Surcharge armée puis désarmement physique | Intacte | Extraction sans destruction | Rapport « sauvé après contre-ordre » |
| Retraite anticipée | Non confirmée | Aucun trophée de mission | Poursuite ennemie selon faits |
| Mort avant le sas | Inconnue ou détonation si chrono expiré | Défaite réelle | Aucune récompense fictive |
| Sas fermé mais navire trop proche | Explosion dangereuse possible | Défaite si détonation | Pas de succès pour simple interverrouillage |

**Variantes des scènes :** furtif indemne ; furtif repéré ; assaut avec poursuite ; perte d'acolyte ; prisonnier à secourir ; navire personnel presque immobilisé ; retard volontaire à la console ; explosion avant séparation ; rupture du sas ; navire intact mais alerte hostile persistante. Toutes les variantes prennent les paramètres du gameplay, pas des séquences garanties à l'avance.

## 6. BLOC P1 — Prise, remorquage, épave et économie (non livré)

**Prise de coque :** le boss éliminé ne confère pas le titre de propriété. Conditions indépendantes : pont sécurisé, contrôles de propulsion accessibles, menace restante, statut du propriétaire/du clan, droit de prise, capacité de l'équipage, énergie, propulsion, remorqueur ou pilote recrutable, base de réparation et transaction de transfert. **Ne pas appeler `shipAcquisitionV89` pour écrire une propriété tant que ces conditions ne sont pas prouvées**.

**Épave visitable :** créer uniquement après destruction constatée une entité de route persistante avec identifiant de contact, liaison d'origine, position dérivée du trajet, classe de coque, gravité des dégâts, champs de débris, danger thermique, signature d'alarme et durée de présence. Elle peut devenir objet d'exploration/récupération si une scène de débris est effectivement jouable. Les rapports de `shipBoardingJournalV2` sont des témoignages, pas encore ces objets.

**Récupération :** balise, localisation, approche prudente, entrée dans la coque disloquée, oxygène, extraction d'un élément réellement présent, sortie sous temps/risque, charge maximale, démontage ou restitution, réception au Clan Ship. Chaque composant a provenance, masse, dégâts, rareté, niveau et autorité de propriété. Les contenus filmiques exacts demandent vérification de source distincte.

**Économie/relations :** une destruction peut compromettre un contrat, déclencher une enquête hostile ou laisser des preuves; un vaisseau laissé intact peut signaler l'attaquant. Ces conséquences exigent capteurs/témoins survivants et appartenance de la coque. Pas de « tout le monde te poursuit » inventé sur une infiltration que personne n'a vue.

## 7. BLOC P1 — Mise en scène audiovisuelle

- Prévoir un graphe de plans 2D : couloir/sas, trappe verrouillée, vue extérieure sur coque cible et vaisseau exact du joueur, grappins, largage, poussée, observation au loin, détonation localisée ou feu intérieur, dispersion de débris, sortie vers carte spatiale.
- Les phases de destruction sont synchronisées à un événement réel de rupture, avec caméra/parallaxe, accélération et secousse paramétrable, sous-titres/réduction de mouvements.
- Le rendu doit sélectionner les **fichiers de silhouette corrects** par classe de navire, dégâts, perspective; atlas multi-frame, variantes actives des moteurs, VFX thermo/vide/cryo séparés, planches de sprites par partie animable. Pas de capture d'écran dite « 1:1 » sans comparaison sourcée et validation.
- Audio original/procédural en attendant prises autorisées : alarmes par faction, comm Yautja, sirènes de coque, fermeture hermétique, vide silencieux, soupapes, poussée, fracture et impact. Éviter le même son unique pour trois réacteurs.
- Respecter le cas de retraite sans explosion et le désarmement réel : ne pas montrer une dislocation si la coque est épargnée.

## 8. Livraison et contrôle

**P0 à développer** : identité d'instance, retour par `HuntCanvas`, persistance des collisions et IA; entités physiques sourcées pour tout compagnon/captif; vraie manœuvre de compartiments/ascenseurs. **P1 ensuite** : droits de prise, remorque, épaves jouables et conséquences des témoins; cutscenes/sprites/audio qualifiés.

**Tests exigés** : route initiale identique après aller-retour; zéro hostile ressuscité; blessures d'acolytes non effacées; captifs comptés au sas ; aucune récompense de fantôme; preuve de destruction vs rapport de perte; non-double règlement; anciens SaveGame; reprise après coupure, deux onglets, manette/tactile, navire bas en coque, et classes de vaisseaux multiples. Les événements de la vraie timeline doivent interdire un acolyte mort/absent à l'époque, ou proposer un héritier **identifié séparément** si la bible le permet.

**État actuel au dépôt :** V4 et disarm V5.1 sont câblés en jeu. Le
désarmement du réacteur **n'efface pas les brèches atmosphériques** et
la chronique spatiale distingue ce contre-ordre d'une coque intacte
laissée sans sabotage. Le checkout minimal CI a été ajusté pour contenir
les manifestes JSON réellement importés par les tests de retour.
Les tests CI courants et le rendu 1:1 restent à qualifier. Les sections 3–7 sont des chantiers ouverts et ne doivent pas être cochées comme livrées.

## 9. ÉTAPE V6 CODÉE — acolytes inscrits dans la véritable expédition spatiale

Ce lot ne crée **aucun personnage** supplémentaire. Il s'appuie sur le
`ExpeditionRoster` existant, les quartiers et installations du
`CompanionResidence`, les vrais `HuntCompanion` du moteur, le bail de
rencontre V159 et les transactions de `GameClient`.

Le joueur choisit seul ou une équipe de **deux chasseurs** réellement prêts.
L'aller se joue dans la simulation `HuntCanvas` normale ; le boss vaincu,
aucun dropship de planète n'est invoqué dans le couloir hostile. Le joueur
doit rejoindre l'extraction originale du niveau pour déclencher un
`boardingCrewWitnessV6`, preuve de personnages et de blessures
réellement observés. L'aller n'annonce pas un rapatriement terminé.

Sur le trajet inverse V6 :
- les deux corps ont des positions et une vitesse individuelles;
- ils peuvent être rappelés par le joueur, subir dangers réels et
  avaries de réacteur, s'arrêter devant un obstacle non franchi,
  et être portés quand ils ne peuvent plus marcher;
- toucher le sas ne valide pas leur embarquement : il faut une
  interaction explicite, et les absents sont signalés nominativement;
- l'abandon reste possible, mais exige une confirmation distincte au sas;
- une fuite échouée n'attribue **aucun** compagnon sauvé.

Le résultat est converti en `HuntInsertionOutcome` seulement depuis
le vrai registre et sous une identité `boarding-v6:<tripId>:<contactId>`.
`ExpeditionRoster` reçoit le statut `ready`, `recovering` ou
`missing` dans **la même transaction** que la route, les gains du
clan et le journal. Un acolyte évacué inconscient à **0 PV** est marqué
en récupération médicale, pas considéré comme guéri. La répétition du
bail ne solde pas une seconde fois la mission. Les archives pré-V6
n'ont aucune nouvelle escouade inventée.

**Périmètre et limites :** les campagnes défensives et les abordages
sans bail V159 ne proposent pas encore cette escouade ; les hounds,
synthétiques, civils et captifs doivent être intégrés à des registres
d'entités adaptés à leur source, jamais réutilisés sous le type « Yautja
recruté ». Le retour reste en **1D** et ne représente pas encore le
même `HuntCanvas` avec ascenseurs, Y, plateformes, systèmes de combat
et pathfinding intégraux. Les décisions de loyauté et la disparition
de compagnons lors des sauts chronologiques devront être raccordées
au moment de la réservation de chaque départ.

**QA :** suites V6 dédiées (`tests/ship-boarding-crew-v6.test.mjs`,
`tests/ship-boarding-resume-v4.test.mjs`,
`tests/ship-boarding-journal-v2.test.mjs`), et test d'intégration
HuntCanvas dans `tests/hunt-physical-retreat-v1.test.mjs`.
Les tests ont été ajoutés, pas encore tous qualifiés sur le dernier
commit ni par navigateur / manette / tactile.
