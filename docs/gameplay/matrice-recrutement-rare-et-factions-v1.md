# Recrutement, unités rares et disponibilité selon les factions — matrice de conception V1

> **Statut : SPECIFICATION / catalogue d'offres NON connecté au runtime.** Ne constitue pas un déblocage, un système marchand ni une capacité de recruter un personnage canonique dans la campagne. À raccorder seulement après vérification de sources, sauvegarde et QA.

## A. Règle structurante : honneur, mandat et réseau renégat

Les **trois voies de recrutement** sont des politiques de permission contextualisées, **pas** trois races de Yautja :
- **Chasseur (hunter)** : recrutement classique avec réputation locale, rang, rites de chasse et accord de clan. Des chasseurs de clans différents peuvent refuser malgré un rang élevé.
- **Enforcer** : rôle d'application du code et des décisions du clan. Seuls une **mission d'autorité**, un **mandat nominatif en cours de validité** et une déclaration judiciaire compatible autorisent des unités officielles ; aucun masque Enforcer ne transfère ce droit.
- **Bad Blood** : réseau de chasseurs ayant rompu le code, dangereux et non automatiquement loyaux les uns aux autres. Accès par **rupture réellement constatée** et recherche de contact clandestin ; la négociation implique risque, conflit, dette ou trahison, pas une boutique publique sur le monde natal.

**Le statut juridique ne se résume pas à la voie choisie.** Le code existant utilise JusticeDeclaration = recognized / conditional / accused / exiled / bad-blood. Ainsi, accused peut être innocent et chercher à prouver son innocence ; exiled peut être un banni sans actes Bad Blood ; conditional peut avoir un droit provisoire ; un chasseur honorable ne devient Enforcer qu'avec mandat.

## B. Types de déblocage et conséquences

| Mode | Justification | Déclencheur légal/narratif | Paiement possible ? | Borne et sécurité |
| --- | --- | --- | --- | --- |
| Accord d'Acolyte | Relation maître-élève consentie | maître et jeune concernés, épreuve, rang | frais de formation/équipement seulement | pas d'acquisition de personne ; progression par chasse |
| Service de spécialiste | Contrat de mission | contrats réussis, place physique, rôle disponible | honoraires/service du contrat | une seule affectation par individu |
| Elite « original » | Reconnaissance d'un chasseur vétéran original | plusieurs quêtes + duel admissible + haut rang + confiance | logistique d'installation facultative | identité unique, puissance bornée |
| Chasseur canonique vivant | Personnage préexistant d'une œuvre | validation période, continuité, survie, volonté, position, source | **jamais** un achat simple du personnage | généralement rencontre/mentor/allié temporaire ; éventuel service unique |
| Enforcer | Mandat officiel | justice reconnue + juridiction + enquête/traque reconnue + mandat actif | coût d'équipement/solde de service | révocation, devoir, loyauté au code |
| Renégat Bad Blood | Pacte clandestin | déclaration bad-blood + contact + prix de l'accord + confiance | ressources, service, butin pacté | trahison et conflit internes ; pas d'Enforcer actif en même temps |
| Animal | Transfert de garde/élevage ou adoption | chenil/soins/droit du gardien | achat de soin/équipement/adoption si légitime | pas de nouveau sujet via duplicata ID |
| Unité tactique Clan War | Formation/équipe déjà disponible | recrutement réel, coût AP/RAV, temps de déploiement | ravitaillement réel | même unité et équipement dans tous les modes |

## C. Recrues originales *déjà présentes* : ne jamais les revendre comme « rares »

Les noms et conditions ci-dessous existent **dans clanShipOperations.ts sur main** ; les conserver avec leurs identifiants. Ce tableau documente les prérequis, il ne confère pas d'accès supplémentaire.

