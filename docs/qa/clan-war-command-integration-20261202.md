# Guerre des clans — console du conseil, 2 décembre 2026

## Problème et résultat attendu

Le conseil présentait de longues listes de gestion et des annotations techniques
au milieu du terrain. La nouvelle enveloppe doit donner un poste tactique compact,
avec des services et des dossiers contextuels, tout en préservant les simulations
et leurs sauvegardes.

La base de cette tranche est main d6769303a07b81a4012b6baf1f7ef8f1432f94c7.
Les PR ouvertes de contenu restent distinctes ; aucun sprite d'identité incertaine
n'est greffé sur un combattant existant.

## Tranches intégrées

| Domaine | Comportement | Contrat préservé |
| --- | --- | --- |
| Conseil | Poste de commandement : Conduite, Déploiement, Registres ; raccourcis vers les vrais services. | Bible et simulations conservées lors des changements de poste ; gardes de sortie natives. |
| Présentation | Métal sombre, bronze, rouge/ambre ; alliés verts et adversaires rouges pour garder la légende lisible. | Contraste, états de sélection, clavier et tactile. |
| Sources visuelles | Six WebP existants du vaisseau reliés à leur rôle : conseil, table, archives, amarrage, armurerie et soins. | Octets, silhouette, dimensions, alpha et identité source conservés ; aucun nouveau binaire. |
| Outer Ops | Dock des détachements avec phase, temps et alerte ; dossier radio actif avec commandes et historique. | Vraies échéances, manœuvres physiques sans chevauchement, rapport unique après reprise. |
| Gestion en combat | Les fenêtres suspendent Assaut/RTS ; les détachements distants, renforts et soins conservent leurs échéances. | Pas de tick ou débit supplémentaire par consultation. |
| RTS | Choix du rassemblement sur le terrain, flèches clavier et doctrine vers les vrais couverts accessibles. | Confirmation séparée, appariement complet de deux à quatre formations, une écriture fenced, archive existante. |
| Assaut | Résolution simultanée empêchant des adversaires de se traverser au même tick. | Mobilités, camouflage, AP, vagues et dégâts sans double frappe sur bastion. |
| Raid classique | Dossier Objectifs / Équipement / Commandes et dernier état durable. | Même canvas et même run gelés ; vrai équipement acquis et commandes importées ; reprise native explicite. |

## Vérification exécutée et attente actuelle

Le [run 46941055865](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46941055865)
a exécuté le candidat `3be24d0c90d2bf30f4ccabdf0f3698dd2fe51f8c` :
557 tests Node réussis, Next/TypeScript/ESLint/audit des six sources réussis,
six parcours navigateur réussis et deux en échec. Le premier échec attendait
le DOM d'une pause Outer Ops sans laisser avancer son horloge échantillonnée ;
le second révélait une sortie du focus par Tab à la borne du modal.

Ces deux points sont corrigés dans `2b0980a63d357a453e23f8c007bbaeab6be6574d`.
Le clavier boucle explicitement entre les commandes accessibles. La recette
Outer avance un intervalle UI pendant la pause physique, sans relâcher les
assertions à la milliseconde de sa fin. Leur qualification après correction
reste **PENDING** : la [panne GitHub Webhooks/Actions](https://www.githubstatus.com/incidents/121bhnw0ptrb)
empêche les nouveaux départs ; l'executor Cloud sélectionné échoue aussi au
démarrage. Aucun outil de réparation de cet executor n'est exposé.

Le [classeur joint](../../production/CLAN_WAR_COMMAND_20261202.xlsx) est
le passage historique réellement généré et relu, conservé avec ses FAIL/PENDING.
Il ne certifie pas l'arbre corrigé. Le
[reçu courant](../../production/CLAN_WAR_COMMAND_20261202.pending-qualification.json)
et son [guide](../../production/CLAN_WAR_COMMAND_20261202.README.md) séparent
explicitement les deux révisions. PR248 reste en brouillon ; PR250 contient
seulement la recette de qualification et ne doit pas être fusionnée.


La qualification doit utiliser le code et les images exacts du candidat. Les
contrôles précoces ne remplacent pas les parcours du jeu compilé.

- Suites Node de combat, ordres groupés, archives et protocole du héros.
- TypeScript et ESLint des fichiers modifiés.
- Audit binaire des six sources natives, incluant les vrais pixels et l'alpha.
- Recettes intégrées existantes des quatre modes, conflits de deux onglets et reprise.
- Nouveau parcours réel Next / GameClient via Continuer puis le conseil physique.
- Poste de commandement en 1440 px et véritables contextes navigateur tactiles
  390/320 px : navigation, confinement du focus, Échap, retour depuis Forces,
  absence de débordement et images servies identiques aux sources.
- Consultation native du mandat : gel, conservation de l'instance, commandes
  personnalisées et reprise explicite ; suspension durable et sortie ensuite.
- Export JSON/CSV, génération XLSX et relecture de chaque cellule/formule.

Les résultats et captures du premier passage sont conservés au commit d’évidence
`a6e535b0c01b5955e31ba0ff61a2a7b1360dfa6b`. Aucun PASS global du candidat
corrigé n’est déduit de ces résultats historiques.

## Suivi et limites

Le nouvel avenant production/CLAN_WAR_COMMAND_20261202 complète les sept feuilles
du précédent suivi sans écraser ses fichiers historiques. Les fiches de sprites de
combat, les aperçus mobilité et la réserve PIT gardent leurs catégories distinctes.
Les six images du conseil ne constituent pas six nouvelles unités.

Les sept exigences historiques partielles restent partielles. Cette tranche ne
certifie ni une victoire complète dans le raid natif, ni le multijoueur distant,
une manette physique ou une validation artistique/canonique humaine. Les visuels
du pont sont des adaptations déjà présentes dans le jeu, pas une certification 1:1.

La référence de production `ccef5165cb912dc63100bc022006b06a9f2d61ee` est
READY après #249, avec les deux gardes inchangées et un vrai clone autonome.
Les 28 images mobilité, les six WebP existants du vaisseau et un échantillon
V85 externalisé répondent HTTP 200 avec types, préfixes de signatures et tailles
attendus. Cela ne constitue ni une qualification navigateur ni la publication
des nouveaux usages de la console PR248. Aucun réglage Vercel n’est assoupli.
