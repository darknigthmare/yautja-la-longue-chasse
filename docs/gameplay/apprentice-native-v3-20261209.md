# Apprentis de terrain · V3

Suite du mentorat V2, sur `main` `86fa64f75eca9a109f620591c6a9b9fdddac4679`.
Les dix-huit personnes originales du camp rejoignent les propriétaires natifs
de la résidence, du départ, du corps de compagnon, du combat et du retour.
Saar-Kesh et Vrakh-Sen gardent leurs identités, apparences, contrats et formations
antérieurs. Aucun des vingt personnages n'est dupliqué.

## Chemin jouable

1. Accepter le mentorat personnel et accomplir les trois exercices V2. Chaque
   exercice garde sa preuve fraîche, ses gestes, le retour commun et son débrief.
2. Garder cet accord actif, un mentor Blooded et les droits d'encadrement du clan.
3. Depuis les archives de bord, découvrir l'appel du nouvel apprenti. Les trois
   exercices ne recrutent personne et ne créent aucune alcôve.
4. Accepter l'appel puis accomplir une **nouvelle reconnaissance** sur sa route.
   L'apprenti reste au camp pendant cette reconnaissance. Le vrai propriétaire
   des missions lie la tentative et le rapport au contact accepté.
5. Préparer avec lui son rôle, son équipement et le retour, aux postes réels
   d'entraînement, d'armurerie et de soins. Chaque fiche conserve ses trois
   chapitres personnels ; ces décisions préparent la chasse qui reste à jouer.
6. Accepter explicitement son accord aux archives, puis préparer, financer et
   confirmer son alcôve au quai. Son coût est de 20 marques, comme les cadets.
7. Choisir cet apprenti dans l'un des deux emplacements de la triade. Le briefing
   et l'embarquement consultent les mêmes droits, contrat, coque et état médical.
8. Le compagnon apparaît dans l'insertion, la chasse et ses quartiers avec
   **sa propre recette modulaire V2**, ses lames et son combistick. Les ordres,
   obstacles, portées, soins de terrain et extraction sont ceux du moteur natif.
9. Après un succès avec cet apprenti réellement engagé et extrait vivant, le
   système de maîtrise V22 consigne un reçu lié à cette personne, mission,
   tentative et identifiant de session. Le dossier du mentor montre ces reçus,
   la maîtrise dérivée et la disponibilité médicale.

Les vingt profils sont dans `apprenticeRosterV2.ts`. Les dix-huit IDs de terrain,
leurs couleurs, leurs statistiques natives et leurs recettes sont raccordés par
`apprenticeNativeV3.ts`. L'extension totalise 53 identités d'expédition dans cette
base, dont les 35 précédentes inchangées.

## Différences natives et progression

Les valeurs de départ utilisent les facultés individuelles déjà écrites :

- Santé = 60 + 4 × endurance + sang-froid.
- Dégâts de base = 4 + partie entière(sang-froid / 4).
- Intervalle des frappes = 2,65 − 0,06 × agilité, en secondes.

Ces valeurs alimentent les vrais corps et coups de `huntInsertion`. L'observation
et la technique gardent leurs effets dans les exercices de camp. Elles ne sont
pas présentées comme de nouvelles capacités natives de scan ou de réparation.
Les bonus ultérieurs de maîtrise restent ceux de V22, avec ses plafonds existants.
Le niveau de terrain est indépendant du rang culturel : **l'apprenti reste
Unblooded, sans rite Blooded attribué par ces trois exercices ou par un compteur**.

Les personnages originaux peuvent utiliser la personnalisation existante des
compagnons, à la forge réelle et sous les mêmes conditions de présence. Cela
n'ajoute ni modèle d'arme, ni trophée, ni avantage d'armure.

## Accords et suites de chasse

La suspension de l'accord de mentorat interdit un nouveau départ de cet élève,
sans supprimer son contrat de bord, son alcôve, sa tenue ou sa progression. Le
joueur peut reprendre son accord. Un autre apprenti ne reçoit pas ses preuves.
Une sortie réellement engagée doit être revenue avant de suspendre l'accord.

Les déclarations judiciaires qui ferment l'encadrement officiel empêchent un
nouvel engagement de terrain. Le traitement d'un blessé ou le rapatriement d'un
disparu conserve ses propriétaires et ses coûts : guérir ne rend pas les droits
de mentorat. Une accusation, l'exil et Bad Blood restent distincts dans la justice.
Une sortie de prédation native V3 déjà engagée bloque aussi l'ouverture d'un
accord ou d'un exercice de camp concurrent, avant toute écriture.

Le moteur actuel constate les états **actif, à terre, blessé, extrait ou laissé
sur place**. Le retour produit **disponible, en convalescence ou disparu**. Un
disparu exige un rapatriement, puis des soins distincts avant son prochain départ.
Un élève resté sur place ne reçoit pas de maîtrise pour un retour qu'il n'a pas
accompli. Une extraction répétée ne verse pas deux fois sa maîtrise.

**Limite explicite :** ce moteur ne possède pas encore d'événement de mort
confirmée des compagnons Yautja. La V3 n'invente ni décès à partir du seul état
« à terre », ni résurrection à partir du rapatriement. La mort permanente doit
être raccordée à un événement effectivement joué avant d'être annoncée.

## Contrats de moteur et sauvegarde

