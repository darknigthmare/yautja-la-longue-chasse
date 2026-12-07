# Personnalisation V13 — échéances historiques, loyautés et possessions persistantes

**Périmètre :** Yautja — La Longue Chasse, campagne principale, Clan Ship, métiers, chasses, voyages, maisons, montures, animaux, véhicules et flottes.  
**Statut :** code V13 partiel sur la PR #269 ; cette bible est une spécification des prochains incréments et NE CERTIFIE PAS que les assets, boutiques, animations et missions indiqués sont déjà jouables.  
**Provenance :** seuils d'années et de voyages = calendrier **proposé pour le fan-game** ; identité et destin des personnages historiques = respecter les films et l'arc retenu ; parentés et héritiers non attestés = **créations originales**.

## 1. Ce que V13 livre réellement

- Le service en lecture seule **historicalCompanionDeadlinesV13.ts** exploite exclusivement les arrivées spatiales achevées du journal V159, le registre des résidents, le roster et les reçus de loyauté. Un nom de film connu mais non recruté ne devient jamais un compagnon perdu.
- Il sépare **actif**, **reconnaissance acceptée**, **accord suspendu**, **départ historique restant à réconcilier sur une ancienne sauvegarde**, **archives après départ** ; ne confond pas un recrutement et une propriété matérielle.
- Il calcule le **nombre d'arrivées principales** avant le seuil, jamais un nombre de jours ou de minutes ; il signale le prochain franchissement sans créer un voyage, une permission ou une récompense.
- Il lit l'étape de loyauté 0 à 6, le débrief en attente, la prochaine vraie mission de terrain et l'épilogue déjà consigné. Les missions originales cinématiques de la bible ne sont pas inventées par ce calcul.
- Les **quartiers des compagnons** montrent ce préflight ; la **boîte de confirmation V12** indique dorénavant les chapitres encore à terminer, la chasse suivante et le débrief prioritaire.
- Les fiches ont été corrigées : **Jungle Hunter → 1987 / Predator**, **City Hunter → 1997 / Predator 2**, **Scar, Celtic, Chopper → 2004 / AVP**. Aucun départ générique en 2004 pour les deux premiers.
- Tests **historical-companion-deadlines-v13.test.mjs** ajoutés et workflow **yautja-historical-v13.yml** déclaré ; réussite Node, typecheck, lint et recette web **à confirmer**.

Il n'y a **aucune nouvelle écriture de SaveGame**, aucune duplication de membre ou de véhicule, aucun nouveau droit sur une coque, aucune nouvelle économie, aucun héros ressuscité. Les 120 missions narratives cinématiques, les équipements uniques Exalted/Dark et l'art 1:1 restent **ouverts**.

## 2. Calendrier et rendez-vous historiques

| Exemple de vraie transition | Personne effectivement recrutée | Ce qui se passe | Ce qui survit |
| --- | --- | --- | --- |
| Voyage achevé n°3 → n°4, 1986 → 1987 | Jungle Hunter | Retourne à sa mission de 1987 ; retrait du roster et libération du quartier | Identité, reçus, mémoire de loyauté |
| Voyage n°7 → n°8, avant → 1997 | City Hunter | Quitte la campagne pour sa chasse urbaine | Archives, choix, inventaire propre non transféré |
| Voyage n°19 → n°20, 2003 → 2004 | Scar, Celtic, Chopper (seulement ceux recrutés) | Partent pour le rite de Bouvetøya | Chroniques individuelles et traces de coopération |
| Rang Blooded/Elite/Elder courant, aucune avance d'année | N'importe lequel | **Aucun départ temporel** | Tout |
| Saut avec mission ou travaux financés | Compagnon concerné | Bloquer avant transaction ; laisser conclure l'obligation | Marques, équipe, chantier, contrats |
| Ancienne sauvegarde en transit sans consentement | Personne concernée | Reconfirmation obligatoire avant l'arrivée | Aucun effacement silencieux |
| Chasseur seulement référencé au codex | Aucun | Aucune « perte » annoncée | Aucun compagnon créé |

Les premières lignes sont des **seuils du jeu**, non une affirmation que chaque film donne une date de recrutement canonique. La date 2400 de l'ère lointaine Badlands reste un repère de design, pas une date officielle.

### Prochaine tranche temporelle V14 — encore à produire

