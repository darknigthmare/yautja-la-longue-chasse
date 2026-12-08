# R1 — Expéditions, occupation et justice développées en parallèle

**8 décembre 2026 · Conception détaillée, non implémentée par ce lot.**

Référence de l'audit : `main` au commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762` de `darknigthmare/yautja-la-longue-chasse`. Les nouveaux parcours sont des créations originales du jeu. Leurs chiffres sont des hypothèses d'équilibrage ; ils ne décrivent ni des constantes de la franchise ni des comportements déjà disponibles.

Ce complément applique la demande d'avancer **en parallèle les systèmes encore peu approfondis dans la bible**. Trois dossiers sont développés simultanément, avec des frontières explicites et une recette commune. Il complète les [19 cycles](README.md), les [règles transversales](REGLES_TRANSVERSALES.md) et la [bible principale](../BIBLE_DE_CAMPAGNE.md).

## 1. Périmètre livré dans la bible

| Chantier | Approfondissement R1 | Scénarios de recette à exécuter | Travaux de production à réaliser |
| --- | --- | --- | --- |
| SYS-03 | [Expéditions, voies, camps, grottes et risques](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md) | [12 scénarios](SYS03-SCENARIOS-R1-20261208.json) | SYS03-R1-01 à SYS03-R1-12 |
| SYS-05 | [Occupation, ravitaillement et accords après la bataille](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md) | [12 scénarios](SYS05-SCENARIOS-R1-20261208.json) | SYS05-R1-01 à SYS05-R1-12 |
| SYS-06 | [Preuves, audiences, sanctions et réhabilitation](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md) | [12 scénarios](SYS06-SCENARIOS-R1-20261208.json) | SYS06-R1-01 à SYS06-R1-12 |
| Raccord des trois | Présent document : responsabilités, transferts et conséquences | [6 scénarios transversaux](SCENARIOS-INTERSYSTEMES-R1-20261208.json) | Critères communs des 36 travaux |

Les **36 travaux** sont repris dans le [suivi de production](SUIVI-PRODUCTION-PARALLELE-R1-20261208.csv). Les **42 scénarios** sont des recettes déclaratives, toutes au statut `not-executed`. Un lecteur JSON peut en vérifier la structure ; cette vérification ne joue pas les missions.

Chaque chapitre décrit quatre parcours originaux, leurs embranchements et leurs besoins de production. Les douze parcours ne sont pas ajoutés aux **68 missions historiques** comme missions jouables. Leurs accès se raccordent aux droits et rangs existants ; aucune nouvelle valeur de rang ou nouvelle espèce yautja n'est créée.

## 2. Pourquoi ces trois systèmes

L'index du 7 décembre donne déjà une première fiche aux 19 systèmes. Les trois fiches retenues possèdent des intentions et quelques recettes, mais pas encore une définition suffisante des transitions, cas contradictoires, budgets de production et raccords avec les propriétaires d'état actuels. L'approfondissement commence donc par les fondations existantes.

| Constat inspecté | Conséquence pour R1 |
| --- | --- |
| SYS-03 possède du terrain régional déterministe et la conservation R5A d'une instance inachevée ; le laboratoire cartographique V154 ne prouve pas une circulation physique à cette échelle. | Réutiliser géométrie et identité. Ajouter les connexions de grottes, camps et dangers persistants sans confondre kilomètres de carte et unités de collision. |
| Le cycle de conquête V1 mémorise une capture historique ; les sessions de guerre et la campagne ont des stockages distincts. | Conserver la victoire déjà obtenue. Spécifier séparément le contrôle territorial ultérieur, son activation et les transferts entre modes. |
| `justice.ts` distingue accusation, exil volontaire et déclaration Bad Blood ; certains chemins du tribunal V147 et de Black God V162 ne font pas cette même distinction. | Documenter le conflit de sens à corriger avant intégration. Un nouveau texte ne corrige pas rétroactivement les sauvegardes. |
| Des infractions sont déjà produites au règlement de chasse, mais le fait simulé, la trace consultable et la connaissance d'une autorité ne sont pas identiques. | Définir qui sait quoi, à quel endroit et par quelle transmission ; une autorité ne lit pas gratuitement tout l'état du moteur. |

Les preuves source et symboles exacts sont détaillés dans chaque chapitre. Cet audit ciblé ne revendique pas une lecture cellule par cellule de tous les classeurs historiques ni une qualification de l'ensemble du jeu.

