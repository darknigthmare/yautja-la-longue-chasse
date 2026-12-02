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

## Vérification finale exécutée

Le [run 46960872516](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46960872516) qualifie réellement `3bedc5c03712a5b842b2fc08c5a64f21cf3aaa1b`, arbre app `379f7629aeda8bfc4663907419a6e3a1c47561ea` : **560 tests Node, 15 contrôles et huit parcours navigateur PASS**, sans échec ni test ignoré. Next/TypeScript/ESLint, audit des sources, gel des entrées et export/relecture du classeur sont réussis.

Le parcours réel Next / GameClient couvre 36 points et fournit 24 captures. Il ouvre les trois postes de commandement et cinq services, vérifie le clavier, Échap et la restauration du focus, puis les vrais contextes tactiles navigateur 390/320 px et le bureau 1440 px. Aucun débordement horizontal, contrôle rogné, erreur de page, HTTP ou requête n'est constaté. Les 127 scripts servis correspondent à la compilation ; les six images natives sont comparées exactement. La consultation des services ne modifie ni campagne ni archive.

Les parcours existants restent actifs : quatre modes et persistance, archives et événements avec deux onglets, verrous RTS, ordres groupés avec formations non contiguës, mobilité et contrôle natif du héros. Les modales médicales figent Assaut/RTS ; la pause physique Outer Ops conserve ses bornes exactes et son délai réel. Le dossier natif conserve la même instance, le même run et le même canvas, puis impose la reprise native explicite. La victoire complète n'est pas qualifiée par ces vérifications.

Trois défauts observés ont été corrigés sans relâcher les assertions : confinement explicite de Tab/Maj+Tab ; avance d'un intervalle d'horloge UI lors de la recette de pause Outer ; entrée mobile du volet par fondu pour éviter sa translation temporaire hors écran. La recette conserve son contrôle strict des rectangles et capture les échecs mobiles avant fermeture du contexte.

Le [classeur final](../../production/CLAN_WAR_COMMAND_20261202.xlsx) est copié à l'identique du run, puis relié à son [reçu](../../production/CLAN_WAR_COMMAND_20261202.receipt.json). Le [commit de preuves eb26bc13](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/eb26bc13f0a0eb2314f3dd2849453f850cb54777/outputs) conserve rapports, captures, recettes et entrées exactes. Le premier passage en échec demeure au commit `a6e535b0c01b5955e31ba0ff61a2a7b1360dfa6b` et dans les fichiers `first-attempt.*`. Le reçu provisoire a le statut SUPERSEDED_BY_PASS. La PR250 est uniquement un support CI et ne doit pas être fusionnée.

## Suivi et limites

L'avenant complète les sept feuilles du précédent suivi sans écraser ses fichiers historiques : 90 fiches de sprites, 40 modèles mobilité et 99 poses PIT réservées. Les sept exigences historiques partielles restent partielles. Les six sources du conseil sont des illustrations de services existantes, sans nouvelle unité, recoloration, miroir, alphabet inventé ou binaire ajouté.

Cette tranche ne certifie ni victoire complète dans le raid natif, multijoueur distant, manette/appareil tactile physique, ni validation artistique/canonique humaine. Les visuels du pont sont des adaptations déjà présentes dans le jeu, sans certification 1:1.

La précédente production `ccef5165cb912dc63100bc022006b06a9f2d61ee` est READY après #249, avec les deux gardes inchangées et un vrai clone autonome. Ses 35 contrôles d'images HTTP sont conservés dans le [reçu distinct](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/a2feb0ffaa75273a5439ca604c399a5c30622783/outputs/qa-optional-upstreams-v89-20261202). La publication du nouveau main se vérifie séparément après fusion ; aucun réglage Vercel n'est assoupli.
