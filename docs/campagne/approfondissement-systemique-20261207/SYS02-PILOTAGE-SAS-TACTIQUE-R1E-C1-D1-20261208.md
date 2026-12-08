# SYS-02 — R1E-C1 et R1E-D1 : vol tactique du cotre et rendez-vous de sas

**Actualisation du 8 décembre :** le [bilan de continuité et validation](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md) décrit les correctifs réunis, les 204 tests locaux et les 8 groupes Chromium exécutés dans un harness isolé. Les sections ci-dessous restent la spécification de ces prototypes ; l’évacuation physique demeure à produire.

**Date : 8 décembre 2026. Lot ajouté à la PR #278 (brouillon, non fusionnée).**
**Statut actuel : prototype codé et testé localement ; voir le bilan courant pour la compilation, les empreintes et le parcours Chromium. GitHub Actions et recette intégrale de campagne restent à qualifier sur la version publiée.**
**Ne PAS déclarer « secouru » ou « vaisseau intact après mission » tant que le cycle R1E-E–I n'a pas été réellement implémenté.**

## 1. Pourquoi ce lot est distinct du simple SOS

Le contrôle R1E-A atteste seulement que la radio du clan a reconnu une balise.
R1E-B réserve un **cotre utilitaire Yautja original de gameplay**, 180 marques et une quantité finie de carburant, sur un reçu unique lié à la coque V89/V161 et au voyage V159. Le moteur R1E-B connaissait une progression abstraite de segments avec retour manuel et sans extraction.

R1E-C1 propose désormais, pour les **nouvelles sorties volontaires**, une séquence de **commande tactique 2D** : un secteur horizontal mesurable, 5 voies latérales, poussée 0/1/2, vitesse, freinage à l'arrêt, balayage et aléas de débris/ions/fragments d'épaves. La position et les dommages au cotre sont le produit déterministe des ordres et de la réserve R1E-B. Ce n'est **pas encore** une trajectoire spatiale cinématique/à l'échelle, un déplacement des NPC sur carte ni un avancement du temps cosmique.

R1E-D1 ouvre un second poste **uniquement après la stabilisation du cotre au point du SOS** : analyser les coordonnées de sas, aligner la liaison, approcher avec carburant, fixer deux pinces séparées, vérifier l'étanchéité, isoler la pression, ouvrir les trappes du sas simulé puis effectuer les opérations **inverses** avant de reprendre le retour. Le sas ouvert ne déplace aucun acteur ni aucun bien. La pression est une variable tactique de cette verticale, pas une simulation complète d'oxygène/atmosphère ou une inspection des vrais modules V89.

**Contrat d'intégrité :** même `tripId`, `ownerCreatedAt`, `hullInstanceId`, `craftInstanceId`, `feeMarks`, `rescueSortieLogR1EB` et ordre de reçu. Pas de nouvelle racine `SaveGame`, pas de ressource dupliquée.

## 2. R1E-C1 — conduite du cotre

| Paramètre | Valeur de gameplay originale | Précaution |
| --- | --- | --- |
| Grille en trajet | `0 .. max(1, atLeg)` secteurs | Pas des kilomètres ou unités astronomiques canoniques |
| Poussée | 0 = arrêt, 1 = croisière, 2 = rapide | Le saut hors du dernier secteur est interdit |
| Position latérale | −2 / −1 / 0 / +1 / +2 | La voie 0 accueille le signal et le quai |
| Carburant | 1 unité par secteur réellement parcouru | Déduit du reçu R1E-B, pas du profil |
| Scanner | 1 balayage par sortie | Montre le secteur de risque, ne déplace pas le joueur |
| Obstacle | 1 secteur déterministe par campagne+SOS | N'a pas d'origine canonique 1:1 |
| Impact croisière | −25 % d'intégrité cotre | La coque personnelle V161 n'est pas touchée |
| Impact rapide | −35 % d'intégrité cotre | Aucun soin automatique, dégâts persistants |
| Réserve initiale | `2 × max(1, atLeg) + 2` | Le surplus 2 sert à l'approche/retrait du sas, pas à un plein global |
| Arrivée à la balise | Secteur final, voie 0, poussée 0, commande `pilot-hold` | L'interaction de sas est distincte |
| Retour | `recall` à poussée nulle → commandes retour → vitesse 0, voie 0, `pilot-dock` | Pas de trajet consommé par un simple changement de phase |
| Chronologie | `tacticalTicks` = nombre de manœuvres locales | **Pas encore** relié au temps/rang/époques |

