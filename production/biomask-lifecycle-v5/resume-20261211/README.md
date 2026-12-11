# Reprise de la PR #319 — biomask V5

Date : 11 décembre 2026. Base retrouvée : `37ffd25699eb3b4a29ef3971822e6f19f207a86b`,
branche `feature/biomask-lifecycle-v1-20261210`.

## Livraison reprise

La V5 préparée dans la conversation précédente est conservée : impacts réels
contre la coque déposée dans les Îles et la chasse Canvas 2D, dégâts persistants,
sons spatialisés et fissures limitées à l'alpha natif. Les 149 fichiers préparés
ont été relus avant publication. Aucun asset de remplacement n'est ajouté.

Une seule correction supplémentaire de source de test est nécessaire : le test
de parité d'arsenal attendait que quatre équipements de support emploient leur
identité propre pour une frappe ordinaire. Le modèle d'arme existant prévoit
explicitement le repli sur les wristblades. Les quatre cas sont conservés et
renforcés ; la correction ne change aucune règle de combat.

## Résultats exécutés pendant cette reprise

| Bloc | Fichiers | Réussis | Échecs |
| --- | ---: | ---: | ---: |
| Attaques V5, contact V4, dégâts, présentation et coque des Îles | 5 | 86 | 0 |
| Régressions Îles : tirs, combat biomask, cycle, parité, sons, réseau et pool natif | 7 | 125 | 0 |
| Contrats indépendants du modèle d'arme | 1 | 20 | 0 |
| Total de cas distincts exécutés | 13 | 231 | 0 |

Les 211 premiers cas constituent le même périmètre que le bilan V5 initial,
complété par les trois cas présents dans le fichier de contact V4 mais absents
de son ancien journal. Les 20 contrats indépendants sont un bloc complémentaire.
Aucune réexécution n'est additionnée. Aucun test n'est supprimé ou ignoré.

- [Commande, durée, code de sortie et empreintes des cinq fichiers](v5-behavior.json).
- [Journal brut des 86 cas](v5-behavior.log).
- [Journaux des 125 régressions et 20 contrats](../resume-20261211-regressions/README.md).

ESLint du seul test modifié et contrôle des espaces du diff passent. Les anciens
journaux d'échec restent inchangés, y compris leurs espaces et sorties brutes.

## Validité des preuves préparées

La [relecture des empreintes](existing-evidence-readback.json) confirme zéro
divergence dans les sept cartes de sources associées aux diagnostics et aux
preuves navigateur préparés. Leurs périmètres demeurent :

- 20 contrôles Chromium des surfaces natives, dont Jungle/Feral/Wolf sur six gabarits ;
- 8 contrôles Chromium du vrai mode Free, avec tirs, pause, casse, récupération et reprise ;
- 18 fichiers TypeScript ciblés sans diagnostic ;
- 23 fichiers ESLint ciblés sans diagnostic.

Les deux captures de synthèse — planche des gabarits et coque cassée dans Free —
ont aussi été rouvertes pendant cette reprise. Cette lecture ne constitue pas
une validation artistique 1:1 et ne certifie pas tous les masques du catalogue.

## Publication et limites

Les nouveaux contrôles ne constituent pas un build Next global. Le résultat
distant doit être lu sur le SHA V5 effectivement publié ; le succès Vercel V4
ne lui est pas attribué. La PR reste distincte d'une fusion dans `main` et
d'une publication du site de production.

Les sons restent des synthèses originales. Le contact ne simule ni coque 3D
creuse, ni impulsion ou roulis. Les producteurs d'attaque non raccordés dans la
[spécification V5](../../../docs/gameplay/biomask-lifecycle-v5.md) restent ouverts.
