# V263 — artisans de la Forge et opérateurs du Hauler

La [suite V265 sur la disponibilité](freeroam-utility-availability-v265.md)
raccorde l’accès aux mêmes postes depuis leurs fiches au Garage et précise
les acquisitions encore à venir. Les sources et reçus V263 ci-dessous gardent
leur portée historique.

Ce lot donne une présence, des gestes coordonnés et une interaction utilisable à
deux artisans de la Forge mobile et à deux opérateurs du Grand Trophy Hauler,
depuis le **comptoir physique du garage**. La Forge utilise les opérations
payantes déjà possédées par le registre de mobilité. Le Hauler effectue un
contrôle demandé de ses treuils à vide. Il ne reçoit aucun trophée et ne débloque
pas son service d’extraction.

Les deux PNG V261 sont réutilisés sans changement. Leur statut reste
`generated-unvalidated`. Les quatre travailleurs sont des personnages
originaux composés avec les corps modulaires natifs existants ; aucune nouvelle
anatomie ni identité canonique n’est prétendue. Les équipages en déplacement,
l’acquisition du véhicule atelier et l’extraction Colossus restent hors de ce
lot.

## Contrat vérifié dans les sources

| Source | Contrat utilisé |
| --- | --- |
| `systems/mobility/catalogue-source/21-30.json` | Forge : un conducteur et deux artisans ; réparation, recharge, atelier ; immobilité pendant le travail. |
| `systems/mobility/catalogue-source/11-20.json` | Grand Trophy Hauler : un pilote et deux opérateurs ; treuils, stabilisation, extraction après un premier trophée de classe Colossus. |
| `systems/mobility/catalogue.ts` | `grand_trophy_hauler` est un service de clan encore `catalogue-only`. Il est distinct de `trophy_carrier`, qui possède déjà son service jouable. `mobile_forge` n’est pas accordé par l’ouverture du panneau. |
| `systems/mobility/ledger.ts` | `mobilityServiceQuote` et `actMobility` détiennent prix, propriété, révision, ressources, réparations, recharges et modules. Une réparation ne recharge pas le véhicule. |
| `systems/mobility/chassisV21.ts` | `ownedChassisV21` conserve le numéro du châssis choisi, y compris un second exemplaire acheté ou l’épave restaurée. |
| `MobilityGarage.tsx`, `GameClient.tsx` | Le garage transmet son writer existant ; le comptoir, les déplacements actifs, les checkpoints et la persistance restent sous leurs gardes natives. |
| `homeworldVillageServiceNpcsV115.ts`, guide culturel | Des artisans de la Roche Chaude et des rôles de forge/portage existent dans les communautés du projet. Les noms de rôle de ce lot décrivent cette équipe originale, sans créer une caste universelle ni un personnage canonique. |

La « recharge » proposée ici est celle du **véhicule présenté**, conformément au
registre. Les munitions, la recharge du Plasma Caster, le buff de mission, le
déploiement de la carapace, les bras de forge mobiles et les tourelles n’ont pas
été ajoutés par analogie avec les capacités de conception du catalogue.

## Qui fait quoi, et à partir de quelle information

| Opérateur original | Corps natif existant | Tâche locale | Information reçue et limite d’autorité |
| --- | --- | --- | --- |
| Artisan des assemblages | Classic | Prise sur le bord de l’enclume et son support ; contrôle des assemblages après une réparation ou une pose de module confirmée. | Demande présentée au comptoir, accusé de service et signal de son partenaire. Il n’accorde ni pièce, ni argent, ni châssis. |
| Artisan de l’outillage | Elder | Prise sur les deux outils rangés à droite du creuset et contrôle de leurs supports pendant le service confirmé. | Même demande locale et outils à portée. Leur dessin ne prouve pas une fonction de commande électrique ; le corps Elder ne lui attribue aucune autorité de rang supplémentaire. |
| Opérateur des chaînes | Feral | S’abaisse, prend la chaîne et son attache existantes, contrôle la retenue puis relâche. | Ordre de contrôle local et plateforme visiblement vide. Il ne connaît aucun trophée distant. |
| Opérateur des ancrages | Huntress | S’accroupit près du treuil arrière, prend ses attaches visibles et vérifie le relâchement de son partenaire. | Attache à portée et signal de coordination. Il ne valide ni une classe Colossus, ni un itinéraire, ni un transfert d’inventaire. |

L’équipe de la Forge est rattachée, pour cette scène originale, aux Artisans de
la Roche Chaude. Le Hauler accueille une équipe de portage du clan sans identité
canonique nommée. Les choix de corps distinguent quatre silhouettes disponibles ;
ils ne définissent pas une fonction culturelle obligatoire selon le sexe, le
gabarit ou l’âge.