Le moteur accepte toujours les reçus R1E-B historiques `fly-leg`/`home-leg`. Une nouvelle sortie peut activer `configure-pilot` **avant** de lancer le cotre, après quoi les raccourcis abstraits ne sont plus acceptés. Une fois le mode tactique activé, chaque `pilot-scan`, `pilot-steer`, `pilot-throttle`, `pilot-burn`, `pilot-hold` et `pilot-dock` est une ligne rejouable, impossible à remplacer par des coordonnées libres à l'import.

**Impact provisoire :** la coque du cotre n'a pas encore de modules défectueux détaillés, de membres blessés ni de système de réparation associé ; ce n'est pas une simulation d'avaries complète. Les obstacles restent des conséquences locales de la mini-carte.

## 3. R1E-D1 — procédure d'accostage et confinement

Ordre strict :
1. **Station stable** : vrai R1E-C1 avec `phase=on-station`, `pilot.throttle=0`, `pilot.lateral=0`.
2. **dock-start** : créer le relevé de rendez-vous sans dupliquer la coque V161 ou le cotre.
3. **dock-scan** : révéler l'axe du sas et le risque de joint instable, déterministes à partir de la balise, et jamais envoyés par le bouton.
4. **dock-align** : corriger l'axe sur −2..+2 vers l'axe cible, avant d'engager les micro-propulseurs.
5. **dock-approach** deux fois : separation 2 → 1 → 0 ; première impulsion −1 carburant, seconde phase de contact.
6. **dock-clamp-port** : pince bâbord ; ne donne pas le droit de pressuriser.
7. **dock-clamp-starboard** : deuxième pince ; les deux doivent être fixées pour isoler.
8. **dock-seal** : fermeture et vérification de la liaison de sas.
9. **dock-equalize** : autorisée seulement si le joint procédural n'est pas déclaré instable. En cas de joint suspect, ne pas inventer une réparation ; l'équipage doit desserrer/replier.
10. **dock-open** : ouverture du sas **dans la simulation de procédure seulement**, sans insertion dans un intérieur ni changement de manifeste.
11. **dock-close → dock-depressurize → dock-unseal → dock-release-starboard → dock-release-port** : pas de désarrimage tant que l'ouverture est active, la pression égalisée ou la deuxième pince verrouillée.
12. **dock-withdraw** : rétraction et dégagement, −1 carburant ; seule cette phase `clear` autorise ensuite `recall`.

Les actions sont rejouées dans le même carnet de sortie, chacune avec des préconditions. Réordonner les événements de la sauvegarde, insérer une étape `dock-open` avant mise en pression, déverrouiller une pince sous pression ou demander un nouveau `dock-start` après création rendent le journal invalide.

L'indicateur `sealUnstable` provient encore d'une graine **originale** déterministe de rendez-vous, pas d'un vrai composant de sas. Un raccord R1E-D2 devra remplacer cette graine par l'inspection des pièces physiques, de la réserve d'oxygène et des avaries enregistrées.

## 4. Continuité et gameplay Yautja — contraintes de production

- Une détresse Yautja ne déclenche pas automatiquement un « sauvetage héroïque » : le clan peut envoyer une assistance tout en maintenant ses usages, droits de chasse, règles de quarantaine et décisions de commandement.
- Veille des Astres tient le cap ; Suture Noire prépare le triage et ne guérit pas des blessures par dialogue ; Garde du Seuil contrôle les scellés et la contamination. Leurs recrutements/affectations existants restent la seule preuve de poste disponible.
- La décision de porter un blessé, protéger un captif ou évacuer un chasseur adverse sera une mission physique à choix et conséquences. Un Bad Blood ne devient pas automatiquement un équipier sauvé.
- La chronologie du jeu continue à déterminer si un héros connu est vivant, disponible ou parti vers le destin de son œuvre. Si une mission de rang fait sauter cette période, l'écran doit prévenir avant la confirmation. Les héritiers sont de nouveaux individus, pas des versions ressuscitées.
- Les chasses opportunistes lors du secours, les interceptions d'Enforcers et la guerre des clans exigent des preuves de contact et de visibilité : la présence d'un SOS seule ne crée pas une patrouille omnisciente.

## 5. R1E-D2 — véritable sas 2,5D et physique des équipages : À PRODUIRE

Ce qui manque matériellement, avant qu'on puisse dire « abordage de secours » :
- Scène extérieure 2D avec sprite 1:1 **par appareil référencé** (et DA originale du cotre), collisions de coques, marques de dépression, éjection des gaz, câbles et grappins découpés à leur pivot réel, silhouettes de membres d'équipage.
- Intérieurs instanciés : joueur → couloir de son propre vaisseau endommagé → sas double → cabine du cotre → poste de soins, sans écrans de téléportation déguisés.
- Porte avec coordonnées, ouverture/fermeture, résistance aux avaries, chauffage/pression/énergie/oxygène et capteurs. Le risque `sealUnstable` doit être lu depuis la **véritable pièce avariée**, sans confondre pourcentage de coque et état d'un sas.
- Deux empreintes de coque distinctes, exactement la même `hullInstanceId` d'un écran à l'autre ; aucune création ni destruction d'acteur en changeant de scène.
- Relevé du monde en temps réel : position orbitale ou en transit, dérive, delta-v du cotre, carburant du Clan Ship réellement réservé, disponibilité du pilote et évolution de l'heure de la campagne.

