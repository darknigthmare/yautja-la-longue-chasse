# V4 — Acquisition multimodale, niveaux, rareté et statistiques complètes

**Yautja — La Longue Chasse** · **7 décembre 2026** · **PR #269**.
**Statut :** bible technique et équilibrage proposé + première consultation runtime via les modules acquisitionProgressionV1 et AcquisitionProgressionPanelV1. Une voie de catalogue marquée « à développer » ne représente PAS un nouvel achat ou une nouvelle quête jouable.

## 1. Quinze façons d'obtenir un élément

**Un élément acquérable n'est pas forcément un objet à acheter.** L'espèce, la personne, le clan, les propriétaires et le contexte ont priorité sur les recettes de loot.

| Voie | Déroulé requis | Garde-fou commun |
| --- | --- | --- |
| Boutique / éleveur | Accéder au vrai comptoir, permis, rang, prix, choix, paiement et reçu | Un aperçu et une offre ne valent pas une acquisition |
| Mission / quête | Accepter, jouer, réussir, revenir au donneur | Pas de rétro-accomplissement à partir d'une ancienne chasse |
| Récompense | Rite, exploit ou victoire, puis action de remise et preuve unique | Un rang ou un trophée de catalogue ne crée pas un nouveau bien |
| Découverte dans la nature | Explorer une zone réelle, interagir, scanner et rapporter une découverte | Découvrir ≠ posséder : si vivant, accord/dressage |
| Événement spécial | Déclencheur unique, participant éligible, défi et preuve | Pas d'événement gratuit ni d'horloge locale falsifiable |
| Capture / apprivoisement | Créature physique, capture conforme à l'espèce, confiance, soins, habitat | Pas de capture d'un personnage sensible pour le « recruter » |
| Artisanat / construction | Plans vérifiés, matières réellement possédées, atelier accessible, coût et fabrication | Débit de matériaux et attribution atomiques |
| Contrat de clan | Conversation, épreuve, rang, réputation, accord, quartier et poste | Les honoraires ne sont pas l'achat d'une personne |
| Affiliation de faction | Mandat/juridiction Enforcer OU réseau Bad Blood réellement débloqué | Exilé ≠ Bad Blood ; masque ≠ mandat |
| Tournoi / rite | Combat ou parcours jouable, règles, victoire, preuve et remise | Pas de prix sans victoire |
| Héritage | Donateur, mort/cession, lignée ou serment sourcé, droit et transfert | Héritier vivant distinct du défunt, pas de clonage |
| Prêt / formation | Établissement, prêt, état, temps, restitution ou nouveau contrat | Prêt ≠ propriété sans reçu séparé |
| Épave / récupération | Trouvaille réelle, statut légal, réparation, certificat et remise | Un véhicule abandonné peut appartenir à un clan |
| Pacte / accord individuel | Rencontre, étapes spécifiques, consentement et autonomie | Une recrue n'est pas une marchandise |
| Commande collective | Conseil de clan, mandat, ressources, chantier, équipage, lancement | Le Clan Ship collectif n'est pas une coque du joueur |

**Champs obligatoires à terme pour toute offre :** identifiant unique, modèle/instance, catégorie, source film/comics/jeu/création, continuité, méthode, lieu/région/coordonnées, vendeur ou autorité, niveau conseillé, rang minimal, mandat/faction, conditions de quête, prix de jeu, récompenses, limites de stock, rareté, XP concerné, preuves, identité du propriétaire, transaction atomique, retrait/retour, restrictions de sauvegarde et statut technique.

Une voie **runtime** a un fournisseur métier existant, mais peut être verrouillée pour ce joueur. **Design-only** signifie fonctionnalité à produire. **Non-ownership** signifie qu'il s'agit d'une visite, prêt ou référence sans transfert de propriété.

### 1.1. Nature et exploration

Tout élément ramassé ou rencontré doit être lié à une **carte réelle** avec planète/biome/zone, seed et version, coordonnées, sprite visible, collisions, navigation, interaction, preuve de découverte et état persistant. Une tanière trouvée n'accorde pas automatiquement son chien ; un Yautja rencontré ne devient pas subordonné ; l'inspection d'une épave ne délivre pas un titre de propriété ; la visite d'une maison ne fait pas du joueur son propriétaire.

