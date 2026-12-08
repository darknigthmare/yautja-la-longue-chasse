# SYS-13 R2 — Faune, perception et mémoire écologique

**8 décembre 2026 — CONÇU ; non implémenté par ce lot.** Cette extension de [SYS-13](13-ia-ecosystemes-et-memoire.md) définit des comportements explicables, une faune qui conserve ses individus et des conséquences écologiques bornées. Les six profils, quatre situations et paramètres R2 sont des **propositions originales du jeu**, sans nouvelle espèce ni propriété canonique revendiquée.

**Sources examinées :** code de `main` au commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762` ; raccord documentaire après le lot R1, commit `d62f7e942cdbf695aafebe0526e5c1bb21a0d176`. Les [règles transversales](REGLES_TRANSVERSALES.md) et les propriétaires actuels restent applicables.

## 1. Périmètre et responsabilités

Le chasseur rencontre des êtres occupés à vivre : se nourrir, garder un passage, protéger un groupe, éviter une blessure ou retrouver un refuge.

SYS-13 possède la **perception individuelle**, les comportements de faune et de flore concernée, les groupes identifiés, la mémoire écologique et l'évolution bornée des habitats. [SYS-17](17-furtivite-suspicion-alarme-poursuite.md) possède les transmissions humaines ou techniques, radios, relais et alarmes : il reçoit une observation limitée, pas un accès illimité à la position du joueur. Les vocalisations animales restent des événements physiques locaux, sans second réseau d'alerte global.

Les compagnons, acolytes, chenils, élevage, personnalisation et loyauté restent dans leurs chantiers. Une créature sauvage ne devient pas une monture possédée parce qu'elle cesse d'attaquer. SYS-01 garde blessures et trophées de ses cibles ; SYS-03 prouve la praticabilité ; SYS-05 garde ses stocks et garnisons ; SYS-06 juge les faits reçus. Une réaction animale n'accorde ni crime ni innocence.

## 2. Audit de l'existant et limites précises

| Source et symboles vérifiés | Ce qui existe dans le code | Limite imposée à R2 |
| --- | --- | --- |
| `app/game/ecologyV8.ts` : `EcologyV8EnemyDefinition`, `ecologyV8EnemyForId`, `ECOLOGY_V8_ENEMY_BY_ID` | Catalogue d'identités, distribution, catégories, comportement textuel et sprites. Faune terrestre distinguée des paquets planétaires. | Un texte de comportement ne constitue ni une population simulée ni une certification de lore. |
| `app/game/ecologyEncounterV8.ts` : `ecologyV8RuntimeProfile` | Conversion vers `human/beast/yautja`, locomotion et agressivité, avec marqueurs lexicaux. Certaines entrées aquatiques deviennent `flying`, des machines utilisent `human`. | Familles techniques, jamais espèces. Modifier une phrase peut modifier le profil actuel ; R2 demande des capacités explicites, sans changement silencieux du catalogue. |
| `app/game/systems/huntSystems.ts` : `AiBrain`, `stepAiBrain`, `DEFAULT_AI_CONFIG` | Suspicion, recherche, moral, dernier contact, engagement et fuite ; poids généraux par rôle. | Certains intents utilisent encore `observation.target` pour distance, fuite ou visée. Cette base ne prouve pas une connaissance limitée dans tous les cas de perte de contact. |
| Même module : `sampleWind`, `createScentNode`, `advanceScentField`, `sampleScentAt` | Odeurs vieillies et déplacées par le vent ; intensité et direction du signal dominant. | `sampleScentAt` ne vérifie pas les volumes connectés ou parois étanches. `sourceId` est une identité de simulation, pas une reconnaissance biologique automatique. |
| Même module : `perceivedNoise`, `calculateLineOfSightOcclusion`, `sampleTracksAt` | Bruit atténué, estimation avec erreur, occultation et traces. | L'atténuation ne constitue pas un graphe acoustique complet ; une empreinte n'indique pas la position présente de son auteur. |
| Même module : `resolveAiCoordinationFaction`, `receiveAiAlert`, `resolveAiMovementLeash` | Groupes de coordination, réception d'un contact et limites de déplacement selon état. | La faune est regroupée par archétype, pas par identité de meute. Une marge horizontale n'est ni navigation multiniveau ni corridor migratoire. |
| `app/game/HuntCanvas.tsx` : appels de `sampleScentAt`, `perceivedNoise`, `stepAiBrain`, `receiveAiAlert` | Les primitives alimentent les adversaires du terrain ; un contact de prédateur est borné aux niveaux personnalisés concernés et aux obstacles structurels. | Bruits/traces examinés sont principalement ceux du chasseur. Une chaîne alimentaire autonome entre toutes les espèces n'est pas établie par ce raccord. |
| `app/game/systems/huntPreyContinuityV1.ts` : `preyContinuityEnabledV1`, `preyContinuityFromContactV1`, `stepPreyFlightV1` | Continuité blessure/cadavre non prélevé et fuite pour Vey/Cryostalker ; deux fuites maximum dans cette politique. | Pas de fuite ou guérison générique pour tous les boss ; pas de population globale. |
| `app/game/systems/huntPreyIntersectorR4.ts` : `intersectorRouteForPreyR4`, `validIntersectorRouteR4` | Une liaison Vey à deux secteurs, vérifiée contre le graphe auteur. | Ce raccord ne permet pas une migration libre entre régions ou planètes. |
| `app/game/systems/homeworldRegionHuntLedgerV1.ts` : `chooseHomeworldRegionTrailR5A` | Réemploi du seed d'une région inachevée selon le registre existant. | [R5A](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md) conserve le terrain, explicitement pas les blessures ni la position de l'Alpha régional. |
| `app/game/systems/activeHuntSave.ts` : `normalizeActiveHuntSave`, `writeActiveHuntSave` | Enveloppe bornée de reprise ; le Canvas possède son schéma concret. | Ce stockage de chasse n'est pas un registre mondial d'écologie ; R2 ne contourne pas ses limites. |
| `app/game/systems/clanWarEnemyProfilesV126.ts` : `createWarAiEncounterV126` | Plans tactiques bornés, marqués comme exercices et contenus originaux. | Un plan de rencontre n'est ni apparition effective ni recrutement ; ne pas en prélever des acteurs pour repeupler une planète. |

Les corrections recensées restent à réaliser.

## 3. Voir un indice sans tout savoir

Toute observation R2 proposée conserve observateur, événement source, instant logique, modalité, zone estimée, incertitude, obstruction et durée de validité. **Contact, identité et intention restent séparés.** Un être peut percevoir une présence sans savoir qu'il s'agit du joueur ; reconnaître une silhouette n'établit pas son dernier trajet hors vue.

| Canal autorisé par le profil | Information permise | Limite obligatoire |
| --- | --- | --- |
| Vue | Silhouette visible, mouvement, zone de contact | Vérifier angle, distance, lumière et obstacles ; ne pas actualiser la cible derrière une paroi. |
| Bruit | Direction et région probable de l'événement | Vieillissement et obstruction ; pas de suivi continu après le son. Une vocalisation lointaine ne donne pas un nom. |
| Odeur | Gradient local et trace ancienne compatibles avec le profil | Vent et connectivité de l'air ; rien à travers un compartiment étanche. L'ID technique ne révèle pas l'auteur. |
| Chaleur | Contraste thermique dans le volume accessible | Uniquement capteur décrit et autorisé ; pas de vision aux rayons X, ni déduction depuis un simple filtre graphique. |
| Vibration | Impact transmis par un support connecté | Atténuation par matériau, fissure et rupture ; pas de signal à travers une cavité d'air sans support. |
| Trace matérielle | Passage, fraîcheur estimée, direction partielle | Pluie, recouvrement et ancienne blessure ; jamais position courante garantie. |

Les capacités absentes sont désactivées.

La décision et la locomotion consomment la dernière observation admissible. Après rupture de contact, l'être rejoint une zone de recherche, inspecte, puis renonce ou reprend sa routine. La fuite choisit un refuge connu et accessible ; elle ne recalcule pas continuellement une direction opposée à une position cachée. Une attaque déjà engagée termine son mouvement selon ses règles, sans correction invisible à travers le décor.

## 4. Six profils fonctionnels, pas six espèces nouvelles

Le [catalogue de profils](SYS13-PROFILS-R2-20261208.json) fournit six propositions documentaires, avec états, perception, persistance, paramètres et sources.

| Profil | Entrée de catalogue candidate | Comportement proposé |
| --- | --- | --- |
| SYS13-PROFILE-01 · Embuscade territoriale | `oseris-iv--amber-jaw-stalker` | Repos couvert, vibration locale, observation, charge courte, décrochage vers un refuge. |
| SYS13-PROFILE-02 · Meute à relais | `nivalis-k--rime-claw` | Observation partagée par signal perceptible, encerclement réalisable, alternance d'attaque et récupération des membres isolés. |
| SYS13-PROFILE-03 · Harde protectrice | `oseris-iv--vineback-grazer` | Alimentation, veille, regroupement des jeunes, intimidation, fuite par un corridor ; charge si le passage est coupé. |
| SYS13-PROFILE-04 · Charognard mobile | `common--interplanetary-scavenger` | Recherche d'une ressource finie, prudence devant un compétiteur, repas, repos et migration justifiée. |
| SYS13-PROFILE-05 · Fouisseur vibratoire | `nivalis-k--ice-bore` | Écoute du support, rapprochement par une couche praticable, émergence annoncée, retraite dans un abri réel. |
| SYS13-PROFILE-06 · Sentinelle florale | `oseris-iv--sentinel-orchid` | Veille fixe, réaction à un contraste thermique permis, émission locale, récupération bornée ; aucune radio humaine. |

La flore n'est pas une nouvelle race de combattant. L'attribution d'une mobilité, d'un régime alimentaire ou d'une perception exige la bonne entrée et une décision explicite. Aucun profil R2 ne change la taxonomie des synthétiques, drones ou humains qui partagent actuellement une famille d'IA.

## 5. Routines, groupes, blessures et retour

Une routine relie des points compatibles avec le corps : repos, nourriture, eau si pertinente, veille et refuge. Le trajet respecte largeur, support, saut, capacité de nage ou de vol effectivement implémentée. Un animal aquatique n'est pas autorisé à traverser l'air parce que le profil historique utilise `flying`. Une étape circadienne consomme l'état jour/nuit fourni par le monde ; elle ne lit pas l'heure de l'ordinateur.

Les groupes ont une identité propre et des membres existants. Une alerte vocale atteint seulement ceux qui peuvent l'entendre ; voir un congénère fuir peut transmettre une inquiétude, sans la position précise de la menace. Les cellules humaines et appareils restent chez SYS-17. Une sentinelle florale peut produire un bruit ou signal physique observable ; un prédateur répond selon son propre profil, sans recevoir un paquet radio ni une cible garantie.

La meute distribue veille, pression et interception selon les membres aptes et les chemins disponibles. Deux attaquants ne revendiquent pas la même place si elle est étroite. Un chef disparu laisse une vacance : regroupement, prise de rôle par un adulte présent ou fragmentation. Le rôle n'est pas attribué à un acteur neuf ni à un compagnon recruté ailleurs.

Une blessure conserve sa gravité et les parties touchées. La vitesse peut baisser, un saut devenir impossible, l'animal préférer un autre refuge. La récupération exige un contrat propre à l'espèce, une ressource et un intervalle logique reconnu. Par défaut, **aucune récupération nouvelle** n'est appliquée aux cibles R3 ; leurs règles existantes restent prioritaires. Une description « régénératif » ne suffit pas à ressusciter un mort.

Revenir au calme réduit la recherche active, pas les cicatrices ni les pertes du groupe. Une voie douloureusement apprise peut être évitée ; le danger oublié ne téléporte pas l'individu au point de départ.

## 6. Deux couches de population sans double comptage

**Individus suivis.** Toute cible nommée, rencontrée et affectée, blessée, marquée, liée à une quête, déplacée ou engagée dans un transfert conserve un ID stable. Hors scène, elle garde une fiche compacte : habitat, état vital, blessures, groupe, dernière position justifiée, route et obligations. Les cadavres conservés comme preuve ou ressource gardent une identité distincte des vivants.

**Cohortes anonymes.** Le reste de la population est agrégé par habitat, entrée biologique, stade et version de génération. On compte les êtres encore non matérialisés, ressources locales et capacités d'accueil ; ce n'est pas une réserve infinie de renforts. Chaque apparition prélève une unité de la cohorte puis lui attribue une identité. Le compte agrégé diminue au même engagement que la création de l'acteur.

Un individu sain et jamais impliqué peut redevenir anonyme après sortie de scène si aucun lien persistant n'exige son identité. Un blessé, témoin, cible ou porteur d'objet ne peut pas être fusionné pour « simplifier » sa mémoire.

**Bilan proposé :** vivants du domaine = anonymes résidents + individus suivis vivants + migrants en transit, chacun compté une seule fois. La somme varie seulement par naissance autorisée, mort établie ou transfert à travers la frontière du domaine. Une réservation à destination n'ajoute pas un migrant aux résidents avant réception.

Les quotas d'affichage limitent les corps simulés finement, pas la réalité des individus. Si trop de sujets importants sont présents, diminuer les effets secondaires, différer les apparitions non essentielles ou suspendre une évolution coûteuse ; ne supprimer ni acteur ni blessure pour respecter le budget.

## 7. Ressources, prédation, migration et reproduction

Une ressource écologique possède quantité, localisation et consommateur autorisé. Une carcasse partagée entre trophée, nourriture et récupération technique ne contient pas trois copies de la même matière. SYS-01 et le propriétaire des objets arbitrent les prélèvements ; SYS-13 consomme uniquement ce qui lui est transféré. Un charognard n'efface pas un trophée de quête protégé sans règle annoncée et issue prévue.

Les interactions entre espèces exigent une relation définie : proie possible, taille, habitat et conditions d'attaque. La première tranche limite les paires à celles présentes dans une situation de référence. Elle n'active pas un combat global entre toutes les entrées V8. Une capture hors champ consomme une proie disponible ; le résultat n'accorde pas l'expérience ou le trophée au joueur absent.

Une migration réclame départ motivé, destination compatible, capacité disponible et passage prouvé par SYS-03. Elle déplace les mêmes membres et blessures. En scène, ils franchissent réellement le seuil ; hors scène, un transfert logique conserve origine, trajet, progression et reçu. La source garde le migrant indisponible jusqu'à réception, puis clôture une fois. Si la destination refuse, le retour ou l'attente utilise une position explicable, jamais deux corps simultanés.

Les déplacements interplanétaires des entrées « common » restent liés à un transport réellement admis. Cette distribution de catalogue n'autorise pas un animal à apparaître sur toutes les planètes après chaque chasse. Les cargaisons et infestations de soute dépendent de SYS-02 ; aucune contamination gratuite d'un navire enregistré.

Les naissances n'existent que pour un profil ayant un cycle validé : adultes aptes, habitat, ressources, délai logique et capacité. Un événement de naissance augmente une cohorte juvénile une seule fois ; il ne crée ni adulte immédiatement chassable ni trophée. Les plantes utilisent un cycle distinct, sans reproduction animale appliquée au profil `beast`. Les cibles uniques et boss scénarisés n'entrent jamais dans ce renouvellement générique.

## 8. Hors champ, mémoire et budgets bornés

Un pas écologique est un intervalle logique remis par un propriétaire de temps existant après une activité reconnue. **Sa conversion depuis un trajet, repos ou tour reste à implémenter.** Tant que cet adaptateur n'existe pas, aucune simulation hors champ R2 n'est déclarée active. Recharger, fermer une fenêtre ou modifier l'horloge système n'ajoute aucun pas.

Le calcul traite les événements dus dans un ordre stable, avec graine/version et identifiant d'intervalle. Deux chargements du même intervalle donnent le même résultat et un seul débit. Les morts nommées, ruptures de quête et destructions de preuve ne sont pas tirées par un dé générique ; elles exigent le contrat du système propriétaire et une cause conservée.

| Paramètre de prototype original | Valeur proposée et unité | Limite / comportement en surcharge |
| --- | --- | --- |
| Corps écologiques détaillés | 24 par scène active, cible réglable 8–48 | Priorité aux acteurs rencontrés ; aucun individu effacé. |
| Pas traités à une reprise | 4 au maximum | Les autres restent en attente avec leur ID ; ne pas simuler un mois caché. |
| Cohortes par cellule d'habitat | 12, plage 1–24 | Refuser une définition trop large avant génération ; pas de fusion d'espèces incompatible. |
| Population anonyme initiale | Maximum 48 par cohorte du premier lot | Compte de design à équilibrer, jamais repeuplement garanti après une chasse. |
| Naissances par intervalle admissible | Maximum 2 juvéniles par cohorte | Minimum 12 pas écologiques entre événements, ressources et capacité exigées. |
| Renouvellement d'une ressource | Maximum 10 % de sa capacité par pas | Seulement si sa règle le permet ; pas de pousse sur sol détruit ou de stock commercial créé. |
| Mémoire détaillée d'un individu | 8 observations utiles | Consolider les répétitions ; conserver séparément blessure, mort, transfert et lien de quête. |
| Mémoire de danger | 3 pas avant réévaluation, plage 1–8 | L'individu peut vérifier un passage ; la blessure ne disparaît pas avec l'oubli. |
| Budget documentaire d'archive écologique | Objectif 64 Kio pour la première aire | Mesurer avant intégration ; ne pas relever les plafonds de sauvegarde existants. |

Les paramètres de portée des profils s'expriment en **largeurs du corps de référence**, fixées au gabarit de collision validé du profil ; le zoom graphique n'en change pas la valeur. Les durées de perception sont des secondes de simulation locale. Ces unités ne se convertissent ni en kilomètres cartographiques ni en heures de vie canonique.

Une adaptation plausible change un trajet, une distance de prudence ou une routine après des observations pertinentes. Elle n'ajoute pas armure, détecteur thermique, munitions ou immunité. Pour des adversaires équipés, la demande d'adaptation va aux propriétaires d'équipement et de ravitaillement, qui peuvent la refuser.

## 9. Éviter la ferme infinie et le blocage de campagne

Entrer puis sortir d'une zone ne recrée pas sa cohorte. Attaquer la même blessure, déplacer un corps ou changer de filtre n'ajoute pas une nouvelle prise. Le résultat d'un combat entre animaux ne donne aucun crédit au joueur sans participation reconnue par le système de chasse. Une naissance n'est pas un mécanisme de réparation instantanée du manque de cibles.

Les routines ne condamnent pas définitivement toutes les sorties d'un parcours normal. Avant d'ouvrir une situation, le level design prévoit une route compatible, un intervalle de passage ou une action accessible permettant le repli. Il ne faut pas placer systématiquement une créature Elite sur l'unique accès d'un jeune chasseur. Si un événement peut fermer la dernière issue, il doit être annoncé et posséder son secours spécifique avant activation.

Cette accessibilité ne donne pas un couloir invulnérable : un joueur peut être poursuivi, laisser du matériel ou renoncer. Un camp SYS-03 réduit certains risques selon ses installations ; il ne repousse pas magiquement toute faune. Une population raréfiée peut déplacer un contrat de chasse vers un autre lieu déjà valide, avec accord et information ; elle ne remet pas en vie une cible unique ni n'efface un rang acquis.

## 10. Quatre situations originales en six phases

Ces terrains sont des propositions à raccorder aux lieux existants ; aucune mission nouvelle n'est annoncée jouable. Durées visées de jeu actif, à mesurer.

### ECO-01 — La cicatrice sous la mousse · 20–30 minutes

1. Revenir sur un habitat d'embuscade après une rencontre inachevée ; retrouver des marques compatibles avec la blessure conservée.
2. Observer la route habituelle désormais évitée ; une vibration attire l'individu vers un support connecté, sans le révéler à travers la roche.
3. Choisir approche lente, diversion physique ou interception sur un passage assez large ; les trois options utilisent le même animal.
4. Affronter la proie ou la laisser gagner un refuge. Une blessure réduit son saut ; aucun bond arbitraire ne franchit un ravin impossible.
5. Se retirer par le sentier connu ou achever la chasse et prélever selon SYS-01 ; le trophée n'apparaît pas au simple changement de carte.
6. Au retour, retrouver le refuge occupé, vide après départ prouvé ou marqué par une mort réelle. **Échec :** trace vieillie et proie encore blessée ; aucune copie intacte au point initial.

### ECO-02 — La harde et le col · 25–35 minutes

1. Une harde utilise un corridor que SYS-05 souhaite emprunter ; le groupe compte adultes et jeunes réellement présents.
2. Reconnaître la voie haute et la largeur du convoi ; la carte distingue observation et route garantie.
3. Éloigner un danger observable ou attendre une phase de routine pour laisser passer les jeunes, sans capturer automatiquement un animal.
4. Une charge défensive menace le passage si le groupe est séparé. Le joueur peut défendre sa position, ouvrir le dégagement ou battre en retraite.
5. Faire traverser le convoi après contrôle du trajet ; les réserves ne sont livrées que par SYS-05. Une harde déplacée garde sa destination et ses membres.
6. Constater une route utilisable à certaines heures logiques ou un détour durable. **Échec :** livraison retardée et troupeau dispersé, pas nouvelle garde apparue pour le remplacer.

### ECO-03 — Le repas disputé · 20–30 minutes

1. Revenir près d'une carcasse dont une partie a déjà été prélevée ; le registre indique seulement la matière encore disponible.
2. Suivre des traces de charognard et voir un compétiteur présent ; le joueur ignore leur nombre hors observation.
3. Choisir préserver la pièce restante, utiliser un appât réellement possédé ou laisser la ressource au groupe.
4. Pendant la confrontation, le charognard emporte une quantité identifiée vers un abri atteignable ; chaque consommation réduit le même lot.
5. Récupérer le reliquat accessible ou se retirer avec les pièces déjà portées. Aucun bonus pour reposer et reprendre le même morceau.
6. Au pas écologique suivant, constater moins de ressource et un changement local d'activité. **Échec :** pièce perdue selon son contrat, sans perte de la preuve protégée d'une quête par une règle générique.

### ECO-04 — La veille des racines · 25–40 minutes

1. Un passage boisé contient une sentinelle florale et une meute voisine ; leurs capteurs et lieux sont renseignés dans le scénario.
2. Repérer iris, supports et couvert : la chaleur n'est détectée que dans le volume admissible ; une paroi opaque interrompt le contact défini.
3. Contourner, occulter momentanément ou neutraliser la sentinelle selon l'équipement disponible. Le signal déjà perçu par un membre de meute n'est pas effacé.
4. Affronter ou égarer les seuls membres qui disposent d'un indice ; les autres continuent leurs tâches jusqu'à un signal effectivement reçu.
5. Un dominant blessé se retire ; un membre apte prend la veille ou le groupe se disperse. Le joueur rejoint une sortie reconnue.
6. Revenir après un intervalle autorisé : meute réduite ou déplacée, plante récupérée seulement selon son coût, aucune radio humaine alertée par défaut. **Retrait :** passage encore dangereux mais contournable, mémoire locale conservée.

## 11. Informations et interactions du joueur

Le biomask montre ce qui a été observé : trace récente/ancienne, individu reconnu, comportement supposé, sens documenté et zone de recherche. Il ne révèle pas les compteurs exacts d'une population cachée. Le diagnostic développeur reste séparé des observations du joueur.

Les signaux corporels précèdent les réactions importantes : arrêt de l'alimentation, posture de veille, regroupement, charge préparée, boiterie et repli. Les sons essentiels ont un équivalent visuel accessible.

Déplacement, observation, leurre et interaction devront suivre les associations natives à vérifier sur clavier, manette et tactile. Une observation annulée ne donne pas sa preuve complète. Pause et retour au menu suivent le propriétaire de scène ; le bestiaire n'est pas un refuge qui arrête seulement les adversaires.

## 12. Assets, animation et son à produire

| Lot proposé, tous **À PRODUIRE** | Besoin | Validation attendue |
| --- | --- | --- |
| ECO-ANIM-01 | Repos, alimentation, veille, intimidation, recherche et retour | Poses propres au corps et à la locomotion ; une recoloration ne compte pas comme une routine. |
| ECO-ANIM-02 | Boiterie, saut réduit, fuite et changement de rôle de groupe | Blessure visible cohérente avec l'état ; pivots et contacts au sol stables. |
| ECO-PROP-01 | Refuge, trace, reste de carcasse, végétation consommée et support vibratoire | Quantités/états reliés aux mêmes objets ; pas de carcasse intacte après prélèvement. |
| ECO-VFX-01 | Signal local, poussière d'émergence, iris thermique, indice de piste | Portée et obstruction lisibles, sans dessin révélant une position inconnue. |
| ECO-SFX-01 | Appels de veille, séparation, intimidation, recherche, repas et fuite | Chaque appel correspond à un événement perceptible ; équivalence visuelle et son optionnel. |

Les sprites V8 existants sont des candidats de réemploi à examiner. Aucun nombre de frames, fidélité 1:1, anatomie ou performance n'est certifié par ce dossier.

## 13. Persistance et raccords

Les identifiants de profil, individu, cohorte, habitat, groupe, ressource et intervalle sont versionnés dans l'extension du propriétaire choisi. Les traces temporaires peuvent expirer ; morts, prélèvements, transferts, blessures et liens de mission ne disparaissent pas par simple vieillissement de la suspicion. Une reprise n'importe pas une proie de session libre dans la campagne.

L'archive R3 reste l'autorité des cibles qu'elle connaît. Une mémoire R2 la référence ; elle ne stocke pas une seconde santé dépensable. R5A exige un travail supplémentaire d'identité régionale avant d'hériter de la même promesse. Les versions de terrain et de profil sont vérifiées avant de matérialiser un sujet ; si la géométrie change, préserver l'archive et proposer une reprise compatible documentée.

Un transfert inter-stockages suit préparation, mouvement confirmé, réception unique, puis clôture source. Échec d'écriture : aucun individu supplémentaire disponible ; reprise sur le reçu connu. SYS-03 fournit un passage, SYS-13 vérifie la capacité de l'être ; SYS-05 fournit un lot transférable, pas sa copie ; SYS-06 reçoit une observation rapportée, pas la mémoire omnisciente de la scène. SYS-17 reçoit une observation figée et applique son propre délai, destinataire et reçu.

## 14. Douze travaux de production

Toutes les lignes ont le statut **À IMPLÉMENTER**. Les JSON joints sont des données de conception, non des fichiers chargés par le moteur.

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS13-R2-01 | P0 | Fixer propriétaires, identités et frontières R3/R5A | Audit source et contrats R1 | Aucun doublon de santé, cible ou population ; anciennes archives conservées. |
| SYS13-R2-02 | P0 | Déclarer six profils et capacités explicites | SYS13-R2-01 | Changer un libellé ne modifie pas les sens ; familles techniques non assimilées à des espèces. |
| SYS13-R2-03 | P0 | Borner observations et décision après perte de contact | SYS13-R2-02, contrat SYS-17 | Paroi/volume fermé arrête le canal pertinent ; recherche/fuite sans coordonnées cachées. |
| SYS13-R2-04 | P1 | Raccorder routines et locomotion réelle | SYS13-R2-02, SYS13-R2-03, SYS-03 | Refuge et sortie atteignables avec le corps ; pas de nage aérienne ou de saut impossible. |
| SYS13-R2-05 | P1 | Identifier groupes, rôles, signaux locaux et succession | SYS13-R2-03, SYS13-R2-04 | Meute étrangère non alertée par archétype ; rôle attribué seulement à un membre apte. |
| SYS13-R2-06 | P0 | Conserver individus suivis et cohortes sans double compte | SYS13-R2-01, SYS13-R2-02 | Matérialisation/retrait conservent le total ; blessé non réagrégé puis guéri. |
| SYS13-R2-07 | P1 | Limiter consommation, prédation et renouvellement | SYS13-R2-06, propriétaires SYS-01/09 | Une matière consommée une fois ; aucune récompense au joueur absent ni adulte gratuit. |
| SYS13-R2-08 | P1 | Réaliser migration et reprise par passage admissible | SYS13-R2-04, SYS13-R2-06, SYS-03 | Individu unique en transit ; destination refusée sans copie ni guérison. |
| SYS13-R2-09 | P0 | Borner les pas hors champ et sauvegardes | SYS13-R2-06 à SYS13-R2-08, propriétaire du temps | Même intervalle consommé une fois ; temps civil sans effet ; budgets sans purge d'obligation. |
| SYS13-R2-10 | P1 | Produire ECO-01 et ECO-02 | SYS13-R2-04 à SYS13-R2-09, SYS-05 | Deux parcours avec repli, blessure, migration et conséquences visibles après reprise. |
| SYS13-R2-11 | P2 | Produire ECO-03 et ECO-04, art et lisibilité | SYS13-R2-05 à SYS13-R2-10 | Ressource disputée et signal local cohérents ; contrôles et sons accessibles, revue des assets distincte. |
| SYS13-R2-12 | P0 | Exécuter les douze recettes et qualifier les raccords | SYS13-R2-01 à SYS13-R2-11 | Résultats sur SHA précis, invariants de population, anciennes saves et sorties réellement jouées. |

## 15. Recette et limite de ce lot

[SYS13-SCENARIOS-R2-20261208.json](SYS13-SCENARIOS-R2-20261208.json) contient exactement douze recettes **non exécutées** : capacités, contact perdu, groupes, blessures, population, ressources, migration, reproduction, intervalle hors champ, accès, raccord SYS-17 et reprise incompatible.

Le premier périmètre intégré devra montrer un individu reconnu et blessé, un groupe qui réagit à un signal recevable, une ressource réellement consommée et une reprise sans double apparition. Les quatre situations exigent succès partiel, retrait, échec et conséquence ultérieure. Contrôler le JSON ne prouve aucun gameplay.
