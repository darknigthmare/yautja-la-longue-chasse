# SYS-07 R3 — Blessures, secours et retour à la chasse

**8 décembre 2026 — CONÇU, NON IMPLÉMENTÉ par ce lot.** Audit du code de `main` à `e8ef3b1fafe230ccb0c249ba14b1bea229cba762` ; base documentaire de travail `91fa937784f99a37d298c9b671c59ba928612d41`. Les branches voisines observées sont distinguées ci-dessous. Aucun scénario de jeu, asset ou protocole médical nouveau n'est livré ici.

Complément de [SYS-07](07-mort-blessures-secours-et-recuperation.md), avec [quatre politiques déclaratives](SYS07-POLITIQUES-R3-20261208.json) et [douze recettes non exécutées](SYS07-SCENARIOS-R3-20261208.json). Les situations, personnages fonctionnels et réglages R3 sont des créations originales du jeu, sans prétention à une médecine yautja canonique.

## 1. Expérience attendue et limites

Une blessure change une décision : poursuivre avec une prise affaiblie, abandonner une charge pour porter un partenaire, rejoindre un abri, demander une admission ou interrompre une épreuve. Le joueur doit comprendre ce qui lui arrive, ce qu'il peut encore faire et comment retrouver une voie de jeu. Le secours conserve le poids du combat : ni recharge gratuite de tout l'équipement, ni annulation des pertes confirmées, ni trophée pour avoir ouvert une infirmerie.

Trois questions restent séparées : **l'acteur vit-il ; peut-il agir ; où se trouve-t-il ?** Un compagnon à terre peut être vivant ; un acteur soigné peut rester sans affectation ; un disparu peut être captif, blessé ailleurs ou simplement non localisé. Une icône hors écran ne suffit à aucune de ces conclusions. Le mot local `dead` d'une scène de chasse ne devient pas automatiquement une mort définitive de campagne.

R3 définit les décisions de politique, les limitations fonctionnelles et les raccordements. Les routes et secours spatiaux restent à SYS-02 ; les passages planétaires à [SYS-03 R1](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md) ; l'abordage à SYS-19 ; les mandats, biens et successions à leurs propriétaires. Les suites de sauvetage utilisent [SYS-12 R2](SYS12-ARCS-CONSEQUENCES-R2-20261208.md). Aucun second moteur d'évacuation, registre de recrutement ou inventaire médical universel n'est demandé.

## 2. Socle vérifié et chantiers voisins

### Code présent dans main