Pour les épaves : établir la provenance, analyser dégâts, retrouver les modules, droit de récupération, transport/remorquage, véritable atelier et remise au garage ou chantier. Une épave peut avoir une quête de restitution à un clan adverse, plus intéressante qu'un simple bouton « prendre ».

### 1.2. Événements et récompenses

Un événement possède un identifiant unique, une période contrôlée par une autorité de confiance si nécessaire, son instance/seed de planète, ses conditions, ses PNJ, étapes, combat/concours, résultat, reçu unique et récompense. Limiter la répétition par personnage/compte/clan selon le type. Aucun bien, marque ou XP ne doit être créé sur un simple changement de date locale ni lors d'un deuxième débrief.

## 2. Niveaux 1–50, tier et rareté : un système distinct du rang Yautja

**Nouveau barème de conception, non canonique et non encore appliqué aux dégâts :**

| Palier | Niveau cible initial | Rareté de catalogue | Accès suggéré |
| --- | ---: | --- | --- |
| T1 | 1 | Commun | Formation ou équipement de base |
| T2 | 11 | Inhabituel | Blooded ou épreuve spécialisée |
| T3 | 21 | Rare | Chasse significative, rite ou réputation |
| T4 | 31 | Élite | Défis avancés, gestion des ressources |
| T5 | 41 | Légendaire | Arc exceptionnel, conseil ou événement majeur |
| Cap cible | 50 | À équilibrer | Progression réelle, jamais honorifique par simple achat |

La PR génère pour **chaque modèle** un niveau cible d'équilibrage et un tier de rareté, sans l'écrire dans la sauvegarde. Il faut séparer :
- **Rang Yautja** (Young Blood, Blooded, Elite, Elder, etc.) : rites, chasses et chronique du clan, pas une jauge XP achetable.
- **Niveau de personnage futur** : XP, talents, maîtrise, progression 1–50 et blessures ; migrations de sauvegarde requises.
- **Palier réel du bien** : chien/monture via BOND 0–100 et seuils 25/50/75/100, véhicule via 4 modules de 0 à 3, maison via respect et droits, Clan Ship via mandat/commission. Ces paliers ne sont **pas** de l'XP.
- **Rareté** : fréquence d'une offre et prestige de sa source ; ne se confond pas avec le rang ou le niveau.

**Courbe XP candidate (pas du runtime) :** XP cumulé pour atteindre le niveau L = 100 × (L − 1)² + 2,5 × (L − 1)³. Régler la courbe au moyen de simulations et quêtes existantes avant publication. Aucun XP gratuit pendant un stockage au chenil, au garage, dans les quartiers ou pendant une scène de dialogue.

**Exigence du moteur de stats :** chaque valeur porte valeur, unité, source, degré de certitude et formule. Un champ inconnu vaut **non défini**, jamais un zéro fictif. Distinguer runtime, source de catalogue, design-only et données manquantes.

## 3. ACOLYTES — Acquisitions, rang, niveau et statistiques

**Voies :** accord de jeune chasseur volontaire, présentation par le clan, récompense de rite, recrutement après mission personnelle, héritier de chasseur mort mais nouvel individu original, événement clanique, contact rare Enforcer sous mandat, pacte renégat Bad Blood explicitement scénarisé. **Aucune vente de la personne** : on peut acheter formation, équipement et hébergement.

**Données réellement présentes dans cette PR :** Saar-Kesh, pisteur original, 78 PV, dégâts de base 5, cadence 2,15 s ; Vrakh-Sen, gardien original, 92 PV, dégâts 6, cadence 2,4 s. Chasse de reconnaissance, trois décisions d'entraînement, accord, réserve, alcôve achetée puis option de triade, sans promotion automatique. Les six missions de loyauté prévues par personne restent du design.

**Fiche stat finale :** PV max/actuels, armure par pièce, résistance acide/feu/toxine/choc, dégâts de mêlée, dégâts plasma, portée, cadence, précision, rapidité, esquive, saut, endurance, récupération de stamina, camouflage/énergie/visibilité, traque/perception/rayon biomask, maîtrise de chaque arme (dont gauntlet/plasmacaster/bras), expérience, rang, discipline, honneur personnel, respect du clan, loyauté, confiance, conflits, personnalité, ordre de mission, blessures, charge, équipement, état, animations rig/mandibules/yeux, capacité de duo et disponibilité inter-modes.

