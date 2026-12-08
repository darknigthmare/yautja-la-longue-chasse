# SYS-04 R6 — Compagnons, loyauté, captivité et relève

**8 décembre 2026 · Conception originale à raccorder · Aucun nouveau comportement de jeu implémenté par ce lot.**

Ce chapitre approfondit la [fiche SYS-04](04-compagnons-loyaute-et-lignees.md), les [compagnons et alliés Premium](../COMPAGNONS_ET_ALLIES_PREMIUM.md) et le [catalogue](../CATALOGUE_COMPAGNONS.md). Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c** ; code inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Les décisions **ALL-01 à ALL-10**, **L-01 à L-10**, les **68 missions** et les **40 quêtes de biomasks** restent inchangées. Les quatre parcours sont des raccords originaux, sans nouvelle entrée dans ces inventaires, personnage canonique inventé ou arc personnel existant remplacé.

L'objectif est de donner à chaque partenaire une existence continue : raison d'accepter, engagements limités, lieu réel, blessures, refus et histoire conservée après un départ. Un habitat offre une place ; seul un accord recevable ouvre une relation. Le [catalogue de relations](SYS04-RELATIONS-R6-20261208.json) et les [douze recettes](SYS04-SCENARIOS-R6-20261208.json) décrivent des contrats de production, pas des sauvegardes exécutables.

## 1. Audit : conserver ce qui existe réellement

| Source et symbole inspectés | Comportement observé | Limite à respecter |
| --- | --- | --- |
| [companionResidence](../../../app/game/systems/companionResidence.ts), `COMPANION_RECRUITMENT`, `actCompanionResidence` | Contacts, chasse nouvelle liée à la tentative, préparation, choix de consentement et accord final ; le recruté commence en réserve. Travaux financés puis terminés au bon poste. | Une ancienne victoire, un lit construit ou une intention de recruter ne produisent aucun membre. |
| Même module, `companionResidencePresence`, `companionResidenceAvailability` | Affectation, installation, déploiement, avatar et service sont distincts. Absence en mission ou disparition conserve le quartier sans service actif. | Le cas `dead` y provient notamment du registre canin ; ce n'est pas une mort générique de tout compagnon absent. |
| Même module, `registerInstalledExpeditionCrew`, `expeditionBoardingIssue` | Alcôve installée, accord actif, bonne coque et disponibilité conditionnent l'expédition ; le raccord peut inscrire l'équipier sans second paiement. | Ni réservation de place ni soins seuls ne prouvent l'embarquement. |
| [planetInsertion](../../../app/game/systems/planetInsertion.ts), `inspectExpeditionRoster`, `settleExpeditionOutcome` | Registre v2 : recrutement, affectation et `ready/recovering/missing`. Règlement lié au même équipage, trajet et résultat. | Les 64 identifiants récents de sorties réglées forment un cache borné ; aucune protection éternelle contre toute sauvegarde externe n'en découle. |
| [huntInsertion](../../../app/game/systems/huntInsertion.ts), `hurtHuntCompanion`, `aidHuntCompanion`, `beginHuntCompanionBoarding` | À zéro PV : partenaire à terre. Le Medicomp consommé relève réellement l'acteur ; extraction après approche physique. | L'aide native n'est pas une simple stabilisation. Laissé sur place ne veut dire ni capturé ni mort. |
| [HuntCanvas](../../../app/game/HuntCanvas.tsx), `commandHuntCompanion` | « Extraire sans lui » existe : commande explicite pendant extraction, joueur au sol près de la balise, partenaire encore manquant. | Une absence non qualifiée bloque l'embarquement ; ce choix ne rapatrie pas le partenaire et ne prouve aucune capture. |
| [GameClient](../../../app/game/GameClient.tsx), `commitCompanionResidence` | Contrôle propriétaire, révision, écran actif, position et indisponibilités ; résidence, ressources et éventuel registre sont proposés au writer social. | La réussite d'un réducteur isolé ne prouve pas l'écriture du caller ni tous les chemins de reprise. |
| [clanShipOperations](../../../app/game/systems/clanShipOperations.ts), `evaluateClanShipRecruit` ; résidence, `registerCompanionResidenceRecruitment` | Contrats locaux puis recrutement explicite ; nouvel accord raccordé à la réserve dans la mutation de campagne. | Un poste historique ou un catalogue ne doit pas migrer silencieusement en recrutement neuf. |
| [homeworldTriadM016](../../../app/game/systems/homeworldTriadM016.ts), `selectTriadCityRosterM016` ; [pitCompanion](../../../app/game/systems/pitCompanion.ts), `PIT_TRACKER_HOUND` | Cohorte narrative et technique de duel possèdent leurs domaines. | Participation M016 et chien technique du PIT ne créent pas un résident permanent. |
| [clanWarHeroContractV116](../../../app/game/systems/clanWarHeroContractV116.ts), `importWarHeroHunterV116` ; [heritageV152](../../../app/game/systems/heritageV152.ts), `receiveHeritageV152` | Projection militaire en lecture et legs entre parties ont des propriétaires séparés. | Aucun import militaire ne recrute ; aucun legs de nouvelle partie ne fabrique un héritier PNJ dans celle-ci. |

