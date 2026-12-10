# Smart Disc — retour physique et récupération V277

9 décembre 2026. Base intégrée inspectée : `86fa64f75eca9a109f620591c6a9b9fdddac4679`.

## Lacune constatée

Le retour du Smart Disc était guidé, mais son arrivée en main était validée avant la collision de son dernier segment. Un pas de simulation assez long pouvait donc rendre l’arme à travers une paroi. Le retour bloqué ou expiré remboursait également la charge directement à distance. Cette dernière règle était explicitement testée dans `weapon-model-world-collision.test.mjs` : la recette évolue avec le comportement, en conservant le contrôle d’une seule charge récupérée.

V277 raccorde une récupération physique de sécurité. Le Smart Disc et ses variantes conservent le même exemplaire entre le lancer, le retour, le dépôt et le ramassage.

## Comportement en chasse

- Un retour dégagé rattrape normalement le disque. Sa dernière trajectoire traverse le solveur de collision avant l’ajout de la charge dans l’inventaire.
- Un retour bloqué par une paroi, une couverture ou un dispositif laisse un disque inoffensif au point d’impact. Il tombe vers le premier support réel en dessous. Un message invite à le récupérer.
- Une durée de vol épuisée arrête le mouvement au temps réellement disponible dans la trame ; le disque se dépose sans achever artificiellement son trajet jusqu’au chasseur.
- Le sol du monde arrête aussi le lancer dirigé vers le bas. Le retour peut ensuite quitter cette surface si son chemin est dégagé.
- La courte tolérance après un impact autorise le départ de la face touchée. Elle ne permet pas de rentrer dans cette couverture si le chasseur a changé de côté.
- Le ramassage demande un chasseur vivant, à proximité, avec un chemin libre jusqu’à l’objet. Une paroi fine continue de bloquer le geste même lorsque les rectangles de proximité se chevauchent.
- Le disque déposé quitte l’indication « en vol » du HUD. Appuyer à nouveau sur le lancer ne réactive pas un objet déjà tombé.

Le projectile conserve l’identité de son modèle et son emplacement d’arme d’origine. Un ramassage effectué avec les lames de secours sélectionnées rend la charge au bon emplacement. Un objet ramassé disparaît ensemble avec son droit de remboursement.

Le grappin câblé garde sa règle historique de rappel de sécurité. Son retour utilise également la collision avant la validation d’un rattrapage normal. Cette livraison n’assimile pas son câble au Smart Disc de PHG.

## Sauvegarde et horloges

Le disque tombé utilise le contrat de projectile récupérable déjà présent : `recovery: "pickup"`, `spentPickup: true`, vitesse remise à zéro lors du dépôt et dégâts nuls. Aucun nouveau format de sauvegarde n’est ajouté.

Une reprise conserve l’objet en chute, son modèle et la charge absente de l’inventaire. La pause fige la chute. Une relance rembourse l’arme puis retire l’exemplaire du monde, comme les autres armes récupérables. Le décodeur natif refuse une sauvegarde contenant simultanément une copie portée et la même copie physique lorsque la capacité serait dépassée.

Le champ historique `life: 120` appartient à l’état déposé. La branche de simulation des objets récupérables ne le décrémente pas : cette passe ne promet donc pas une disparition au bout de 120 secondes.

## Référence et adaptation

La présentation officielle décrit le [Smart Disc comme une arme guidée pouvant atteindre plusieurs cibles avant de revenir au Predator](https://predator.illfonic.com/the-predator/). Le choix de dépôt de sécurité, les distances, le solveur 2D et les temps décrits ici sont des règles de **La Longue Chasse**. Ils ne constituent pas une extraction des valeurs ou des frames de PHG.

Les visuels existants restent raccordés à leur identité. Cette passe n’ajoute aucune certification artistique 1:1.

## Vérification

`tests/phg-disc-recovery-native-v277.test.mjs` compile les vraies fonctions du `HuntCanvas` avec leurs dépendances. Les neuf cas couvrent trois variantes du disque, la collision avant rattrapage, la tolérance de sortie de couverture, l’expiration en cours de trame, le contact avec un dispositif mimicry, le sol, le ramassage à travers une paroi, la sauvegarde/reprise/relance et la régression du grappin.

La première recette de sept cas produisait six échecs sur la base avant correction. Le contrôle complémentaire de tolérance reproduisait ensuite une traversée de couverture ; sa condition a été corrigée uniquement pour le Smart Disc en retour.

La passe finale suivante réussit **32 tests sur 32**, sans test ignoré :

```bash
node --test --test-reporter=spec --test-concurrency=1 \
  tests/phg-disc-recovery-native-v277.test.mjs \
  tests/weapon-model-world-collision.test.mjs \
  tests/weapon-model-recovery-physics.test.mjs \
  tests/weapon-model-checkpoint.test.mjs
```

Ce groupe contient aussi les régressions de 28 modèles de mêlée et de 24 modèles de projectiles contre les obstacles, les blessures, les objets en chute et le décodeur réel de checkpoint. Il valide des comportements natifs dans des rencontres contrôlées ; il ne remplace ni une revue visuelle complète ni un parcours de campagne. Les journaux datés sont conservés dans `production/phg-mimicry-arsenal-20261209/v277/disc-recovery/`. Les checks de la PR qualifient séparément le commit effectivement publié.
