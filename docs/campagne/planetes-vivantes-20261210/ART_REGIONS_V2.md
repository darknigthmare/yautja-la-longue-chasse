# Régions, cavernes et camps — contrôle visuel V2

Date : 10 décembre 2026. Cette fiche complète les preuves V1 sans les réécrire.

## Ce que cette extension représente

Les quarante destinations de reconnaissance possèdent chacune trois régions : la première région conservée, un second relief de surface et un intérieur accessible depuis un porche extérieur. Chaque région conserve ses deux voies basse et haute. Le catalogue fait donc apparaître 120 régions et 240 voies ; ces nombres décrivent les scènes du catalogue, pas des identités d’images supplémentaires.

Le fond `natural-cavern` est dessiné par le moteur Canvas existant. Il ne demande aucun nouveau PNG, aucune ancienne texture de caverne et aucun panorama téléchargé. Douze familles produisent des silhouettes distinctes ; la graine du monde règle leur composition et la palette garde les couleurs de la destination. Les variantes de couleur et les compositions ne sont pas comptées comme des astres, des espèces ou des sprites nouveaux.

Les noms de régions sont ceux de `planetaryRegionsV2.ts`. Les descriptions restent limitées aux banquettes, corniches, appuis et matériaux réellement construits. Un intérieur de ruines ne reçoit aucune attribution inventée à un bâtisseur canonique.

## Les douze familles de formes

| Famille du terrain | Nom d’intérieur dans le catalogue | Trait du fond natif |
| --- | --- | --- |
| `canopy` | Galerie sous les racines | Contreforts larges et racines ramifiées sous une voûte continue |
| `savanna` | Abri d’érosion | Couches basses, soutiens arrondis et strates horizontales |
| `karst` | Galerie des banquettes | Pointes minérales et piliers irréguliers |
| `ice-shelf` | Chambre de la banquette glacée | Fractures angulaires et pans de glace |
| `basalt` | Tube de lave froid | Colonnes et parois tubulaires, sans fissures incandescentes ajoutées |
| `marsh` | Poche sèche des contreforts | Racines pendantes courbes et parois humides |
| `dunes` | Alvéole d’érosion | Voûtes festonnées et strates de grès |
| `tidal` | Grotte de la banquette marine | Parois arrondies et ligne d’eau lointaine |
| `fungal` | Chambre des filaments | Tablettes et filaments décoratifs ; aucune nouvelle créature |
| `ruins` | Salle de drainage | Arches et assemblages de maçonnerie |
| `storm` | Refuge sous la dalle | Plans de schiste inclinés et grandes dalles |
| `industrial` | Local technique | Cadres de maintenance et conduits |

Les silhouettes ont été comparées dans Chromium avec une même palette monochrome : leurs douze empreintes de pixels sont différentes. Le contrôle ne se limite donc pas à une variation de teinte. La planche `art-verification/v2/cavern/douze-familles.png` montre le rendu réel du code.

## Fermeture et géométrie

Le décor conserve une paroi opaque, une voûte et un pied de mur continus. Il est découpé dans les coordonnées du monde, après déplacement de la caméra. Le fond extérieur est conservé avant le porche. Dans les scènes V2 actuelles, le fond intérieur commence à `x = 1180` et se termine à `world.width` ; il n’y a pas de seconde ouverture sur le ciel au fond de la galerie.

La collision du plafond appartient à la géométrie de la scène. Le domaine V2 construit une plateforme `solid`, à `y = 80`, haute de 120 pixels, à partir du même `x = 1180`. La corniche haute est à `y = 448`, ce qui laisse 248 pixels sous le plafond. Le corps natif mesure 72 × 116 pixels. Le décor ne remplace aucune collision et les pointes lointaines ne prétendent pas constituer des plateformes jouables.

L’arrivée de la navette, l’extraction, le camp et le seuil d’interaction restent dehors : arrivée à `x = 160`, extraction à `x = 610`, camp à `x = 790`, seuil à `x = 1100`. L’insertion près d’un camp établi place le chasseur à `x = 720`. Les trajets intérieurs reviennent par le même porche. Aucune fosse ne sert de transition vers une profondeur : les fosses du moteur restent des chutes dangereuses.