**Spécialisations** : pisteur, garde, combattant, technicien, médecin, Enforcer, renégat et vétéran ; chaque branche a forces/faiblesses et contre-jeu. Une unité iconique puissante doit être **unique**, disponible seulement après une vraie histoire, avec entretien, fatigue, blessures et limites de déploiement.

## 4. CHIENS DE CHASSE — Acquisition et statistiques

**Déjà jouable dans le dépôt :** adoption au chenil CITY-28 au tarif local de 12 marques pour animaux génériques ; Brèche, Silex et Rhazor demandent leurs accords narratifs et des habitats. Places limitées à 12, décès définitifs, BOND et ordres. **À ajouter** : rencontre en pleine nature, sauvetage, capture non létale, éleveurs spécialisés, génétique/élevage, héritage d'un dresseur, événements.

**Stats runtime par aptitude :**
| Profil | PV | Vitesse | Portée de marquage | Vitesse de rabattage |
| --- | ---: | ---: | ---: | ---: |
| Pisteur | 52 | 304 | 175 | 60 |
| Rabatteur | 64 | 266 | 126 | 96 |
| Gardien | 78 | 222 | 130 | 76 |

**États réels** : lien 0–100, soins, blessé/mort, ordres selon seuils, nom, identité, tenue de harnais. **Stats à développer** : morsure et dégâts/cooldown, résistance, instinct, odorat, discrétion, défense, endurance, peur, obéissance, tempérament, santé biologique, taille, couleur de peau/fourrure, couleurs d'yeux, traits ADN et hérédité. Les nouvelles palettes V3 restent **cosmétiques**, jamais des buffs cachés.

**Niveau** : tier de rareté futur 1–50, palier BOND actuel 1–5 calculé indépendamment, pas d'XP par achat.

## 5. MONTURES — Acquisition et statistiques

**Voies** : capture et confiance en biome, tournoi des Bêtes V156 pour les montures autorisées, élevage (futur), marchands/écuries (futur), récompense de chasse, héritage, événement rare de planète. Épreuves physiques, retour réel à l'écurie, respect du comportement animal ; ni capture automatique à la découverte ni sellerie sans pivots.

**Champs natifs à réutiliser par espèce** : huit indices du catalogue mobilité (vitesse, accélération, maniabilité, défense, offense, traversée, furtivité, cargo), BOND, fatigue, blessures, séances et preuves d'adoption/épreuve. **Manquants** : PV, endurance/régénération, vitesse trot/sprint, saut, charge/morsure, résistances élémentaires, sang-froid, peur, poids, collision, modules de selle/harnais et armure, confort et slots cargo, capacités par terrain, animations montées/descente et postures sur six gabarits.

**Niveau** : niveau cible T1–T5 par modèle, palier BOND effectif 1–5 ; progression XP autonome et élevage ADN restent à créer.

## 6. VEHICLES — Acquisition et statistiques

**Voies** : achat au garage (actuellement une petite partie réellement vendue), remises après quête et formation, primes de guerre, fabrication à la forge, véhicule récupéré dans la nature/épave, événement de course, dotation Enforcer ou contrebande Bad Blood. Garder l'identité de prêt séparée de la machine possédée.

**Pour chaque entrée du catalogue mobilité :**
- 8 indices : vitesse, accélération, maniabilité, armure, attaque, franchissement, furtivité, capacité.
- 7 mesures moteur : vitesse, accélération, rotation, résistance aux chocs, cargo kg, refroidissement, consommation.
- 4 modules : drive, armor, cargo, cooling, chacun niveau 0–3 ; état, énergie, distance et coûts d'atelier persistants.
- **À produire** : HP moteur, blindages avant/arrière, dégâts localisés, chaleur réelle, bruit, signature thermique, camouflage, nombre de sièges fonctionnels, armes, DPS/portée/cadence, masse, garde au sol, roues/suspensions/pivots, terrain, collision et pièces de carrosserie modulaire.

