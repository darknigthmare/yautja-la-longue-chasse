# V285 — Clics articulés, recul visuel et pigments PHG

## Suite de la V284

Cette livraison poursuit la PR #312 depuis `e181d65f8fd5efa44cdf32b3717c72c3d12a31da`.
Elle corrige les défauts constatés dans les voix, le compositeur et la qualification
de la V284. Les quatre documents d’audit ajoutés dans `main` au commit
`b897c8e2bb91bd59cf7956787c90b190a81ce984` sont intégrés sans conflit de source.

Les preuves datées sont conservées sous
[`production/phg-mimicry-arsenal-20261211/v285/`](../../production/phg-mimicry-arsenal-20261211/v285/).
Leur contrôle de pixels ou de comportement ne constitue pas une certification
artistique des références Predator.

## Voix et mandibules

Le clic synthétique du jeu contient quatre accents, aux instants **0, 0,16,
0,37 et 0,67 seconde**. L’ancienne courbe faciale oscillait indépendamment de
ces accents : elle pouvait ouvrir les mandibules dans un silence et manquer
la première attaque sonore.

Le son et le visage lisent maintenant le même planning. Les fréquences, bruits,
durées, variantes de hauteur et filtres du masque restent identiques. La courbe
des mandibules et de la gorge suit l’âge du **reçu audio réellement joué**.
Elle revient au repos entre les accents. Une entrée de 15 ms conserve la
continuité de pose sans effacer la première attaque.

Ce raccord concerne les reçus de synthèse. Un enregistrement dépourvu de repères
temporels et un aperçu silencieux gardent leur articulation générique ; aucun
repère phonétique de film n’est inventé. Pause, interruption, réception retardée,
fin du son, préemption et mouvements réduits conservent leurs contrats existants.
Le masque opaque cache toujours la partie inférieure de la face.

La recette utilise les quatre familles natives déjà disponibles : classique,
Elder, Super et Feral. Elle déforme leurs PNG existants avec le compositeur du
jeu. Elle ne crée ni une famille anatomique supplémentaire ni de nouveaux sprites.

## Crossbolt : affichage et simulation

En V284, `createModularHunterCanvasRenderer.render()` réutilisait
`weaponCooldown` pour transmettre un recul de présentation. Sans valeur reçue,
il écrivait zéro dans ce délai. Le tir natif pouvait donc retrouver immédiatement
son carreau chargé et perdre sa vraie récupération.

Le recul externe réside maintenant dans un état de présentation séparé, propre
au joueur du compositeur. Une valeur zéro reste une instruction visuelle explicite.
L’absence de valeur retrouve le délai natif ; la fermeture du compositeur retire
l’état externe. Le rig, les pièces d’arme et les deux chemins de flèche d’arc
lisent cette même présentation. Le chargeur Crossbolt et les autorisations de tir
continuent à lire exclusivement la simulation.

Les contrôles natifs vérifient un tir payé, le retrait du carreau, **41 pas de
simulation à 1/60 s** pour terminer la récupération de **0,68 s**, le chargeur
à trois tirs, le réarmement, ses interruptions et la dernière munition. Les deux
présentations de recul, zéro et 0,12 s, n’autorisent aucun tir anticipé et ne
modifient ni les munitions, ni les projectiles, ni le chargeur, ni le délai natif.

Les gardes de flèche d’arc conservent leur seuil strict de 0,08 s. Les tests
exercent l’arc produit et l’arc historique, les deux orientations, un projectile
déjà en vol, une valeur externe absente et deux acteurs distincts. Les cinq
harnais qui extrayaient les peintres du module incluent désormais leurs vraies
déclarations de présentation ; leurs anciennes assertions restent présentes.

## Réarmement dans The Isles

Le parcours natif réutilise les boutons et touches publics : trois tirs, pause
pendant le réarmement, reprise, changement d’arme, nouveau réarmement, rugissement
et retrait du biomask pendant ce son, puis sortie vers la campagne.

La mesure de durée commence maintenant à l’événement clavier réel, observé en
lecture seule. Une première capture demandée après l’action pouvait arriver
alors que le réarmement avait déjà avancé. Une trace de trames conserve les
secondes de simulation, le temps restant, les munitions, le chargeur et le
carreau affiché. Elle exige toujours plus d’une seconde pour l’action complète,
vérifie la durée prévue de 1,25 s avec une tolérance d’un pas et interdit de
restaurer une chambre tant que le temps restant est positif.