| Source et symbole lus | Comportement établi par lecture | Limite pour R3 |
| --- | --- | --- |
| [HuntCanvas.tsx](../../../app/game/HuntCanvas.tsx) — `hurtPlayer`, `playerHeal`, `stepPlayerMedicomp`, `restoreCheckpoint` | Medicomp en préparation/application, interruption, dose engagée conservée ; Second Wind conditionnel ; défaite locale et reprise distincte. | Ce n'est pas un modèle général de fractures persistantes. La reprise Hardcore est interdite ; les pénalités natives ne disparaissent pas par cette annexe. |
| [huntInsertion.ts](../../../app/game/systems/huntInsertion.ts) — `hurtHuntCompanion`, `aidHuntCompanion`, `beginHuntCompanionBoarding` | Zéro intégrité met le compagnon `downed` ; aide proche avec dose, appui et visibilité ; arrivée réelle exigée avant embarquement. | L'aide actuelle peut rendre `active`. Ne pas la décrire comme la future stabilisation seule ; le portage des branches voisines n'est pas absent du projet. |
| [planetInsertion.ts](../../../app/game/systems/planetInsertion.ts) — `settleExpeditionOutcome`, `careForExpeditionMember` | Sortie liée au run ; `ready`, `recovering`, `missing` ; services existants de 20 et 60 marques. | Schéma fermé, reçus de sorties limités à 64. Aucun état `dead` universel à y injecter ; une prime ne remplace pas un transport joué. |
| [companionResidence.ts](../../../app/game/systems/companionResidence.ts) — `companionResidenceAvailability`, `companionResidencePresence` | Disponibilité dérivée des vrais registres, localisation mission/soins/absence, service désactivé si indisponible. | Installation, recrutement et aptitude restent distincts ; ce module ne connaît pas tous les captifs régionaux. |
| [clanWarMedicalV92.ts](../../../app/game/systems/clanWarMedicalV92.ts) — `applyWarMedicalV92`, `warMedicalStockV92`, `validWarMedicalV92` | Exercice S11 : consommable local, vrai U18, patient déposé, deux tours travaillés, interruption payée ; stabilisé reste blessé. | Carnet d'exercice, sans blessure de bataille ni gain de campagne fabriqué. Ce n'est pas l'infirmerie de tous les modes. |
| [clanWarWorksV6.ts](../../../app/game/systems/clanWarWorksV6.ts) — `applyWarWorksV6` ; [ClanWarWorksV6.tsx](../../../app/game/ClanWarWorksV6.tsx) — `ClanWarWorksV6` | Appel médical raccordé, transport U17, un patient par équipe dans cet exercice, passages gardés et arrivée S16. | S11 n'est pas obligatoire avant S16 ; arrivée n'efface pas `wounded`. Le carnet importable reste son propre domaine. |
| [youthMedicompV172.ts](../../../app/game/systems/youthMedicompV172.ts) — `stepYouthMedicomp`, `normalizeYouthMedicomp` | Alcôve, sortie vérifiée, alerte, interruption et reprise avec progression conservée. | Séquence de jeunesse particulière ; ses ticks ne donnent pas une durée biologique universelle. |
| [hardcoreV155.ts](../../../app/game/systems/hardcoreV155.ts) — `recordHardcoreDeathV155`, `closeHardcoreChronicleV155` | Mort du joueur Hardcore, constat puis clôture, legs existant sans doublon. | Ne régit ni tous les PNJ, ni une défaite du combattant copié dans The PIT. |
| [huntingHoundsV147.ts](../../../app/game/systems/huntingHoundsV147.ts) — `damageHoundFieldV147`, `applyHoundHuntReportV147`, `healHoundAtKennelV147` | Blessure et mort propres aux chiens ; soin au chenil, mort non soignable. | Préserver ce contrat distinct, y compris dans une campagne dont le joueur dispose d'une reprise. |
| [pitSave.ts](../../../app/game/systems/pitSave.ts) — `applyPitResult`, `pitSaveStorageKey` ; [pitTraining.ts](../../../app/game/systems/pitTraining.ts) — `resetPitTrainingPositions` | Archives PIT par campagne, résultats dédupliqués dans une fenêtre de 1 024 reçus ; reset réservé à l'entraînement. | Le corps de session n'est pas le corps persistant de campagne. La fenêtre bornée n'est pas une garantie illimitée. |

Les appelants ont été lus : [GameClient.tsx](../../../app/game/GameClient.tsx), `completeMission`, associe résultat, roster et résidence avant `writeSaveWithStatus` ; `recordHardcoreDeathV155Session` et `closeHardcoreChronicleSession` distinguent constat et clôture. Le callback PIT appelle son writer séparé. [save.ts](../../../app/game/save.ts), `applyMissionResult`, incrémente les tentatives : une consultation médicale ne le rejoue jamais. La [bible principale](../BIBLE_DE_CAMPAGNE.md), section « Mort et difficulté », conserve Normal, Réalisme et Hardcore ; R3 ne les remplace pas.

### Branches observées le 8 décembre, non fusionnées

