# Qualification du lot Parcours de vie V4

**10 décembre 2026 — branche `feature/life-paths-v4-20261210`, base `c8345f74a01ef491f1145fd20d71f72c0cf04766`.**

La livraison et ses limites sont décrites dans [le bilan fonctionnel](../../gameplay/life-paths-v4-20261210.md). Cette qualification porte sur les modifications locales de la branche. Les résultats d’un workflow GitHub éventuel doivent être consultés sur sa propre tête ; un résultat de la V3 ou de `main` n’est pas transféré à ce lot.

## Résultats fonctionnels

| Ensemble réellement exécuté | Résultat | Preuve et portée |
| --- | ---: | --- |
| Enfance : règles V1/V2/V3, présentation V4, rendus V47/V71/V72 et anatomies V214 | 60 réussis | [Dossier enfance](childhood/README.md), dont 6 tests de la nouvelle présentation et 4 tests couvrant les 17 recettes anatomiques. |
| Loyauté des apprentis V4 | 25 réussis | [Dossier loyauté](../../campagne/APPRENTICE_LOYALTY_V4.md), dix-huit parcours de six étapes, rejets, indépendance, reprises et mémorial. |
| Régressions du lot loyauté | 100 réussis | Récits d’acolytes V2, héros V20, résidence et apprentis natifs V3 ; ce groupe recoupe d’autres lignes. |
| Décès natifs V4 et apprentis natifs V3 | 39 réussis | [Journal natif](companions-native.log), dont 12 groupes dédiés aux pertes. |
| Insertion, équipage d’abordage, chiens et départs | 45 réussis | [Journal des frontières](companions-boundaries.log). Les quinze contrôles d’insertion recoupent les régressions d’intégration. |
| Transactions de décès et bilan de mission dans `GameClient` | 6 réussis | [Journal campagne](integration/death-campaign-tests.log). Véritables callbacks, écrivains, décodeur, projection V26 et fragment JSX de débrief. |
| Résidence, insertion, maîtrise V26 et reprise active | 113 réussis | [Journal d’intégration](integration/regressions.log). Les assertions historiques continuent de vérifier les 33 anciens contrats, en plus de l’extension des 18 apprentis. |
| Bad Blood natif, soins, exclusivité des activités et reprise active | 41 réussis | [Journal de régression](integration/native-regressions.log). Ce groupe recoupe les contrôles de reprise active de la ligne précédente. |

Les lignes se recoupent : leur somme ne constitue pas un nombre de tests distincts. Les résultats de mission préparés dans certaines fixtures sont explicitement nommés comme admissions de scénario. Les tests natifs de décès placent un corps à terre dans la vraie lave du monde ; ils font ensuite exécuter au moteur le temps, le fait terminal, le checkpoint et l’extraction.

Les six contrôles d’intégration vérifient particulièrement :

- le reçu lié à l’arrivée terminée de cette sortie, puis l’import et l’export pendant la chasse ;
- le refus de réécrire une ancienne campagne qui supprimerait le décès ;
- la reprise exacte qui conserve les acquis du survivant, sans autoriser un nouveau départ du mort ;
- le bilan qui distingue le décès de l’extraction du survivant ;
- l’écriture de campagne suivie d’un checkpoint refusé, puis la réussite du réessai ;
- les écritures de campagne refusées ou à lecture de confirmation incertaine, les mauvaises tentatives et les snapshots corrompus.

## Contrôles dans Chromium

### Enfance

Les **12 sorties des 6 foyers** sont terminées avec les véritables images et `NurseryPrologueScreen`. Chaque sortie reprend après fermeture complète puis réouverture du navigateur à trois points. Le clavier, un axe de manette via l’API de recette, les commandes tactiles, les mouvements réduits et la pause ont des scénarios nommés. Le parcours des Marais utilise une fenêtre de 390 × 844 pixels. Les erreurs de page et de ressource sont à zéro.

La traversée complète précède uniquement des corrections finales de libellés, vérifiées par quatre puis deux reprises ciblées. Les [rapports et captures](childhood/README.md) conservent cette chronologie. La revue d’intégration a également ouvert la capture du signal en canopée et celle du retour mobile au marais.

### Loyauté