La scène V2 déclare `authoredScene.allowReturnExtraction: true`. Ce champ autorise un retour vers l’ouest du point d’insertion lorsque la scène complète est valide ; il permet notamment de retrouver la navette depuis le camp. Les anciennes chasses gardent leur règle de progression vers l’est. Toute autre valeur que `true` ou l’absence du champ est rejetée. Aucun contrôle de support ou d’obstacle n’est retiré. Ce contrat n’utilise pas la restriction `observationOnly`, réservée aux scènes ancestrales : les scans optiques et l’équipement moderne restent disponibles.

Le fond `basalt` reste froid. Le domaine emploie un matériau froid dans le tube ; le thème historique `cave-basalt`, qui dessine des évents chauds, ne sert pas à suggérer de la lave dans cette pièce froide.

## Camp : quatre identités d’accessoires conservées

| Accessoire de l’atlas existant | Usage dans les scènes V2 | Distinction d’état |
| --- | --- | --- |
| Balise | Repère de camp et indication d’un appui identifié | Objectif et état persistant du site |
| Abri | Zone de halte ou d’installation du kit | Installation réelle de huit secondes avec kit réservé ; abri déjà établi lors d’une revisite |
| Caisse | Cache de matériel dans le trajet | Une instance de la même caisse accompagne le camp établi lors du départ suivant |
| Scanner | Relevé du lieu | Position propre à l’objectif ; aucun objet historique absent requis |

Le camp établi peut donc afficher cinq instances, mais utilise toujours les quatre identités de l’atlas `expedition-props-atlas.png`. Aucun nouvel asset n’est revendiqué pour la caisse supplémentaire. Les étapes de pose, réservation du kit et persistance appartiennent aux réducteurs ; le dessin seul ne donne aucun droit d’insertion.

Le banc de contact dessine les quatre véritables cadres et leurs pivots avec `drawHuntAuthoredSpriteV1`. Le dernier pixel de corps visible de chaque accessoire est mesuré un pixel au-dessus de l’appui enregistré, à l’échelle du contrôle. La tolérance de test est de six pixels. La planche `contacts-sol.png` permet aussi de vérifier visuellement cet appui.

## Contrat du fond

`HuntCustomBackdropV1` accepte la variante `natural-cavern` et les options suivantes :

```ts
{
  variant: 'natural-cavern',
  cavernFamily: 'karst',
  cavernSeed: 12345,
  cavernSpan: {
    x: 1180,
    width: world.width - 1180,
    exterior: 'high-massif',
  },
}
```

La famille doit appartenir aux douze noms autorisés. La graine est un entier non signé de 32 bits. Le segment doit rester dans le monde et son extérieur doit être l’une des variantes de plein air existantes. Un panorama `image` n’est pas accepté pour cette variante native. Ces champs ne sont pas acceptés sur une autre variante. Les anciennes scènes restent compatibles.

Les détails décoratifs ne changent pas l’empreinte de collision du niveau. Le plafond physique, lui, appartient à `world.platforms` et à l’empreinte de la scène. Le rendu restaure la transformation, les couleurs et l’opacité du contexte Canvas après son passage. Le mode de mouvement réduit fige la ligne d’eau lointaine.

## Preuves ciblées

| Contrôle | Résultat et périmètre |
| --- | --- |
| `tests/planetary-cavern-backdrop-v2.test.mjs` | 3 tests réussis : options valides, rejet des options incohérentes, compatibilité et empreinte |
| `tests/planetary-camp-level-v2.test.mjs` | 1 test réussi : vrai niveau de camp, retour explicite à l’ouest, refus des valeurs/terrains invalides, équipement moderne conservé |
| `tests/hunt-custom-level-v1.test.mjs` | 19 tests existants réussis sur le contrat final ; passage combiné des trois fichiers : 23/23 |
| `scripts/qa-planetary-cavern-art-v2.mjs` | 12 contrôles réussis dans Chromium : opacité, douze silhouettes, limites du segment, stabilité des graines, mouvement réduit, restauration du contexte et quatre appuis |
| Ressources du banc graphique | Atlas d’accessoires chargé en HTTP 200 ; zéro ressource propre en échec ; zéro erreur JavaScript |
| `scripts/qa-planetary-expedition-browser-v2.mjs` | 33/33 contrôles réussis : dossier, verrou régional, kit réservé, installation réelle, retrait confirmé, camp retrouvé, intérieur, refus d’écriture, réessai et deux restaurations après rechargement |