**Niveau réel d'atelier** : 1 + somme des 4 niveaux de modules (maximum 13), distinct du niveau de design 1–50. Les plans Éclaireur/Convoi/Rempart/Chaleur extrême installent **un seul** module payé/validé à la fois.

## 7. SHIPS — Acquisition et statistiques

**Voies** : droits du chantier V89/V161 (seulement pour son modèle source), boutique spatiale sous permis (futur), récompense de clan (futur), épave dans l'espace puis reprise des droits (futur), construction/assemblage (futur), héritage de coque (futur), événement spatial (futur), classe Enforcer/Bad Blood selon mandat/branche (futur). **Débloquer un modèle de catalogue par honneur/trophées ≠ posséder la coque.**

**8 indices proposés par rôle, 0–10, non reliés au moteur :** coque, protection/boucliers, armement, propulsion, maniabilité, soute, capteurs, autonomie. **Stats supplémentaires à produire :** masse, blindages par zone, puissance/quantité de réacteurs, tuyères détachables, vitesse subluminique et interstellaire, manœuvre, chaleur, furtivité, signature énergétique, armement/tourelles, DPS et cadence, consommation, recharge de boucliers, cargaison, crew, hangars, réparation, pièces de coque 1:1, VFX et SFX par réacteur.

**Niveau** : design selon rôle 1–50 ; coque et modules physiques devront avoir leur propre instance/leveling. Le système de peinture V1 demeure par **modèle**, pas par exemplaire unique.

## 8. CLAN SHIPS — Acquisition, personnel et statistiques

**Voies** : Conseil, mandat, achat de chantier négocié, commande collective, victoire de clan, héritage de commandement, construction modulaire, alliance, événement spatial. Une coque de clan collective **ne devient pas un bien personnel par sélection d'un catalogue**.

**Runtime source** : 6 membres de clan uniques sous contrat, installations/quartiers de capacité 7/13/19, droits d'accès, projet de coque, relations au conseil, dossiers achevés. **À développer** : types de vaisseaux-mères achetables, armures/réacteurs, puissance, défense anti-chasseurs, drones/escadrons, ressources, stocks, personnel par spécialité, quarts, salaires/entretien, réputation, loyauté, morale, armurerie/forge, hangars, chenil, écurie, medbay, salles modulaires, défense de la flotte, perte de mandat, ravitaillement.

**Niveau** : classe de coque T5/41 de conception ; état réel de commission/mandat en 4 étapes, non XP. Le niveau d'un spécialiste ne monte pas la coque sans poste et effet physique prouvés.

## 9. HOUSE — Acquisition et statistiques

**Voies** : droit local gagné après mission et respect (runtime), boutique immobilière agréée (futur), découverte d'une demeure puis revendication/régularisation (futur), héritage, construction, événement et récompense de clan. Les meubles se fabriquent, se trouvent ou s'achètent avec leurs propres droits et identifiants ; ils ne sont pas créés par la visite d'une maison.

**Stats existantes** : pièces et emplacements, seuil d'habitation, seuil pour meubler, seuil pour recevoir, respect local, objets uniques installés, transfert et une résidence active globale. **Stats à produire** : confort, prestige, stockage borné, sécurité, protection, production/forge, énergie, décoration de murs et sols, visiteurs, bonus de repos, atelier, trophées exposés, jardin/cour, extensions, coûts et collisions.

**Niveau** : tier de rang requis + palier de respect local, distinct du futur XP. Éditeur de placement libre 2D et interactions vérifiées dans les pièces existantes avant l'ajout de propriétés.

## 10. Faction, économie et provenance : règles bloquantes

**Chasseur** : rang, réputation, rite et contrat. **Enforcer** : mandat nominatif valide, juridiction, droit de capture ; aucun badge cosmétique ne le remplace. **Bad Blood** : rupture réelle et contact renégat prouvé ; un exilé n'est pas automatiquement Bad Blood. Chaque offre rare a un plafond, des contreparties, une condition de loyauté/rang et des conséquences. Un personnage d'un film mort peut motiver un **nouvel héritier de clan original**, jamais ressusciter avec même ID. La provenance film/comics/jeu/NECA/original et la fidélité visuelle sont des attributs distincts.