| Branche et source primaire | Avancée annoncée par son auteur | Raccord R3 |
| --- | --- | --- |
| [PR #285, V28](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md), `1f96b1326aa1ff1852fca38c043870f44c7b486b` | Admission physique aux postes, rapatriement 60 marques puis soins 20, réserve temporaire, présence unique, confirmation atomique et rapprochement d'écriture. | Réutiliser ce service ; ne pas recréer son admission ni doubler son paiement. La convalescence détaillée proposée reste une extension à rapprocher. |
| [PR #278, SYS-02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/729b3694e3098daefc8399a064b801e4eedfd5ff/docs/campagne/approfondissement-systemique-20261207/SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md), `729b3694e3098daefc8399a064b801e4eedfd5ff` | Passage du joueur, cotre, réception au clan et reçu distinct ; la coque personnelle reste ailleurs. | Demander une réception qualifiée, sans téléporter navire, atelier ou inventaire. |
| [PR #270, V13](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a0041ef937386e183554707aed313d25ab581196/docs/ship-boarding-v13-validation-20261208.md), `a0041ef937386e183554707aed313d25ab581196` | Même HuntCanvas jusqu'à l'évacuation, portage partagé acolyte/captif, soins consommés, checkpoint refusé suspendant la simulation, règlement avant rapport. | Conserver ce slot et cette reprise. Ne pas monter une seconde évacuation simplifiée. |

Ces constats proviennent des métadonnées et rapports d'auteurs transmis au lot. Leurs tests n'ont pas été rejoués ici ; les périmètres navigateur, contrôles et limitations de chaque rapport restent les leurs. Leurs fonctionnalités ne sont décrites ni comme absentes, ni comme déjà fusionnées dans main.

## 3. Choisir une politique avant de subir l'issue

Le catalogue n'est pas une API. Ses états expriment les comportements à raccorder ; aucun import ne doit l'appliquer silencieusement. La sélection porte sur **mode, continuité, instance, acteur et autorisation d'issue**, figés avant l'engagement concerné. Elle ne dépend pas seulement de l'espèce ou de l'intégrité.

| Politique | Domaine admissible | Priorité et compatibilité |
| --- | --- | --- |
| `SYS07-POLICY-03` | Entraînement ou duel explicitement non létal, corps de session | D'abord isoler cette session : un profil Hardcore emprunté au roster n'y reçoit pas une mort de campagne. Les autres variantes PIT gardent leurs propres règles. |
| `SYS07-POLICY-04` | Joueur Hardcore, chien selon son contrat natif, ou événement irréversible explicitement autorisé dans sa continuité | S'applique seulement au périmètre autorisé. Une blessure encore secourable peut finir par un transfert vivant ; aucune obligation de tuer. |
| `SYS07-POLICY-01` | Joueur de campagne accessible hors domaine irréversible | Reprise choisie au point compatible ou secours déjà justifié ; ne protège pas rétroactivement tous les acteurs du monde. |
| `SYS07-POLICY-02` | Compagnon ou captif vivant relevant d'une règle incapacitante | Secours, transport, admission ou dossier de recherche ; ne transforme pas `missing` en mort et ne recrute pas un captif. |

Une collision de politiques bloque la nouvelle commande avant départ et présente la règle à résoudre. Pendant une scène déjà engagée, préserver le dernier état confirmé et suspendre une mutation incompatible ; ne pas choisir la règle la plus punitive. Changer les options ne réinterprète pas après coup une mort confirmée. Une reconstitution consulte une identité historique sans rouvrir sa vie en campagne.

La reprise Normal reste une **reprise de jeu explicitement choisie**, pas une fiction de navette invisible. Si le joueur choisit un secours, celui-ci exige intervenant, accès et destination réels. Sans cette preuve, le retour au point autorisé demeure la sortie accessible. Les pertes déjà réglées sont réconciliées ; leur projection sur le checkpoint reste un travail à construire, pas une capacité attestée du snapshot actuel.

## 4. Blessures lisibles et assistance limitée

L'extension propose un dossier fonctionnel : cause observée, partie concernée quand elle est connue, actions gênées, état d'urgence, moyen de traitement, preuve et dernier contrôle. L'armure endommagée reste dans son registre ; un défaut de capteur ne devient pas automatiquement une lésion. Synthétique, animal et Yautja utilisent leurs profils autorisés, sans appliquer une physiologie humaine commune.

Pour la première tranche, une blessure affecte une fonction clairement annoncée : appui, prise, visée ou endurance d'action. La limitation apparaît dans l'aperçu du trajet et du matériel. Aucune amputation persistante aléatoire, maladie cachée permanente ou baisse irréversible de statistique n'est ajoutée à une défaite accessible. Une prothèse éventuelle exige un dossier séparé de fabrication, compatibilité, montage et animations ; ce lot n'en certifie aucune.

**Stabiliser signifie empêcher l'aggravation prévue pendant les conditions indiquées.** Cela ne rend pas apte au combat, ne répare pas l'armure et n'annule pas une indisponibilité. Une aide native qui relève déjà un compagnon conserve son comportement jusqu'à réconciliation explicite ; R3 ne change pas son sens par un nouveau libellé. L'expiration d'une fenêtre n'est mortelle que si la politique et l'événement autorisent précisément cette issue.

Propositions d'équilibrage R3, à mesurer sur les scènes futures :

| Paramètre | Hypothèse bornée | Usage et refus |
| --- | --- | --- |
| Geste d'assistance original | 3–6 secondes de simulation active | Annulé/interrompu selon la phase ; ne remplace pas les durées des moteurs déjà intégrés. |
| Fenêtre de pression facultative | 60–120 secondes actives | Seulement si danger local écrit et annoncé ; pause, focus perdu et fermeture n'épuisent rien. Hors politique 04, expiration ouvre repli/recherche, sans décès automatique. |
| Marche avec patient | 55–80 % de la marche libre mesurée du même rig | Proposition par gabarit ; aucune échelle, grimpée ou monture promise sans compatibilité vérifiée. |
| Réadaptation originale | 1–3 séances qualifiées | Gestes ou repos réellement autorisés, pas jours civils ni clics répétés de journal. |
| Limitations persistantes initiales | Une limitation majeure par incident dans la tranche accessible | Les nouveaux dommages restent observés, mais aucun empilement caché rendant tous les trajets impossibles. |

Ces chiffres ne remplacent ni les 20/60 marques du roster, ni le tarif/durée d'exercice V92. Une durée de séance n'est pas une année de campagne ; SYS-16 reste propriétaire des ellipses.

## 5. Approche, portage et réception

L'assistance commence par rejoindre l'acteur et ouvrir un espace utilisable. Portée, visibilité, support, mains disponibles et accès aux outils suivent le moteur hôte. Un soigneur peut protéger, soigner ou porter selon ses capacités ; il ne remplit pas simultanément trois postes. Le joueur peut d'abord traiter une menace ou abandonner un bagage identifié, avec résultat visible.

Un patient possède un seul lien de transport. La prise vérifie porteur apte, capacité, gabarit et destination ; le dépôt rend une ancre physique à l'acteur au point réellement atteint. Un retrait sans réception finale ne clôt le portage qu’après un dépôt physique confirmé ou une remise à un autre porteur/propriétaire avec reçu. Cette ancre est conservée et seul le lien correspondant est clos. Sans dépôt ni transfert confirmé, le patient reste attaché au porteur et son slot demeure occupé. Un blessé conscient marchant avec aide n'occupe pas fictivement le slot de portage : son propre déplacement doit rester simulé. Le slot partagé d'abordage ne se dédouble pas entre compagnon et captif. L'exercice U17 garde sa règle d'équipe propre.

Chaque franchissement recontrôle hauteur, largeur, accès, charge et appuis. Si la porte ne laisse plus passer le couple, l'ordre s'arrête avant l'obstacle et propose dépôt sûr, autre porteur ou détour déjà reconnu. Une obstruction n'envoie pas le patient à l'infirmerie. Une chute ou un impact peut interrompre le geste selon le moteur, mais jamais créer deux corps ni réinitialiser la blessure.

L'arrivée du joueur, celle du patient et celle du matériel sont trois preuves. Au clan, recevoir le passager du cotre ne ramène pas sa coque personnelle. Une personne capturée garde identité, garde et droits de déplacement ; soin et libération ne confèrent ni consentement au recrutement ni propriété de ses biens. Une dernière position connue ouvre une recherche, pas une certitude de captivité.

## 6. Admission, ressources et retour aux fonctions

L'admission relit lieu, hôte, accord, personnel disponible et capacité d'accueil. Les services V28 annoncés par #285 constituent le point de raccord des compagnons : installés sur leur hôte ou admis temporairement au clan selon leur situation. Une admission temporaire ne fabrique pas d'alcôve permanente. Les chiens gardent le service du chenil. Le rapatriement V28 vaut le reçu de son service ; il ne certifie pas à lui seul un combat ou une route de secours joués.

Un traitement détaillé futur ne consomme que les ressources réellement représentées chez son propriétaire. Les marques d'un service ne prouvent pas à elles seules l'existence d'un stock physique de doses ; ajouter ce stock demande une conception et une migration distinctes. Dans S11, stock local et dose sont déjà représentés. Dans HuntCanvas, la dose est engagée au passage vers l'application. Chaque interface montre ce qui sera réellement débité et à quel moment.

**Interruption et nouvelle tentative sont différentes.** L'application Medicomp interrompue reprend avec sa dose engagée ; S11 annulé conserve la dose dépensée et une nouvelle tentative exige son nouveau consommable. Ni R3 ni le journal ne remboursent ou redébitent ces opérations. Un soigneur réservé reste indisponible ailleurs ; s'il quitte son poste, le soin s'interrompt selon le contrat hôte.

Le contrôle de fin sépare état vital, capacité fonctionnelle, disponibilité du roster et droit d'embarquer. Être `ready` ne supprime pas les exigences de coque, quartier ou accord. Une prise en charge terminée peut laisser une adaptation explicitement acceptée et jouable ; elle n'annonce pas une guérison totale. Si les moyens manquent, le patient reste admis ou la sortie accessible prévue demeure disponible, sans dette cachée, téléportation ou consommable créé.

## 7. Mort, corps, biens et limites de l'héritage

Une mort persistante exige événement réel, acteur, politique applicable et continuité compatibles. L'absence, l'abandon, le masque retrouvé ou le zéro d'une barre non létale ne suffisent pas. Une mort canonique reste chez son événement chronologique ; R3 n'avance aucune date. Une mort Hardcore constatée interdit la reprise du même chasseur, tandis que sa clôture demeure une confirmation distincte.

Le corps récupérable est lié à l'acteur mort et à son emplacement. [ritesOfHuntV77.ts](../../../app/game/systems/ritesOfHuntV77.ts), `registerRitePreyV77`, sait déjà enregistrer une vraie proie vaincue dans une chasse ; cela ne justifie ni transformer un allié en trophée, ni fabriquer la dépouille du joueur. Un raccord funéraire futur doit fournir sa propre autorisation et utiliser les déplacements existants.

Ramener un corps n'autorise pas à posséder ses armes. Garde, inventaire porté, dépôt, restitution et legs ont leurs reçus séparés. Une dépouille inaccessible peut rester localisée ou perdue sans empêcher une archive d'échec. Le legs natif V155/V152 garde ses règles déjà décidées ; SYS-07 ne lui ajoute pas toutes les soutes, résidences ou recrues. Un héritier reste une personne distincte, jamais une résurrection ni un renommage du défunt.

## 8. Persistance et reprise sans faux résultat

| Propriétaire | Ce qui reste chez lui | Ce que R3 doit lui demander |
| --- | --- | --- |
| HuntCanvas + [activeHuntSave.ts](../../../app/game/systems/activeHuntSave.ts), `writeActiveHuntSave`, `checkActiveHuntCompatibility` | Configuration, snapshot, tentative, séquence, soin actif et acteurs représentés par la scène | Validation de reprise concrète ; le sidecar borné ne remplace pas le validateur du corps. |
| `SaveGame` et `writeSaveWithStatus` | Résultat réglé, roster, marques, résidence, chiens et Hardcore dans leurs champs admis | Mutation compatible et unique avant annonce de soin, perte ou réception confirmés. |
| `WarWorksSessionV6` | Exercice, tours, patient, porteur, dose et carnet d'ouvrages | Aucun prélèvement automatique dans l'inventaire personnel ni import de blessure de bataille. |
| PIT et ses writers | Combat, résultat et archives de session | Aucun décès ou soin du profil campagne depuis un reset de round. |
| SYS-02/SYS-19 et leurs enveloppes | Transport du passager, portage et règlement de leur scène | Reçu du bon propriétaire ; aucune seconde copie d'un patient en campagne. |

Le futur incident persistant référence sa source, politique, acteur, version et conséquences acquittées. Un champ ancien absent n'invente aucune blessure ; une version inconnue ou un propriétaire étranger est conservé et refusé. Les limites de 64 sorties du roster et 1 024 résultats PIT imposent de borner les droits de rejeu ; une future preuve médicale irréversible ne peut dépendre uniquement d'une liste susceptible d'oublier son reçu.

Sur refus d'écriture, garder l'opération en attente et empêcher une seconde prise, dépense ou clôture. Une confirmation dont la réponse manque peut être rapprochée par les mécanismes réels du writer ; ne pas conclure automatiquement qu'elle n'a jamais eu lieu. Entre deux propriétaires, préparation, réception et acquittement restent distincts selon les [règles transversales](REGLES_TRANSVERSALES.md). Aucun renommage atomique de fichier ni transaction universelle n'est supposé dans le navigateur.

## 9. Quatre parcours originaux en six phases

### A — La prise reste au ravin : défaite accessible

1. Au départ de la Jungle des Piliers, lire le retour compatible et choisir ce que le chasseur emporte.
2. Pendant la poursuite, subir un impact qui compromet l'appui ; la proie peut s'échapper sans faux trophée.
3. Atteindre la défaite locale et choisir reprise autorisée ou secours si un intervenant réel peut rejoindre le site.
4. Reprendre au point qualifié, ou traverser réellement la sortie avec l'intervenant ; les objets abandonnés gardent leur position.
5. Présenter l'incident au service recevable, payer uniquement l'intervention acceptée et contrôler la limitation restante.
6. Reprendre une activité compatible ; le rapport distingue survie, chasse perdue et prise non rapportée.

Le manque de moyens ferme le secours matériel, pas toute possibilité de reprise accessible. « La prise est en bas. Ton appui ne tiendra pas une seconde descente. »

### B — Deux vivants, un seul porteur : compagnon et captif

1. À bord d'une coque originale, identifier un compagnon immobilisé et un captif blessé, sans les confondre avec des objets de butin.
2. Sécuriser un appui et pratiquer l'assistance autorisée ; les deux identités restent distinctes.
3. Choisir qui porter, qui peut marcher aidé et quel matériel déposer ; le slot partagé refuse une seconde charge humaine.
4. Parcourir portes et sas du moteur d'abordage ; si un passage ferme, déposer réellement puis chercher un détour recevable.
5. Faire réceptionner chaque personne arrivée ; un acteur laissé sur place reste recherché, pas mort ni déjà admis.
6. Traiter le compagnon sur son hôte ; le captif suit sa garde légitime et ne rejoint pas automatiquement le roster.

Un retrait conserve les soins dépensés et le dernier lieu réel. L'échec peut produire une recherche SYS-12. « Il respire. Pose la caisse ; nous ne franchirons pas le sas à trois sur tes épaules. »

### C — La parade interrompue : séance non létale

1. Choisir une séance autorisée, son objectif de parade et son caractère non létal avant l'entrée.
2. Jouer l'échange avec le corps de session, sans importer une blessure de campagne comme nouvel événement.
3. Atteindre la limite de la séance ; l'arbitre interrompt l'échange et aucune mort persistante n'est produite.
4. Consulter le geste manqué, recommencer en entraînement ou quitter ; le reset ne soigne pas le profil campagne.
5. En duel comptabilisé, confirmer uniquement le résultat réel dans ses archives ; en entraînement libre, ne fabriquer aucun match classé.
6. Sortir avec ses droits et son état de campagne conservés ; l'apparence empruntée n'est pas une nouvelle personne.

Un writer refusé garde le résultat à confirmer, sans rejouer le duel pour payer deux fois. « Arrête. Reprends l'appui avant de remettre la lance en ligne. »

### D — La balise après la dernière chasse : issue irréversible autorisée

1. Entrer dans une chasse dont le mode et les conséquences ont été annoncés ; un personnage original évite toute mort canonique inventée.
2. Recevoir une blessure grave : tant que l'acteur vit et que le secours reste autorisé, tenter une sortie réelle.
3. Si la mort est effectivement produite selon le contrat applicable, conserver son constat ; sinon clore l'incident comme transfert vivant.
4. Après mort inscrite, un intervenant distinct peut retrouver la balise ; l'ancien joueur ne revient pas porter son propre corps.
5. Rapatrier ce qui existe et consigner la garde ; si le site reste inaccessible, inscrire la perte sans loot compensatoire.
6. Clore l'archive et, si ses règles le permettent, le legs natif ; la nouvelle personne n'hérite pas automatiquement de toutes les propriétés.

L'échec de récupération n'annule pas la mort. Le refus de sauvegarde laisse la clôture en attente. « Sa balise est là. Vérifie le passage avant de soulever ce qui reste. »

## 10. Présentation et production audiovisuelle

Le biomask distingue menace immédiate, geste interrompu, état stabilisé, réception et indisponibilité. Le journal montre cause connue, limitation, solution accessible et coût exact ; il ne prescrit pas une médecine humaine fictivement universelle. Les pénalités natives de Second Wind/défaite sont identifiées comme règles existantes à réconcilier avec SYS-06 ; demander un soin ne crée aucune nouvelle faute R3.

Clavier, manette et tactile utilisent les intentions effectivement raccordées, sans touche inventée. Prévisualisation du portage, annulation et refus restent lisibles ; pause et perte de focus n'épuisent pas une urgence. Aucun choix irréversible n'est caché dans « continuer ». Sous-titres, pictogrammes et texte doublent les alarmes ; réduire flashes, gore et secousses ne masque pas l'état vital.

**À produire** : poses d'appui limité, protection d'un membre, assistance, portage et dépôt par gabarit ; sockets de patient, silhouettes de cabine et gestes de réception ; outils et équipements de soins compatibles ; sons de respiration, effort, contact, Medicomp et dialogue ; VFX d'alerte, interruption et confirmation. Distinguer acteur vivant à terre, mort confirmé et archive. Les animations respectent orientations, asymétries, pivots, profondeur et collisions. Les rigs existants servent de référence ; aucun sprite candidat n'est déclaré intégré ou validé artistiquement.

## 11. Douze travaux de production

**Toutes les lignes sont À implémenter.** Les acceptations sont des critères futurs, pas des résultats acquis.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS07-R3-01 | P0 | Fixer sélection et compatibilité des quatre politiques | Modes, V155, PIT, chronologie | Politique figée avant engagement ; ambiguïté refusée sans mort inventée ; SYS07-QA-R3-001. |
| SYS07-R3-02 | P0 | Décrire incidents et limitations fonctionnelles persistantes | SYS07-R3-01, armure, anatomies | Cause, action gênée et sortie visibles ; ancien save sans blessure inventée ; SYS07-QA-R3-002. |
| SYS07-R3-03 | P0 | Raccorder défaite accessible et reprise qualifiée | SYS07-R3-01, HuntCanvas, SYS-02/03 | Reprise possible sans secours fictif ni restitution de pertes réglées ; SYS07-QA-R3-003. |
| SYS07-R3-04 | P0 | Distinguer assistance, stabilisation et traitement engagé | SYS07-R3-02, Medicomp, S11 | Dose et interruption suivent chaque moteur ; stabilisé ne signifie pas guéri ; SYS07-QA-R3-004. |
| SYS07-R3-05 | P0 | Réconcilier patient, porteur et capacité de passage | SYS07-R3-04, #270, SYS-03 | Un porteur/slot, dépôt réel et détour sans duplication ; SYS07-QA-R3-005. |
| SYS07-R3-06 | P1 | Raccorder réception et admission aux services existants | SYS07-R3-05, #285, #278, résidence | Bon hôte, patient présent, personnel et dépenses qualifiés ; SYS07-QA-R3-006. |
| SYS07-R3-07 | P1 | Produire récupération logique et contrôle d'aptitude | SYS07-R3-06, SYS-16 | Séances qualifiées, aucun progrès hors ligne ni embarquement automatique ; SYS07-QA-R3-007. |
| SYS07-R3-08 | P0 | Isoler résultats non létaux et corps de session PIT | SYS07-R3-01, PIT writers | KO/reset sans mort, soin ou gain de campagne ; SYS07-QA-R3-008. |
| SYS07-R3-09 | P0 | Qualifier mort autorisée, dépouille et garde des biens | SYS07-R3-01, V155/V147, propriété | Mort distincte d'absence, récupération physique, aucun legs ajouté ; SYS07-QA-R3-009. |
| SYS07-R3-10 | P0 | Préserver reprises, reçus et refus entre propriétaires | SYS07-R3-03 à SYS07-R3-09, writers | Panne/concurrence sans double dépense ni patient dupliqué ; SYS07-QA-R3-010. |
| SYS07-R3-11 | P2 | Produire scènes, animations et retours accessibles | SYS07-R3-02, SYS07-R3-05, rigs/HUD | Quatre parcours en six phases, gestes cohérents et trois entrées qualifiées ; SYS07-QA-R3-011. |
| SYS07-R3-12 | P2 | Qualifier compatibilité et traversées complètes | SYS07-R3-01 à SYS07-R3-11 | Douze recettes sur SHA, limites des branches et art consignées séparément ; SYS07-QA-R3-012. |

La première tranche recevable relie une blessure, un secours réel, une admission et une reprise interrompue, puis vérifie séparément une défaite accessible et l'isolement PIT. La mort autorisée possède sa propre recette. L'intégrité de ce catalogue ne prouve aucun de ces parcours joués.