1. **MissionTemporalImpact** : métadonnées déclaratives sur chaque vraie mission de campagne qui *avance l'année*, comprenant année de départ, année d'arrivée, chemin de validation, prédicats de déclenchement, cinématique de transition et identifiant de reçu. Aucune mission ordinaire ne reçoit par défaut un saut.
2. **Briefing obligatoire avant la mise en mission** : simuler l'année cible à partir de la sauvegarde projetée ; afficher les compagnons en danger **avant d'accepter la mission de rang** et avant de réserver ressources, navette ou siège. Le verrou V12 avant commit reste la seconde ligne de défense.
3. **Refus et reprise** : Annuler ne consomme ni mission, ni honneur, ni marques ; retourner au quartier, terminer les six chasses, revenir au même briefing ; les nouveaux états invalident l'ancienne confirmation.
4. **Transition atomique** : départs historiques, logement libéré, triade retirée, reçus conservés dans la même transaction ; jamais de phase où un disparu reste une unité combattante.
5. **Vraie scène d'adieu** conditionnelle : arrivée au hangar/archives, répliques selon niveau de loyauté, salut Yautja, embarquement propre du chasseur et départ de sa navette ; ne pas faire mourir un personnage dans la scène de jeu avant son film.
6. **Quêtes de mémoire** après l'événement : l'héritier original peut s'intéresser aux archives, mais exige ses propres conditions, sa propre identité, son propre équipement, ses six épisodes ; aucun objet historique confisqué.

## 3. Loyauté : des chasses personnelles, pas un bonus d'interface

**Existant réel :** 19 arcs de six contrats de terrain, soit 114 chasses contrôlées par score, scans, présence du partenaire, extraction et débrief. Ces contrats réutilisent les cartes du moteur. Les 120 chapitres narratifs à niveaux/scènes propres restent à produire séparément.

| Étape de conception cinématique | Objectifs jouables à créer | Décision et trace persistante |
| --- | --- | --- |
| S1 — Premier serment | Dialogue d'accueil, reconnaissance sur carte, premier affrontement partagé | Accord libre ou refus justifié |
| S2 — La faille du passé | Souvenir/biomask, proie liée au traumatisme, rival vivant | Mémoire documentée ou doute conservé |
| S3 — Mission à risque | Escorte, récupération d'un blessé, équipement et dégâts réels | Honneur, confiance, blessure et conséquence |
| S4 — Chasse de clan | Duel, conflit de tribu, confrontation sans massacre automatique | Clans alliés, neutres ou rivaux |
| S5 — Épreuve de loyauté | Carte multi-étapes unique, pièges, extraction, choix moral | Preuve de loyauté vérifiable ; pas simple compteur |
| S6 — Rite et conclusion | Boss/épreuve spécifique, artefact obtenu légitimement, dialogue final | Pledged, independent ou rupture motivée selon l'arc |

Une mission doit avoir **entrée physique, objectifs secondaires, échec possible, sauvegarde de preuve, extraction et débrief**, et non seulement une ligne JSON. Chaque chapitre exige au minimum : carte, objets, PNJ, ennemis, répliques Yautja, musique, ambiance, animations et sortie. Les héros invités historiques ne sont recrutables qu'avant leurs seuils ; les chapitres restants après départ ne sont pas validés automatiquement. Un Elder, mentor ou membre du Conseil ne devient jamais artificiellement « Acolyte ».

**Prochaine amélioration V15 :** lier les six chasses réutilisées à des scènes et combats personnels, établir un contrat de sérialisation unique pour les choix, faire dépendre les aptitudes duo des **preuves S5 et du rite S6** ; la coopération 1–50 existante n'est ni le rang du Yautja, ni son âge, ni une justification automatique de +dégâts.

## 4. Couche commune d'acquisition — les quinze voies selon les familles

Une **référence de catalogue** ou une teinte débloquée n'est jamais un objet détenu. L'acquisition implique un lieu, une autorité, une preuve, des préconditions, une transaction sans duplication et un reçu durable ; le terminal actuel reste informatif. La liste suivante est une **matrice de design**, non une promesse que chaque voie est implémentée.