L'économie doit lier prix de base, rareté, stock, zone, taxes éventuelles du clan, ressources, réparation, services, temps, revente et plafonds anti-inflation. **Ne pas inventer des prix « canoniques »**. L'autorité propriétaire du bien reste dans les registres existants ; le catalogue V4 est un lecteur, pas un magasin global.

## 11. Implémentation de la PR et critères d'acceptation

**Code ajouté** : moteur de fiches acquisitionProgressionV1.ts (voies, stats, niveaux proposés et état réel depuis les catalogues), écran AcquisitionProgressionPanelV1.tsx avec filtres par domaine, recherche, acquis uniquement, stats et provenance ; visible à bord du Clan Ship. Test acquisition-progression-v1.test.mjs. Un nouveau bien exige toujours l'action du poste réel.

**À réaliser** : capteurs/événements physiques, shops réels pour les voies futures, contrats spécifiques, équilibrage du leveling XP pour chaque domaine, modules détachables 1:1, génétique, amélioration des fiches de personnel et acquisition d'autres coques, sauvegarde multi-onglets et vérification Excel par feuille/cellule.

**QA bloquante** : 1) catalogue jamais propriétaire ; 2) voies runtime correctement sourcées ; 3) événements non réclamés deux fois ; 4) niveau de design distinct d'un niveau XP absent ; 5) stat manquante affichée comme non définie ; 6) aucun personnage acheté comme marchandise ; 7) absence de mort ressuscitée ; 8) gamepad/mobile et performance de la liste complète ; 9) tests de sauvegarde et droit d'alignement ; 10) aucune fidélité 1:1 déclarée sans revue artistique.

## 12. Réconciliation technique V4.1 — statistiques et filtres complets

**Nouvelle livraison de code dans la même PR (branche non fusionnée) :**
- `app/game/systems/acquisitionStatBlueprintsV1.ts` : référentiel de caractéristiques **par chacune des huit familles de l'interface** (Acolytes, compagnons/personnel, chiens, montures, véhicules, vaisseaux personnels, Clan Ships, maisons). Les rubriques couvrent la santé, les résistances, le combat, le déplacement, l'autonomie, la gestion d'infrastructure, l'équipement, l'apparence génétique et les ressources adaptées à chaque catégorie.
- `acquisitionStatCoverageV1` complète chaque fiche **sans remplacer la moindre valeur déjà issue du moteur**. Les champs non implémentés gardent `value=null` et `evidence=design-only`. Le catalogue n'applique ni points gratuits, ni multiplicateur de puissance, ni nouvelle propriété au joueur.
- Le terminal `AcquisitionProgressionPanelV1` permet désormais de **filtrer les quinze méthodes d'acquisition** et l'état technique « système présent » / « à produire », en plus des catégories, de la recherche et des biens obtenus. Chaque ligne affiche le niveau **conseillé d'équilibrage**, la rareté et le nombre de méthodes déjà disponibles ou seulement prévues.
- La fiche affiche également lorsque c'est renseigné par le code : rang requis, permis de circulation, statut de l'offre, préparation d'un Acolyte, contrats nécessaires, disponibilité d'un spécialiste, capacité du chenil, progression de maison et accès au Clan Ship. Ces valeurs sont **lues** depuis les registres et peuvent signifier « manquant ».
- Les épreuves de confiance et d'adoption des montures ont été **distinguées de la capture dans la nature** : la confiance est disponible pour les espèces déjà couvertes, mais la capture sauvage est une voie à développer. Cette correction évite d'annoncer comme jouable une mécanique qui n'existe pas.
- `tests/acquisition-progression-v1.test.mjs` étend les vérifications : 8 familles de stats, 20+ propriétés par famille, chaque ID unique, conservation des valeurs runtime, 15 voies, distinction capture/confiance et absence de droits gratuits.

**Important :** cette extension livre un **catalogue technique plus complet et un outil de planification**, pas encore une nouvelle économie de loot, des mutations, une vente de vaisseaux rares ou un système de XP actif. Les vrais prix/reçus, périmètres d'alignement, animations 1:1, dialogues et conditions de niveau devront être validés par les futurs travaux du backlog. Des erreurs TypeScript remontées sur une révision précédente de la PR ont été corrigées, mais aucune réussite de CI de cette dernière révision n'est revendiquée avant vérification.