| ID stable | Poste d'origine | Preuve exigée par l'existant | Evolution proposée (sans court-circuit) |
| --- | --- | --- | --- |
| ash-scar | vétéran des exercices | ship-training-circuit | devenir mentor d'Acolyte, tests de formation ; pas un gladiateur achetable |
| star-watch | navigatrice | field-ice-route | module de navigation avancée ; ne pas doubler une route sans preuve |
| iron-claw | armurier | ship-armory-audit | armurerie et compatibilité des pièces modulaires ; ne pas vendre des pièces non sourcées |
| cold-trace | pisteur/archives | field-jungle-survey | pisteur des expéditions, limites d'intel, rôle de mentor |
| black-suture | soins | ship-triage-route | soins d'équipe, chenil, récupération après mission |
| threshold-guard | confinement | ship-seal-check | sécurité de hangar et contrôle de captifs suivant code |
| lance-fendue | vétéran narratif | accord secondaire dans companionResidence.ts, étapes et consentement | slot *élite originale potentielle*, mais aucun nouvel unlock automatique |

Les six PNJ clan sont déjà recrutés via un droit individuel existant et doivent ensuite être enregistrés dans le réseau des quartiers. Leur présence en réserve ne signifie pas un bonus opérationnel. Les contacts d'animaux Brèche, Silex, Rhazor suivent leurs propres scènes et ne deviennent pas des combattants Yautja.

## D. Candidatures **rares** issues du catalogue : filtres obligatoires

Le dépôt possède de nombreux noms dans app/game/catalogueRoster.ts / app/game/hunterLore.ts, dont des « Enforcer », « Bad Blood », chefs de clan et personnages de films. Le fait qu'un nom soit dans le roster, ou qu'une tenue NECA/PHG soit dessinée, **n'est ni une preuve de survie ni une autorisation de recrutement**.

| Famille candidate (à sourcer) | Exploitation proposée | Pourquoi un accès permanent n'est pas automatique |
| --- | --- | --- |
| Enforcer Predator et homologues de comics | acteur d'une enquête, renfort de mandat, spécialiste temporaire ; devenir unité elite uniquement si contexte vérifié | autonomie, droit de juridiction, chronologie et continuité |
| Bad Blood Predator de comics | ennemi, patron de réseau, contrat de circonstance, adversaire du Tribunal | hostilité et loyauté incompatibles avec une escouade ordinaire honorable |
| Chefs de clan, Elders et rois | patron, mentor, donneur de rite, allié ponctuel | un chef ne devient pas subordonné permanent après un paiement |
| Chasseurs des films morts à l'écran | archives du biomask, reconstitutions, The PIT, **ou recrutement d'un héritier/compagnon de tribu ORIGINAL à identité distincte** | le personnage canonique ne ressuscite pas ; parenté/héritage original doit être signalé, vengeance soumise au code |
| Chasseurs vivants et libres d'une œuvre sourcée | pacte ou mission unique possible après examen | continuité, distance, caractère, présence et motivation à prouver |
| Unités NECA / skins PHG originaux | variantes/archétypes inspirés, si source licenciée et identité certifiée | la figurine ou la cosmétique ne prouve pas une existence distincte |
| Unités originales du jeu (nouveau roster) | recrutement commun/spécialiste/élite selon arborescences | doivent avoir ID unique, source originale, classe et gameplay validé |
| Personnages de peuples non-Yautja et synthétiques | soutien, contact narratif ou équipage si scenario le justifie | règles propres à l'espèce ; ne pas les déclarer « Acolytes Yautja » |

### Dossier obligatoire pour *chaque* personnage existant envisagé

Identité stable, nom et alias, œuvre/édition, scène/page/niveau, continuité, date/planète, statut vivant/mort/incertain, motivation, clan, rôle, rang, espèce, relations, droit de contrat, voie d'accès, quête liée, point d'entrée physique, dialogues, type de service (permanent/temporaire/mentor), limites d'IA, équipement et assets, preuve 1:1, retour vers sauvegarde. **Si un champ narratif critique manque, état : SOURCE A VERIFIER, aucune offre active.**

## E. Fiches d'offres de conception (exemples originaux, non branchés)

Les fiches suivantes sont **propositions de gameplay originales**, pas des personnages du canon ni des achats déjà implémentés. Les coûts sont à équilibrer ultérieurement et restent volontairement non chiffrés.

