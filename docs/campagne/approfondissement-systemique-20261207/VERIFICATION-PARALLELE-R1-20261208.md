# Vérification documentaire — lot parallèle R1

**8 décembre 2026 · Résultat : contrôles documentaires réussis.** Cette vérification ne constitue pas un test de gameplay.

Base inspectée : `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. Périmètre : [expéditions, occupation et justice](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md).

## Contrôles effectivement exécutés

| Contrôle | Résultat et portée |
| --- | --- |
| Documents du lot | 21 fichiers Markdown/JSON/CSV, tous sous `docs/campagne/` ; aucun fichier du moteur modifié. |
| Recettes JSON | 4 fichiers valides ; 12 + 12 + 12 + 6 = 42 scénarios, IDs uniques, préconditions/actions/résultats/invariants non vides et priorités cohérentes. |
| Statuts des recettes | 42 sur 42 portent `not-executed` ; aucune recette déclarée jouée. |
| Suivi CSV | 36 tâches uniques ; priorité, dépendances, acceptation et document source concordent avec les tableaux des trois chapitres. Toutes restent `not-implemented`. |
| Dépendances nommées | Tous les identifiants de tâches cités existent ; aucun cycle dans le graphe des références explicites. Les dépendances externes restent des contrats à raccorder. |
| Liens locaux | Nouveaux liens des fichiers modifiés et tous les liens des nouveaux fichiers résolus contre le checkout et l'arbre Git complet. |
| Chemins de sources | Chemins de modules cités contrôlés ; symboles et limites majeures relus dans les sources, sans interpréter cette lecture comme exécution. |
| Bible historique | Comparaison octet par octet réussie après retrait de l'unique paragraphe ajouté au mode d'emploi ; les 68 fiches historiques ne sont pas réécrites. |
| Espaces et patch | `git diff --check` réussi. |

Contrôles ad hoc exécutés avec Python 3 (modules `json`, `csv`, `re`, `hashlib`, `pathlib`, `subprocess`) et Git ; aucun nouveau test de jeu ou pipeline n'est ajouté pour cette modification documentaire. Le [relevé JSON](VERIFICATION-PARALLELE-R1-20261208.json) conserve les résultats et les empreintes des 19 autres fichiers du lot, sans hash circulaire des deux comptes rendus.

## Relecture des contrats

Les trois chapitres ont été relus et rapprochés de leur lot commun. La relecture croisée a précisé :

- effet et reçu destinataires persistés ensemble ; retour de l'accusé puis clôture idempotente chez la source, sans remboursement d'un lot déjà livré ;
- réception et qualification d'une trace avant recevabilité judiciaire ;
- portée d'une preuve limitée au même fait, objet et créneau, sans acquittement global ;
- intervention de capture dirigée soumise au mandat, sans interdire les patrouilles Enforcer ordinaires ;
- vision thermique soumise à l'occlusion réelle, sans nouvelle vision à travers les murs ;
- victoire historique, contrôle territorial actuel et droits reconnus conservés comme faits distincts.

## Ce qui reste à produire et vérifier

**0 test runtime exécuté, 0 parcours navigateur exécuté, 0 asset généré.** Les 12 parcours sont de la conception ; leurs scènes, raccords, animations, sons et 42 recettes restent à implémenter/exécuter. Les écarts du tribunal et les limites des stockages sont documentés, pas corrigés dans le moteur. Aucun build, benchmark, appareil physique ou contrôle artistique n'est certifié par ce rapport.

La publication de ces documents sur une branche est distincte de leur fusion et d'un déploiement. La PR de livraison précise le SHA de son contenu ; ce rapport ne prétend pas faire passer l'ensemble de la bible au statut livré.
