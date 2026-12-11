# Recharge au camp — preuves du 11 décembre 2026

Ce complément reprend la source de dépôt `323774a60313772dfe65fc0eaafb34eeff3630ad`
et son admission documentaire `b281d31fac0823dd44636b9988153128db9fb7dd`.
Le comportement est décrit dans [Recharge au camp V1](../../RECHARGE_AU_CAMP_V1.md).
Les qualifications distantes du nouveau source doivent être attachées à son propre
commit ; les résultats de ses parents ne suffisent pas.

## Domaine et vraie utilisation native

Le premier passage final du domaine a réussi **10 tests**. Ses
[journaux](domain/tests.log) et son [résultat avec empreintes](domain/summary.json)
sont copiés sans modification. Le lint ciblé du domaine et de son test a réussi.

Ces tests couvrent la présence au camp, les deux outils, les stocks vides, les
capacités, les opérations concurrentes, les commandes étrangères, la quantité
obligatoire de un, le vrai writer, les pannes de confirmation, l'import et les
relectures idempotentes. Le writer refuse aussi un checkpoint ordinaire qui
augmenterait les charges sans débiter le camp et une recharge accompagnée d'un
changement d'équipement, d'inventaire ou de difficulté.

Un scénario part des fonctions natives `makeGameState`, `activateGearSlot`,
`stepGame` et du vrai checkpoint. Il utilise une dose de traçage, recharge au camp,
restaure la scène, laisse expirer la calibration par simulation, puis **utilise
réellement la charge rendue**. Les charges restantes survivent à la sauvegarde et
à la reprise ; rejouer l'ancien reçu après cette consommation ne remplit rien.
L'abandon conserve les doses laissées au camp. Le temps simulé n'est pas présenté
comme du temps de jeu humain ni comme une animation supplémentaire.

Le [dernier passage de compatibilité](fauna-recheck/domain-compat.log) a ensuite
réussi **59 tests dans six fichiers**, dont ces dix tests recharge, les 18 tests
du cargo et les contrats de sortie, journal, appuis et dispatch réels V1/V2/V3.
Les dix tests ne s'ajoutent donc pas à ce total. Le
[résumé final](fauna-recheck/summary.json) conserve les commandes et les empreintes ;
le lint des **huit fichiers de code concernés** a réussi, sans avertissement.

## Navigateur : passage qualifiant `-02`

Le [rapport brut](browser-02/report.json) contient **111 contrôles réussis**,
**895 empreintes source**, **265 réponses HTTP** et **sept captures**. Il ne
signale aucune erreur JavaScript, aucune erreur console, aucun échec de requête,
aucune ressource demandée manquante et aucune source modifiée pendant le passage.

Le navigateur monte les vrais composants, le réducteur, le writer et le moteur
dans une campagne de contrôle isolée. La
[précondition déclarée](browser-02/declared-precondition.json) possède un camp
historique, le rang et les outils Wolf, avec une seringue à **1/3** et un dissolvant
à **0/2** dans un checkpoint natif valide. L'acquisition du vaisseau, l'installation
initiale du camp et les utilisations antérieures ne sont pas jouées par cette
recette. Après l'entrée du navigateur, aucune position, santé, charge, progression,
quantité, checkpoint ou résultat n'est injecté.

Le parcours vérifie la marche depuis l'atterrissage, le dépôt de doses possédées,
la recharge au camp, les outils pleins à **3/3** et **2/2**, le surplus conservé,
la reprise, les checkpoints ordinaires et le rechargement complet de page. Une
observation d'identité de la scène confirme que les checkpoints ordinaires ne
reconstruisent pas le moteur et ne rejouent pas l'ancien reçu.

Deux pannes sont distinctes : avant l'écriture primaire, puis après l'écriture
mais avant sa relecture. Dans les deux cas, la vue et le moteur attendent la
confirmation. Le même candidat est repris ; une écriture déjà durable est relue
sans second débit ni seconde écriture primaire. Échap et les autres commandes ne
contournent pas l'attente. La perte de focus est réelle ; le `pagehide` de diagnostic
est explicitement synthétique.

### Revue des captures

