# Recette — Sorties mixtes V238

Date : 4 décembre 2026. Base de travail : réseau V237 `dda4469`.

**État : réalisation intégrée et contrôles locaux terminés sur les sources finales.** Cette fiche accompagne le
[cadrage V238](../homeworld-sorties-mixtes-v238.md). Elle ne réattribue pas les
77 tests historiques V237 ni ses captures au nouveau comportement de mobilité.

## Bilan final

La régression combinée compte **193/193 tests réussis**, aucun échec, aucune
annulation et aucun test ignoré, en **72,543 s**. Elle comprend les **23 nouveaux
cas V238** (10 simulation/reprise/règlement, 8 guidage, 5 rendu), les contrôles
historiques de traversée et les suites du registre de mobilité et des montures.
Le [journal complet](homeworld-v238/regression-final.log) contient le détail.

Le [contrôle TypeScript strict](homeworld-v238/typecheck-final.json) vérifie
**13 fichiers réels**, dont le véritable `GameClient.tsx`, avec **2 304 fichiers
de dépendance résolus** et **0 diagnostic**. Les empreintes des sources ont été
revérifiées après le contrôle. Ce résultat porte sur les corps des 13 cibles ;
il ne représente pas un typage global ni un build Next complet.

La fixture native a été reconstruite sur les sources finales avec
`node scripts/qa-homeworld-traversal-v236.mjs /mnt/data/qa-v236` (sortie 0).
Le nom historique de ce script est conservé ; son titre et ses départs de recette
activent désormais la mobilité V238. `git diff --check` est propre.

ESLint ciblé reste en échec sur **16 diagnostics préexistants**, sans nouveau
diagnostic dans les deux fichiers concernés : 4 dans la scène et 12 dans le garage.
Une comparaison avec `dda4469`, sous la même configuration, retrouve exactement
les mêmes règles, sévérités et lignes de code, doublons compris. Le
[rapport de comparaison](homeworld-v238/lint-baseline.json) détaille cette limite ;
les autres modules ciblés ne produisent pas de diagnostic. Aucun lint global réussi
n'est revendiqué et aucune règle n'a été désactivée.

## Contrôles par domaine

| Domaine | Vérification prévue | État actuel |
| --- | --- | --- |
| Repère de transport | Approche enregistrée, identité distincte, position stable, aucune mutation | Vérifié dans la suite de 8 tests du helper |
| Sélection sur la carte | Clic sur le centre physique, cible de marche sur l'approche, aucune découverte de site | Vérifié dans les suites helper et rendu |
| Navigation de récupération | Marche réelle puis trajet à pied vérifié ; refus d'un accès dangereux, réservé ou hors réseau | 8/8, dont contournement du corps stationné, suivi réel et remontée véhicule/monture |
| Simulation mixte | Descente et remontée locales, arrêt, appui maintenu, contraintes de terrain et de chargement | Suite dédiée de 10/10 tests passée |
| Réserves et distances | Marche séparée de la réserve et de l'odomètre du transport | Vérifiées pour véhicule et monture dans la suite de simulation |
| Relevé et rejeu | Anciennes empreintes inchangées, reprise mixte exacte, version et commandes valides | État complet, appui maintenu et compatibilité vérifiés |
| Retour de campagne | Transport d'origine, usure et gains inscrits une seule fois | Règlement exact du véhicule après retour à pied et rechargement ; doublon rejeté |
| Rendu | Transport stationné distinct du joueur, profondeur, marqueur dynamique et retrait après remontée | Suite dédiée V238 : 5/5 ; avec rendu V237 : 13/13 |
| Navigateur | Parcours véhicule et monture, récupération, pause/rechargement et refus | Essais natifs observés, détaillés ci-dessous |
| Typage et build | Résultats sur les sources V238 définitives | Fixture compilée, strict ciblé 13 fichiers/0 diagnostic ; build complet non établi |

## Simulation, reprise et règlement

La suite `tests/homeworld-mixed-travel-v238.test.mjs` passe **10/10 tests**,
sortie 0, durée **9,864 s** après le dernier correctif de surcharge. Ces dix cas
sont distincts des suites de guidage et de rendu ; ils passent également dans
l'exécution combinée finale de 193 tests.

Les vérifications portent sur :

- Les empreintes V237 pied, véhicule et monture conservées depuis `dda4469` ;
  l'activation du bit de mobilité 64 uniquement pour V238, les ordres du chien,
  le rejet des versions incompatibles et le plafond de durée.
