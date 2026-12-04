# Recette V243 — Découvertes, tactiques et retours sauvegardés

## Périmètre et état des preuves

Cette recette porte sur les modifications V243 préparées depuis le commit V242
`a0e77c02ed21a599507cff53513590557b055197`. Les empreintes des sources finales et
des rapports sont réunies dans
[verification-summary.json](homeworld-v243/verification-summary.json).

Les résultats locaux ci-dessous ont été recueillis avant publication. Les
contrôles distants sont consignés dans leur section et suivis dans la
[PR 255](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/255).
Un succès sur le commit V242 précédent ne valide pas la V243.

## Tests de comportement

| Lot | Fichiers | Réussis | Échecs | Preuve |
| --- | ---: | ---: | ---: | --- |
| Régressions historiques et nouvelles découvertes/combat/présentation | 37 | 355 | 0 | [Rapport](homeworld-v243/regression-result.json), [TAP](homeworld-v243/regression.tap) |
| Campagne V243 et navigation longue | 2 | 13 | 0 | [Rapport](homeworld-v243/integration-result.json), [TAP](homeworld-v243/integration.tap) |
| **Total unique** | **39** | **368** | **0** | Listes de suites disjointes |

Aucun test annulé, ignoré ou marqué TODO. Les commandes complètes figurent dans
les JSON. La grande passe prend 237,626 secondes de test ; le second lot prend
147,617 secondes de temps écoulé. Les empreintes sont identiques avant/après
chaque exécution. Les deux seuls changements ultérieurs à la grande passe sont
les CSS des carnets, compilés et revus séparément dans le navigateur.

### Parcours physique complet du Désert

Le test part des Forges avec les prérequis de campagne préparés, mais utilise
ensuite les commandes, la navigation, les collisions et le combat de production :

**Forges → seuil élite du Désert → trois indices dans l'ordre → patrouille
désignée → repos au camp → retour physique au clan.**

- 31 578 pas, soit **526,3 secondes simulées**.
- 68 359,398 unités parcourues ; santé finale **16,86**.
- Neuf prises au total, dont trois membres de la patrouille désignée ; le
  contrat en demande deux après les relevés.
- Repos réel au camp de retour, sans modification directe de santé ou de position.
- Quatre étapes validées, retour et attribution contrôlés depuis le rejeu.

Ce pilote automatisé établit la faisabilité de ce parcours avec ses prérequis.
Il ne représente pas une partie humaine moyenne ni la traversée naturelle de
toute la campagne avant le rang Élite.

Les autres tests vérifient la reprise exacte d'un examen en cours, la
sérialisation des indices et ennemis, le retour partiel sans récompense, le
retour complet payé une seule fois, l'abandon depuis le territoire, la
normalisation des preuves étrangères ou incohérentes, la priorité réelle de E,
l'interruption par F/attaque et la couverture d'un transport garé.

### Compatibilité et faisabilité complémentaire

- Quarante scénarios historiques de combat, chacun sur 900 pas, gardent leur
  empreinte V242 : [preuve](homeworld-v243/legacy-combat-probe.json).
- Quarante rendus Canvas historiques gardent leur empreinte de référence,
  documentée dans [la présentation](../homeworld-hunt-presentation-v243.md).
- Trois trajets/progressions proches gardent leur résultat publié. Le raccord
  clair de 6 517 unités est accepté ; un segment de 5 303,5 unités traversant
  un véritable piédroit reste bloqué : [navigation](homeworld-v243/navigation.md).
- Huit combats isolés préparés, dont des géants et world boss, sont gagnés par
  le pilote : [résultats](homeworld-v243/balance-probe.json). Le world boss des
  Orages termine avec seulement deux points de santé ; aucune certification
  d'équilibrage humain n'en est déduite.

## Types, lint et compilation ciblée

| Contrôle | Résultat exact |
| --- | --- |
| TypeScript strict ciblé | 25 cibles sans diagnostic, réunissant deux passes |
| Réutilisation du premier contrôle | 21 fichiers byte-identiques par SHA-256, dont le vrai GameClient |
| Nouvelle passe | 4 fichiers modifiés/nouveaux, 735 dépendances réelles résolues, sans stubs |
| ESLint ciblé | 30 fichiers : 16 erreurs historiques, zéro nouvelle, zéro avertissement |
| CSS Modules | Deux carnets compilés avec LightningCSS, zéro erreur ou avertissement |
| Fixture native | Compilation esbuild du vrai Garage et des composants de traversée réussie |