Le [rapport navigateur](apprentice-loyalty/report.json) porte sur les vrais panneaux et reducers de mentorat/résidence, dans un hôte de recette. Les vingt dossiers et leurs 120 lignes de chapitre sont affichés, y compris les douze étapes des deux cadets historiques. L’acceptation, la prochaine chasse, un refus de dialogue, l’entretien hors archives, l’échec d’écriture, le rechargement, le réessai et le choix indépendant de Velka sont exercés sur 1280 et 390 pixels de largeur. Les vingt-cinq ressources d’images chargées sont celles du dépôt. Aucun débordement horizontal, aucune erreur de page ou de ressource n’est rapporté.

Ces recettes ne prétendent pas jouer une campagne entière depuis le menu principal de `GameClient`. Les captures ne constituent pas une certification artistique humaine de fidélité 1:1. L’interface de décès a des contrôles moteur et SSR ; aucune recette navigateur complète du volcan n’est revendiquée.

## Analyse statique et limites de l’environnement local

`git diff --check` réussit. Les passes ESLint ciblées des agents et la passe d’intégration réussissent sur les modules et composants modifiés, **à l’exception de la passe complète sur `GameClient.tsx`, qui n’a pas terminé**. La séparation des grands fichiers permet à `HuntCanvas.tsx` de terminer sans erreur. La passe `GameClient.tsx` atteint le plafond V8 à 3072 Mio ; une tentative à 6144 Mio est interrompue avec le code 137, sans diagnostic de règle. Aucune règle n’a été désactivée pour produire un succès.

Le contrôle TypeScript global avec la configuration du dépôt a été lancé à 4096 puis 3072 Mio, en désactivant le mode incrémental. **Les deux processus sont interrompus avec le code 137 et aucun diagnostic TypeScript. Le contrôle n’est donc pas déclaré réussi localement.** Les tests compilent les vrais modules avec esbuild et exécutent leur comportement ; cette compilation n’est pas présentée comme une substitution au contrôle complet des types.

Les commandes, résultats et empreintes d’intégration sont conservés dans [execution.json](integration/execution.json). Le workflow `life-paths-v3.yml`, étendu à la V4, conserve le contrôle TypeScript complet et les tests ; il ajoute les deux recettes Chromium et leurs preuves exportées. Les filtres surveillent aussi les ressources d’enfance dont les tests dépendent.

## Relecture et corrections issues des contrôles

Les revues croisées ont conduit à conserver les reçus de décès lors d’une reprise antérieure, contrôler également le checkpoint de réessai, harmoniser l’arrondi au seuil initial et maintenir le bonus du survivant. Le cas où le compagnon et le joueur meurent pendant le même pas est couvert. Les écritures refusées bloquent la poursuite de ce pas.

Le débrief, le briefing et les offres de départ distinguent maintenant explicitement le mort, y compris après libération de son alcôve. L’union de statut des corps utilisée par les corridors de mêlée a été mise à jour. La fixture de réessai des chiens fournit les variables de fermeture requises par le runtime courant, tout en conservant ses assertions de blessure et de décès.

Les récits des apprentis ont été relus pour exprimer leurs motivations et leurs relations avec le mentor. Les limites des preuves de mission restent dans le contrat de progression ; elles ne remplacent pas les conversations personnelles des personnages.

## Dernier correctif : mission inconnue dans un import

Après la publication candidate `57ee878f105264bcb456daa44944e833eb60f86b`, un contrôle supplémentaire a reproduit une erreur d’import : une campagne déjà revenue, sans arrivée active, pouvait accepter un reçu de décès dont la mission n’existait pas. L’ouverture du dossier aurait ensuite tenté de lire le titre d’une mission absente.

Le validateur du reçu exige désormais une clé propre du registre `MISSION_BY_ID`. Le test reproduit d’abord l’erreur, puis vérifie le refus d’une mission inconnue et des noms `__proto__` et `constructor`, à l’import comme à l’export. Les **12 groupes de décès et les 6 groupes de campagne passent à nouveau, soit 18/18**, après cette correction. ESLint passe sur les deux fichiers modifiés.

Le [supplément d’exécution](integration/import-mission-execution.json), le [test rouge](integration/import-mission-red.log.gz) et le [test vert](integration/import-mission-green.log) conservent les résultats exacts et les nouvelles empreintes. Les rapports et empreintes de la première qualification restent conservés tels qu’exécutés ; ce supplément identifie précisément les deux sources corrigées. Le contrôle TypeScript GitHub de la première tête était toujours en file d’attente au moment de ce correctif, sans étape commencée ni diagnostic distant.
