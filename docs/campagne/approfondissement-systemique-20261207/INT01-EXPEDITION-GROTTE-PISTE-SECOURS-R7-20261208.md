# INT-01 — La piste sous les trois strates · R7

**8 décembre 2026 · Opération transversale originale, conçue et non implémentée.** Parent documentaire : **364e21fa65ea3c738f3219e7df5773260cd69c5a** ; code inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Cette proposition développe le parcours « Sous les forges de basalte » de [SYS-03 R1](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), avec des espaces, décisions et conséquences suffisamment précis pour une première tranche intégrée. Elle ne remplace aucune des 68 missions, aucun acte Homeworld, aucun rite ni programme de loyauté.

Le [catalogue](INT01-PARCOURS-R7-20261208.json) décrit huit espaces, onze liaisons, huit moments jouables et quatre issues ; les [huit recettes](INT01-SCENARIOS-R7-20261208.json) sont toutes non exécutées. Les noms de salles et répliques ci-dessous sont originaux. Les dimensions restent à mesurer sur les contrôleurs effectivement retenus.

## 1. Intention de jeu et contrat d'entrée

Une piste fraîche descend sous les Grottes Thermiques. Le chasseur doit rejoindre un écumeur identifié pour cette opération, résoudre la chasse admise et ramener ce qu'il a réellement pu prendre. La descente apprend à lire la pierre et les cycles ; le retour transforme les mêmes passages lorsque le groupe est blessé ou chargé. La tension vient du choix entre poursuite, préparation du retour et préservation des moyens.

L'opération est une **annexe nouvelle**, distincte de la chasse régionale historique à l'Écumeur des Fumerolles. Elle peut réutiliser les familles visuelles et mécaniques recevables de la région après qualification. Elle n'attribue pas le trophée régional décrit comme pris dans une chasse menée seul, ne valide pas automatiquement un acte de campagne et n'emprunte pas l'identité persistante du Cryostalker parce que celui-ci fournit le moteur hôte.

L'admission vérifie accès au lieu, activité concurrente, propriétaire de campagne, configuration, politique de défaite, acteur ciblé et possibilité de retour. Le parcours ordinaire reste accessible à pied et en solitaire avec un équipement admissible. Un compagnon recruté n'entre que si son accord, sa disponibilité et sa présence sont prouvés. Sans compagnon, aucun allié fictif n'est créé pour déclencher un secours. Une monture optionnelle reste dans l'aire extérieure qualifiée ; son stationnement territorial devra être produit avant d'autoriser cette variante.

Le manifeste attendu est fixé au départ ; une blessure ne permet pas de retirer discrètement un compagnon de ce manifeste pour afficher un retour complet. Le contrat annoncé ne promet ni butin précis avant identification du corps, ni retour médical terminé. Il distingue objectif de chasse, prise transportable, personnes revenues et soins éventuellement encore nécessaires. L'opération ne dépend d'aucune zone Elite pour son retour normal.

## 2. Socle natif relu et corrections de portée