Dans la passe finale, le premier état observé possède déjà 1,049996 s restantes.
Le premier état complet est observé 1,333333 s après la touche : c’est une borne
d’observation, pas une nouvelle durée de gameplay. Les huit contrôles du parcours
réussissent. L’essai précédent reste enregistré comme un échec.

## Pigments des illustrations révisées

Les trois PNG d’origine Elder Sword, War Club et Feral Crossbolt sont conservés
dans l’arsenal après leurs révisions V280. Ils rendaient le générateur de palettes
incomplet parce qu’ils n’étaient plus des visuels actifs.

Le générateur suit les relations `revisionOf` déclarées et affecte ces anciens
PNG à des échantillons historiques de leurs palettes. Les trois PNG V280 restent
les sources actives. Les cycles sont refusés ; un fichier sans lien déclaré
reste une erreur. Cette correction ne crée aucun équipement pour une couleur.

Le nuancier arsenal actif comprend **242 palettes, 260 échantillons et 258 PNG
distincts**. Les **257 anciens triplets** restent identiques ; trois nouveaux
triplets proviennent des images V280. Exalted récupère seulement les URL de
provenance déjà présentes dans son entrée d’arsenal.

`hunterColorCatalog.ts` importe le catalogue actif V285. La base antérieure reste
l’entrée exacte du générateur de pigments supplémentaires : ses **3 370
échantillons et 19 756 pigments supplémentaires** conservent leurs reçus. Les
nouveaux PNG ne reçoivent pas les mesures de leurs prédécesseurs.

Voir le [bilan détaillé et les mesures](../../production/phg-mimicry-arsenal-20261211/v285/pigments/README.md).

## Qualification et CI

| Contrôle local | Résultat et portée |
| --- | --- |
| Voix et visage | 53 tests ; comparaison des PNG, vrai rendu audio hors ligne et reçu audio live, 3 contrôles navigateur |
| Crossbolt et projection | 13 tests natifs ; 36 poses/états portés, 4 visions de projectile, 56 ressources, 18 contrôles navigateur |
| Peintres d’armes et arc | 72 tests dans cinq harnais, avec préservation des assertions précédentes |
| Pigments | 5 tests Python, 7 tests arsenal, 4 tests de compatibilité étendue sélectionnés ; génération et couverture reproductibles |
| Diagnostic de recette | 6 tests existants |
| The Isles, Crossbolt | 8 contrôles natifs, sources stables et zéro erreur navigateur |

Les résultats sont propres aux fichiers et scénarios indiqués ; ils ne sont pas
une nouvelle qualification de tous les modes du jeu. Les autres parcours Isles
restent exigés par la CI. Le test étendu lisant physiquement les 1 961 PNG
supplémentaires reste également exigé dans son checkout complet.

La configuration TypeScript exclut uniquement la copie TSX archivée du diagnostic
V284 ; les fixtures exécutables restent incluses. Le job d’armes récupère son
script de diagnostic manquant. Les tests de clics et leur recette navigateur sont
raccordés au workflow. Les nouveaux reçus de pigments sont inclus dans le
checkout et leurs contrôles de reproduction restent stricts.

L’admission de l’inventaire courant est distincte : elle exige une source
commitée, un candidat produit par le workflow officiel et deux revues
indépendantes. Le [protocole relevé](../../production/phg-mimicry-arsenal-20261211/v285/ci/inventory-admission-protocol.md)
décrit les cinq comparaisons à satisfaire sans changer leurs règles.

## Manquants encore ouverts

- Les voix enregistrées sans repères de performance gardent une courbe générique.
- Le mécanisme ouvert et la séquence complète de réarmement du **City Wrist
  Launcher PHG** nécessitent encore des vues primaires exploitables ; la fiche
  [City](../../production/phg-mimicry-arsenal-20261211/v285/pigments/city-wrist-launcher-followup.md)
  précise les pièces et les vues manquantes.
- Les qualifications artistiques V280–V284 restent ouvertes, notamment la pointe
  complète et la géométrie des maillons Oni. Les états `generated-unvalidated` et
  `not-certified-1-to-1` restent inchangés.
- La prévisualisation de PR, l’admission technique, la fusion et le site public
  sont des états séparés. Les reçus distants font foi pour chacun d’eux.