| Voie | Exemples cohérents | Contrôle préalable |
| --- | --- | --- |
| 01 Boutique spécialisée | Armure, pièces garage, peinture, selle, mobilier | Marchand présent, coût, devis, stock |
| 02 Artisanat / forge | Wristblades, modules de réacteur, blindage | Recette, composants, atelier et résultat unique |
| 03 Récompense de quête | Moto, masque de rite, droit d'accès | Objectif réellement conclu, récompense unique |
| 04 Découverte naturelle | Nid de monture, ruine, cache d'alliage | Position visitée, preuve ; découverte ≠ propriété |
| 05 Chasse / trophée | Matériau de proie, trophée, équipement à forger | Proie admissible, extraction, registre de trophées |
| 06 Événement dynamique | Convoi, tempête, sauvetage de clan | Spawn réellement déclenché, conséquence et horodatage de campagne |
| 07 Récupération / épave | Coque, pièces de navette, module | Inspection, remorquage, conformité juridique de clan |
| 08 Accord personnel / recrutement | Acolyte, compagnon, spécialiste | Consentement, chasse liée, serment, logement |
| 09 Épreuve / rite / tournoi | Grade, droit à armure, secteur élite | Victoire réelle, honneur, rang, preuve |
| 10 Service de clan | Autorisation de Clan Ship, spécialiste de bord | Mandat collectif, poste, ressources de clan |
| 11 Mandat Enforcer | Équipement et navette de mission | Mandat explicite, validité et révocation |
| 12 Réseau Bad Blood | Contact, chantier hors-la-loi, contrat | Déclaration réelle + preuve du réseau ; exilé ≠ Bad Blood |
| 13 Transmission / héritage | Plan, demeure, tradition, archive mémorielle | Droit de succession prouvé ; aucune résurrection |
| 14 Prêt / location / mission | Véhicule d'escorte, vaisseau collectif, cabine | Durée, droit d'usage, restitution, pas de propriété |
| 15 Diplomatie / commande collective | Clan Ship, accord de flotte, maison de conseil | Vote, alliance, budget, rôle et signature du clan |

**Implémentations déjà existantes à préserver :** garage et reçus de mobilité, moto Sevrak et autres récompenses natives, montures V153, vaisseau V89, Clan Ship V171, hounds V147, résidence V149, six métiers du Clan Ship et registres individuels de compagnons. Certaines voies V4/V11 restent seulement **design-only** et ne doivent pas afficher un bouton d'achat factice.

## 5. Fiches et progression intégrales par domaine