La machine à états sépare la demande du mouvement : attente, prise des appuis,
travail coordonné, vérification puis relâchement. Le deuxième opérateur intervient
avec un léger décalage. Les pieds restent plantés ; les opérateurs se baissent
avant de tendre les mains vers un treuil bas et relâchent avant de se relever.
L’image native des chaînes et des tiges reste immobile : la scène représente
leur manipulation et leur contrôle à vide, pas un levage mécanique animé.

## Transactions et cycle de vie

`homeworldUtilityWorkV263.ts` obtient un devis par `mobilityServiceQuote`, puis
exécute **en lecture seule** le reducer natif `actMobility` pour vérifier les
conditions et calculer l’état attendu. Cette prévision ne touche pas la
sauvegarde et n’appelle pas le writer.

Le bouton de confirmation transmet la commande exacte au writer du garage.
Les gestes payants commencent uniquement si l’accusé contient le registre natif
attendu, avec le même propriétaire, la révision suivante et le bon châssis. Les
objets sont comparés indépendamment de l’ordre de leurs clés. Un accusé
incohérent bloque une nouvelle opération ; un refus conserve la commande exacte
pour réessayer. Toute modification du devis, du solde, du propriétaire ou de la
révision invalide cette reprise. Deux clics dans la même pile d’événements ne
peuvent pas commencer deux opérations.

La fin des gestes n’écrit rien : le service a déjà été confirmé par le writer
natif. Quitter le panneau n’annule pas un paiement confirmé et ne le répète pas.
Un travail local non confirmé ne crée aucun état de campagne. Aucune migration,
table d’inventaire parallèle ni champ d’équipage persistant n’a été introduit.

Le devis accepté reste affiché pendant le geste, y compris durant une pause.
Un reçu « Payé au comptoir » conserve son montant après la vérification. Le
devis du prochain niveau revient seulement lorsque les artisans ont terminé :
par exemple, la pose d’un échangeur à 65 marques garde ce prix à l’écran pendant
le contrôle, puis propose le niveau suivant à 130 marques sans l’acheter.

Le garage vérifie les checkpoints à l’ouverture du panneau et de nouveau avant
de transmettre une commande. Son panneau exclusif empêche le lancement d’une
autre activité du garage. Le helper reçoit explicitement la présence au
comptoir, l’immobilité, la visibilité, la disponibilité des images, la pause et
un éventuel danger **localement observé**. Dans cette intégration au comptoir
protégé, aucun événement distant n’est utilisé comme perception.

Chaque montage React possède son état et son horloge. La perte de visibilité,
la pause, une image nécessaire absente ou un changement de propriétaire/révision
figent le travail. Le mouvement réduit montre une pose de contact stable tout en
gardant l’avancement textuel. Aucune attente, animation ou inspection gratuite
ne répare, ne recharge, n’attribue de module ou de trophée.

## Anatomie, surfaces et profondeur

Le registre `homeworldUtilityCrewsV263.json` mesure les prises directement dans
les masters V261 de 1536 × 1024 pixels. Les deux images conservent leur empreinte :

| Véhicule | SHA-256 V261 inchangé | Largeur du véhicule en monde conservée |
| --- | --- | ---: |
| Forge mobile | `4ca1b378d0e992c4fdea17838f02a573c12aeba2282a5856a6a82ef900635dc3` | 300 |
| Grand Trophy Hauler | `49f4d4e872127688f05ebf44c35704dc37bfc8e3cce632ea50eee466f92991f5` | 360 |

La hauteur de base de présentation reste 68 unités par 346 unités de rig,
multipliée par les rapports de stature natifs. Le Hauler conserve sa largeur
360 : ses travailleurs ne sont pas agrandis pour faciliter leur portée. La
flexion abaisse le bassin par déplacement du root et rotation des jambes ; les
deux contacts des pieds restent fixes. Les mains sont résolues dans le repère
du torse par rotations seulement. Les translations anatomiques de chaque
segment restent celles du corps d’origine.

Des polygones de profondeur redessinent uniquement les pixels existants des
barrières, de l’enclume, de la carapace et des arches devant les parties qui
passent derrière. Aucune surface cachée, chaîne mobile, faux outil de forge ou
commande de conduite supplémentaire n’a été peinte. La scène n’utilise pas un
marteau de combat comme outil d’atelier. Les mains de prise proviennent du même
système modulaire que les personnages de traversée.