### Voisins ouverts : ni absents, ni fusionnés

Les révisions ci-dessous ont été relues comme sources de leurs branches. Leurs anciens tests ne deviennent pas des tests R6.

- **#269, `9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4`** : le [mentorat V25](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/acolytes-mentors-clan-v25.md) réserve de vrais participants, un mentor et une preuve récente. Un transfert préparé, une réserve ou suspension annule l'entraînement et libère la preuve ; soins et opération extérieure suspendent la validation. **La réservation n'interdit pas de lancer l'opération spatiale.** Au retour, reprise admissible ; après reload, exercice physique repris à son entrée, sans expérience fictive.
- **#284, `83f9fdc2942f3b44ffd5a0e81fd0e04698851519`** : la [réconciliation V26.1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/83f9fdc2942f3b44ffd5a0e81fd0e04698851519/docs/gameplay/reconciliation-maitrise-terrain-loyaute-v26.md) raccorde déjà les **six contrats**, leurs reçus, XP de coopération, débriefs et serment au combat. Une seule projection valide terrain et loyauté pour le même duo, la coque et la sortie. Les cartes, dialogues et cinématiques propres à chaque arc restent à produire.
- **#285, `d9ec4fa3a23149bab47498bc272b4db9bdbc8b55`** : les [soins V28](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9ec4fa3a23149bab47498bc272b4db9bdbc8b55/docs/gameplay/soins-rapatriement-compagnons-v28.md) ont des patients réels au bon poste ; [V29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9ec4fa3a23149bab47498bc272b4db9bdbc8b55/docs/gameplay/preparation-depart-compagnons-v29.md) conduit ensuite aux véritables commandes d'approche, amarrage, embarquement et retour. `refit.host` prime sur l'ancienne affectation. Le trajet d'interface ne paie ni ne sélectionne une autre coque. Une admissibilité historique conservée n'impose pas de racheter une alcôve après annulation.
- **#287, `069056e2215eb1cc529bd4b9c7820bfde98aa6d5`** : [atelier et volière](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) disposent de services et présences propres dans cette branche. Animal, machine et partenaire narratif gardent des règles distinctes. **#289, `2f659024b833d994e42acabacdb21b84a876d1d2`**, décrit des [captifs individualisés en Réserves](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/289) ; cette capture située ne devient pas automatiquement le destin de tous les disparus.

Le [programme narratif V2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4/docs/gameplay/acolytes-loyaute-heritage-narration-v2.md) conserve ses **20 arcs et 120 épisodes conçus**. La mention historique de trois à cinq missions dans une ancienne fiche ne réduit pas le programme ultérieur à six actes par partenaire. R6 approfondit les embranchements et raccords de ces histoires, sans créer quatre arcs concurrents.

## 2. Une identité, plusieurs engagements observables

