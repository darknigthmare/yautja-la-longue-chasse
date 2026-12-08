# Réserves — embuscades depuis la canopée

## Intention et périmètre

Ce lot prolonge la [canopée, les couverts et les trois plans du terrain](reserve-hunt-habitat-v1.md).
Le chasseur peut préparer une attaque depuis une ramure, engager sa trajectoire
vers un point au sol, toucher ou manquer une proie, puis reprendre la chasse après
une récupération réelle. Les rivaux Yautja disposent des liaisons entre branches
déjà inscrites dans le terrain. Les coordonnées des arbres et les anciens contrats
de chasse ne sont pas remplacés.

Le périmètre reste celui des mondes Réserve et de leur simulation hybride :
préparation, terrain, perception, interactions et persistance. Il ne valide pas
une campagne entière, l'ensemble des interfaces du jeu, ni une fidélité artistique
« AAA » ou une reproduction canonique intégrale.

## Attaque plongeante

L'intention est explicite et distincte du bond de ramure. Le joueur choisit
neutraliser ou frapper, depuis un appui autorisé et sur un contact réellement
visible. Une silhouette révélée uniquement par le scanner ne fournit pas de
cible au plongeon.

Au déclenchement, la simulation conserve l'identité de la cible et son point au
sol. Elle déplace ensuite le chasseur vers ce point. Elle ne recalcule pas une
position d'arrivée sur la proie à chaque image. Un déplacement, une sortie de
scène ou une résolution de la proie par un allié peut donc faire manquer le coup.
Le marqueur du terrain utilise le même point verrouillé que la simulation.

| Étape | Règle de ce lot |
| --- | --- |
| Préparation | 12 ticks de simulation ; l'engagement devient perceptible. |
| Coût | 18 points d'énergie, payés une seule fois à l'engagement. |
| Trajectoire | Durée calculée selon le trajet, au moins 18 ticks et plafonnée à 30 ; position et altitude progressent physiquement. |
| Impact | Résolution sur la cible engagée, à sa position réelle, dans la même scène. |
| Récupération | 30 ticks conservés dans le contrat de canopée. |
| Capture | Action séparée au sol après neutralisation et récupération. |

La simulation tourne à 30 ticks par seconde. Ces nombres sont des paramètres
de gameplay originaux. Les règles d'équipement, de vulnérabilité et d'honneur
restent applicables : le plongeon ne confère pas d'invulnérabilité et ne fabrique
pas une capture ou un trophée automatiquement.

## Rivaux et couverts

Les rivaux ne disposent pas d'un déplacement libre entre tous les arbres.
Ils choisissent une liaison existante et effectuent la même traversée physique
que celle décrite par le terrain. Leur choix s'appuie sur leur perception et
leur dernière observation datée. Les positions cachées du chasseur ne sont pas
une source d'information permanente pour ces décisions.

La contrainte de récupération et l'historique de leurs sauts empêchent les
allers-retours immédiats entre les mêmes ramures. Le retour au sol reste possible,
y compris lorsqu'un rival est neutralisé dans un arbre.

Une proie humanoïde consciente peut tenter de quitter le point annoncé si elle
voit effectivement le chasseur et possède le niveau d'alerte requis. La navigation
réalise ensuite cette esquive au sol. Une proie dissimulée ou une simple signature
au scanner ne fournit pas de point de réception au joueur ; perdre de vue une
cible après engagement ne révèle que le point déjà verrouillé.

## Interface et cohérence des interactions

Le terrain représente la préparation, le point de réception, le vol, l'impact
ou le coup manqué, puis la récupération. Le clavier et les boutons tactiles
émettent la même intention de gameplay ; un clic bref doit suffire. Le mode
de mouvement réduit conserve les informations de cible et de phase.