Les captures ont été examinées, dont le
[panneau bureau après rechargement](browser-02/07-reloaded-tools-and-camp.png),
les [outils pleins à 320 pixels](browser-02/05-mobile-full-tools.png) et
l'[attente de relecture sur mobile](browser-02/04-mobile-readback-pending.png).
Le panneau reste dans la largeur de l'écran, présente une colonne défilable sur
mobile et garde les compteurs confirmés, les raisons de refus et les actions
visibles. Les essais vérifient également le focus, Tab, Maj+Tab et le retour au
bouton du camp. Cette revue ne constitue ni une validation artistique humaine,
ni une mesure de performance sur un appareil physique.

### Addendum du manifeste

Après le passage réussi, seul le filtre du script qui classe les ressources
observées a été complété pour inclure `/assets/`. Le rapport historique et ses
empreintes restent intacts. Le [manifeste complet](browser-02/observed-assets-complete.json)
est calculé uniquement depuis les requêtes déjà enregistrées : **127 ressources**,
dont les quatre PNG Wolf déjà présents au dépôt. L'[addendum](browser-02/manifest-addendum.json)
conserve le hash du rapport et les hashes du script avant et après cette correction.
Il ne représente pas un nouveau passage navigateur. La syntaxe du script a été
revérifiée après la correction ; la CI exécutera sa version finale.

## Essai précédent non qualifiant

Le [rapport `-01`](non-qualifying-browser-01/report.json) est conservé tel quel :
**sept contrôles réussis**, puis un sélecteur visait le bouton de reprise du HUD
alors que la modale possédait le focus. Quatre PNG Wolf étaient également absents
du checkout sparse, avec leurs quatre réponses 404. La recette a ciblé le bouton
de la modale ; les images ont été restaurées depuis Git, sans création ni retouche,
et leurs chemins ont été ajoutés au checkout de la CI. Cet essai ne qualifie pas
la recharge et son échec n'est pas réécrit en succès.

## Recontrôle de la recette historique de faune

Le [job planétaire du parent b281](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48765545953/job/149916197816)
avait réussi ses 472 tests, puis expiré sur l'attente de la halte, après cinq
contrôles navigateur. Il attendait 12 secondes murales pour une halte de quatre
secondes natives. Au refus, la simulation avait seulement atteint 6,50 secondes
depuis l'entrée ; son compteur précis de halte n'avait pas été enregistré. La
cause exacte de cet essai historique ne peut donc pas être reconstruite à partir
d'un `heldSeconds` absent.

Le [correctif de recette](fauna-recheck/recipe.diff.gz) mesure maintenant le temps
natif restant de l'objectif, avec 0,25 seconde pour l'alignement des pas et de
l'observation, et un plafond de 60 secondes murales. Le succès exige toujours
la halte réellement terminée et le même animal actif. Un dépassement du budget
natif, un changement de sortie ou un recul d'horloge reste un échec. Aucun moteur,
terrain, compteur, position ou acteur n'est modifié pour faire passer l'attente.

Le [nouveau rapport complet](fauna-recheck/browser/report.json) réussit **56
contrôles**, avec zéro erreur JavaScript, zéro ressource absente et 17 empreintes
inchangées. Les deux haltes passent de 0,3167/4 seconde à 4/4 secondes ; le temps
natif passe de 3,20 à 6,95 secondes. Elles prennent respectivement 10,583 et
10,054 secondes murales. Le parcours poursuit les scans, obstacles, coups,
blessures, reprises et revisites. Ses dix captures et son log sont conservés.
Ce nouveau passage n'efface pas l'échec distant du parent.

Le diff brut est conservé sous gzip, avec ses octets décompressés et leur hash
inchangés. La [finalisation des fichiers](test-finalization/summary.json) le
signale et consigne une unique suppression de ligne vide finale dans le nouveau
test : ses dix tests et son lint ont ensuite été rejoués avec succès. Les rapports
précédents et leurs empreintes sont conservés sans réécriture.

## Portée

La recette isolée ne certifie pas l'ensemble de la navigation GameClient, une
extraction complète, tous les équipements ou tous les appareils. Les tests de
domaine couvrent la consommation native ; le navigateur couvre le service et sa
persistance. Aucun nouveau PNG, sprite, geste de recharge ou rendu filmique 1:1
n'est annoncé. Les fichiers sources GameClient, HuntCanvas et le writer général
ne sont pas modifiés par ce complément.

L'[index des fichiers de preuve](evidence-files.json) conserve les tailles et
SHA-256 des fichiers bruts copiés. Sa génération n'est pas un test supplémentaire.