## 13. Identités individuelles et classes de Clan Ship (V4.2)

### 13.1. Une race de chien n'est pas un individu

**Correction de l'index :** les chiens utilisent des identifiants uniques de garde/soin dans `huntingHoundsV147`. Le catalogue sépare désormais :
- **Fiche de race/modèle** : aptitude source (pisteur, rabatteur, gardien), statistiques techniques de l'espèce et voies de recrutement envisageables.
- **Fiche individuelle** (ID `hound-instance:<identifiant physique>`) : nom réellement acquis, BOND personnel, condition blessé/tombé, sélection pour la prochaine chasse et statut durable.
- Deux animaux ayant la même source catalogue ne partagent **ni leur identité, ni leurs blessures, ni leur BOND**. Une seule fiche correspond au même chien physique ; on ne compte pas une race et son individu comme deux possessions.
- Animal de provenance illisible/ancienne : fiche individuelle conservée avec origine manquante, sans le transformer en nouveau chien gratuit.

Tests ciblés : deux chiens de même race ayant deux BOND et une sélection différents, aucune double possession.

### 13.2. Six classes **proposées** de Clan Ships (créations originales du jeu)

Ces classes donnent un **axe de production**, **pas des coques achetables ou dessinées aujourd'hui**. Toutes leurs voies sont `design-only`. Les valeurs sont des **objectifs de conception**, sans effet sur la simulation spatiale du Clan Ship actuel.

| ID stable de design | Classe originale | Tier / niveau conseillé | Effectif cible | Baies de chasseurs cibles | Salles cibles | Acquisition à développer |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `design-clan-scout-barge` | Barge de reconnaissance clanique | T2 / 11 | 12 | 1 | 5 | Contrat de clan + chantier local |
| `design-clan-raid-corvette` | Corvette des chasses de clan | T3 / 21 | 24 | 2 | 8 | Réputation + escorte / récupération |
| `design-clan-war-frigate` | Frégate des Enforcers de clan | T4 / 31 | 48 | 4 | 12 | **Mandat** judiciaire, construction et équipage |
| `design-clan-hunt-carrier` | Porte-chasseurs des longues traques | T4 / 31 | 72 | 6 | 16 | Expéditions de clan, contrat + modules |
| `design-clan-ancestral-mothership` | Vaisseau-mère de la Veille ancestrale | T5 / 41 | 240 | 12 | 24 | Conseil/Elder, grande campagne et chantier |
| `design-clan-royal-ark` | Arche du conseil des clans | T5 / 41 | 420 | 18 | 32 | Autorité collective exceptionnelle et ressources |

**À vérifier avant mise en production :** volume réel 2,5D, modèle HD avec pièces séparées, équipages/missions/capacité, loyauté du clan, contraintes des sas, recettes et ressources, trajectoires, interactions de rooms et animation des réacteurs/portes. Les coques de classe ne remplacent pas le navire-mère collectif existant, qui conserve les droits de `clanShipDocking` et les six employés originaux. Les nombres proposés ne sont **pas** des chiffres de films/NECA/PHG.

Le moteur de catalogue expose ces six entrées à côté du vaisseau collectif **avec aucun droit de possession et aucune méthode d'achat active**. La règle « Enforcer » s'appliquera via mandat effectif ; une armure ou un skin ne confère pas d'accès à la frégate.

### 13.3. Éligibilité contextualisée par les vrais registres

Les fiches de véhicules montrent le permis effectivement attesté, rang minimal, mode de vente et statut de production. Les Acolytes/compagnons montrent la progression de contact, les trois étapes de préparation, contrats de clan requis et affectations. Les chiens indiquent l'occupation du chenil et la sélection réelle. Les propriétés montrent droits acquis, rang et résidence active. Le Clan Ship affiche mandat et accès collectif.

Ces indices sont **des lectures** ; une fiche indiquant « mécanisme existant » n'autorise toujours pas à cliquer pour acheter depuis n'importe quelle planète. L'interaction et la transaction doivent avoir lieu au comptoir, chenil, écurie, quai, conseil ou seuil déjà prévu par le jeu.