La cible commune est **niveau conseillé 1–50** avec cinq paliers de conception T1/T2/T3/T4/T5 (points d'entrée suggérés 1, 11, 21, 31, 41). Ce niveau est distinct du rang de campagne, du lien animal, du grade d'Enforcer et de l'XP de coopération. Pour tout champ sans mécanique native, valeur **non définie + design-only**, pas un bonus inventé.

| Famille | Statistiques à exposer / raccorder | Particularités de propriété |
| --- | --- | --- |
| **Yautja / Acolytes / compagnons** | santé, endurance, défense, puissance, cadence, portée, furtivité, discipline, tactique, morale, relation, soins, blessures, niveau de coopération | Serment et affectation ; un être n'est pas vendu ; techniques duo seulement avec preuves |
| **Chiens et autres compagnons animaux** | espèce, morphologie, santé, fatigue, faim, lien, vitesse, pistage, odorat, résistance, bravoure, soins, blessures | Individu unique et chenil réel ; teinte ≠ mutation ADN et reproduction non fictive |
| **Montures** | espèce, taille, endurance, vitesse par terrain, saut, capacité de charge, obéissance, peur, énergie, armure, lien, blessure | Dressage, selle et rig spécifiques, récupération ; une rencontre sauvage ne devient pas capture gratuite |
| **Véhicules** | intégrité, blindage, traction, vitesse, accélération, freinage, moteur, consommation, capacité, signature, armement, refroidissement, entretien | État **par véhicule physique**, modules et couche peinture par exemplaire, garage propriétaire |
| **Vaisseaux personnels** | coque, bouclier, furtivité, scanner, propulsion, réacteur, portée, capacité cargo, hangars, salles, équipage, oxygène, pression, énergie, température, entretien | Identité **par coque** distincte du modèle ; slots compatibles, carnet de maintenance, droit V89 |
| **Clan Ships / flottes** | modules, ponts, ateliers, recrutement, équipage, production, appui orbital, défense, hospitalité, budget, capacité hangar, ravitaillement, réputation | Propriété **collective**, votes, rôles de commandement ; ne pas transformer un clan ship en bien personnel |
| **Maisons / propriétés** | capacité, salles, stockage, atelier, trophys, sécurité, accès, confort, prestige de clan, entretien et défense | Résidence activée unique, emplacement physique, héritage et droits V149 préservés |
| **Spécialistes du Clan Ship** | métier, aptitude, fatigue, disponibilité, contribution, relation, ancienneté, loyauté professionnelle, réputation | Contrat de travail ou serment, salaire/partage à spécifier, pas de PNJ cloné ou d'unité RTS gratuite |

**Principe de calcul :** statistique native enregistrée > statistique de catalogue explicitement typée > estimation d'équilibrage marquée design-only > inconnue. Les objets uniques hérités, masques et armes de héros restent attachés à leur propriétaire jusqu'à un véritable événement de transfert autorisé.

## 6. Les huit domaines : boucles jouables attendues

### 6.1 Vaisseaux personnels
Acquérir la coque (chantier, mission, épave légitime, transfert), immatriculer l'exemplaire, réparer modules, configurer 2D/2,5D intérieur, habiller chaque coque et choisir sa navette. Lors d'un abordage, le chasseur doit pouvoir **revenir à son vaisseau**, ramener les blessés, saboter l'ennemi et évacuer au chrono lorsque l'option est choisie. Ce parcours reste distinct d'une économie de capture complète. Futur : cargo avec masse, ravitaillement, équipages réels, chaleur de réacteur et maintenance entre chasses.

### 6.2 Clan Ships et métiers
Les six spécialistes existants conservent leur dossier. Étendre la chaîne de commandement (contremaître, armurier, intendant, pilote, guérisseur, archiviste, diplomate), leur poste dans les ponts, horaires/présence, dialogues et six étapes de loyauté professionnelle. Faire des agrandissements de ponts une **construction collective avec budget de clan**, et non six achats individuels duplicables.

### 6.3 Acolytes et compagnons historiques
Réserver une alcôve avant déploiement, progresser par preuves, choisir les armes sans voler un équipement historique, constituer triade et duo, respecter blessures et extractions. Une recrue peut devenir autonome ; son choix ne doit pas être annulé par un bouton de réaffectation. Le calendrier interdit la prolongation infinie des personnages de film ; les héritiers sont des personnages originaux avec leurs propres chasses.

### 6.4 Compagnons canins et faune
Élargir l'éditeur du chenil aux rigues d'espèce (oreilles, cuir, pattes, mâchoire, harnais et variantes de fourrure), soins, entraînement et signalisation. Les pigmentations de l'espèce n'améliorent pas les dégâts. La mort persistante et le lien d'un chien réel ne sont jamais copiés dans une nouvelle instance.

### 6.5 Montures
Découverte, approche, épreuve de confiance, vrai trajet, selle modulaire, capacité d'emport, animations de montée/descente, fatigue et courage. La monture doit garder sa masse et son squelette (les rigs Yautja joueur/monture doivent partager les poses d'attache).

### 6.6 Véhicules
Compteur d'exemplaire individuel, diagnostic de modules, teinte, consommation, vitesse terrain, réparation, atelier et contrat réel de livraison. Récompense obtenue au comptoir uniquement sur preuve ; impossible de transformer une récompense de module en moto supplémentaire.

### 6.7 Maisons
Acquisition par rang, récompense, achat, clan ou transmission légitime ; implantation dans carte réelle. Décoration par pièce et slot, mannequins/armures/trophées, coffre unique de sauvegarde, défense et services. Une pièce visitée doit correspondre à la résidence réellement détenue et à son niveau de construction.

### 6.8 Personnalisation et archétypes
Pivots stables des six gabarits Yautja, teintes partagées mais respect du matériau (peau, armure, lame, énergie), yeux, mandibules et camouflage animés. Les archétypes sont des **professions et formes**, pas des « races inventées » ni des rangs automatiques. Tester silhouettes sans biomask, vues avant/arrière, arme portée, épaulière/plasmacaster et montage sur véhicule/monture.

## 7. Sources, doublons et éléments connus à ne pas oublier

À réconcilier **avant** un nouvel identifiant : catalogue 48 candidats V5, 22 archétypes, dossiers PHG/NECA/comics/films, profils Exalted One et Dark, alliance du clan de Dek, variantes Young Blood de Bouvetøya, équipements et véhicules des films, races non canines, formes Feral et Badlands. **Une fiche de référence n'est pas un asset runtime** et un visuel généré n'est pas une fidélité 1:1 certifiée.

