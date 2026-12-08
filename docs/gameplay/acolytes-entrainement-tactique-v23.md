# V23 — Acolytes : entraînement tactique physique et doctrines de terrain

**Statut au 8 décembre 2026 :** code de la vertical slice sur la branche de développement PR #269, non fusionné, sans publication Vercel validée. Les vrais sprites, animations de duel et cartes individuelles nouvelles ne sont pas déclarés livrés.

**Suite V24 :** [mentorat avec Lance-Fendue et arène mobile](acolytes-mentorat-arene-v24.md). Cette suite corrige le validateur `completedRevision`, préserve les anciens reçus du joueur et ajoute une autre manière de gagner la même doctrine avec une preuve de chasse unique.

## 1. Place dans le système de progression

- **V21 :** apparence indépendante, dreads, couleurs et combinaison par recrue, uniquement cosmétique.
- **V22 :** niveau 1–50, XP réels issus des retours de chasse avec extraction vivante, bonus bornés aux frappes de terrain ; ne représente pas un rang social.
- **V23 :** discipline acquise lors d'un exercice individuel au cercle de la coque, après une chasse du même cadet réellement validée ; ne représente ni loyauté, ni promotion, ni achat.
- **Loyauté :** six chapitres personnels et dialogue de serment ou indépendance, toujours distincts de la maîtrise et de l'entraînement.

La règle de provenance est la suivante : accord de recrutement réel → quartier de cette coque installé → véritable chasse en triade → extrait vivant → reçu de maîtrise V22 → exercice au bon cercle avec trois choix tactiques → reçu V23 → doctrine conditionnelle en combat. Aucun menu ne peut fabriquer un combattant, une coque ou un précédent historique.

## 2. Saar-Kesh, pisteur des dunes

**Programme : La piste et le vivant.** Création originale du jeu, pas une scène de film.

| Épreuve | Situation | Réponse loyale et utile | Refus |
|---|---|---|---|
| Fausse piste | Traces contradictoires et voie dangereuse | Scanner, marquer le passage dangereux | Foncer sans identifier |
| Angle aveugle | Proie virtuelle derrière un obstacle, allié proche | Changer d'angle, préserver ligne de tir | Tirer aveuglément |
| Chemin du retour | Poursuite facultative et sortie qui se ferme | Baliser et extraire l'équipe | Abandonner l'allié |

**Doctrine tracking :** un cadet sain suivant l'équipe gagne +15 unités/seconde sur sa vitesse native (205 → 220 u/s). À faible santé, la vitesse reste 125 u/s. Le moteur conserve collisions, relief, obstacles, pièges, furtivité, ligne de vue, gravité et ordres. Aucun radar omniscient, téléportation ni arme donnée.

## 3. Vrakh-Sen, garde des cendres

**Programme : Tenir la dernière porte.**

| Épreuve | Situation | Réponse loyale et utile | Refus |
|---|---|---|---|
| Champ de tir | Menace et compagnon dans le même couloir | Identifier la menace avant engagement | Tirer indistinctement |
| Alliés à terre | Repli d'un partenaire blessé | Tenir le passage pendant l'évacuation | Partir au trophée |
| Sas sous pression | Fermeture imminente et équipe incomplète | Compter les alliés avant verrouillage | Enfermer un compagnon dehors |

**Doctrine rear-guard :** en ordre Tenir, le garde peut sélectionner une menace déjà engagée jusqu'à 115 unités au lieu de 100 ; **la hitbox de frappe reste de 108 unités**. La sélection exige toujours détection hostile, visibilité, état actif, ennemis non-boss et trajectoire non bloquée. Aucun tir à travers les murs ni dégâts supplémentaires automatiques.

## 4. Poste physique, consentement et cycle d'entraînement

Les salles réelles sont training-arena du vaisseau personnel et entrainement du Clan Ship. La station de service vérifie la proximité du joueur dans la scène réelle, le site actuel, le bon ID de coque et le contrat du cadet. La coque doit appartenir à la campagne, et un Clan Ship doit être autorisé.

Le cadet doit être recruté, vivant, disponible, affecté à cette coque, installé dans une alcôve, hors déploiement et hors refit. Son choix d’indépendance empêche une nouvelle séance. Le joueur guide les situations textuelles V23. Lance-Fendue peut désormais encadrer les exercices mobiles V24 ; les autres vétérans et les Elders restent à développer avec leurs propres droits et préférences.

Le joueur peut commencer un exercice seulement si un reçu V22 d'une **nouvelle extraction réellement accomplie par ce cadet** n'a pas déjà servi. Une séance sauvegarde preuve, vaisseau, site et décisions de trois étapes. Un choix incohérent renvoie une explication sans récompense ; un choix correct fait avancer l'étape et la révision atomique du registre. L'annulation laisse la preuve inutilisée. Le dernier choix valide le reçu V23 avec la révision de résidence comme preuve de commit, et non une date client inventée.

## 5. Fatigue, médecine et limites

Chaque séance achevée apporte **30 points de fatigue** jusqu'à 60. Une vraie chasse ultérieure, du bon cadet et avec extraction vivante, fait récupérer **15 points** lors du règlement de la même mission. À 60, aucune nouvelle séance ne démarre. Les soins, réserves, blessures et absences doivent continuer à utiliser les systèmes propriétaires existants.