- Deux cycles réels, véhicule et monture : conduire, descendre, marcher, revenir
  et remonter, avec enregistrement, rechargement et comparaison de l'état complet,
  y compris l'appui maintenu de la commande.
- La séparation de santé, état, souffle et chaleur pendant le repos et les cycles ;
  la marche ne remplit pas le noyau du véhicule. Plus de 800 unités parcourues à pied
  près de la monture n'accordent ni fatigue de déplacement ni lien par distance.
- Les refus liés à la vitesse, au passage réservé aux montures, au sol dangereux
  et à un départ sans transport ; le refus de remonter au travers d'un obstacle ou
  d'une rupture réelle du relief.
- La neutralisation de E lors d'une demande de mobilité F, le convoi chargé qui
  bloque la descente, le chargement à pied qui exige de reprendre le transport et
  la possibilité de descendre après livraison. Une charge de 75 kg refusée par
  un véhicule de capacité insuffisante produit un événement visible en V238 ;
  les événements historiques restent inchangés.
- Le retour encore à pied avec règlement exact de l'énergie, de l'état et de
  l'odomètre du véhicule, conservé après rechargement de la sauvegarde et appliqué
  une seule fois. Un checkpoint V237 sans mobilité reste inchangé ; une version
  future ou un instantané arbitraire est rejeté sans écraser le relevé existant.

## Suite du repère et du guidage