L’option d’inspection retire l’équipement pour examiner les contacts. Elle
conserve tête, mandibules, dreads, peau, mains et anatomie ; elle ne modifie
aucune sélection sauvegardée. Une image de véhicule absente ou incompatible
supprime la scène de manipulation et rend l’action indisponible. Un corps
incomplètement chargé ne compte pas comme un opérateur disponible.

## Plus petit contrat restant pour une extraction Colossus réelle

Le mot **Colossus** est actuellement une condition du catalogue, pas une classe
de trophée implémentée. `TrophyRecord` contient la provenance de mission, la
qualité, la condition et le travail rituel hérité de `TrophyClaim`, mais aucun
reçu de charge géante. Le registre des chasses régionales conserve seulement
un résultat et un `trophyId` ; son commentaire interdit explicitement de
fabriquer un `TrophyRecord` de campagne à partir de cette seule ligne. Les
usages existants sont réserve, exposition, port et échange ; aucun propriétaire
« chargé sur le Hauler » n’existe.

Un lot ultérieur minimal doit donc fournir ensemble les contrats suivants :

1. **Une proie définie et une preuve de chasse produite réellement.** La source
   de contenu doit déclarer quelle proie possède la classe Colossus, ses limites
   de charge et son identité. Une mission ou chasse jouable doit produire son
   résultat vérifiable et son identifiant de prise unique. Le nom, la qualité
   `flawless`, le gabarit du joueur ou un trophée régional générique ne sont pas
   des preuves de cette classe.
2. **Un seul original conservé.** La prise doit être reliée à la collection ou
   à un registre de charge explicitement reconnu par la sauvegarde. Il faut
   définir les états de disponibilité, réservation, chargement et destination,
   leurs conflits avec exposition/port/échange, ainsi que la reprise après une
   interruption. Aucune copie ne doit apparaître au chargement ou à l’arrivée.
3. **Une autorisation de service de clan.** Le premier reçu Colossus admissible
   doit permettre une remise de service liée au propriétaire, sans ajouter le
   Hauler aux achats ni le remplacer par `trophy_carrier`. Coût, ressources et
   autorité du clan doivent être définis par ce contenu ; V263 n’en invente pas.
4. **Une route et une destination vérifiables.** `EXTRACTION_PAD`,
   `PROCESSION_ROUTE`, l’itinéraire sécurisé et la capacité de la destination
   doivent correspondre à un parcours réellement jouable. Les opérateurs
   n’agissent qu’après présentation physique de la charge et constat local des
   attaches ; un simple drapeau narratif ne simule pas ce parcours.
5. **Une transaction de chargement et de déchargement possédée par la campagne.**
   Le writer existant devra accepter un nouvel ordre versionné, contrôler la
   preuve, le propriétaire, la révision et l’unicité de la prise, puis écrire
   atomiquement le transfert et son reçu. La simulation/son checkpoint devront
   conserver la même charge en cas de pause, abandon ou reprise. Le normaliseur
   doit laisser les anciennes sauvegardes sans accès gratuit à ce service.
6. **Le dessin de la charge et les contacts de levage.** Il faut une source
   explicite pour le trophée concerné, ses prises et les parties mobiles des
   treuils/chaînes. Les faces révélées au mouvement demandent une source ou une
   création originale signalée. Les PNG V261 ne fournissent pas ces surfaces
   cachées ; les gestes de contrôle de ce lot ne les certifient pas.

Ces éléments forment une petite tranche complète d’extraction, avec une seule
prise et un seul trajet pour commencer. Ajouter seulement un bouton
« débloquer » ou un champ `colossus: true` à une sauvegarde ancienne ne remplirait
pas ce contrat. Aucun de ces droits ou trophées n’a été ajouté dans ce lot.

## Vérification

Le test direct `tests/homeworld-utility-work-v263.test.mjs` couvre six groupes :
réparation payante et châssis secondaire ; recharge/module natifs distincts ;
refus, devis obsolètes et faux accusés ; horloges indépendantes et pauses ;
anatomie/contacts ; identité des PNG et source absente. La matrice dédiée compte
**808 poses** : quatre opérateurs réellement choisis × deux présentations
(équipée et inspection) × 101 pas du geste. Elle ne prétend pas vérifier toutes
les anatomies du joueur à ces postes de travail.

Après calibration : erreur maximale des mains **4,6875 × 10⁻¹³ pixel source**,
déplacement des contacts des pieds **4,0991 × 10⁻¹³ pixel source**, variation des
longueurs locales des segments **0**. Ces valeurs contrôlent le raccord
numérique, pas la fidélité artistique canonique. Les points des mains, les
contacts réels des pieds et les positions au sol sont également vérifiés sur
des pixels opaques de la source.