| Source et symbole inspectés | Fonction existante reconnue | Travail nécessaire pour INT-01 |
| --- | --- | --- |
| [Connexions régionales](../../../app/game/systems/homeworldRegionConnectionsV72.ts), `homeworldConnectionThresholdV72` | Seuil de la Galerie des Fumerolles, arrivée et voie extérieure vers `thermal-caves`. | Apparier une nouvelle entrée de profondeur ; la route citadine ne prouve pas trois instances souterraines. |
| [Générateur de chasse](../../../app/game/systems/homeworldRegionHuntV1.ts), `createHomeworldRegionHuntV1`, `buildPrimitives` | Segments de caverne, corniches, conduites, puits, roster et primitives issues de `segmentPrimitives`. | Les hooks `wantsPrimitive` seuls ne produisent rien, mais plafond bas et courant ascendant possèdent déjà des entrées concrètes. Ne pas les déclarer absents en lisant seulement un ancien commentaire. |
| [Terrain personnalisé](../../../app/game/systems/huntCustomRuntimeV1.ts), `stepHuntTerrainV1` | Évalue notamment plafond, poussée ascendante et cycles dans la simulation locale. | Un effet du terrain n'est pas une route de secours qualifiée pour patient, compagnon ou monture. |
| [Hôte régional](../../../app/game/HomeworldRegionHuntV1.tsx), `HomeworldRegionHuntV1` | Briefing, chasse, debrief ; réduit le résultat au contrat régional. | Ne raccorde ni slot de chasse active ni plan de compagnons. La fermeture en cours de chasse ne fournit pas une reprise complète. |
| [Appelant](../../../app/game/GameClient.tsx), `startRegionHuntV1`, `completeRegionHuntV1` | Refus d'activités concurrentes, seed R5A et écriture du résultat régional. | La scène est fermée avant `persistSocialProgress` ; un refus conserve l'ancien save mais n'offre pas le résultat en attente de `completeMission`. Cette limite doit être traitée avant l'admission INT-01. |
| [Registre régional](../../../app/game/systems/homeworldRegionHuntLedgerV1.ts), `chooseHomeworldRegionTrailR5A` | Réemploi du terrain selon le résultat historique. | Ni santé d'Alpha, ni individu annexe, ni état des huit salles à déduire du seed. |
| [Monture](../../../app/game/systems/homeworldHuntMountV1.ts), `homeworldHuntEligibleMountsV1`, `stepHomeworldHuntMountV1` | Recrutement, licence, aptitude, zone, descente et retour local au poste. | Retour local et reprise à pied ne constituent pas une garde territoriale persistante de l'animal. |
| [Compagnons](../../../app/game/systems/huntInsertion.ts), `aidHuntCompanion`, `beginHuntCompanionBoarding` | Aide proche consommant une dose et pouvant rendre actif ; embarquement exigeant présence réelle. | Ne pas requalifier cette aide en simple stabilisation. Le portage du blessé dans les nouvelles salles reste un raccord à produire. |
| [Prélèvement](../../../app/game/systems/trophyHarvestV111.ts), `trophyHarvestSourceForDrop`, `trophyHarvestInReach` | Source régulière réellement vaincue, contact et support ; pas de geste à travers une paroi. | La source de prélèvement du nouvel écumeur doit être explicitement admise ; un boss hébergé n'est pas automatiquement une source secondaire. |
| [Dépôt](../../../app/game/systems/fieldStashV112.ts), `moveFieldSpecimenV112`, `stepFieldStashesV112` | L'original déposé reste unique ; support et chute sont représentés. | Étendre sa garde aux instances et à la réception recevable, sans second stock anatomique. |