Les entraînements sont plafonnés à **128 reçus par individu** ; chaque preuve est unique par mission + numéro de tentative + runId. Une même preuve ne peut alimenter deux séances. La progression ne verse pas d'XP V22 supplémentaire, ni Marques, masque, droit de coque, grade ou recrutement.

## 6. Sauvegardes et isolation des individus

Le registre d'origine reste SaveGame.companionResidence. Le champ facultatif trainingV23 porte, pour chacun des deux cadets, ses sessions terminées, la séance en cours et la fatigue. Le moteur de validation rejette les champs inattendus, mauvaise identité, faux runId, source de maîtrise absente, étape incohérente, réponse non autorisée, reçu dupliqué, fatigue hors limites et révision future. Les archives antérieures sans ce champ demeurent compatibles.

Le cadrage de jeu reste Yautja : un rôle d'apprentissage ne peut confisquer un équipement historique, effacer la loyauté ou imposer le retour de personnages morts. Les héritiers originaux conservent leurs identités, leurs liens de clan étant explicitement créations du fan-game quand non attestés.

## 7. Intégration de code V23

| Fichier | Raccordement |
|---|---|
| app/game/systems/companionTrainingV23.ts | Deux programmes originaux ; règles de preuves, stages, doctrine, fatigue |
| app/game/systems/companionResidence.ts | Actions begin, choice, cancel ; poste, vraie présence, contraintes de sauvegarde et récupération après vraie mission |
| app/game/CompanionResidencePanel.tsx | Étapes et décisions, retour au cercle, fatigue et source de chasse, état en cours |
| app/game/systems/huntInsertion.ts | Pisteur 205→220 en suivi valide ; garde 100→115 en acquisition de menace |
| app/game/HuntCanvas.tsx et GameClient.tsx | Source V23 figée en début de chasse et reprise, HUD de doctrine |
| app/game/systems/acquisitionProgressionV1.ts | Lecture seule de la fatigue, des séances et de la technique |
| tests/companion-residence.test.mjs | Retours, étapes, annulation, fraude, sauvegardes et isolation des cadets |
| tests/hunt-insertion.test.mjs | Effets réellement calculés dans la simulation native |
| .github/workflows/yautja-cadet-training-v23.yml | Tests ciblés, Next typegen, TypeScript, ESLint |

**Attention :** la présence de tests et de fichiers ne signifie pas que leurs résultats sont verts. Les jobs GitHub Actions du dernier SHA et l'intégration navigateur restent des critères de fin.

## 8. Chantiers V24 et ultérieurs explicitement non livrés

**Mentorat réel :** Lance-Fendue est raccordé dans la [suite V24](acolytes-mentorat-arene-v24.md). Les autres vétérans, Elders et spécialistes, leurs préférences et leur fatigue propre restent à produire, avec consentement et autorité propres.

**Entraînement jouable en mouvement :** la suite V24 ajoute deux parcours de simulation avec déplacement, obstacles, portée, visibilité, parades et évacuation. Les duels libres, nouvelles poses de combat et variantes d’arènes restent à produire. Les réussites reposent sur la simulation, et non sur les trois choix V23.

**Attaques signatures :** tracer des empreintes réellement présentes, poser des marqueurs de sûreté, interception de coup et formation en couloir avec consommation de ressources, cooldown et collisions ; ne pas se contenter d'un nouveau bonus numérique.

**Les 33 arcs de loyauté :** six cartes véritablement originales par compagnon, cinématiques, boss, VFX/SFX, dialogues et extractions indépendantes des huit cartes actuellement réutilisées. Les 198 chapitres prévus ne doivent pas être annoncés comme 198 missions uniques jouables sans production.

**Vaisseaux et Clan Ships :** nouveaux exercices d'escorte, d'abordage et de fermeture de sas ; postes de mentor, chaîne d'autorité, casiers, hangars, équipements, pertes et mémoires selon l'époque.

**Animaux, véhicules, maisons :** voies de dressage par espèce et BOND des chiens et montures, conduite de châssis réellement possédé, ateliers en maison autorisée ; aucune conversion automatique d'XP Yautja en propriétés.

**Art fidèle aux références :** sprites face/dos, Yautja non humains, dreads et biomasks détachables, armures et harnais avec pivots, poses, sauts, esquives, entraînement, blessures, défenses, sortie de coque, animations de monture. Chaque asset reste candidate jusqu'à revue de source, de gabarit, des vues, des pivots et du rendu, jamais certifié 1:1 à partir d'un manifeste seul.

## 9. Conditions de livraison définitive

Un seul personnage réel gagne la doctrine après trois choix correctement accomplis au bon cercle. Recrue non consentante, quart absent, mauvais site, mission solo, extract invalide ou ancien reçu ne doivent rien donner. Une mauvaise décision ne produit pas de compétence ; un retour de chasse ne valide pas plusieurs séances ; le rang, la loyauté et les couleurs ne changent pas. Les anciens fichiers restent importables, les exploits de copie sont refusés, les tests Node/TypeScript/lint passent et le jeu peut être testé dans le navigateur sans conflit GitHub avant merge.