Le dossier vivant distingue six questions : **qui est cette personne ; quel accord existe ; où est son corps ; à quoi s'est-elle engagée ; de quoi est-elle capable ; que sait-elle réellement ?** Les propriétaires natifs répondent à ces questions. Un panneau de quartier en donne une projection ; il ne possède ni un second personnage ni un état médical autonome.

L'identité combine campagne, identifiant stable et origine. Ne pas rapprocher deux individus par surnom ressemblant : les cohortes Saar-Kesh/Vek-Tar et Ka'rhek/Sa'keth ne sont pas des alias interchangeables. Un humain, un Amengi ou un synthétique autonome accepte une coopération dans ses propres termes. Un animal progresse par lien, soins et entraînement ; une machine reçoit un opérateur, des capacités et une calibration. Aucun de ces parcours ne devient un achat de personne.

L'accord mentionne rôle, durée éventuelle, risques connus, accès autorisés et possibilité de retrait. Il peut ouvrir un service au clan, une coopération temporaire ou une candidature à la triade. L'accès Blooded observé dans les commandes actuelles ne résout pas à lui seul tous les niveaux de commandement narratifs L-01 à L-10. Chaque engagement conserve ses conditions de campagne.

L'affectation désigne un hôte. L'installation désigne un aménagement réellement achevé. La présence désigne un acteur physiquement chargé au lieu admis. La disponibilité désigne son aptitude actuelle. Le déploiement lie l'individu à une sortie et une tentative. Ces faits peuvent diverger : quartier conservé pendant recherche, patient au poste médical, spécialiste temporairement engagé, accord actif mais réserve sans cabine.

Une place libre ne crée rien : capacités **7/13/19 personnes, joueur compris**, nouveaux habitats, pièces de service et huit salles historiques M022 ne donnent aucun occupant. Le coût d'extension reste un investissement matériel. Le refit prépare puis réserve des moyens ; il ne déplace pas immédiatement l'ancien résident. Une commande d'affectation attend les conditions réelles de finalisation et refuse un engagement incompatible.

La triade demeure le joueur et deux partenaires admissibles. Une aide scénarisée, une présence au conseil ou un portrait d'archives ne remplit aucun slot. Un rite explicitement solitaire conserve sa règle. Un compagnon facultatif ne devient pas une serrure obligatoire de la campagne principale : son absence ouvre une autre approche recevable ou une reprise, sans produire son aide hors champ.

## 3. Consentement, loyauté et autonomie en plusieurs actes

Le recrutement suit rencontre, proposition, preuve liée à une nouvelle sortie, décisions contextualisées et réponse finale. Accomplir la preuve donne le droit de poursuivre la conversation, pas l'accord de la personne. Le refus conserve les faits joués et les dépenses effectuées. Une nouvelle proposition exige une occasion recevable ; le même dialogue répété ne génère ni points de loyauté ni récompenses.

L'arc personnel utilise le programme à six contrats et ses interscènes. Chaque acte garde son objectif, ses participants, la tentative engagée, les preuves réellement ramenées et le débrief au lieu requis. Une réussite antérieure à l'engagement ne remplit pas rétroactivement une étape. Une sortie partielle conserve un témoin ou une trace admissible sans déclarer la mission achevée. Le retour ne devient pas une formalité : partenaire blessé, témoin absent ou preuve non remise peuvent différer la conclusion.

Confiance, respect et convergence décrivent des dimensions différentes. Sauver un partenaire peut accroître sa confiance sans résoudre son opposition à une exécution. Le savoir vient d'un fait observé, transmis ou reçu ; une faute commise hors de sa connaissance n'autorise pas une réaction omnisciente. Une rumeur peut ouvrir une question, pas une condamnation. Les cadeaux ne réinitialisent pas les engagements rompus ; les audiences et sanctions restent chez SYS-06.

Préserver les paliers V26 : candidat de maîtrise personnelle après deux, quatre puis six débriefs valides ; absence de débrief, aucun palier supplémentaire. Au combat, **max(maîtrise terrain 0–4, loyauté 0–3) + serment confirmé 2**, plafond **6**. Une maîtrise terrain peut exister avant l'acceptation d'un arc. La projection est figée pour la sortie, reprise comprise ; une conversation ne modifie pas rétroactivement les frappes déjà jouées.

