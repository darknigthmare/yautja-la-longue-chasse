# V253 — identité du corps, proportions et réconciliation des ressources

Date de revue : 9 décembre 2026. Base de continuation : `a87c9d81f3b6db1194100e0f73f279c155086e2e` (V252).

## Problème corrigé

Le choix d’un corps modulaire conservait auparavant la référence morphologique et la référence PHG du corps précédent. Un Assassin natif pouvait donc transmettre son facteur de stature de 1,46 à un corps Spiked Tail réellement installé. Dans le sens inverse, un choix PHG valide modifiait le corps natif sans retirer le corps modulaire qui le masquait.

Le changement réconcilie l’identité avec le corps effectivement sélectionné. Les commandes historiques de corps natif, les couleurs, les greffes, l’inventaire et l’emport restent conservés. Une identité obsolète présente dans une ancienne sauvegarde est nettoyée par le vrai normaliseur de sauvegarde dès lors que le corps modulaire est valide. Le calcul des proportions protège également le rendu d’une apparence encore non normalisée.

Un identifiant de corps invalide, manquant ou réservé à une collection d’accessoires ne doit pas neutraliser arbitrairement l’Assassin : s’il retombe sur le corps natif, son profil natif et sa stature restent applicables.

## Contrat de sélection

| Action | Résultat |
|---|---|
| Choisir un corps modulaire valide | Retire les références morphologiques incompatibles et la référence PHG qui ne décrivent plus le corps visible. |
| Choisir à nouveau le corps exact associé à son profil V250 | Conserve ce lien exact. |
| Choisir un profil V250 lié à un corps | Installe son corps source existant. |
| Choisir le profil Assassin natif | Retire le corps modulaire précédent selon le parcours de sélection du profil. |
| Revenir explicitement au corps natif | Retire un profil lié à une source modulaire ; conserve un profil natif légitime. |
| Choisir une référence PHG valide | Retire le corps modulaire qui la masquait et installe le corps natif prévu par cette référence. |
| Fournir un identifiant PHG invalide | Conserve l’apparence précédente. |
| Vider la référence PHG | Efface la référence sans retirer arbitrairement un corps modulaire. |
| Poser une greffe individuelle | Conserve le corps de base et son identité. |

Les trois associations V250 sont inchangées :

| Profil | Corps source |
|---|---|
| `spiked-tail-kenner` | `observations-spiked-tail` |
| `hornhead-life-and-death` | `observations-hornhead` |
| `bone-crown-user-reference` | `observations-bone-crown` |

La table est désormais dans `app/game/hunterBodyIdentityV253.ts`, sans dépendance de rendu. `hunterMorphologyAssetsV250.ts` conserve son export public historique.

## Précédence du backpack Feral

Une sélection explicite et valide de la pièce modulaire `backpack` retire uniquement la référence Feral V253 portée dans `officialSelectionsV181.dos`. Cela comprend le retour à la pièce par défaut et le retrait explicite de la pièce. Une requête invalide ou destinée à un autre slot ne supprime pas Feral.

Le choix d’un autre corps entier peut conserver cet accessoire cosmétique. Le retrait de Feral restaure la visibilité des anciennes pièces modulaires, dont les `partOverrides` sont conservés. Les autres références officielles et les modèles d’arsenal restent inchangés.

## Réconciliation des catalogues existants

La comparaison porte sur les objets complets de `app/game/data/userHunterVariants.json` aux trois révisions, et pas seulement sur les descriptions de PR.

| Source inspectée | Corps | Pièces | Collections d’accessoires |
|---|---:|---:|---:|
| V252, `a87c9d81` | 49 | 1 446 | 2 |
| PR265, `35fe86b1` | 80 | 2 368 | 7 |
| PR291, `b0c64bb5` | 83 | 2 460 | 7 |

La consolidation conserve les 49 corps et les 1 446 pièces V252 sans changement de leur enregistrement JSON. Elle ajoute 34 corps de série 03, avec 15 segments anatomiques par corps, et 1 014 enregistrements de pièces. Ces références supplémentaires ne comportent aucun corps explicitement identifié comme Assassin, Upgrade, Augmented ou digitigrade.

La comparaison Git confirme que V252 est bien ancêtre du HEAD PR291 : merge-base égal à `a87c9d81`, 2 263 commits d’avance et aucun de retard. Au moment de l’audit, ce HEAD présente néanmoins dix checks en échec. Aucun import massif de la branche d’intégration n’est réalisé dans ce lot.

Quelques noms proches ne suffisent pas à établir une identité :

- `series03-bone-crown-lineart` et `observations-bone-crown` proviennent de deux images différentes.
- `series02-prey-cloaked` et `series02-prey-bladed` sont documentés comme des concepts PREY distincts du design du film.
- `ref19-clan-leader` est une référence issue d’une planche de rangs ; cela ne prouve pas une identité avec la figurine NECA Clan Leader.

Les identifiants, fichiers sources et comptes détaillés sont conservés dans [catalogue-reconciliation.json](../production/freeroam-continuation-v253/body-identity/catalogue-reconciliation.json).

## Assassin : de l’art ancien existe, mais aucun remplacement modulaire compatible n’est identifié

Le dépôt contient une film-plate V5 Assassin de 1 092 × 1 568, avec un support au sol référencé dans `homeworldCharacterGroundV64.json`. Les productions Enforcers de la cohorte `augmentes-assassin` contiennent également des PNJ entiers. Le manifeste V6.14 précise `single-pose-static`, une identité de PNJ masqué et une fidélité 1:1 non certifiée.

Ces éléments ne fournissent pas, dans les enregistrements inspectés, les segments et les articulations nécessaires au contrat du personnage modulaire jouable. Cette passe vérifie leur provenance et leurs contrats documentés ; elle ne leur accorde aucune nouvelle validation artistique.

Le candidat Upgrade du DLC lot 01 est explicitement `draft-generated-not-approved`. Son exclusion et celle des tentatives rejetées figurent dans `FILM_FIDELITY_GATE.json`. Le lot 02 n’annonce aucun nouveau sprite Upgrade approuvé. La tentative V250 est documentée `not-produced` après refus de génération ; elle n’a pas été relancée.

Le profil `assassin-upgrade-screen` conserve donc son proxy Super explicitement déclaré, avec les manques existants : topologie des jambes, états d’exopeau, tête et mandibules, corps directionnel. La correction V253 empêche ce proxy de déformer les autres corps ; elle ne prétend pas produire l’anatomie Assassin manquante.

## Vérification exécutée

- **9/9 tests comportementaux** du nouveau fichier `tests/hunter-body-identity-v253.test.mjs` : les 49 corps installés, les trois liens V250 exacts, les 34 références PHG actuelles dans les deux sens, les sauvegardes anciennes, le vrai `normalizeSave`, l’écriture/relecture, les greffes, le rendu DOM réel et la précédence Feral.
- **2/2 régressions ciblées** du chargeur Hunt historique : pièces équipées et fallback sur échec de composant.
- **ESLint : PASS** sur les sept fichiers de ce lot. Les empreintes avant et après les exécutions sont identiques et enregistrées.

Les journaux, commandes, durées et empreintes se trouvent dans `production/freeroam-continuation-v253/body-identity/`. Les parcours du vrai Forge sont délégués à la recette navigateur V253 commune ; leur résultat doit être lu dans son rapport, sans être déduit des tests Node.

Aucune image créée ou retouchée, aucun corps ajouté au catalogue, aucun commit ni push dans ce sous-lot.