| Intention | Clavier par défaut | Bouton accessible |
| --- | --- | --- |
| Bond entre ramures reliées | Espace + direction | Bondir |
| Plongeon de neutralisation | Bas + J | Neutraliser en chute |
| Frappe plongeante | Bas + K | Frapper en chute |
| Retour au pied de l'arbre | E | Descendre |

Ces accords suivent les commandes remappées. La sélection d'une action de
plongeon affiche son point de réception ; le HUD reste à l'échelle de l'écran.
Le choix de neutralisation et de frappe reste explicite. Un accord maintenu
ne doit pas se transformer en tir classique lorsqu'un plongeon est impossible.
Une nouvelle activation après reprise garde son intention jusqu'au tick de
relâchement nécessaire.

Les avertissements d'attaque imminente et d'entrave passent avant le conseil de
grimper ou de descendre. Les tirs verticaux utilisent leur véritable catégorie
d'arme et leur différence d'altitude pour afficher le projectile approprié.

Pendant une action engagée, le panneau de cible garde l'identité, la phase et la
progression. La caméra réserve l'espace réellement occupé par ce panneau et par
l'invite basse, puis cadre le rig entier et le point de réception dans l'espace
restant. Les conseils de tronc et de liaison entre branches sont temporairement
masqués. Ce cadrage ne modifie ni les coordonnées physiques ni la trajectoire.

La capture dispose d'un prédicat commun à l'intention, au calcul de progression
et au conseil de l'interface. Sur ce nouveau contrat, elle exige un segment
physique libre et n'est pas disponible pendant un plongeon ou sa récupération.
La proximité autour d'un angle d'obstacle ne suffit plus à fermer le caisson.

## Versionnement et reprise

Le nouveau lancement demande explicitement :

```ts
{
  type: 'launch',
  layout: 'hybrid-v2',
  encounterRules: 'tactics-v1',
  terrainRules: 'habitat-v2'
}
```

Il conserve `hybrid.habitat.version === 1` et ajoute `hybrid.canopy.version === 1`.
Les champs historiques et les coordonnées du catalogue d'habitat restent inchangés.
L'extension ne peut être engagée qu'à l'insertion initiale. Les sorties V1, V2,
tactiques et `habitat-v1` conservent leurs règles. Le writer refuse une intention
`dive` sur ces anciens contrats.

La sauvegarde enregistre les échéances et les coordonnées de l'action, son
résultat déjà résolu et l'état des rivaux. Une reprise ne redéclenche ni le coût
ni l'impact. Le writer canonique rejoue les entrées, vérifie le successeur et
conserve la transaction avec le manifeste et les marques du clan.

## Références et adaptation