| ID de design | Unité | Voie | Déblocage | Rôle / limites |
| --- | --- | --- | --- | --- |
| RECR-HUN-YOUNG-01 | Acolyte des pistes | Hunter | rang jeune Blooded requis pour devenir mentor, exercice de piste, accord du jeune et quartier libre | reconnaissance, bonds de progression |
| RECR-HUN-BLOOD-02 | Chasseur Blooded du clan | Hunter | rite homologué, réputation du chef et contrat de chasse achevé | combattant polyvalent, pas plus puissant qu'un Elite |
| RECR-HUN-ELITE-03 | Vétéran du passage de lave | Hunter | rang Elite, campagne de chasse volcanique, défi/consentement, service rendu | unité unique de choc, réserve et usure |
| RECR-HUN-KEEPER-04 | Maître-chenil | Hunter ou neutre autorisé | épreuve de soin et restitution de l'animal, lieu CITY-28 accessible | réduit temps d'entraînement ; n'est pas soldat |
| RECR-ENF-TRACK-01 | Traqueur Enforcer | Enforcer | mandat actif, affaire judiciaire, déclaration recognized, poste de sécurité | capture et enquête à charge/décharge |
| RECR-ENF-WARDEN-02 | Gardien judiciaire | Enforcer | rang reconnu, mandat territorial et place au sas | confinement, logistique de transport |
| RECR-ENF-INTERCEPT-03 | Intercepteur Enforcer Elite | Enforcer | mandat avancé, capture sans infraction, raid légal terminé, quartier spécial | rare, interdiction d'attaquer une cible non déclarée |
| RECR-BB-SCOUT-01 | Eclaireur du réseau paria | Bad Blood | déclaration bad-blood + contact clandestin + mission de confiance | furtivité, refuse discipline du clan |
| RECR-BB-RAIDER-02 | Pilleur d'avant-postes | Bad Blood | contrat de contrebande prouvé, base/refuge, approvisionnement | puissant mais brutal et peu discipliné |
| RECR-BB-ELITE-03 | Vétéran renégat Elite | Bad Blood | long arc de faction, duel de pouvoir, pacte révocable, ressources | unité rare, fort risque de trahison et lourde logistique |
| RECR-NEUT-TECH-01 | Mécanicien indépendant | Service neutre | service rendu, atelier/localisation validés | maintenance sans accès aux secrets de clan |
| RECR-NEUT-HANDLER-02 | Soigneur de montures | Neutre ou clan | épreuve de terrain, écurie physique et équipement adapté | soin/entrainement, pas combattant de guerre |

**Attention** : ces IDs doivent rester en documentation tant qu'ils ne sont pas reliés à de vrais PNJ/contrats/visuels et vérifiés. Les factions ne sont pas des espèces ; le nom décrit leur **employeur, rôle et position sociale**, non une morphologie nouvelle.

## F. Matrice de droits attendus (cette matrice est une proposition à implémenter)

| Statut juridique | Services Hunter officiels | Mandat et achats Enforcer | Réseau Bad Blood | Marchands neutres |
| --- | --- | --- | --- | --- |
| recognized | oui après rang/quête/clan | oui **avec mandat actif ET compétence** | non par défaut | selon juridiction et réputation |
| conditional | sous clauses de tribunal | non jusqu'à autorisation explicite | non | selon autorisation locale |
| accused | filtré/suspendu selon mandat et lieu ; **pas présumé coupable** | pas de nouvelle habilitation tant que l'affaire non régularisée | non automatique | possible selon juridiction |
| exiled | généralement refus par les institutions d'origine ; exception narrative | non | **non automatique** | selon portée de l'exil |
| bad-blood | non par défaut | non | oui **avec contact et preuve**, jamais automatique | selon risque, pression et juridiction |

La matrice n'altère pas les mécaniques juridiques existantes. Les cas « conditional » et « accused » doivent être revus dans une quête de recours et le contexte des territoires. Les origines de personnages et l'appartenance de clan peuvent introduire des clauses supplémentaires, jamais moins strictes que le contrôle légal.

## G. Perte de droits et exemples d'histoires

