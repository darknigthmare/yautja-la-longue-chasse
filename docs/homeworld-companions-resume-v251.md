# V251 — Reprise des compagnons et animations Homeworld

## Corrections observables

Une sortie V231 déjà enregistrée peut désormais reprendre avec le suivi autonome V246. Le changement est inscrit comme la prochaine commande de simulation, après l’historique existant. Le point de départ, les anciennes commandes, l’identité de règlement et les récompenses déjà calculées ne sont pas réécrits. Le compagnon conserve sa position réelle et son orientation d’attente ; ses prochains déplacements font évoluer sa vitesse et sa direction. Une reprise à l’intérieur attend le retour à la surface pour activer cette transition. Les archives V225 restent historiques.

Le rendu retrouve également le catalogue d’un ancien chien lorsque son identifiant individuel correspond exactement à **un seul** chien connu de la campagne. Il conserve toute identité déjà enregistrée et refuse les correspondances ambiguës ou inconnues. Ce raccord fournit seulement l’image : aucune donnée de simulation ou de campagne n’est modifiée. Les chiens arrêtés reçoivent la même respiration discrète que les portraits Homeworld, ancrée aux pieds et figée avec la réduction des animations. Cela ne crée pas un cycle de marche pour les dessins qui n’en possèdent pas.

Le jeune joueur Classic utilisait encore une image fixe dans les régions, car son atlas d’entraînement particulier est volontairement absent. Cette branche sélectionne maintenant son véritable cycle natif V74, comme la cité : huit directions, quatre dessins de marche par direction, cadre choisi selon la distance réellement parcourue, orientation conservée à l’arrêt. Les seize images sources nécessaires sont préchargées avant la reprise de la scène. Les autres gabarits d’entraînement gardent leur atlas propre.

Les hôtes Cnt’lip, les habitants de monuments, le passeur, les points d’origine Saar/Yena et les partenaires de triade reçoivent maintenant l’horloge de leur scène. Les portraits de chefs de clan et de sentinelles régionales, qui remplaçaient le corps modulaire animé, reçoivent aussi cette respiration. Leur dessin, leur identité, leur orientation native et leur point d’appui sont conservés. Une source à une seule pose reste déclarée comme telle ; la respiration ne devient pas une nouvelle planche d’animation.

## Hell-Hound de Tracker : entrée accessible

Les quatre PNG `tracker-hound-2010-*` étaient déjà intégrés au lot V246 mais leur identité n’était pas proposée par le chenil. Le complément `houndCatalogueAdditionsV251.json` rend cette entrée disponible dans le catalogue et dans l’adoption existante de CITY-28, avec l’aptitude Pisteur. Les onze fiches antérieures restent intactes dans `companionCatalogueV56.json`. Le registre présente désormais douze fiches et indique les états réellement disponibles pour les références 2010 et 2018.

L’adoption emploie le prix et les règles existants du chenil : paiement, identité unique, sauvegarde, impossibilité de recruter une seconde fois le même animal. Elle n’est pas déclenchée par l’ouverture du registre. Les règles d’habitat et d’affectation à bord sont conservées.

Les PNG réutilisés proviennent exactement du commit `98c4ded4426766ce5d55783409084cbf946b7b24`, déjà documenté dans `homeworldCompanionArtV246.json`. La référence de tournage est la [marionnette de Hell-Hound de Predators (2010), conservée par Propstore](https://propstore.com/product/predators/sfx-predator-hell-hound-puppet/). La consultation du 8 décembre 2026 confirme le titre, le quadrupède et sa peau tachetée avec épines. Le dessin intégré demeure une adaptation **generated-unvalidated**, sans certification de réplique cinéma 1:1. Aucune nouvelle image n’a été générée pour ce complément.

## Contrat technique de reprise

Le bit `4096` appartient à la seule commande `resumeCompanionMotionV251`. Il est accepté uniquement lorsque le départ est V231 et ne possède pas déjà `companionMotionVersion: 246`. Il n’accorde aucun autre bit de mobilité, de combat ou de choix narratif. Le décodeur isole les deux bits de décision narrative pour éviter de les confondre avec la transition.

Le propriétaire de la boucle enregistre la commande avant de simuler le pas. Si la durée ou le nombre maximal de commandes est atteint, la transition ne se produit pas. Les vérifications ordinaires du checkpoint continuent d’exiger un historique qui prolonge exactement le précédent. Le règlement reconstruit donc la même transition au même instant. Aucun changement de format du fichier de campagne n’est nécessaire.

## Vérifications réalisées

| Groupe | Résultat et portée |
|---|---|
| Reprise V251 + art des chiens + chenil + résidence | **58 tests réussis, zéro échec/ignoré**. Inclut cinq tests de transition, deux nouveaux tests d’identité/adoption, sauvegardes, paiement, affectations et refus des doublons. |
| Jeunesse V74 + présence V246 + raccords d’horloge V251 | **20 tests réussis**. Sélection du véritable composant régional, huit orientations, pixels/empreintes des sources, pivots, réduction des animations. |
| Casting PNJ V115 | **10 tests réussis**. Identités et images historiques conservées, directions natives, replis pour personnages mobiles. |
| Simulation V225/V231, checkpoints V236 et mouvement V246 | **24 tests existants réussis** pendant la première passe. Les deux empreintes complètes de replays historiques restent identiques. Les cinq nouveaux tests de reprise ont ensuite été corrigés et relancés dans le groupe de 58. |
| Recette Chromium V251 | **4 contrôles réussis, zéro ressource manquante et zéro erreur JavaScript**. Composants réels isolés : jeune au repos/en marche, chef et sentinelle. Changement des pixels avec le pas et l’horloge, pivot du chef stable à moins de 0,05 pixel CSS, pause et réduction des animations. |
| Analyse statique ciblée | ESLint passe sur les nouveaux modules, les petits composants touchés, le catalogue, les tests et le script de recette. Aucun contrôle TypeScript ou build global n’est revendiqué par ce document. |

Les groupes recoupent les contrôles historiques du lot V246 ; ils ne doivent pas être additionnés aux 85 tests annoncés pour V250 comme s’il s’agissait de nouveaux cas. Le navigateur a contrôlé une scène de composants isolés, pas tous les lieux du jeu. Les clips dédiés des dix créatures originales et des chiens de résidence restent à produire ; leurs corps ne sont pas remplacés par celui d’une autre identité.

Preuves :

- [Rapport navigateur](../production/freeroam-continuation-v251/homeworld-motion/browser-report.json).
- [Capture inspectée](../production/freeroam-continuation-v251/homeworld-motion/components.png).
- [Script de reproduction](../scripts/qa-homeworld-motion-v251.mjs).

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-companion-art-v246.test.mjs \
  tests/homeworld-companion-resume-v251.test.mjs \
  tests/hunting-hounds-v147.test.mjs \
  tests/companion-residence.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-idle-integration-v251.test.mjs \
  tests/homeworld-modular-presence-v246.test.mjs \
  tests/homeworld-youth-motion-v74.test.mjs

CHROMIUM_PATH=/path/to/chromium node scripts/qa-homeworld-motion-v251.mjs
```