Le [roster régional](../../../app/game/data/homeworldRegionHuntV1.json) fournit Tiques magmatiques, Rampants des braises et Écumeur des Fumerolles, à partir de références de catalogue `cinder-12`. Leur présence ne certifie pas une nouvelle espèce canonique. Les grottes de [The Isles](../../../app/game/isles/islesUndergroundCavesV1.ts) possèdent un autre générateur, des tuiles et des hauteurs métriques ; leurs tunnels ne sont pas importés comme collisions du Canvas régional. Le relais soignant de [l'expédition des Marches de Cendre](../../../app/game/systems/homeworldExpedition.ts) reste une mécanique particulière, sans guérison gratuite dans ces niches.

## 3. Huit espaces sur trois niveaux

Seul S00 est une ancre native. Les sept autres espaces sont des propositions à construire, sans coordonnées mondiales prétendument validées. N0, N1 et N2 sont des identifiants de niveau ; ils ne signifient pas des mètres de profondeur.

| Espace | Implantation et fonction | Opposition et sortie lisible |
| --- | --- | --- |
| S00 — Seuil de la Galerie des Fumerolles | Ancre native extérieure ; préparation et raccord au parcours citadin réel. | Passage public conservé ; le décor d'un nouveau porche ne suffit pas à autoriser l'entrée. |
| S01 — Vestibule sec, N0 | Premier refuge, aire de regroupement et vue sur l'évent d'apprentissage. | Le danger est visible depuis un appui sûr. Retour à S00 toujours distinct d'un menu. |
| S02 — Corniche des dépôts, N0 | Route légère, traces anciennes et récentes sur deux supports séparés. | Nuée perceptible en contrebas ; paroi opaque entre piste et cible actuelle. |
| S03 — Palier du treuil, N1 | Chaîne fixe, traversée latérale et descente facultative vers la niche. | Main libre et gabarit requis ; aucune chute obligatoire avec patient. |
| S04 — Galerie de service, N1 | Route large à rampes et alcôves, commune à la retraite chargée. | Évents espacés et adversaires réellement présents ; recul possible avant chaque étranglement. |
| S05 — Bassin refroidi, N2 | Aire de chasse, colonnes lisibles et sortie vers le circuit large. | Attaque annoncée, impact réel, récupération ; la vapeur ne masque pas l'unique sortie. |
| S06 — Niche de garde, N2 | Dépôt sec et accès à un blessé ou à une prise posée. | Refuge relatif, sans soin automatique ; route large vers S04. |
| S07 — Aire de remise, extérieure | Réception proposée par un gardien autorisé effectivement présent. | Réception des biens et personnes séparée du traitement médical ; retour à S00 disponible. |

```mermaid
flowchart TD
  S00["Seuil natif"] <--> S01["Vestibule sec · N0"]
  S01 <--> S02["Corniche · N0"]
  S02 <--> S03["Palier · N1"]
  S01 <--> S04["Galerie large · N1"]
  S03 <--> S04
  S03 --> S06["Niche · N2"]
  S04 <--> S05["Bassin · N2"]
  S04 <--> S06
  S05 <--> S06
  S01 <--> S07["Aire de remise"]
  S07 <--> S00
```

La flèche S03 → S06 représente une descente choisie à sens unique. Son admission exige d'abord la confirmation que S06 → S04 → S01 reste praticable dans la configuration autorisée. Le treuil n'est pas un équipement gratuit ajouté au sac : c'est un ouvrage fixe proposé, avec commandes et état propres. Le plan logique ne prouve ni largeur, ni appui, ni animation.

## 4. Trois approches qui changent la partie

**Lecture haute.** Le chasseur rejoint S02 puis S03. Il gagne des angles d'observation et évite une partie du contact bas, au prix d'escalade, d'exposition et de mains occupées. Il retrouve la galerie avant le combat ; le raccourci de descente est facultatif. Cette voie ne devient pas le retour d'un blessé porté. Une proie perdue de vue conserve une zone estimée, pas un contour visible derrière la roche.

**Progression basse.** S01 → S04 → S05 privilégie appuis larges et possibilité de ramener une charge. Le joueur doit gérer les cycles et repousser la faune de passage. La route donne ses propres observations accessibles ; les moments de corniche peuvent rester non visités. Son coût vient du temps actif exposé et des contacts réellement engagés, jamais d'un prélèvement arbitraire de munitions au chargement.

**Préparation du rabattement.** Le joueur inspecte S03 et S06, prépare un leurre réellement disponible ou un positionnement recevable, puis engage la cible vers S05. Le dispositif n'agit que s'il est perçu selon ses capacités. Un compagnon présent peut tenir un poste compatible ; un solitaire effectue les gestes successivement ou choisit la route basse. Aucun mécanisme obligatoire ne réclame simultanément deux opérateurs à une partie admise en solo.

Le [guide Level Design épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) justifie la séquence apprentissage sûr, pression puis reprise sous charge. Mesurer corps équipé, volume du patient, appuis et vitesse réelle avant de fixer largeur et délai. Ni un pourcentage de marge R1 ni une taille de sprite ne remplace ces mesures.

## 5. Huit moments jouables répartis en six phases

### M01 · Phase 1 — Lire le départ, à S00

Le chasseur examine une piste accessible et son retour, choisit seul ou accompagné, puis rejoint réellement l'entrée. Le responsable annonce les limites : installations protégées, proie de cette annexe, réception située. « La galerie appartient aux passages. Ta chasse ne t'autorise pas à briser les conduites. » Le joueur peut préparer, reporter ou renoncer avant engagement. Aucun figurant de service n'est recruté par la conversation.

### M02 · Phase 2 — Comprendre le souffle, à S01

Depuis l'alcôve, poussière et vibration précèdent l'évent. Le joueur observe puis traverse, ou reste au sec pour laisser un autre cycle passer. « Regarde la poudre au bord. Elle bouge avant que la pierre souffle. » Le signal possède un équivalent visuel sans son. La caméra montre le prochain refuge ; elle ne force aucun déplacement. Une pause n'avance ni le jet ni une alerte.

### M03 · Phase 2 — Séparer les pistes, à S02

Sur l'approche haute, une trace refroidie mène au mauvais angle ; une trace récente se prolonge vers N1. Examiner donne provenance et ancienneté, pas coordonnées présentes. Le joueur peut continuer par le palier ou rejoindre la route large. « Celle-ci est sèche. L'autre a coupé la poussière après le dernier souffle. » La variante basse acquiert son observation en S04 et ne crédite pas artificiellement la corniche non visitée.

### M04 · Phase 3 — Ouvrir le retour, à S04

Une nuée occupe les conduites tandis que l'alcôve suivante demeure visible. Le joueur repousse les seuls individus présents, les détourne avec un moyen admis ou recule pour attendre un angle sûr. La route de retour est reconnue avant descente finale. Un compagnon ne traverse pas le jet sur simple ordre « suivre ». « Garde l'alcôve. Je dégage la rampe ; ne prends pas la chaîne. » Sans compagnon, la même information vient du constat du chasseur.

### M05 · Phase 4 — Engager l'écumeur, à S05

La cible possède une identité annexe et des capacités explicites. Une attaque annoncée peut être esquivée, contrée ou conduite contre un obstacle réellement compatible ; les règles de dégâts restent celles du profil retenu. Une fuite éventuelle emprunte un passage praticable conservant l'individu. Le joueur peut poursuivre, rompre le contact ou défendre son retour. « Il a choisi sa ligne. Sors de l'axe. » Aucune arme ne frappe deux fois parce que son animation possède plusieurs éléments.

### M06 · Phase 4 — Choisir ce qui remonte, à S06

Après un prélèvement recevable, le joueur peut porter la pièce ou la poser dans la niche. Si un compagnon est réellement blessé, l'aide native peut le remettre en mouvement ; son coût et son effet restent natifs. Si le raccord de portage produit est nécessaire, le joueur dépose la prise incompatible puis saisit le patient. « Pose la prise ici. Elle ne bougera pas avec nous. » Sans blessure, le choix porte sur charge, moyen de retour et éventuel second trajet ; aucun dommage de scénario n'est imposé.

Le prélèvement exige corps, support et source admise jusqu'au dernier geste. Reprendre une pièce posée ne réutilise pas l'outil et ne recrée pas l'anatomie. Le silence du propriétaire de sauvegarde ne vaut pas confirmation de garde.

### M07 · Phase 5 — Remonter autrement, à S04

Le retour large réemploie le terrain connu avec son état conservé. Un blessé porté exclut chaîne et descente ; une arme encombrante peut modifier le passage. Le joueur attend dans une alcôve, dépose réellement si nécessaire ou choisit un détour qualifié. Les ennemis précédemment vaincus ne sont pas réapparus pour fabriquer une vague de retour. « La rampe est libre. L'évent suivant repart ; reste dans le retrait. » Si la prise est restée en bas, le rapport ne l'annonce pas chargée.

### M08 · Phase 6 — Remettre ce qui est arrivé, à S07

Le gardien recevable constate les acteurs et objets présents. « Celui-ci est revenu. Pour la prise, donne le niveau et le dernier appui où tu l'as laissée. » Le joueur remet les biens, conserve ceux dont il garde l'usage ou ouvre une récupération ultérieure. Le blessé est reçu dans son état réel ; la suite vers un service médical exige son lieu, son personnel, son trajet et son reçu propres. La clôture d'expédition ne marque pas automatiquement le compagnon prêt au combat.

## 6. Opposition, information et pression

Le dossier emploie trois fonctions : petites menaces des conduites, menace lente de passage et écumeur suivi. Les profils peuvent reprendre des familles du catalogue régional après validation ; aucun comportement textuel V8 n'est traité comme une capacité déjà simulée. La faune réagit à des observations autorisées, avec un refuge et un trajet. Un ID d'archétype ne rend pas tous ses membres solidaires à l'échelle de la région.

Les [règles écologiques R2](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) séparent vue, bruit, odeur et vibration. Le gradient d'odeur actuel ne vérifie pas toutes les parois ; le raccord devra le borner avant de promettre une piste confinée. Les [alertes R2](SYS17-ALERTES-RECHERCHE-R2-20261208.md) ne créent pas ici un réseau radio animal. Le seul message proposé est le signal de retour ou de besoin d'aide vers un destinataire identifié, par un canal recevable. Une réception déjà acquise survit à la coupure ; une émission sans réponse ne fait arriver personne.

La pression augmente par l'état matériel, jamais par un compte à rebours civil caché. Le danger initialement enseigné revient avec une charge et une fonction de déplacement modifiées. Une nouvelle fermeture autorisée doit conserver une issue démontrée ; sinon le changement est refusé. Le retour ne dépend ni d'un consommable épuisé introuvable ni d'une guérison offerte par le décor.

## 7. Quatre issues et leurs suites

| Issue de l'opération | Ce qui est acquis | Ce qui reste ouvert |
| --- | --- | --- |
| Retour et objectif confirmés | Objectif annexe réellement résolu, arrivants identifiés, prises effectivement reçues et rapport durable. | Traitement médical ou réparation éventuellement encore nécessaires ; aucune récompense régionale solo supplémentaire. |
| Retour partiel | Joueur et seuls acteurs/biens revenus ; observation et état confirmé de la cible. | Prise, équipement ou acteur resté avec lieu connu ou incertitude ; responsable de récupération nommé. |
| Renoncement ou retrait sans objectif | Dépenses et observations effectivement engagées, acteurs réellement revenus. | Cible non résolue ; aucune prise de consolation et aucun transfert accompli par le retrait seul. |
| Défaite selon politique annoncée | Résultat recevable du mode, dernier état récupérable et pertes réellement confirmées. | Reprise de jeu choisie ou secours matériel admissible ; absence sans décès inventé, mort irréversible seulement lorsqu'elle est réellement autorisée et produite. |

Les issues sont exclusives : défaite confirmée en premier ; sinon retour partiel dès qu’une récupération reste ouverte ; sinon retour confirmé si l’objectif est résolu, et renoncement dans le cas restant. Des soins ultérieurs seuls ne rendent pas le transport partiel. Un retour partiel n'est pas un échec total si un compagnon a été sauvé. La récupération ultérieure reçoit une nouvelle identité d'opération et reprend la même garde durable ; elle ne prélève pas la dépouille à nouveau. Un ancien debrief « ramené à l'enclave » ne prouve pas que cette opération détaillée de secours a eu lieu.

## 8. Réceptions, reprises et première tranche admissible

Les [contrats de chasse R6](SYS01-CHASSE-PISTES-PRELEVEMENT-RETOUR-R6-20261208.md), de [soins R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md), de [mobilité R5](SYS10-MONTURES-VEHICULES-RECUPERATION-R5-20261208.md) et de [transitions R5](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) fournissent les responsabilités. INT-01 n'ajoute pas un deuxième stock, une deuxième santé ou un journal de trophées concurrent.

Chaque passage conserve propriétaire, opération, monde/version, source, destination, acteur ou original, charge et dernière phase attestée. Réservation source, prise en charge physique, réception, accusé puis clôture sont distincts. À destination, l’effet et son reçu sont écrits ensemble dans une même écriture locale durable. Un accusé perdu laisse l'original indisponible à la source. Une réception terminale lisible se reconnaît sans reconstruire une ancienne salle ; la reprise d'un déplacement, elle, exige une scène compatible.

Le propriétaire retenu doit garder le résultat en attente avant de démonter l'opération. L’hôte régional actuel ne fournit pas cette garantie. Les archives incompatibles sont conservées et refusées à l'admission ; une graine régénérée n'est pas présentée comme la même cible vivante. La fermeture du navigateur n'ajoute ni blessure, ni séchage, ni mouvement de proie. Les commandes reviennent neutres après pause ou chargement.

Première tranche : version solo à pied, niveaux et passages appariés, cible individualisée, prise unique déposée puis réellement reçue, retrait sans objectif et refus d'écriture. La variante accompagnée exige ensuite disponibilité, déplacement, aide et réception réels. Le portage persistant ou la monture stationnée ne sont activés qu'après leurs propres preuves ; aucune démo solo ne les déclare validés.

## 9. Art, gestes et commandes à produire

Les salles demandent une silhouette globale distincte : vestibule ouvert, corniche lisible, palier mécanique, galerie large et bassin fermé par le relief. Sol, plafond, façade, vapeur et arrière-plan doivent conserver profondeur et contraste sans réduire le corps. Les seuils restent visibles dans les visions autorisées ; la chaleur de l'environnement n'offre pas de vision à travers la paroi.

Les props proposés comprennent chaîne et ancrages séparés, treuil fixe, appuis secs, repère de dépôt, contenant admis et emplacement de remise. Le matériel porté garde volume, sangles et main disponible. À produire ou qualifier : lecture de piste, observation d'évent, attente en alcôve, prélèvement interrompu, pose/reprise, aide, portage et dépôt du patient, réception par le gardien. Les silhouettes de blessure conservent l'identité du compagnon et ses équipements ; une nouvelle pose ne vaut pas cycle animé.

VFX et SFX suivent les faits confirmés : poussière avant jet, départ et impact, interruption, objet posé, acteur reçu. Le bruit utile possède un sous-titre ou un signal visuel ; mouvement réduit et son coupé gardent la lecture. Une secousse n'affecte pas les collisions. Les intentions utilisent les associations natives de contrôle ; aucun raccourci clavier, bouton tactile ou commande de portage n'est annoncé comme déjà raccordé par ce texte.

## 10. Six tâches d'intégration

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| INT01-R7-01 | P0 | Fixer l'admission de l'annexe et son propriétaire sans réinterpréter la chasse régionale | SYS03-R1-01, SYS01-R6-02, SYS18-R5-01 | Trophée solo, acte régional, cible annexe et host Cryostalker distincts ; résultat conservé avant démontage. |
| INT01-R7-02 | P0 | Construire les trois niveaux, seuils et retour large mesuré | INT01-R7-01, SYS03-R1-02, SYS03-R1-03, SYS10-R5-04, SYS18-R5-06 | Huit espaces et onze liaisons qualifiés ; refus des charges incompatibles, sortie de chaque engagement prouvée. |
| INT01-R7-03 | P1 | Raccorder huit moments, trois approches et observations locales | INT01-R7-02, SYS13-R2-03, SYS13-R2-04, SYS17-R2-02, SYS08-R6-05 | Piste sans coordonnées cachées, moyens réellement consommés, solo viable et protagonistes uniques entre niveaux. |
| INT01-R7-04 | P0 | Relier groupe, prélèvement, dépôt et variante de secours | INT01-R7-03, SYS01-R6-06, SYS01-R6-07, SYS04-R6-03, SYS07-R3-05 | Blessure réelle, aide native conservée, un patient/porteur et un original ; aucune prise dans la réception si laissée au sol. |
| INT01-R7-05 | P0 | Raccorder quatre issues, réception et reprise du résultat en attente | INT01-R7-04, SYS18-R5-03, SYS18-R5-07, SYS09-R3-06, SYS04-R6-09 | Refus et accusé perdu sans duplication ; terminal reconnu sans reconstruire la salle ; obligations partielles attribuées. |
| INT01-R7-06 | P1 | Produire la lecture audiovisuelle et exécuter les huit recettes sur les variantes admises | INT01-R7-05, SYS03-R1-11, SYS07-R3-11, SYS18-R5-10 | Preuves distinctes de source, parcours, commande, reprise et art ; variantes non qualifiées restent fermées. |

**Statut :** documents et données de conception uniquement. Aucun runtime, asset, build, test de combat ou parcours navigateur n'a été exécuté ou modifié par INT-01 R7. Les liens, symboles, identifiants et relations spatiales sont contrôlés séparément de la future jouabilité.
