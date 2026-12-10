# Personnalisation — études de corps à plusieurs vues, LOT10

## Point de départ

Le catalogue au commit `c741751` contient neuf images pour neuf études : sept
couples anatomie/corpulence sur les dix-sept déclarés, dont six avec un gabarit
d’entraînement. Les dix couples sans étude ont tous une tentative frontale
refusée dans les journaux des lots 08 ou 09. Aucun profil ni dos n’y est publié.

Le lot 10 poursuit des angles supplémentaires des études déjà retenues. Une
nouvelle vue augmente le nombre d’images, sans créer une nouvelle anatomie ni
un nouveau gabarit. Seules les sorties effectivement retenues sont inscrites
dans le catalogue.

## Résultat intégré

Huit PNG natifs supplémentaires complètent trois études existantes :

| Étude | Nouvelles images LOT10 | Vues désormais consultables | Ensemble des quatre angles |
| --- | --- | --- | --- |
| `elder-balanced-training` | Profil gauche, profil droit, dos | Face, profil gauche, profil droit, dos | Complet |
| `huntress-balanced-training` | Profil gauche, profil droit | Face, profil gauche, profil droit | Incomplet : dos absent |
| `young-lean-training` | Profil gauche, profil droit, dos | Face, profil gauche, profil droit, dos | Complet |

Le bilan devient **17 images / 9 études**, toujours **7 couples sur 17** et
**6 gabarits d’entraînement**, avec **2 ensembles complets de quatre angles**.
Le dos de la Chasseresse a été refusé sans image : aucune ligne de catalogue
ni commande de vue ne lui est attribuée. Les neuf lignes historiques restent
inchangées.

Les profils sont des générations distinctes ; les membres éloignés peuvent
être naturellement masqués. Les dos, coiffures et autres détails cachés
comportent des reconstructions. Les marges restent courtes, et le novice
adulte conserve une expression ouverte. La revue croisée n’a demandé aucun
retrait ni reclassement d’angle ; rotation des mains, doigts, proportions et
raccords animés restent non certifiés.

## Convention des angles

| Valeur du catalogue | Présentation dans l’atelier | Convention |
| --- | --- | --- |
| `front` | Face | Personnage vu de face |
| `three-quarter` | Trois quarts | Angle oblique réellement dessiné |
| `profile-left` | Profil gauche | Côté anatomique gauche visible, personnage regardant vers la gauche de l’image |
| `profile-right` | Profil droit | Côté anatomique droit visible, personnage regardant vers la droite de l’image |
| `rear` | Dos | Personnage vu de dos |

Les boutons conservent leurs libellés courts. La légende donne l’angle courant
et les profils disposent d’une précision visible sur le côté anatomique et
la direction du regard. Ces indications dérivent de la vue effectivement
résolue, jamais d’une vue demandée mais absente.

Les profils gauche et droit doivent être deux images propres. Un miroir
logiciel, une image frontale ou un trois quarts ne peuvent compléter une vue
manquante. Les quatre angles principaux doivent appartenir à la même étude
pour être comptés comme un ensemble complet.

## Raccord conservé

Les images d’une étude partagent exactement `studyId`, libellé, anatomie,
corpulence, rôle et restrictions de profils. Chaque PNG garde son propre
identifiant, chemin, angle, dimensions, empreinte et note de provenance.

Les études génériques restent indépendantes des références PHG nommées.
Le filtre `phgBodyReferenceIdV177` et les restrictions `profileIds` sont
conservés. Ni le choix de vue ni le choix d’étude ne sont ajoutés à la
sauvegarde du chasseur.

Les images restent des études fixes en tenue originale. Un ensemble complet
ne constitue pas un rig, une animation, des prises d’armes ou des collisions.
Les détails cachés reconstruits et les différences éventuelles entre vues
restent à signaler dans leurs notes. Aucune fidélité canonique 1:1 ni validation
artistique humaine n’est attribuée par ce raccord.

## Vérification et préservation de l’historique

Le bilan doit être écrit explicitement dans le dossier LOT10 pour conserver
les rapports historiques :

```bash
node scripts/audit-produced-body-studies.mjs production/customisation-lot10/body-runtime-coverage.json
node --experimental-strip-types --test --test-concurrency=1 tests/produced-body-studies.test.mjs tests/hunter-look-basics.test.mjs
```

Les contrôles ciblés portent sur l’identité des quatre angles, leur ordre,
les vrais fichiers sélectionnés, la vue active unique, le filtrage des
profils et la conservation des champs de sauvegarde. Les empreintes et
dimensions contrôlent les PNG natifs sans transformer leurs pixels.

Résultats : **13 tests ciblés réussis**, aucun échec ; lint des trois fichiers
de code/test modifiés sans erreur ni avertissement ; typecheck ciblé de quatre
racines sans diagnostic. La couverture calculée et la métrologie portent sur
les dix-sept PNG. Le rendu React statique vérifie les dix-sept couples et leurs
commandes de vues ; les tests de résolution sélectionnent séparément chaque
angle. Ces vérifications ne constituent pas des clics dans un navigateur.

Les exécutables Chromium, Firefox et WebKit de Playwright ainsi que les
exécutables Chrome/Chromium système contrôlés sont absents. Aucun navigateur
n’a été téléchargé ou lancé pour ce lot ; aucune capture interactive n’est
revendiquée. Les tests spécialisés recoupent la passe commune du lot et ne
s’ajoutent pas à son total.

Preuves locales :

- [Couverture et empreintes natives](body-runtime-coverage.json)
- [Bilan des contrôles](body-runtime-verification.json)
- [Résultats des tests ciblés](body-runtime-tests.tap)
- [Typecheck ciblé](body-runtime-typecheck.json)
- [Disponibilité des navigateurs](body-runtime-environment.json)
