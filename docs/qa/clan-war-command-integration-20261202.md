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

## Vérification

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

Les résultats exécutés, les commits et les captures seront reliés au reçu de
livraison après la qualification. Aucun PASS global n'est déduit de cette liste.

## Suivi et limites

Le nouvel avenant production/CLAN_WAR_COMMAND_20261202 complète les sept feuilles
du précédent suivi sans écraser ses fichiers historiques. Les fiches de sprites de
combat, les aperçus mobilité et la réserve PIT gardent leurs catégories distinctes.
Les six images du conseil ne constituent pas six nouvelles unités.

Les sept exigences historiques partielles restent partielles. Cette tranche ne
certifie ni une victoire complète dans le raid natif, ni le multijoueur distant,
une manette physique ou une validation artistique/canonique humaine. Les visuels
du pont sont des adaptations déjà présentes dans le jeu, pas une certification 1:1.

Le refus de provenance du clone Vercel constaté dans #247 est distinct de ces
changements. Aucun contrôle de publication ni réglage Vercel n'est assoupli.