Le banc de l’interface utilise les vrais composants `PlanetaryDestinationDossierV1`, `PlanetaryExpeditionV1`, `HuntCanvas`, les réducteurs et le writer de sauvegarde. Il emploie une campagne locale distincte. Le rang Blooded initial est une fixture déclarée ; l’acquisition du vaisseau et le scan passent par leurs réducteurs réels. Les retours préalables des régions 1 et 2 sont également des préparations explicites par réducteurs. Ils ne sont pas présentés comme des extractions jouées dans le navigateur. L’installation du camp, les déplacements, la pause et la reprise utilisent les commandes réelles. Ce banc ne certifie pas le parcours complet de `GameClient`.

Le premier passage a trouvé un défaut réel au retour après un checkpoint fractionnaire : le rapport natif arrondissait sa durée et le journal refusait ce recul. Le producteur du rapport planétaire conserve maintenant la durée précise ; les gardes du journal restent strictes. `fractional-retreat-diagnostic.json` conserve la trace du refus antérieur à la correction. Le passage final de 33 contrôles confirme l’acceptation du véritable rapport après installation du camp.

Le passage suivant a trouvé un second défaut avant l’ouverture de la revisite : la validation imposait une extraction à l’est du départ alors que le camp est à l’est de la navette. Le contrat `allowReturnExtraction` corrige ce cas explicitement. `camp-level-diagnostic.json` conserve le refus observé dans l’hôte réel. Les tests natifs de revisite appliquent désormais le même validateur que l’interface.

### Déroulé confirmé dans l’hôte réel

Le premier scénario sélectionne la région 2, constate son verrou, prépare le retour antérieur par réducteurs, réserve le kit et ouvre la descente. Le chasseur se déplace au camp avec le clavier ; la tenue de position de huit secondes termine l’installation. Le checkpoint et le rapport de retrait sont écrits puis relus. Le dossier propose ensuite l’insertion au camp, sans seconde allocation de kit. La nouvelle scène place réellement le chasseur au camp et dessine la caisse de matériel installée.

Le second scénario ouvre la région intérieure après ses deux retours préparatoires déclarés. Le chasseur atteint son abri, actionne le seuil réel puis marche sous le plafond solide. Une écriture de checkpoint est volontairement refusée : les octets durables précédents restent identiques, les contrôles sont bloqués et Échap ne reprend pas la simulation. Le bouton de réessai est visible, contrôlé par `elementFromPoint`, puis cliqué normalement. Le même point est alors confirmé.

Dans chacun des deux scénarios, le bouton de suspension écrit le point avant de démonter le terrain. Un rechargement complet de la page relit cette même sortie. L’hôte et le moteur restaurent sa région, son identifiant, sa position, sa santé et ses observations. Les captures 05 et 07 montrent la pause restaurée, avant un nouveau mouvement. Aucun clic forcé ni déplacement injecté dans l’état du chasseur n’est employé.

Le dernier passage emploie Chromium 158.0.8127.0, React de production dans un bundle minifié et le rendu Canvas 2D logiciel. Les processus et le tas JavaScript ont été relevés pendant l’essai ; leurs mesures figurent dans le rapport. Des tentatives préparatoires avaient subi des fermetures de page, en plus des deux défauts de contrat désormais corrigés. Le passage final complet s’est terminé sans fermeture de page. Aucun succès de ces tentatives interrompues n’est additionné aux 33 contrôles du rapport final.

Après les corrections de typage du domaine signalées par la CI, le banc a été rejoué sur sa nouvelle empreinte `bcf2db48…`. Une première tentative a subi une fermeture du renderer après douze contrôles réussis, sans erreur JavaScript ni refus du niveau ; son rapport complet est conservé dans `ui-s2-browser-interrupted.json`. La seconde tentative utilise le bundle React de production plus léger et réussit les mêmes 33 contrôles, sans supprimer de garde du jeu ni d’assertion. Les preuves des cavernes et les tests de contrat non affectés ont été conservés. Les sept captures de l’interface ont été actualisées par cette seconde passe.

### Captures inspectées