La [preuve TypeScript](homeworld-v243/typecheck-result.json), son
[script](homeworld-v243/typecheck-scoped-union.mjs) et le
[résultat initial](homeworld-v243/typecheck-initial.json) indiquent les limites
de cette union. Deux tentatives plus larges interrompues ne comptent pas comme
réussies ; aucune cause mémoire n'est présentée comme établie.

Le [rapport lint](homeworld-v243/lint-result.json) conserve les diagnostics et
leur comparaison par règle et portion de source exacte, sans confondre un
décalage de ligne avec une nouvelle erreur. Le GameClient volumineux est exclu
de ce lint ; il figure dans le contrôle de types. Le
[contrôle CSS](homeworld-v243/journal-css-result.json) est distinct.

Ces contrôles ne sont pas un `tsc`, un lint ou un build global Next/vinext.

## Vérification native dans le navigateur

Compilation de la recette :

```sh
node scripts/qa-homeworld-hunts-v243.mjs /mnt/data/qa-v243
```

L'aperçu utilise les composants natifs de production. Ses scènes isolées
annoncent leurs positions et prérequis préparés ; elles ne créent pas un
résultat de retour de campagne. Les observations sont détaillées dans
[browser-result.json](homeworld-v243/browser-result.json).

1. Nouveau départ au Garage, déplacement, checkpoint, rechargement, reprise
   V243 puis retour à la capitale : un retour, aucune récompense inventée.
2. Maintien réel du bouton E : premier fragment du Désert acquis ; carnet à
   une étape sur quatre et un indice sur trois, avec les préalables suivants.
3. Guide de la patrouille précise vers le Canyon des reflets noirs et carte
   locale fonctionnels.
4. Après correction CSS, les deux sections de carnet prennent toute la largeur.
5. Garde frontale des Ruines visible, secteur doré et compteur de rendu à un.
6. Dans les Marais, les commandes plasma déclenchent le combat, une nappe active
   apparaît avec son décompte et des événements réels de quatre dégâts.

![Indice du Désert examiné](homeworld-v243/discovery-field.jpg)

![Carnet corrigé](homeworld-v243/discovery-journal.jpg)

![Garde frontale des Ruines](homeworld-v243/regional-guard.jpg)

![Nappe persistante des Marais](homeworld-v243/regional-hazard.jpg)

Un arrêt du renderer a interrompu une tentative, puis le rechargement a permis
de reprendre les contrôles. La simulation du navigateur était plus lente que
le temps mural : les maintiens utilisés ne mesurent pas la performance à 60 Hz.
Les douze dernières erreurs consultées étaient des messages de métadonnées de
l'extension du navigateur ; cet échantillon ne certifie pas l'absence de toute
erreur de console dans l'application.

## Contrôles distants exécutés

Le workflow `.github/workflows/homeworld-hunts-v243.yml` exécute **100 tests
dans 10 suites**, puis compile la fixture et conserve le TAP en artefact. Il
utilise le SHA exact de la branche PR, des permissions en lecture et les vingt
assets existants nécessaires aux découvertes dans son checkout partiel.

Sur le commit d'implémentation `22638b203d982db1a6387543f88c50bb130609b2`, les
trois workflows ont terminé avec succès :

- [V243 — terrain, combat et retours sauvegardés](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47440602721) : **100 tests, 100 réussis, zéro échec ou test ignoré**, puis compilation de la fixture ; 221,045 secondes pour les tests.
- [Mobilité et classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47440602609).
- [Éléments de clan et commandes](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47440602295).

Le nombre 100 provient du TAP distant, remplaçant l'estimation initiale de 110.
Ces tests réexécutent une partie des 368 tests locaux ; ils ne s'ajoutent pas au
total unique. Les trois métadonnées de run confirment le même SHA de tête.
Cette mise à jour documentaire ne modifie aucune source de jeu. Les éventuels
nouveaux contrôles de la branche restent visibles dans la PR. Une compilation
de fixture ne constitue pas un build complet Next/vinext.

## Limites restantes

L'équilibrage humain de chaque contrat complet, les performances sur appareils
variés et la revue artistique globale restent distincts de cette recette.
Aucune synchronisation de world boss multijoueur ni fidélité canonique 1:1
n'est certifiée par ces tests. Aucun nouvel asset graphique source n'est généré
dans ce lot : les découvertes assemblent les pièces existantes du projet.