La recette `scripts/qa-utility-work-v263.mjs` utilise le vrai `MobilityGarage`,
son composant de travail, `actMobility` et les fonctions natives de sauvegarde.
Elle passe **10 groupes de contrôles** : entrée/retour, refus des checkpoints
arrivés tard, paiement du châssis choisi, pause, reprise du même devis après
refus, faux accusé, rechargement du garage, image absente et contrôle Hauler sans
gain. Trois processus Chromium frais transmettent le stockage natif à
l’identique ; chaque avance virtuelle est bornée à 64 ms et vide la file Canvas
par une lecture d’un pixel. Les 133 sources d’image effectivement demandées ont
été servies, sans erreur de page ; le scénario de panne injecte séparément une
réponse 503 sur la Forge puis vérifie son retour.

La relecture de ce premier parcours a relevé une ambiguïté de montant : le prix
du niveau suivant revenait pendant le geste déjà payé. Après correction, le mode
`--quote-only` passe **3 contrôles ciblés** dans un seul processus frais : un
seul paiement de 65 marques malgré deux clics, le devis accepté et le reçu de
65 conservés avec barre et pixels figés pendant la pause, puis le retour du
devis 130 après la fin sans second paiement. Le montant payé reste visible.
Les deux sous-titres affichés sont aussi ramenés au nom de la communauté du jeu.
La différence avec le parcours complet est strictement réconciliée à deux
fichiers : l’UI et les deux libellés de communauté dans les données. Ni pose,
horloge, transaction, garde ni source d’image n’a changé pour cette correction.

Les **cinq JPEG** ont été ouverts et relus : gestes Forge sans équipement,
contacts du Hauler vide, état de source absente, puis montant payé conservé.
Aucun nouveau défaut grossier de liaison, d’appui ou d’occlusion n’a été relevé
dans ces vues. Cela ne constitue pas une validation artistique humaine ou une
certification des surfaces cachées.

Les reçus sont regroupés dans
`production/freeroam-continuation-v263/utility-crews/` :

- `verification.json` : résultats numériques et synthèse des deux parcours ;
- `browser.json` : premier parcours complet et ses empreintes, conservés ;
- `quotation-fix/browser.json` : contrôle ciblé de la version finale ;
- `quotation-fix/production-change.patch` et `reconciliation.json` : différence
  exacte et lien vérifié avec le parcours initial ;
- `native-source-restoration.json` : 26 pièces natives Elder/Huntress restaurées
  octet pour octet depuis leurs SHA Git, avec SHA-256. Le précontrôle a vérifié
  les 130 chemins sélectionnés par les quatre corps, sans substitution ;
- `manifest.json` : fichiers de production, outils, documentation et preuves.

La première tentative, bloquée par les pièces Elder absentes du checkout, est
conservée. Une première reprise du contrôle de prix avait aussi lu la barre de
progression à 32 ms, avant sa publication prévue toutes les 100 ms ; la recette
finale attend cette publication puis compare la barre et les pixels. Le runtime
n’a pas été modifié pour contourner cette assertion de recette. Le parcours
n’exécute pas toute l’arborescence `GameClient` et ne certifie pas la publication.

## Fichiers et intégration

| Propriétaire | Fichier | Fonction |
| --- | --- | --- |
| Données | `app/game/data/homeworldUtilityCrewsV263.json` | Identités originales, sources inchangées, tâches, prises et profondeurs. |
| Domaine | `app/game/systems/homeworldUtilityWorkV263.ts` | Devis/accusés natifs, horloge locale, gardes et absence de récompense pour l’inspection. |
| Présentation | `app/game/homeworldUtilityCrewPresentationV263.ts` | Corps réels, IK sans étirement, appuis fixes et passes de pixels natifs. |
| UI dédiée | `app/game/UtilityCrewWorkshopV263.tsx` et son CSS | Opérateurs visibles, sélection du véhicule/service, confirmation et retour. |
| Intégration racine | `app/game/MobilityGarage.tsx` | Ouverture au comptoir, exclusivité du panneau et lecture fraîche des checkpoints. |

Le travail suit le moteur TS/Canvas/React du dépôt. Les guides upstream
`custom-engines` et `game-ai` ont été lus au commit épinglé
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, via le connecteur GitHub ; les exemples
Godot n’ont pas été introduits dans ce moteur. Le cycle React possède l’image,
annule son `requestAnimationFrame` au démontage et ne persiste aucune horloge.