| Fichier sous `art-verification/v2/expedition-ui/` | État effectivement visible |
| --- | --- |
| `01-region-verrouillee.png` | Région 2 sélectionnée, prérequis et boutons de départ bloqués |
| `02-installation-native.png` | Objectif d’installation terminé dans l’abri réel |
| `03-camp-retrouve-dossier.png` | Camp établi sélectionnable, zéro kit disponible, région intérieure encore verrouillée |
| `04-camp-retrouve-terrain.png` | Insertion au camp et caisse installée réutilisant l’atlas |
| `05-camp-repris.png` | Pause restaurée après rechargement de la campagne du camp |
| `06-interieur-natif.png` | Racines lointaines, plafond physique continu, banquettes et relevé sous la voûte |
| `07-interieur-repris.png` | Pause restaurée dans la région intérieure après refus puis réessai de sauvegarde |

Les sept captures ont été inspectées. Le plafond et les surfaces restent lisibles dans la vue de la grotte ; le camp établi se distingue par sa composition. Le rendu de remplacement du chasseur reste visible dans ce checkout et ne vaut pas validation de son rig historique.

### Sources du passage final

Les empreintes complètes restent dans les rapports JSON. Repères des sources principales :

| Source | SHA-256 |
| --- | --- |
| `HuntCanvas.tsx` | `99d4e43e3bf92882a97f191d62fd207146cae7ae9114a6bcb1987f8bdae949b1` |
| `PlanetaryExpeditionV1.tsx` | `3d332361b459b16405cb59cccba3ba66015a24d9131c20776cba3201e88d478d` |
| `planetaryExpeditionV2.ts` | `bcf2db48d13759c14fbc2cdcdf14cabae37a19e37390ac4a3a45e29bd2b569fa` |
| `huntCustomBackdropV1.ts` | `a9484fdbd851b05cc82d41a7cb80ddfd463cda935a50651b00c87f49880c9630` |
| `huntCustomLevelV1.ts` | `6e4553919823031164089868c3371b53b8da23811a9f61ec61d1eefbb52afbf1` |
| `huntAuthoredObjectivesV1.ts` | `32cd28f84415010f20d3f24372c8d3d0542da0f17325a7480c71473252af5550` |

## Limites des ressources disponibles

Le fond, les matériaux natifs et les quatre accessoires du lot fonctionnent sans récupérer les anciennes textures. Le checkout de contrôle ne contient toutefois pas toute la bibliothèque historique du jeu, notamment plusieurs images du chasseur, de la navette, du HUD et des anciennes scènes. Le moteur y affiche ses dessins de remplacement. Le banc de l’hôte relève 136 chemins historiques absents, consignés dans `missingAssets` ; aucun ne se situe dans le lot `/game/planetary-v1/`. L’atlas propre est chargé avec succès lors des deux scénarios et de leurs deux rechargements. Ce résultat ne constitue pas un contrôle visuel complet des ressources historiques.

Les captures ne constituent pas une validation humaine définitive de la direction artistique ni une certification d’identité avec des références de franchise. La planche et les vues natives ont été inspectées pour vérifier la fermeture, les silhouettes, le placement et les limites concrètes du lot. Aucun nouveau sprite n’est indispensable à ces trois régions ; une future amélioration du détail pictural peut partir de ces scènes jouables, avec des ressources dédiées si elle est demandée.

## Rejouer ces contrôles

```sh
node --test tests/planetary-cavern-backdrop-v2.test.mjs
node --test tests/planetary-camp-level-v2.test.mjs
node scripts/qa-planetary-cavern-art-v2.mjs
node --max-old-space-size=768 scripts/qa-planetary-expedition-browser-v2.mjs
```

Les scripts choisissent le navigateur configuré par variable d’environnement, puis `/tmp/chromium` s’il existe, puis le Chromium installé de Playwright. Les répertoires de compilation sont temporaires et portent des noms neutres. Aucun build global, déploiement ou parcours de production n’est impliqué par ces commandes.

Les preuves V2 sont sous `art-verification/v2/`. Chaque rapport JSON contient les empreintes SHA-256 des sources effectivement compilées, la version du navigateur et la liste de ses captures. Les preuves V1 restent à leur place et conservent leur portée historique.