## 6. R1E-E — transfert unique par personne : À PRODUIRE

Pour chaque personne `actorId` : `ownerSave`, `physicalScene`, `shipInstanceId`, `deck`, `room`, `position`, `status`, `weight`, `carriedBy`, `injuries`, `consent`, `loyalty`, `claim`. Le moteur doit vérifier les actions **avant** d'émettre un reçu de transfert :
- Présent sur l'épave ? Dans le bon sas ? Marche-t-il ou est-il porté ? Son porteur a-t-il les mains disponibles ?
- Quelle place est libre dans le cotre ? Une place de triage ne peut pas accueillir deux blessés.
- Un prisonnier, un civil sans défense, un compagnon de clan et un Bad Blood ne sont pas interchangeables pour l'honneur/la détention.
- Transfert validé seulement après traversée physique, mise à jour des deux scènes, fermeture de sas et sauvegarde. Impossible de placer le même ID sur deux navires.
- Les refus, décompressions, décès, départ volontaire ou abandon doivent conserver l'acteur et ses traces dans une scène cohérente, et non le supprimer pour alléger le moteur.

**Dans R1E-C1/D1, aucun de ces champs n'est réellement installé dans SaveGame et aucune récompense n'est attribuée.**

## 7. R1E-F–I — cargaison, épaves, retour, poursuite et art : À PRODUIRE

- **F / Cargaison** : caisse réellement arrimée, stocks, biomask, crâne/trophée prélevé, équipement contaminé, monture et matériel lourd avec masses/volumes/capacités, droits de prise et reçus distincts. Limite du cotre : 4 unités de prototype, **non encore chargeables**.
- **G / Retour** : maintien de l'énergie/oxygène et des blessés, interception en trajet, alerte de clan, vérification des deux coques, réception au vrai hangar, débrief avec récompense seulement après retour concret et usage loyal.
- **H / Épave** : instance persistante par secteur, corps/caisses/armes encore présents, droit de propriété, abordage ou reprise de pièces, vaisseau de remorquage réellement acquis. Le cotre R1E-B a `towCapacity:0`.
- **I / Chronologie et conséquences** : calendrier monde, disponibilité de certains compagnons et pertes de fenêtres, avertissement avant rite irréversible, relations et réputation, quêtes ultérieures de vengeance ou loyauté.
- **Art et QA** : pour chaque pièce, référence source, orientation, taille 1:1, pivot, partie séparée, frame, layer, transparence, collision, certification lore. Les vecteurs HUD et formes provisoires R1E-C1/D1 ne sont pas des sprites certifiés.

## 8. QA codée et non codée

Dans la branche de PR #278 :
- `tests/space-rescue-pilot-r1ec.test.mjs` : 9 tests de configuration, navigation, évitement, impact, poussée excessive, freinage, anti-fraude du journal, campagne inchangée et compatibilité.
- `tests/space-rescue-docking-r1ed.test.mjs` : 6 tests de préconditions, arrimage complet, joint instable, pinces, anti-fraude et UI.
- `.github/workflows/sys02-route-return.yml` inclut ces tests et les nouveaux modules/TSX dans le typecheck et ESLint.

**Qualification actuelle :** les 15 tests C1/D1 passent dans la suite de 204 tests. Le parcours Chromium couvre les consoles, le clavier, la reprise et la disposition mobile. Résultat GitHub Actions sur le SHA définitif, parcours intégral de campagne, manette, appareil tactile, lecteur d’écran, performances, images 1:1, vraie physique orbitale, personnes et périodes chronologiques restent à vérifier séparément.

## 9. Parcours cible complet après ces deux verticales

`vaisseau endommagé → SOS R1C → radio R1E-A → recrutement/preuve → mobilisation R1E-B → pilotage 2D R1E-C1 → stabilisation → procédure de sas R1E-D1 → [véritable entrée instanciée R1E-D2] → [blessé porté, équipage/cargo transféré R1E-E/F] → [dégagement] → retour réel → hangar/triage/contrat de clan → [épave/remorquage et continuité temporelle]`.

**Aujourd'hui, la boucle s'arrête aux procédures de poste ; elle ne permet pas encore de réaliser les segments en crochets.**
