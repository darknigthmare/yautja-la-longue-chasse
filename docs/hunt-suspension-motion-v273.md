# V273 — avant-bras du corps humain suspendu

## Défaut constaté

Le descripteur `describeSuspendedCorpseV270` produisait déjà un balancement
secondaire, `limbSway`. Le rendu procédural l'utilisait, mais le véritable sprite
humain dépecé était dessiné d'un seul bloc. Son tronc, ses bras et ses mains
suivaient donc exactement la même rotation.

La fin du hissage ne conservait pas non plus la même valeur de `limbSway` que le
premier instant après accrochage : l'aperçu sans date de suspension utilisait
l'âge de repli des anciennes sauvegardes, puis le corps nouvellement attaché
commençait avec une phase décalée de −0,4 radian.

## Modification

`app/game/systems/huntRitualPresentationV270.ts` utilise maintenant le même
`public/game/rituals/v270/flayed-human.png` pour trois couches : tronc complet
dont les deux avant-bras sont masqués, avant-bras gauche, avant-bras droit.
Aucun fichier artistique n'est ajouté ou remplacé.

Les coordonnées sont mesurées dans l'alpha de l'image 1024 × 1536 existante :

| Partie | Pivot source | Rectangle source | Mouvement |
| --- | --- | --- | --- |
| Avant-bras gauche | `(358, 1200)` | `(323, 1180, 112, 334)` | Rotation bornée à ±0,14 radian |
| Avant-bras droit | `(650, 1200)` | `(568, 1180, 119, 334)` | Même mouvement, pondéré à 0,86 |

Les masques polygonaux séparent les avant-bras de la tête et du cou ; leur
chevauchement de 22 pixels source couvre la jonction au coude. La même texture
est tournée sans étirer le segment. Les épaules, le tronc, la tête, l'œillet et
le câble gardent leurs transformations précédentes. Le mouvement des
avant-bras s'oppose légèrement à la rotation initiale du corps ; les deux
amplitudes différentes évitent une symétrie parfaite.

La fonction pure `describeFlayedHumanForearmsV273(height, limbSway)` expose les
pivots, angles, pointes, longueurs, rectangles et masques nécessaires au rendu
et aux mesures. Le cinquième argument de `drawFlayedHumanBodyV270` est facultatif.
Le corps posé au sol et le mode de mouvement réduit conservent le dessin
original en une passe.

Pendant le hissage, la déviation des bras revient à zéro. Le premier instant
suspendu commence lui aussi à zéro, puis utilise uniquement l'âge réel de la
suspension. Une pause ou plusieurs rendus de la même simulation ne créent
aucun mouvement supplémentaire. Une date de suspension absente ou non finie
garde le repli calme des anciennes sauvegardes. Une hauteur d'aperçu non finie
utilise la hauteur historique de 82 pixels.

## Contrats conservés

- Ancrage structurel et longueur du câble issus de l'opération existante.
- Même position de la tête et du cou pour les émetteurs de gouttes.
- Retrait du crâne après le reçu anatomique, sans retrait des bras.
- Durée, admission, collisions, butin, honneur et sérialisation des rites.
- Réservation du sprite humain dépecé aux humains organiques ; le mode gore
  réduit et les autres espèces conservent leurs chemins de rendu.
- Aucun hasard de rendu, nouvelle horloge ou nouvelle ressource chargée.

Il s'agit de deux articulations de présentation ajoutées à l'image existante,
pas d'un corps intégral en simulation physique ni d'une nouvelle validation
artistique humaine de l'asset.

## Vérification ciblée

Commande réellement exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/hunt-suspension-motion-v273.test.mjs \
  tests/hunt-ritual-blood-v270.test.mjs \
  tests/hunt-suspension-presentation-v271.test.mjs
```

Résultat : **31 tests réussis, zéro échec**, dont quatre nouveaux contrôles de
comportement : raccord entre hissage et suspension, pivots/longueurs/dégagement
des mains, utilisation effective des deux découpes par le rendu natif, et
repli fini pour les dates anciennes ou invalides. Ces tests couvrent les
transformations et les appels Canvas.

Les deux planches natives ont également été inspectées :
[avant-bras articulés](../production/hunt-feedback-v273/qa/suspension-forearms.png)
et [mouvement réduit](../production/hunt-feedback-v273/qa/suspension-forearms-reduced.png).
Elles montrent le même sprite aux temps 0,30 s, 0,95 s et 2,10 s après
suspension, sans bras dédoublé ni ouverture visible aux coudes. La planche
réduite conserve une silhouette identique aux trois instants. Cette inspection
complète les contrôles de transformations ; elle ne remplace pas une revue
artistique humaine de l'ensemble des personnages.
