# V284 — contrat historique des quatre soutiens

## Diagnostic et antériorité

La boucle de `tests/isles-parity-v268.test.mjs` considère chaque équipement à `projectileSpeedPx <= 0` comme une arme de mêlée de sa propre identité. Elle exige ensuite des dégâts strictement positifs portant cette identité et, si la famille a un coût énergétique, un débit d’énergie.

Le contrôleur V268 d’origine (`a93b61871`) appelle déjà `hunterMeleeWeaponFor` avant de créer la mêlée. Son catalogue natif n’incluait pas encore les quatre soutiens étudiés. La boucle de test est demeurée identique lorsqu’ils ont été ajoutés ; dans la base pré-V284 `8c5957a4`, leur portée de mêlée nulle conduit au repli partagé vers `wristblades`. Les catalogues et sélecteurs partagés n’ont pas changé entre cette base et le checkpoint V284 `38c42225`. Les quatre attentes erronées ne sont donc pas une régression introduite par V284.

Le vrai manque de l’adaptateur antérieur était l’absence des actions primaires de ces familles. V284 raccorde ces actions via les modèles natifs. Le test doit protéger à la fois la vraie mêlée de secours et ces activations. Un bouclier, un bras stabilisateur ou un drone ne doit jamais être rendu offensif pour satisfaire l’ancienne boucle. Le gantelet Jungle retenu ici observe sans dégâts ; le gantelet Jotun possède un mécanisme sonique distinct, vérifié par la suite dédiée V284.

## Correctif préparé

Les quatre cas d’équipement restent dans la même boucle avec leurs titres historiques ; tous les autres cas et assertions demeurent inchangés. Pour chacun des quatre soutiens, le nouveau chemin exige :

- Une vraie cible touchée, des dégâts strictement positifs, `weapon === wristblades`, `melee === true` et un contact de lame, avec et sans modèle porté. Le coût d’endurance est celui des lames ; la mêlée ne déclenche ni effet, ni coût énergétique, ni cooldown, ni projectile du soutien.
- Une activation primaire portant l’identité du modèle explicite, le coût d’énergie/d’endurance et le cooldown du profil natif exacts, sans dégâts ni projectile fictif. Le brouillage et le double déclenchement refusé ne débitent pas une nouvelle fois ; la pause fige l’état.
- Un effet observable : garde frontale avec absorption payée et expiration ; assistance temporaire au canon avec refus si celui-ci est absent ; dernière position réellement observée et expiration du repérage ; déplacement physique et impulsions du drone avec stock conservé et refus d’une identité anonyme.

## Fichiers et qualification

`original.test.mjs.txt` conserve les octets avant changement. `proposed.test.mjs.txt` contient la proposition complète et `fix.patch` le diff intégral. `prepared.json` épingle les empreintes et indique explicitement que la proposition n’est ni appliquée ni exécutée à ce stade. Le fichier actif reste original pour permettre une comparaison avant/après du seul fichier, après le signal de fin de QA navigateur. Aucun contrôle global ni modification de production n’est prévu pour ce correctif.

## Vérification après libération du navigateur

Les deux passes ciblées ont maintenant été exécutées. L’original donne **39 réussites et les quatre échecs de soutien sur 43 cas**. Le patch préparé, appliqué sans modification intermédiaire, donne **43/43 réussites, zéro échec et zéro skip**. Les 43 titres restent dans le même ordre et les cinq fichiers de production épinglés sont identiques avant/après. Le fichier final porte le SHA256 `3034973573572f3dafc8e7c3fb41e19a7eaf4a0df563100ce498803e40455138`.

`before.json`/`before.log`, `after.json`/`after.log` et `verification.json` conservent les preuves. `prepared.json` demeure le reçu historique de préparation, antérieur à l’application. L’annexe `../test-count-legacy-parity-addendum.json` présente ces 43 cas existants séparément des 57 nouveaux cas, des 11 cas de reprise et des 69 autres régressions déjà recensés.

Commande identique des deux passes :

```sh
GOMAXPROCS=2 node --max-old-space-size=512 --experimental-strip-types --test --test-concurrency=1 --test-reporter=tap tests/isles-parity-v268.test.mjs
```