1. **Un Enforcer perd son mandat** : aucune nouvelle unité officielle ; les employés d'autorité déjà engagés retournent au commandement ou suspendent leur poste. Un véhicule officiel est rendu ou immobilisé selon le contrat, pas détruit depuis la sauvegarde. Le journal garde le reçu d'acquisition.
2. **Un chasseur est accusé à tort** : les commerces militaires officiels peuvent suspendre leurs contrats, mais la quête permet enquête et audience ; il ne devient pas Bad Blood par présomption.
3. **Un exilé fuit vers une station** : accès neutre conditionnel, pas de troupe renégate gratuite ; une autre série de décisions peut mener à la voie Bad Blood, ou à la réhabilitation.
4. **Bad Blood gagne la confiance d'un paria** : l'unité peut l'aider sur une seule mission, exiger un prix/pacte, fuir si maltraitée ; le réseau n'obéit pas automatiquement au joueur.
5. **Un Elder rencontré sur une planète** : peut certifier un rite, livrer une quête, participer à une chasse d'exception ; pas de transfert permanent de sa hiérarchie au joueur.
6. **Un personnage de film décédé** : le biomask et l'enregistrement de sa mémoire peuvent déclencher une quête de vengeance, voire un hommage dans The PIT ; **jamais** un PNJ vivant réapparu sans explication de continuité.

## H. Preuves à conserver pour les futurs lots

- Pour chaque unlock : source exacte, conditions rencontrées, acteur réel, minute/mission/étape, droit signé ou capture d'accord, wallet avant/après, reçu et statut de réserve, slots utilisés, lease avant/après, retour, QA.
- Pour chaque branche : déclaration issue de justice.ts, état des mandats/affaires, réponse d'accès par marché, raison de refus, cohérence des factions, suspension/réhabilitation.
- Pour chaque personnage de franchise : **identité et continuité d'abord**, sprite/voix/anim seulement ensuite, validation 1:1 à part.
- Tests de non-régression obligatoires sur companionResidence.ts, clanShipOperations.ts, huntingHoundsV147.ts, mobility/ledger.ts, mountsV153.ts, justice.ts, honorTribunalV147.ts et save.ts.

Document de référence principal : [Écosystème de propriété et personnalisation V1](ecosysteme-propriete-recrutement-personnalisation-v1.md). Plan de production détaillé : [CSV de 83 tâches](plan-production-ecosysteme-v1.csv).

## I. V2 — Héritiers et loyauté de tous les compagnons

### Révision essentielle des candidats décédés

La mort confirmée d'un Yautja connu peut ouvrir une **quête d'héritier original** :
1. Référence historique sourcée (œuvre, scène, continuité et issue).
2. Nouvel individu inédit (`successorId`), issu de la **même tribu si le lore le permet**, ou associé par vœu de chasse/rite, sans affirmer une parenté biologique inconnue.
3. Recrutement conditionnel : rumeur, entretien, premier contrat, confiance de clan, puis série de quêtes personnelles.
4. Motif variable : vengeance fondée sur la preuve, restitution de biomask, réparation d'une faute, récupération d'armes, protection des survivants, reconnaissance de l'adversaire qui a gagné loyalement.
5. Issue non prédéterminée : serment de chasse, partenaire indépendant, lien brisé, poursuite criminelle, condamnation ou réhabilitation si les conditions réelles l'autorisent.
6. L'original **ne revient pas à la vie** dans la campagne. Son look n'est pas copié à 100 % : l'héritier garde silhouette, voix, visage, rang et marques propres.

### Quêtes personnelles inspirées du principe des missions de loyauté Mass Effect

Toutes les **recrues Acolytes originales** et tous les **compagnons nommés réellement recrutables**, y compris les figures sourcées encore vivantes, obtiennent des arcs originaux d'au moins six étapes conçues : piste personnelle, devoir de clan, chasse problématique, désaccord, résolution par mission/duel, épilogue. Pour un vétéran, parler de **compagnon** plutôt que « novice » ; pour les chiens, utiliser le lien animal existant et non des dialogues humains.

**Conséquence d'alignement** : un Enforcer sous mandat n'est pas tenu d'aider à la vengeance hors code ; un Bad Blood peut offrir une vengeance clandestine mais n'obtient pas une loyauté éternelle ; un Chasseur peut considérer qu'une proie mortelle vaincue loyalement mérite le respect. L'exil ou l'accusation ne sont pas un statut Bad Blood automatique.

**Catalogues** : [8 héritiers](arcs-heritage-v2.json), [12 compagnons/Acolytes](arcs-loyaute-compagnons-v2.json), [index](acolytes-quetes-loyaute-v2.json) et [bible complète](acolytes-loyaute-heritage-narration-v2.md). Tous les arcs ont le statut **design-only** : les détails de provenance devront être confirmés avant intégration.