- **Exalted One** et **Dark** : armes propres, poignées, articulations, sons, biomasks, dialogues et compétences d'époque propres ; ne pas distribuer leurs pièces historiques au hasard par une boutique.
- **Dek** : alliance et rôle dans l'intrigue ne garantissent pas qu'il soit recruté ; définir le contrat de clan, son époque et son consentement avant toute escouade.
- **Viper, Wolf, Scar, Celtic, Chopper, Jungle Hunter, City Hunter** : ne pas copier un individu mort comme recrue de campagne ; un porteur de mémoire original peut vouloir accomplir son propre devoir, sans prétendre à une parenté établie.
- **Faune et montures** : distinguer animaux de chasse, proies hostiles, compagnons possibles et véhicules ; la présence d'une figurine ou d'un crâne de trophée ne suffit pas à construire un corps animé.
- **Asset physique 1:1** : source par œuvre/scène/image ; silhouette, dimensions, perspective, découpe tête/torse/bras/avant-bras/jambes/dreads/armure/masque, pivot et collision ; orientation, poses immobiles/course/saut/mort/projection, montée, camouflage et SFX ; validation comparative humaine obligatoire.

## 8. Ordre de réalisation et critères de fin

| Lot | Priorité | Travail qui reste | Recette indispensable |
| --- | --- | --- | --- |
| V13 QA | P0 | Exécuter les tests ajoutés, typecheck, lint, vérifier état exact de la PR | 1987/1997/2004, aucun PNJ fantôme, vieux saves, dialogues accessibles |
| V14 mission temporelle | P0 | Ajouter année cible et briefing aux **vraies** missions qui avancent le temps | Annulation avant paiement et validation ; un rang sans saut n'alerte jamais |
| V15 fidélité | P0 | Construire les 120 scènes narratives, puis reliure aux 114 contrats existants | Chacun a carte, objectifs, ennemis, conséquences, extraction, débrief |
| V16 acquisition | P0 | Moteur d'offre/récompense atomique pour les voies actuellement design-only | Autorité, lieu, coût, reçu unique, sans duplications |
| V17 personnalisation matérielle | P1 | Pièces 2D par exemplaire, selleries, coques, décoration libre sécurisée | Pivots / vue arrière / corps d'épreuve / comparaison 1:1 |
| V18 économie de clan | P1 | Salaires/parts de clan, production, droits collectifs, six arcs de métiers | Pas de confusion entre caisse commune et marques du joueur |
| V19 continuité et héritiers | P1 | Scènes d'adieu, rites mémoriels, héritiers originaux après films | Aucun canon réécrit ni masque unique transféré par magie |
| V20 recette globale | P0 avant fusion | CI, tests par propriété, stress UI, cartes, mobile, manette, sauvegarde | Rebase conflits, revue artistique, FPS, publication vérifiée |

### Scénarios transversaux obligatoires
1. Double clic, réseau lent, deux onglets : **un seul reçu et débit**.
2. Deux chiens de la même espèce : deux IDs individuels, soins/liaison séparés.
3. Trois maisons connues, une seule active : aucun contenu perdu en changeant de base.
4. Un plan de navire découvert : **aucune nouvelle coque possédée** tant que le chantier n'a pas écrit son droit.
5. Bad Blood, Enforcer, accusé et exilé : quatre états, mandats et pouvoirs distincts.
6. Compagnon blessé en chasse lors d'un saut : voyage refusé, pas de perte silencieuse.
7. Chapitre S4 confirmé avant film, S5 non conclu : preuve S4 conservée ; S5 non jouable après le départ.
8. Un rang reconnu sans changement d'année : aucun avertissement de perte.
9. Une mission annoncée comme temporelle puis annulée : ni marques, ni siège, ni personnage consommés.
10. Import de sauvegarde future/invalide : lecture protégée, jamais de réinitialisation des actifs.

**Statut de production :** la PR #269 demeure distincte de main. Le service de préflight V13 et ses interfaces sont commités, mais une CI verte et la fusion restent nécessaires ; les lots V14–V20 ci-dessus sont de véritables **travaux restants**, pas des fonctionnalités annoncées comme livrées.