La page officielle de [Predator: Hunting Grounds](https://predator.illfonic.com/about/)
présente le déplacement Predkour entre branches, la préparation d'embuscades en
hauteur et les attaques depuis les arbres. Elle fournit une référence de
comportement et de mise en scène ; elle n'établit pas nos durées, dégâts,
coordonnées, contraintes de capture ou règles d'IA comme des faits universels
des films et comics Predator.

Les ressources natives, les identités de proies et les choix de présentation
suivent le lot habitat précédent. Les cartes et réglages décrits ici sont des
adaptations originales au moteur du projet.

Les méthodes appliquées sont les guides `game-feel` et `save-systems` épinglés
dans [le manifeste du projet](../gamedev-skill-sources.json), selon les contrats
du [guide de développement](../GAMEDEV_AGENT_GUIDE.md).

## Vérification

Le commit source vérifié est
[`9efa9fc2071c2ce2036e84a9c9d897ce8de80dd8`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/9efa9fc2071c2ce2036e84a9c9d897ce8de80dd8),
avec l'arbre `fbe19381bade353012b7c5498dd11802e337a9ff`.
Les 27 empreintes de sources du navigateur et les 19 fichiers d'implémentation,
de workflow et de test changés correspondent au checkout publié. Le commit de
preuves conserve uniquement la documentation et les résultats de vérification.

| Contrôle | Résultat observé |
| --- | --- |
| Suites Réserves, canopée, campagne et contrats historiques | 214 tests réussis, aucun échec, aucune annulation ni aucun test ignoré. |
| Recette Chromium complète | 88 contrôles réussis, zéro exception et zéro ressource demandée manquante. |
| TypeScript | Graphe complet du dépôt validé. |
| ESLint ciblé | Réussi sur l'intégration et les sources de vérification. |
| Compilation frontend | `vinext build` réussi dans le checkout de code avec les ressources sélectionnées. |
| Comparaison historique indépendante | 20 scénarios, 7 220 états JSON identiques et 7 192 ticks effectivement simulés. |

Les résultats sont conservés dans le [rapport navigateur](reserve-hunt-canopy-evidence/browser-qa.json),
l'[attestation](reserve-hunt-canopy-evidence/verification.json), le [journal des tests](reserve-hunt-canopy-evidence/node-tests.log)
et le [rapport de compatibilité](reserve-hunt-canopy-evidence/legacy-compatibility.json).
Le [workflow Réserves](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48144238037)
porte les tests, le lint, le navigateur et le typage global.
Le [workflow V136](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48144237651)
porte la seconde vérification globale et la compilation.

La quatrième campagne navigateur emploie les vrais composants, simulation,
writer, localStorage et parseur. Elle part d'un filet réellement possédé et d'un
captif acheté, rejoint physiquement l'arbre, tire presque verticalement, engage
un plongeon tactile bref, recharge exactement en plein vol et termine la
récupération. Elle rejoint ensuite un autre arbre, engage la frappe au clavier,
capture séparément la même proie et la restitue une seule fois à la stase.
Le rig entier et l'ellipse de réception sont mesurés dans le cadre, sans
intersection avec le HUD, à 390 × 844 et à 1440 × 900.

Les régressions moteur couvrent aussi l'évasion, la cible perdue ou capturée par
un autre acteur, le couvert physique, la neutralisation et l'honneur, l'absence
d'invulnérabilité, l'incapacité en vol, les trois phases de reprise, les deux
liaisons des rivaux et les états importés incohérents.

La comparaison avec `fc15b58065195598bda4ba33f1a8494380b34bd2` couvre les quatre
anciens contrats et les quatre mondes, puis des parcours de branche, la capture
historique autour d'un angle et l'ascension/descente d'un rival. Les états sont
comparés à chaque tick et rechargés périodiquement. Le rapport a été produit sur
l'arbre de travail final avant publication : son champ `current` conserve le
HEAD de référence, avec `comparesWorkingTree: true`. Le fichier original et ses
empreintes sont conservés. Le script reproductible est
[`scripts/qa-reserve-canopy-legacy.mjs`](../../scripts/qa-reserve-canopy-legacy.mjs).

L'artefact complet `16208634082` contient 22 captures et mesure 21 490 778 octets.
Son SHA-256 a été vérifié avant extraction :
`898968cd29719e886ff368a9bf5a166fbed4b9b0011db7404cd9339527a3487d`.
Quatre captures de ce lot ont été relues puis conservées sans retouche :

- [Préparation du plongeon](reserve-hunt-canopy-evidence/dive-preview.png).
- [Vol sur mobile](reserve-hunt-canopy-evidence/dive-flight-mobile.png).
- [Impact et récupération sur mobile](reserve-hunt-canopy-evidence/dive-impact-mobile.png).
- [Frappe au clavier sur grand écran](reserve-hunt-canopy-evidence/dive-flight-desktop.png).

Cette preuve porte sur la campagne isolée du banc navigateur. Le parcours complet
de GameClient en production, une manette physique et le budget de rendu sur
matériel cible restent hors de cette vérification. Les preuves habitat précédentes
conservent leur attribution au source `64730fd…` ; leurs résultats ne sont pas
réaffectés au nouveau lot.