La conclusion peut être un serment, une indépendance respectueuse ou une suspension motivée. `independent` conserve histoire et XP recevables sans bonus de triade ni affectation forcée. Le serment n'achète ni obéissance absolue, équipement signature, rang ou accès à une propriété privée. Un ordre incompatible déclenche refus situé, explication brève et alternative réalisable : couvrir la retraite, conserver le témoin ou rejoindre le point sûr. La personne ne disparaît pas instantanément de la scène.

Les engagements sont revalidés au départ et au règlement. Un praticien en intervention atteint d'abord une pause sûre ou une relève confirmée ; il ne quitte pas son patient parce qu'un briefing réclame son slot. Le mentor V25 reste soumis à ses propres règles d'annulation et suspension. La fidélité ne permet aucun double emploi entre poste, exercice, transport et combat.

## 4. Blessure, disparition, captivité et secours

Les [politiques SYS-07](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) restent propriétaires de la gravité et du décès autorisé. À terre n'est pas mort ; absent n'est pas captif. Le règlement natif peut constater `missing` après abandon de l'extraction. R6 ajoute une enquête raccordée : dernière position connue, source de l'information, traces persistantes et éventuelle preuve de capture. Un témoignage incomplet ne révèle ni prison exacte ni identité de ravisseur.

La captivité exige une capture confirmée dans le mode concerné. Le captif conserve son identité, état vital, gardien, lieu et restrictions connus. Une offre de rançon non authentifiée ne libère personne. La délivrance nécessite accès, ouverture effective, sécurisation et capacité de déplacement ou portage. La sortie du geôlier ne prouve pas encore l'arrivée dans un navire ; chaque passage conserve le corps et ses contraintes.

Le secours peut réussir partiellement : cage ouverte mais route bloquée ; blessé stabilisé mais extraction différée ; témoin ramené sans le partenaire. Ces résultats persistent avec un point sûr explicite. Une coupure reprend le dernier état confirmé ; elle ne repose pas la victime saine à son quartier. Les détours doivent être possibles avec la charge réelle, les sas, échelles et dimensions de l'espèce. Le retour peut demander un autre véhicule ou un second transport.

V28 conserve ses deux prestations natives : **60 marques, missing vers recovering ; puis 20, recovering vers ready**, deux intentions et états attendus distincts. Leur reçu prouve la prestation prévue, pas une opération de libération jouée manuellement. Un réserviste peut être admis temporairement au clan sans recrutement neuf ni alcôve. Un patient reste visible même sans argent ; un poste occupé le suspend ou l'oriente sans effacer son corps. Les chiens utilisent leur infrastructure propre.

Après les soins, V29 évalue les autres conditions : accord, bonne coque, installation, absence de refit incompatible et disponibilité de la mission. La personne peut être médicalement prête tout en restant en réserve. Une échéance historique conserve sa priorité qualifiée ; la guérison ne rappelle pas un héros parti. La mort n'est inscrite que par la politique et le propriétaire compétents, avec conséquence adaptée au mode, jamais par expiration arbitraire d'un compteur d'absence.

## 5. Départ, relève et réception durable

Le [contrat SYS-16](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) garde la chronologie, les préavis et les représentants distincts. Un départ volontaire ou historique peut fermer l'emploi opérationnel tout en conservant archives, témoignages et amitié. La vérité de continuité et la connaissance du joueur restent séparées : apprendre un rappel ne révèle pas automatiquement une mort future. Aucun personnage décédé n'est ramené par un chargement de cabine ou une visite mémorielle.

Un membre de la même tribu peut poursuivre une vengeance ou demander des preuves. Il possède identifiant, corps, voix, valeurs, disponibilité et accord propres. Une parenté biologique inconnue reste inconnue ; un lien original est annoncé comme invention du jeu. Le nouveau venu peut refuser la vengeance ou la coopération, sans annuler l'histoire du précédent. Son équipement, XP et serment ne sont pas copiés. Le legs V152 entre parties reste un autre mécanisme.

