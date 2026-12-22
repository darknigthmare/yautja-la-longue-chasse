# Biomask V6 — impulsion, rebond et roulis de la coque

## Contrat du module pur

`app/game/biomaskGroundMotionV6.ts` avance le mouvement d'une coque physique
déjà présente. L'hôte garde l'identité, l'intégrité, le point de récupération,
le terrain et l'autorité de sauvegarde. Ce module n'inflige aucun dégât, ne
répare rien, ne produit aucun score et ne décide pas qu'une attaque a touché.
Une coque déjà cassée peut recevoir la même impulsion matérielle.

La simulation emploie les pixels du cycle du biomask. Dans les Îles, 160 pixels
correspondent à un mètre : `x/y` du mouvement représentent le plan `x/z` du
monde, tandis que `lift` est la hauteur au-dessus du terrain. Dans HuntCanvas,
le déplacement horizontal utilise `x` ; le moteur conserve la hauteur de son
sol dans `ground.y`. Le décalage vertical affiché dû au petit saut est `lift`.

| État versionné | Signification |
| --- | --- |
| `vx`, `vy` | Vitesse dans le plan du sol, en pixels/seconde |
| `lift`, `vz` | Hauteur positive au-dessus du point de terrain, vitesse verticale |
| `angle`, `spin` | Rotation relative à la pose au sol, vitesse angulaire en radians |
| `age` | Temps simulé depuis la dernière impulsion, au maximum trois secondes |
| `remainder` | Fraction de pas fixe non encore consommée |

La position reste dans `lifecycle.ground` ; elle n'est pas dupliquée dans
l'état de mouvement. L'angle final est conservé lorsque la coque s'arrête.
Une nouvelle frappe part donc de son orientation réelle, sans retour visuel
à zéro.

## Appels et limites

- `impulseBiomaskGroundV6(motion, direction, amount)` doit être appelé après
  l'acceptation d'un contact matériel. Il normalise la direction et borne
  l'impulsion cumulée. Une direction nulle produit un saut et un petit roulis,
  sans inventer de translation. Une dose nulle, négative ou non finie, une
  direction non finie et un état invalide laissent la référence initiale intacte.
- `stepBiomaskGroundMotionV6(ground, motion, delta, options)` avance par pas
  fixes de 1/120 seconde. `delta` doit être compris entre zéro et 0,25 seconde.
  Un changement d'onglet ne déclenche pas un rattrapage non borné. La pause
  conserve les références, les horloges et le reste, sans interroger le terrain.
- `options.resolve(from, candidate, lift)` retourne `{ point, blocked?, normal? }`
  ou `null`. Il doit employer les vraies requêtes du moteur. Une résolution
  absente, refusée, levée en exception ou anormalement lointaine conserve le
  dernier point admis et arrête la translation. Une paroi reconnue peut fournir
  sa normale sortante pour un rebond amorti. Les petites corrections de hauteur
  du sol sont bornées à huit pixels au-delà du déplacement demandé ; un saut de
  terrain plus grand doit être refusé par l'hôte.
- Le résultat porte `ground`, `motion`, `contacts`, `changed`, `accepted` et,
  pour une entrée invalide, `reason`. Les contacts `wall`, `bounce` et `settle`
  donnent leur point, leur vitesse et une intensité de zéro à un. Ils ne sont
  émis qu'au-dessus du seuil matériel de retour sonore et n'ajoutent pas de
  dégâts automatiques. L'hôte choisit le canal sonore existant.
- `isBiomaskGroundMotionMovingV6` permet d'éviter les ticks et les actions de
  récupération lorsque la coque est encore en mouvement. Un état endormi
  rechargé n'émet aucun son historique.

Les coefficients sont des réglages originaux de jouabilité, pas des mesures
tirées d'un film. La vitesse planaire est limitée à 180 pixels/seconde, la
gravité vaut 1 600 pixels/seconde² et le rebond vertical conserve 24 % de la
vitesse d'impact. L'élan vertical d'un coup vaut 60 + 0,9 × dégâts, plafonné à
120 pixels/seconde : un coup ordinaire soulève la coque de 1 à 3 pixels, un
coup lourd de moins de 5. Il valait 18 + 0,85 × dégâts dans la première version,
soit moins d'un pixel à l'écran pour un tir courant. Le frottement et la rotation sont amortis. La durée maximale
est de trois secondes ; l'objet s'arrête généralement bien avant. Le module
n'est pas un solveur de coque creuse 3D et ne mesure aucune masse par modèle.

## Lecture des sauvegardes

`undefined` ou `null` signifie le repos des anciennes sauvegardes.
`isBiomaskGroundMotionDataV6(raw)` distingue explicitement ce cas d'une donnée
fournie illisible : version future, valeurs non finies ou hors limites,
prototype inhabituel et accesseurs. L'hôte doit refuser le sous-document
invalide et préserver la copie récupérable ; il ne doit pas interpréter le
`null` de `normalizeBiomaskGroundMotionV6` comme une réparation ou l'effacement
silencieux d'une corruption. Un document valide est cloné sans avancer le temps.

La fraction de pas est sauvegardée avec les vitesses. Une reprise JSON au
milieu d'un petit saut suit la même trajectoire et produit uniquement les
contacts futurs. Le module pur ne change pas à lui seul un format partagé de
campagne ou de réseau : ces raccords appartiennent aux hôtes.

## Vérification du module

`tests/biomask-ground-motion-v6.test.mjs` comporte 19 cas de comportement :
déplacement réel, impact vertical centré, rebond et sommeil, angle conservé,
murs et terrain refusé, absence de téléportation, pause, bornes numériques,
anciennes sauvegardes et corruption, accesseurs inertes, partition temporelle
à 120/60/30 Hz et grandes frames, reprise en vol et absence de replay sonore.

Ces tests ne constituent pas une recette navigateur ni une certification de
l'intégration des deux moteurs. Les collisions réelles, la copie du sprite,
le ramassage, l'enregistrement campagne et la transmission réseau doivent être
vérifiés dans leurs raccords respectifs.