Fichier : `tests/homeworld-transport-guidance-v238.test.mjs`.
Exécution après correction du contournement du transport : **8/8 tests réussis**,
0 échec, 0 annulation, 0 ignoré ; sortie 0, durée **2,712 s**. ESLint ciblé du
module de guidage est passé sans diagnostic.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-transport-guidance-v238.test.mjs
```

Les cas couverts sont :

- Le repère utilise `parked.approach`, conserve le modèle d'origine et possède
  `kind: 'parked-transport'` et `transportId`, sans faux identifiant de site.
- La marche et les changements de réserve du chasseur ne déplacent pas le repère.
  Un nouveau stationnement change son identité ; la fonction ne modifie aucun
  objet de la simulation.
- Les sorties historiques, les acteurs encore embarqués, l'absence de transport
  et les coordonnées invalides ne produisent pas de repère de récupération.
- Le clic de carte porte sur la position physique du transport et renvoie son
  approche, avec contrôle des coordonnées normalisées.
- Une descente et une marche effectuées par le moteur réel conservent le transport
  en place. Le planner à pied peut revenir à son approche ; les segments retenus
  sont relus contre la physique réelle tous les quatre unités.
- Un passage réservé aux montures, un sol dangereux et une position hors réseau
  ne deviennent pas praticables du seul fait qu'ils portent une cible de transport.

La régression supplémentaire reproduit un retour depuis l'autre côté : transport
au `(48000, 31200)`, approche au `(48000, 31264)`, chasseur au `(48000, 31000)`.
Le planner statique V237, conservé, produit la droite initialement bloquée par le
transport. Le correctif V238 génère un détour praticable ; le test le suit avec
les vraies commandes de direction, de marche et de freinage, sans repositionner
l'acteur pendant ce déplacement. Le glisseur et la monture sont repris à leur
position d'origine, avec zéro impact durant ce parcours. L'arrivée opposée est
une fixture contrôlée ; cette preuve relève du moteur de simulation, pas du navigateur.

Deux cas complémentaires vérifient le refus d'un raccourci de suivi qui couperait
le corps après un écart, et l'absence de faux itinéraire depuis une position occupée
par ce corps. Le budget du correctif est borné à 50 sommets, 176 liaisons candidates
et 8 192 échantillons. Ces bornes de code ne sont pas une mesure de FPS.

## Rendu enregistré

La suite `tests/homeworld-transport-render-v238.test.mjs` couvre les trois
empreintes natives historiques sans activation V238, la pose stationnée qui
conserve sa position et son orientation pendant la marche, le marqueur dynamique
de la mini-carte et de l'atlas, sa sélection vers l'approche, puis les indications
de commande et le retrait du marqueur après remontée. L'exécution avec les huit
cas de rendu V237 donne **13/13**, dont **5 nouveaux cas V238**. ESLint ciblé est
également passé. Ces contrôles observent des commandes Canvas et leur géométrie ;
ils ne remplacent pas une observation de la scène native.

## Recette du navigateur

Les observations proviennent de la scène native dans la fixture isolée, avec monde
231, sites 232, réseau 237 et mobilité 238. Elles sont conservées dans
[`mixed-v238-browser-observations.json`](homeworld-v238/mixed-v238-browser-observations.json).

| Parcours observé | Résultat |
| --- | --- |
| Glisseur : descendre puis marcher | F place le chasseur à pied ; le glisseur reste au `(47650, 31670)`. Après 208,433 unités de marche cumulées, sa distance transport est toujours 0, sa réserve 99,9100 et son état 100. |
| Glisseur : pause, rechargement et reprise | Le mode à pied et le glisseur stationné sont retrouvés, avec même emplacement et même réserve de transport. La reprise relance des ticks : les captures avant/après ne démontrent pas une identité exacte de position du chasseur. |
| Glisseur : récupération locale | Le guidage mène à l'approche, F rend le contrôle au glisseur exactement à son emplacement de stationnement. La destination précédente, Couronne Froide, est restaurée après récupération. |
| Glisseur : retour au garage | E termine le parcours ; aucun relevé n'est proposé à reprendre. Le hangar affiche état 100,0 %, réserve 99,9 %, odomètre 23 unités, inchangé par cette marche. Le registre observé comporte deux retours après ce parcours. |
| Nouvelle sortie du glisseur : échec de sauvegarde après F | Le contrôle de recette refuse l'écriture. La scène indique `checkpoint: failed`, reste en pause au tick 135, en mode à pied avec le transport stationné. |
| Réactivation du stockage puis « Réessayer » | Le relevé passe à `saved` au même tick 135, avec les mêmes positions, réserves et distance. Aucun déplacement de simulation ne s'intercale entre les deux observations. |
| Retour à la capitale depuis le mode à pied après cette reprise | Le menu termine la sortie ; le compteur de retours passe de 2 à 3, aucun relevé ne reste à reprendre et l'odomètre du hangar reste à 23 unités. |
| Kha'Rha : descendre sur une voie commune, marcher et remonter | La monture conserve sa position et son état 100. Après 161,233 unités de marche cumulées, la remontée restitue le contrôle à son emplacement. La santé du chasseur reste à 99,946, sans être restaurée par la remontée. |
| Kha'Rha : demande de descente sur un passage réservé aux montures | F est refusé avec « Gagne un passage sûr et accessible à pied avant de descendre. » Le mode reste monture et aucun corps stationné n'est créé. |
| Skimmer : récupération dans la galerie reconstruite avec le correctif de guidage | Le chasseur est à pied, le skimmer demeure stationné, le guidage indique `arrived` à 25 unités et F est disponible. |

La galerie utilisée pour les essais de monture et de skimmer désactive le
checkpoint ; ils établissent les interactions et la physique observées, pas une
reprise de ces transports dans le stockage navigateur. Les parcours du glisseur
comportent la reprise, l'écriture refusée puis réessayée et le retour de campagne.
Le test de rejeu exact reste une preuve distincte.

Les captures ont précédé deux retouches finales sans modification graphique :
le refus de surcharge de convoi est désormais émis dans le fil d'événements V238,
et le guidage peut afficher sa raison précise de contournement lorsqu'il faut
rejoindre le trajet. Ces retouches sont incluses dans les sources, la compilation
et les contrôles finaux ; aucun nouvel essai navigateur de surcharge n'est revendiqué.

### Captures conservées

![Atlas pendant la récupération du transport stationné](homeworld-v238/mixed-v238-atlas.jpg)

![Chasseur à pied près de la monture stationnée](homeworld-v238/mixed-v238-mount-parked.jpg)

![Refus de descente sur un passage réservé aux montures](homeworld-v238/mixed-v238-mount-refusal.jpg)

![Scène maintenue en pause après une écriture du relevé refusée](homeworld-v238/mixed-v238-save-recovery.jpg)

![Skimmer stationné et guidage de récupération à proximité](homeworld-v238/mixed-v238-skimmer-parked.jpg)

## Limites à conserver dans le bilan final

Le helper de récupération ne calcule pas de route à chaque image et ne mute pas
la simulation. Le planner V237 demeure statique ; seul le corps du transport
stationné fait l'objet d'un contournement local V238. Le transport est celui du
départ, et sa sélection sur la carte ne permet pas de le rappeler à distance.

Les essais de stockage, de versions, de durée et de convoi sont distincts du
contrôle graphique. Le relevé de traversée reste local au navigateur et conserve
les limites de trente minutes actives et vingt mille segments.
Les tests de géométrie ou de commandes Canvas ne suffisent pas à déclarer une
interaction navigateur réussie. Le build complet ne doit pas être déduit d'un
contrôle TypeScript ciblé.