Toute remise de personne, garde ou bien entre propriétaires suit le [protocole transversal R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) : réservation source, preuve de passage, validation destinataire, **effet et reçu dans une même écriture locale durable**, puis acquittement et clôture source. Il n'existe aucune transaction globale implicite entre campagne, guerre et monde. Un projet d'arrivée n'accorde ni crédit, objet, lit occupé, patient délivré ou acteur supplémentaire.

Si l'acquittement se perd après réception, la source reste indisponible : pas de restitution du corps, remboursement ou second original. La reprise relit le reçu et reconnaît l'effet déjà durable sans exiger un second consentement ni rejouer l'escorte. Seule une opération non appliquée revalide les conditions actuelles avant nouvel essai. Une révision concurrente suspend la mutation concernée ; elle ne rembobine pas les faits déjà acquis. Le retour est un nouveau trajet et une nouvelle réception, jamais l'annulation fictive d'une livraison réussie.

Conserver les versions futures brutes et refuser leur mutation. Les anciennes sauvegardes n'inventent aucun décès, captif, contrat de loyauté ou consentement absent. Les caches bornés restent bornés ; un reçu durable au propriétaire protège l'opération reconnue, sans promettre une immunité générale contre toute restauration externe.

## 6. Quatre parcours originaux en six phases

Les noms ci-dessous désignent des situations de conception, pas de nouveaux personnages. Chaque terminal ferme le parcours concerné ; il n'arrête pas nécessairement la vie du partenaire.

### A — L'accord au quai

| Phase | Déroulé, embranchement et retour observable |
| --- | --- |
| Découverte | Un contact déjà identifié propose une coopération limitée après un incident au quai. Son statut reste visiteur ; l'alcôve libre ne lui est pas attribuée. |
| Préparation | Le joueur accepte la preuve demandée et ses limites. Une ancienne chasse ne compte pas. Refuser laisse le contact libre et les ressources intactes hors dépenses déjà réelles. |
| Traversée | La nouvelle sortie traverse un accès bas et un sas. Un chargement trop encombrant impose détour ou dépôt ; l'accompagnant temporaire ne devient pas membre de triade permanent. |
| Rencontre | Au poste convenu, chacun répond sur risques et rôle. Accord final : réserve. Désaccord : coopération close, preuve historique conservée, aucun recrutement par insistance. |
| Conséquence | Le refit réserve place et moyens à l'hôte choisi ; coupure avant écriture, aucun paiement ; après écriture, même opération reprise sans second débit. |
| Retour | Au bon quai, les travaux terminés autorisent l'affectation, puis l'embarquement admissible. Une autre coque ou un service occupé conserve le refus explicite ; le retour reste physique. |

### B — La dette qui divise

| Phase | Déroulé, embranchement et retour observable |
| --- | --- |
| Découverte | Dans un acte du programme existant, le partenaire apprend qu'un témoin pourrait éclairer sa dette. Il sait uniquement ce qui lui a été transmis. |
| Préparation | La triade et le contrat sont validés ; objectif secondaire : ramener le témoin vivant. Une obligation de soin ou un lease étranger empêche ce déploiement. |
| Traversée | Deux voies opposent rapidité et protection du témoin. Une retraite garde une trace reçue, mais n'accorde ni acte terminé ni XP de débrief. |
| Rencontre | Le partenaire refuse une exécution incompatible et couvre un repli praticable. Le joueur peut écouter, rompre l'accord ou différer ; aucun cadeau n'efface la décision. |
| Conséquence | Le résultat authentique et l'extraction précèdent la conclusion aux archives. Un reçu déjà écrit est reconnu après coupure ; aucune deuxième chasse n'est fabriquée. |
| Retour | Le débrief devient un jalon de l'arc. Au dernier acte seulement, serment recevable ou indépendance ; les cinq autres étapes ne sont pas sautées par ce seul cas. |

### C — Le partenaire absent