| Contrat | Modules et preuve attendue |
| --- | --- |
| Catalogue, corps, arme | `planetInsertion.ts`, `apprenticeNativeV3.ts` ; corps et coups dans `huntInsertion.ts` |
| Départ effectif | `companionResidence.ts::expeditionBoardingIssue`, `companionDepartureV29.ts` ; mêmes conditions au briefing et à l'embarquement |
| Formation préalable | `apprenticeDepartureV3.ts` lit la validation rejouée du journal V2, propriétaire de campagne compris |
| Retour et blessures | `settleCompanionResidenceMission` et `settleExpeditionOutcome`, sans second registre de santé |
| Maîtrise | Reçus natifs V22, liés à l'acteur déployé puis extrait vivant ; aucun champ XP libre |
| Apparence visible | `PlanetArrivalCinematic`, `HuntCanvas`, `CompanionQuartersScene` consomment les mêmes fonctions de recette et d'équipement |
| Consultation | `apprenticeFieldDossierV3.ts`, panneau V2 ; état médical et cinq derniers reçus visibles |

Pas de nouveau champ racine SaveGame ni migration qui recrute automatiquement
les dix-huit personnes. Les registres existants reconnaissent les nouveaux IDs
quand le joueur accomplit les transactions. Les anciens formats et les dossiers
des deux cadets historiques restent conservés.

## Relecture culturelle

Personnes et conditions d'encadrement créées pour la campagne ; aucune population
entière ne reçoit un tempérament, un rang ou un droit de naissance. Le mentor
rapporte sa reconnaissance, le novice répond à une proposition de rôle puis
part réellement. Les réponses aux postes préparent les actes futurs sans
affirmer qu'un signal aurait déjà été reçu sur une planète. La prise et la
participation du novice restent attribuées au résultat qui les établit.

Référentiel consulté : `culture-yautja/README.md`, `RELECTURE_DES_CREATIONS.md`
et `ENSEIGNER_PAR_L_EXEMPLE.md`, en plus du guide gamedev et des références
`custom-engines` / `save-systems` épinglées. Les pièces utilisent les recettes
originales V2 et les animations natives existantes. Aucun nouveau pack complet
de sprites animés, aucune conformité artistique humaine 1:1 n'est déclaré.

## Vérification

La suite `tests/apprentice-native-v3.test.mjs` éprouve les dix-huit corps et leurs
coups réels, la formation préalable, tous les recrutements et installations,
les reçus de retour, l'absence de récompense pour un élève absent, les blessures,
la disparition, les soins, les accords suspendus et les échecs d'écriture.
Sa fixture joue les réducteurs du camp et de résidence ; les résultats de mission
préparés dans cette fixture ne constituent pas une traversée manuelle de HuntCanvas.

`tests/apprentice-native-hunt-v3.test.mjs` exécute les fonctions du véritable
`HuntCanvas`, exportées seulement dans le bundle de test. Pour chacun des dix-huit
apprentis, le plan est issu de son accord réel et de son alcôve financée. L'IA
hostile le perçoit et le blesse ; ses attaques neutralisent l'adversaire et sont
attribuées au soutien, sans les compter comme coups du joueur. Puis l'ordre de
retour, la marche, le rassemblement, l'interaction avec la balise, l'embarquement
et le résultat de fin viennent du moteur natif. Ce résultat passe les règlements
de la mission, du registre d'expédition et de la résidence, puis l'export/import.
Le dossier conserve sa convalescence et un reçu propre à la session.

Un dix-neuvième scénario laisse l'adversaire mettre un novice à terre. L'ordre
natif de départ sans lui produit un disparu, aucun retour vivant ni XP de terrain.
Après import, le rapatriement mène à la convalescence, avec les soins encore dus.

**Admission de ces scénarios :** terrain simplifié, hostile choisi et objectifs
antérieurs à l'extraction ainsi que trophée Apex préparés. Le test ne prétend pas
avoir parcouru intégralement les huit cartes ni accompli leurs boss et rituels.
Il ne fabrique pas le bilan des compagnons : leur santé, leur statut d'embarquement
et le résultat de fin sont produits par la simulation. La vérification SSR
contrôle aussi l'unicité de chacun des dix-huit acteurs dans son alcôve et le
masque, la morphologie et l'armure effectivement transmis au rig existant.
Elle ne vaut pas revue artistique des pixels, du mouvement ou d'un écran mobile.

Exécution du 9 décembre 2026 : **27 tests réussis, aucun échec**, avec les deux
suites V3, `--test-concurrency=1` et un tas Node limité à 512 Mo. Trace TAP :
`docs/qa/life-paths-v3-20261209/mentor-native-current.log`. Le chargeur commun
`tests/helpers/apprentice-native-v3.mjs` compile le graphe une fois avec esbuild ;
les exports de test ne modifient pas le code de production.

La reprise des cinq suites historiques a ensuite confirmé les onze tests de
mentorat V2 et quatre tests de garde-robe. Trois processus de tests ont été
interrompus par `SIGKILL` avant leurs assertions, et le lint ciblé par le code
137, dans un environnement à mémoire partagée saturée. Ces commandes ne sont
pas comptées comme réussies. Une ancienne assertion textuelle de garde-robe
attendait l'ancien chargement des rigs ; elle a été adaptée à la branche
`member` du chargement commun et vérifie toujours la recette, la tenue, le
bracelet, l'équipement et la banque du même compagnon. Sa section de contrôles
source a été rejouée avec succès, sans prétendre avoir relancé toute la suite
SSR. La trace historique conserve les interruptions dans
`docs/qa/life-paths-v3-20261209/mentor-native-regressions.log` ; la vérification
complète des anciens tests, du lint et des types reste à exécuter en CI ou dans
un environnement disposant de la mémoire nécessaire.