### Chantiers parallèles observés et conservés comme dépendances

| Travail déjà actif | Révision observée | Frontière de ce lot |
| --- | --- | --- |
| [PR #278 — SYS-02](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278), `feature/sys02-voyages-continuite-20261208` | `10219e71ddbbda18ee48ca105ef57520af9000be` | Voyage spatial, avaries, SOS, cotre et sas restent chez SYS-02. SYS-03 lui remet un manifeste de retour, sans inventer un sauvetage orbital. |
| [PR #270 — SYS-19](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), `feature/ship-boarding-sabotage-escape-v2-20261207` | `2d324134e4903ad92d9a553eda9cd7355b76c569` | Sabotage, équipiers/captifs d'abordage et fuite par les ponts restent chez SYS-19. Une occupation n'attribue pas automatiquement la coque abordée. |
| [PR #269 — Écosystème et personnalisation](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), `docs/ownership-customization-alignment-20261207` | `edd5e1cd369527f1cb15d187a338dfa19f5daade` | Propriété, acolytes, loyauté, montures, récupération de carcasses et héritiers restent dans leur chantier. Aucun second registre de recrues ou de véhicules. |
| SYS-01 R1–R5A dans la base inspectée | Même `main` que cet audit | Les proies, trophées et reprises de chasse conservent leurs identités et leurs preuves. R1 n'attribue pas une prise à la simple sortie d'une grotte. |

Ces SHAs sont des points d'observation datés. Avant d'implémenter un raccord, relire la branche concernée ; l'état d'une PR ne vaut pas preuve de fusion ni de déploiement.

## 3. Organisation parallèle et ordre de raccordement

La demande du 8 décembre **remplace l'obligation documentaire de traiter strictement SYS-01 puis SYS-02 jusqu'à SYS-19**. Les identifiants historiques sont conservés. Trois équipes peuvent concevoir, produire leurs données et bâtir leurs premières boucles en même temps ; les effets partagés passent ensuite par leurs dépendances vérifiées.

| Vague | SYS-03 | SYS-05 | SYS-06 | Condition de passage |
| --- | --- | --- | --- | --- |
| A — Règles et source | Connexion entre deux lieux réels, droits de passage et retour | Capture historique, état ultérieur, vraie source de stock | Fait, auteur, ordre, trace, connaissance et juridiction | Aucun contrat existant réinterprété silencieusement ; exemples d'états anciens conservés. |
| B — Boucle locale | Une grotte, un camp, une sortie de secours | Un territoire, un dépôt, un convoi et une relève | Une affaire, deux pièces contradictoires et une décision ciblée | Réussite, retrait et interruption couverts localement. Les effets externes restent en attente s'ils ne peuvent pas être confirmés. |
| C — Raccord | Passage reconnu utilisable par un convoi compatible | Ravitaillement réellement livré et passage négocié | Faits transmis à une autorité légitime | Les six recettes transversales passent avec les véritables propriétaires de données. |
| D — Contenu et qualification | Les quatre expéditions et leurs variantes | Les quatre opérations et leurs suites | Les quatre parcours d'audience/réparation | Art, audio, accessibilité, sauvegarde et parcours de jeu prouvés séparément. |

Les dépendances ne sont pas des dates promises. Une branche peut avancer avec une fixture explicitement indiquée, mais une fixture n'établit ni une acquisition, ni une livraison de convoi, ni un verdict dans la campagne du joueur.

Les priorités P0/P1/P2 du suivi expriment le risque et l'importance du résultat. Une recette finale P0 peut dépendre de contenu P2 : préparer sa méthode dès le début, puis l'exécuter sur chaque tranche disponible et sur le lot complet avant sa qualification. La priorité ne dispense pas de respecter les dépendances.

## 4. Propriétaires de l'état et limites techniques connues

| Donnée | Autorité existante à préserver | Exigence de raccord R1 |
| --- | --- | --- |
| Campagne principale, profil et résultat de tribunal | [`save.ts`](../../../app/game/save.ts), `writeSaveWithStatus`, `reconcileSaveWrite`, `applyTribunalActionToSaveV147` | Construire les effets d'une décision dans le même candidat de sauvegarde lorsque ces effets appartiennent à cette même campagne. N'annoncer le succès qu'après confirmation. |
| Campagne de conquête par clan | [`clanWarConquestStoreV1.ts`](../../../app/game/systems/clanWarConquestStoreV1.ts), `createConquestStoreV1` | Préserver le stockage séparé, la comparaison des octets observés et la clôture transactionnelle V94. Aucun appel de conception n'unifie ce stockage avec `SaveGame`. |
| Session stratégique | [`clanWarSessionV85.ts`](../../../app/game/systems/clanWarSessionV85.ts), `createWarSessionV85` | Conserver propriétaire de session, planète et révision. Une simulation libre n'écrit pas dans une campagne réelle. |
| Déclaration et mandats | [`justice.ts`](../../../app/game/systems/justice.ts), `applyJusticeAction` | Vérifier autorité, juridiction, identification, transmission et état du mandat. Le score d'honneur ne remplace pas ces faits. |
| Dossier d'audience et effets existants | [`honorTribunalV147.ts`](../../../app/game/systems/honorTribunalV147.ts), `applyTribunalActionV147` | Étendre les pièces et conclusions par fait ; corriger les écarts recensés dans SYS-06 avant de migrer un dossier ancien. |

Dans la base inspectée, la sauvegarde principale utilise la version **13** et une limite de **1 048 576 octets sérialisés** (`SAVE_MAX_SERIALIZED_BYTES`). R1 n'augmente ni cette limite ni ce numéro. Avant toute future migration, mesurer le poids des nouveaux états sur des campagnes longues, conserver les reçus utiles et archiver les événements terminés par une règle documentée. Ne jamais purger une affaire ouverte, un transfert en attente ou un acteur encore assigné pour gagner de la place.

### Effets internes et effets entre stockages

Une écriture atomique dans une clé n'est pas une transaction atomique entre toutes les clés. Pour un effet entre la campagne et la guerre, le contrat **à implémenter** suit ce parcours :

1. L'autorité source vérifie l'identité, la révision, les quantités et la disponibilité ; elle prépare une réservation dans son propre état.
2. Tant que cette réservation n'est pas confirmée, la quantité ou l'acteur ne devient pas disponible chez le destinataire.
3. La source confirme le résultat matériel et produit une référence de reçu stable. Un transfert physique concerne le chargement ou l'acteur arrivé, pas l'intégralité d'un inventaire affiché.
4. Le destinataire relit la preuve et sa propre révision, puis confirme **l'effet et son reçu ensemble dans une même écriture locale**. Ce reçu est rattaché à la campagne, à la session, à l'instance et à la version de contenu exactes. Il ne peut pas exister un crédit durable sans son reçu de déduplication.
5. L'accusé renvoyé ensuite à la source est une étape séparée. Si l'écriture destinataire échoue, ni effet ni reçu ne sont acquis. Si seul le retour de l'accusé échoue, la destination garde son effet et son reçu, la source reste réservée/en transit, et le transfert reste **en attente de confirmation**. La reprise relit le reçu destinataire avant toute nouvelle application.
6. Après réception vérifiée de l'accusé durable, la source clôture le transfert une seule fois : elle libère la réservation en retirant l'indisponibilité administrative, **sans restituer l'objet ou l'acteur transféré dans son stock disponible**. Une réception déjà confirmée interdit l'annulation avec remboursement ; un retour exige un nouveau transfert identifié et réellement effectué.
7. Un conflit d'onglet, un import d'une autre campagne ou une version inconnue bloque le raccord, avec le dernier état confirmé conservé. Aucune stratégie de « dernier arrivé gagne ».

Le choix concret des champs, du verrou et du journal appartient à une future modification des propriétaires existants. Ce texte ne fournit pas un coordinateur inter-stockages fonctionnel. Pour la première boucle, limiter les transferts au strict nécessaire et conserver les actions sûres de lecture, pause et reprise.

## 5. Contrats de passage entre les trois systèmes

Les codes `R1-LIAISON-*` ci-dessous sont des identifiants de conception, pas des noms d'événements déjà exportés par le moteur.

| Contrat | Producteur → consommateur | Fait minimum | Effet permis | Refus important |
| --- | --- | --- | --- | --- |
| R1-LIAISON-01 | SYS-03 → SYS-05 | Passage observé, extrémités, gabarit, état et version du lieu | Proposer un trajet compatible | Une carte survolée ou une trace ancienne ne certifie pas la praticabilité d'un convoi. |
| R1-LIAISON-02 | SYS-03 → SYS-05 | Danger réellement constaté, tronçon et dernier état confirmé | Suspendre/dévier les départs concernés | Une crue locale ne détruit pas les convois déjà arrivés ailleurs. |
| R1-LIAISON-03 | SYS-05 → SYS-03 | Accord valide, signataires, aire et droits précisément nommés | Ouvrir un passage ou un refuge autorisé | Un droit de passage ne donne pas un droit de prélèvement, d'occupation ou de recrutement. |
| R1-LIAISON-04 | SYS-05 → SYS-06 | Fait de bataille/ordre/rupture, acteurs connus et trace récupérée | Transmettre un signalement à qualifier ; recevabilité seulement après réception par une autorité, provenance, identité, affirmation et portée examinées | Victoire militaire, rumeur et classement de faction ne valent pas culpabilité. |
| R1-LIAISON-05 | SYS-03 → SYS-06 | Observation ou enregistrement rapporté, limites de perception | Ajouter une pièce au fait concerné | Un biomask au sol n'est ni une preuve transmise ni une lecture omnisciente. |
| R1-LIAISON-06 | SYS-06 → SYS-03/05 | Décision confirmée, destinataire, juridiction, portée et durée | Modifier les accès explicitement affectés | Une sanction locale ne supprime pas toutes les maisons, tous les rangs ni les traités d'autres clans. |
| R1-LIAISON-07 | SYS-03/05 → SYS-06 | Objectif de réparation précis réellement accompli et rapporté | Solder cette obligation une fois | Une chasse quelconque ou un simple paiement ne solde pas toutes les fautes. |
| R1-LIAISON-08 | Chaque système → lecteur commun | Échec d'écriture ou preuve encore inconnue | Afficher un état en attente et permettre une reprise sûre | Aucun trophée, stock, mandat ou déplacement présenté comme acquis avant confirmation. |

Un résultat peut être connu de la simulation et inconnu d'un PNJ. Les cartes, tables de guerre, témoins et Enforcers lisent leurs informations effectivement acquises. La connaissance d'une route, d'une infraction et d'une position ennemie est localisée et datée ; elle ne devient pas universelle à l'ouverture d'un menu.

## 6. Temps, pause et chronologie

R1 conserve trois échelles distinctes : **secondes de simulation locale**, **tours stratégiques** et **jalons de campagne**. Leurs durées exactes sont celles des moteurs concernés. Les noms génériques de ce paragraphe ne constituent pas une nouvelle horloge globale.

- Une crue locale et une action maintenue n'avancent pas parce que l'onglet est resté fermé. Leur progression est enregistrée par la simulation ou par une transition autorisée, avec reprise au dernier état confirmé.
- Le ravitaillement stratégique consomme les tours réellement validés, selon la réserve et la route ; rouvrir l'interface ne rejoue pas un tour.
- Une convocation ou une obligation indique son horizon et ce qui le fait avancer. Le passage de temps fictif est explicite ; aucun délai caché basé sur l'heure réelle du navigateur.
- Avant un jalon de rang qui change d'époque, conserver l'avertissement demandé pour les compagnons concernés. Les transferts, équipiers en mission, obligations et pactes à échéance doivent être évalués avant confirmation ; une audience ne fait pas secrètement franchir une époque.
- Si l'adaptateur entre deux horloges n'existe pas encore, le raccord reste suspendu. Ne pas convertir arbitrairement un tour de guerre en plusieurs heures de vie d'un héros de film.

## 7. Recette intégrée : le col du témoin

**Scénario original de raccord, pas une treizième mission ajoutée au catalogue.** Il sert à éprouver les trois boucles ensemble, sur une aire de test identifiée et des PNJ originaux. Les noms, coutumes et conflits locaux ne sont pas présentés comme canoniques.

### A. Le passage promis

Un clan accepte le passage d'un convoi jusqu'à un refuge frontalier, mais garde ses droits de chasse. Le joueur reconnaît l'itinéraire avec deux compagnons réellement disponibles. Le véhicule reste à une aire suffisamment large ; un conduit étroit exige de continuer à pied. Le briefing montre la dernière observation du passage, l'existence d'une voie haute et la différence entre passage autorisé et prise de trophée.

### B. La crue et le choix de charge

Des marques d'eau, des débris et le grondement annoncent le danger. Le joueur peut rebrousser chemin, rejoindre la voie haute ou rester pour une cible facultative. Une sortie noyée change l'itinéraire ; elle ne relocalise pas le véhicule. Un témoin blessé et un conteneur ne passent pas tous deux dans le même portage. La charge laissée est positionnée et identifiée ; le manifeste du retour décrit ce qui a réellement été transporté.

### C. La frontière sous pression

La victoire tactique sur le poste demeure dans l'historique de conquête. Cependant, le convoi initial est trop large pour la voie haute : il attend, change de chargement ou emprunte un détour. Le chef choisit une garnison réduite, une relève ou une restitution négociée. Le manque de ravitaillement déclenche d'abord des limitations lisibles de service et d'opération ; il ne crée pas automatiquement une foule hostile ou une armée ennemie sans cause.

### D. L'accusation

Le franchissement d'un lieu de chasse réservé produit un signalement. L'autorité ne dispose initialement que d'une observation partielle. L'enregistrement rapporté montre le secours du témoin et documente le motif de ce franchissement ; il ne couvre pas toute l'expédition. Il ne réfute une accusation de prise que s'il documente le même acte, objet et créneau concernés. Les autres faits restent à examiner séparément. Un compagnon suit ses propres actes et les ordres établis ; le joueur n'hérite pas automatiquement de toutes ses initiatives.

### E. Décision et réparation

L'audience confirme, écarte ou ajourne chaque fait recevable. Une réparation éventuelle concerne le dommage précis : escorter le passage promis, restituer une pièce réellement détenue, ou sécuriser la voie selon l'accord. L'autorité ne demande pas de tuer un innocent pour payer une dette. Une réhabilitation corrige les droits affectés par cette affaire, conserve l'historique et met à jour les destinataires informés ; elle ne réécrit pas le passé des autres clans.

### F. Retour et suites

Le joueur rentre avec les personnes et objets réellement embarqués. Le convoi livre une quantité identifiée, la garnison change seulement après relève confirmée, et le dossier reçoit une preuve nouvelle une seule fois. À la réouverture de la partie, le véhicule encore garé, la charge abandonnée, l'état du passage, le contrôle du poste et l'issue de l'affaire doivent tous être explicables. Un succès partiel reste jouable : témoin sauvé, cargaison perdue, contrôle rendu, passage reconnu. Il n'est pas converti en victoire totale.

## 8. Production et présentation au joueur

Les trois chapitres détaillent leurs sprites, props, poses, segments, VFX et SFX nécessaires. Ce lot **ne génère aucune image et ne certifie aucun asset 1:1**. Réutiliser un élément existant seulement après contrôle de silhouette, échelle, pivot, orientation, usage et source ; une icône de carte n'est pas un décor traversable.

La présentation repose sur les surfaces du jeu : carte de terrain/biomask, table de guerre et cercle d'audience. Les menus exposent lieu, acteurs, risque, droit, coût et conséquence. Les termes techniques de reçu, hash, révision ou stockage appartiennent au diagnostic développeur. Un joueur lit « chargement en attente de confirmation » ou « accord reçu par ce clan », sans devoir comprendre la structure d'une sauvegarde.

Le clavier, la manette et le tactile doivent donner accès aux mêmes décisions. Un maintien interrompu reste une interruption, une information essentielle possède un indice visuel quand le son est coupé, et une teinte n'est jamais l'unique moyen de distinguer danger, droit ou statut. Les associations de touches suivent les commandes réelles de la scène ; les documents ne créent pas un raccourci prétendument déjà présent.

## 9. Conditions de livraison du futur gameplay

Le passage au statut **intégré** demande une preuve sur les vrais moteurs, pas sur les JSON de ce dossier. Chaque premier parcours doit montrer au moins une réussite, un retrait, un refus légitime et une reprise après interruption ; la recette commune doit couvrir le transfert entre stockages, les anciennes archives et le changement de mode.

La vérification de ce lot documentaire porte uniquement sur les fichiers, leurs liens, les IDs, les statuts, la cohérence des données et la conservation de la bible antérieure. Le [compte rendu de vérification](VERIFICATION-PARALLELE-R1-20261208.md) décrit les contrôles effectivement exécutés et leurs limites.

La prochaine étape de production consiste à choisir la boucle locale de la vague B dans chacun des trois chantiers. Les 36 tâches identifient les dépendances et acceptations nécessaires ; elles ne passent pas à « livré » à la création d'une branche ou à l'ouverture de sa PR.