| Phase | Déroulé, embranchement et retour observable |
| --- | --- |
| Découverte | Après une extraction incomplète, le quartier reste réservé et vide. Une dernière trace ouvre la recherche ; le journal dit disparu, sans annoncer captivité ou décès. |
| Préparation | L'équipe rassemble accès, soins, porteur et capacité de retour. Le coût annoncé distingue opération manuelle et prestation native V28 ; aucune rançon spéculative n'est payée automatiquement. |
| Traversée | La recherche traverse un relais puis une détention confirmée. Une fausse piste conserve les observations utiles ; le captif réel reste à son lieu tant qu'aucune délivrance n'a eu lieu. |
| Rencontre | Une ouverture réussie libère la contrainte locale ; blessure et charge imposent une sortie lente. Route perdue : refuge qualifié et secours suspendu, sans téléportation au navire. |
| Conséquence | Le poste reçoit réellement le patient et écrit admission plus reçu. Acquittement perdu : source bloquée et reprise par lecture ; pas de second corps ni second prix. |
| Retour | Traitement puis contrôle d'aptitude. Le patient peut refuser un prochain déploiement ou rester en réserve. Le quartier redevient actif seulement selon l'affectation et la présence vérifiées. |

### D — Le nom transmis

| Phase | Déroulé, embranchement et retour observable |
| --- | --- |
| Découverte | Un départ confirmé ferme une disponibilité. Un témoignage reçu peut ensuite établir un décès ; une simple absence laisse la question ouverte. |
| Préparation | Archives et objets confiés sont inventoriés. Le joueur choisit mémoire, remise autorisée ou conservation légitime ; une copie documentaire n'est pas l'original de l'arme. |
| Traversée | Un représentant original de la même tribu rejoint un lieu de rencontre par son propre trajet. Sa provenance n'affirme aucune parenté canonique nouvelle. |
| Rencontre | Il demande une preuve et expose son objectif. Il peut refuser la vengeance ou l'offre d'aide ; le souvenir du précédent ne vaut pas son consentement. |
| Conséquence | Une remise autorisée écrit destinataire, garde et reçu. Après panne, l'original déjà reçu reste indisponible à la source ; une scène mémorielle ne le duplique pas. |
| Retour | Le nouvel accord, s'il existe, ouvre sa réserve et son histoire propres. Son refus clôt dignement la rencontre ; ni cabine, XP, rang ou serment du prédécesseur n'est hérité automatiquement. |

## 7. Mise en scène, espace et sons à produire

Chaque parcours demande des assets distincts. **Au quai** : visiteur séparé du résident, mains ouvertes lors de l'accord, chantier visible puis alcôve terminée ; sons de verrou et d'atelier, aucune fanfare de recrutement avant reçu. **La dette** : regards vers le témoin, interruption d'un geste agressif et position de couverture compatible avec l'arme réellement portée ; dialogue de refus court, réponse alliée et ambiance maintenue pendant la décision.

**Le secours** exige silhouettes à terre, blessure lisible sans confondre décès, contrainte ouverte, aide et portage selon anatomie. Les collisionneurs, pivots, prises, sas et aires de dépôt doivent permettre le chemin joué. Respiration, appels localisés, effort du porteur et signal médical suivent la présence ; aucun cri provenant d'un avatar absent. **La relève** demande départ, place vide, archive consultable puis démarche et voix distinctes du représentant. Le même rig peut être partagé techniquement sans effacer l'identité visuelle.

Prévoir variante fauteuil ou appui, hauteur d'une créature, manipulations humaines, protection d'un synthétique et comportement animal sans leur imposer une cinématique Yautja universelle. Les silhouettes, sous-titres, pictogrammes et contrastes doivent indiquer accord, refus, blessure et disponibilité sans dépendre uniquement de la couleur ou de l'audio. Clavier, manette et tactile conservent annulation, focus et distance d'interaction.

Les armes et tactiques déjà raccordées par V27 ne certifient pas les gestes individuels ou assets 1:1. L'interface donne une raison concrète de refus et le lieu d'action : « aux soins du clan », « travaux sur cette coque », « partenaire encore sur le terrain ». Elle ne montre ni nom de writer, clé de reçu ou identifiant technique au joueur. Les preuves visuelles futures devront montrer déplacement, interaction et reprise, séparément des résultats de validation documentaire.

## 8. Production : douze tâches ordonnées

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS04-R6-01 | P0 | Fixer identité, propriétaires et axes d'engagement | Aucune | Catalogue sans acteurs créés ; sources main et branches séparées ; SYS04-QA-R6-001. |
| SYS04-R6-02 | P0 | Raccorder rencontre, preuve nouvelle et consentement final | SYS04-R6-01 | Refus et accord conservés ; aucune ancienne chasse recyclée ; SYS04-QA-R6-002. |
| SYS04-R6-03 | P0 | Réconcilier affectation, installation et départ V29 | SYS04-R6-02 | Bonne coque, aucun second paiement, aucune place recrutante ; SYS04-QA-R6-003. |
| SYS04-R6-04 | P0 | Revalider mission, service et mentorat aux transitions | SYS04-R6-03 | Ni double emploi ni interdiction spatiale ajoutée à V25 ; SYS04-QA-R6-004. |
| SYS04-R6-05 | P1 | Approfondir les six actes et leurs débriefs sans dupliquer V26 | SYS04-R6-04 | Ordre et XP prouvés ; plafond combiné six ; SYS04-QA-R6-005. |
| SYS04-R6-06 | P1 | Produire refus situés, faits reçus et indépendance | SYS04-R6-05, SYS12-R2-03 | Aucun savoir omniscient ni serment imposé ; SYS04-QA-R6-006. |
| SYS04-R6-07 | P0 | Raccorder recherche, capture attestée et délivrance physique | SYS04-R6-04, SYS07-R3-05 | Missing reste distinct ; corps et portage continus ; SYS04-QA-R6-007. |
| SYS04-R6-08 | P0 | Réconcilier admission, soins et aptitude au départ | SYS04-R6-07, SYS07-R3-06 | Deux soins distincts, patient unique, ready sans embarquement automatique ; SYS04-QA-R6-008. |
| SYS04-R6-09 | P0 | Qualifier effet durable, reçu, acquittement et reprise | SYS04-R6-03, SYS04-R6-08 | Acquittement perdu sans restitution source ni second consentement ; SYS04-QA-R6-009. |
| SYS04-R6-10 | P1 | Relier départs et représentants distincts aux accords | SYS04-R6-06, SYS04-R6-09, SYS16-R4-08 | Histoire conservée, aucun clone ou legs automatique ; SYS04-QA-R6-010. |
| SYS04-R6-11 | P2 | Produire les quatre parcours et leurs gestes accessibles | SYS04-R6-08, SYS04-R6-10 | Vingt-quatre phases, refus et retours visibles ; isolation des modes ; SYS04-QA-R6-011. |
| SYS04-R6-12 | P2 | Qualifier migrations, graphes et reprises sur les raccords produits | SYS04-R6-09, SYS04-R6-11 | Douze recettes exécutées ultérieurement sur SHA, limites consignées ; SYS04-QA-R6-012. |

## 9. Qualification et limites de cette passe

Les douze identifiants complets `SYS04-QA-R6-001` à `SYS04-QA-R6-012` sont dans le [manifeste](SYS04-SCENARIOS-R6-20261208.json), tous **not-executed**. Le contrôle R6 vérifie forme, références, unicité, dépendances et sorties des graphes. Il ne valide ni une fusion des voisins, navigateur, build, rendu artistique, équilibrage ou scène jouable.

Les graphes décrivent des issues et conditions, sans remplacer les propriétaires natifs. Un terminal ferme un cas ; son acteur peut poursuivre une autre histoire. Une recette future doit identifier révision du code, état initial, commande réelle, écriture confirmée et résultat visible. Les anciennes preuves restent attachées à leur révision. Aucun compte de tests cité par une PR n'est présenté comme une nouvelle exécution dans ce lot.
