# Jungle / City — passage de référence du 10 décembre 2026

**Résultat technique : 12 couples, 36 contrôles navigateur réussis,
48 captures, 183 ressources originales chargées, aucune ressource absente,
requête échouée ou erreur de page.** Les raccords hérités restent conservés.
Aucune entrée du catalogue n'est déclarée calibrée ou validée artistiquement.

## Code et exécution

Le passage commence à `2026-12-10T08:17:26.590Z`, depuis le checkout de base
`c8345f74a01ef491f1145fd20d71f72c0cf04766` et ses modifications de travail.
Le [rapport](report-calibration.json) enregistre les SHA-256 des fichiers
effectivement lus et du bundle joué. Il ne prétend pas que ces modifications
étaient déjà publiées sur main.

- Node `24.22.3`, Chromium `158.0.8127.0`, viewport `1200×900`, DPR `1`.
- Tête et coque au facteur d'affichage `2` du rig natif `256×384`.
- Un navigateur neuf par couple ; aucun remplacement des ressources absentes.
- Bundle : `6f17ac0d3e0bdc0a568fbc8f7bed4d93a4b6f1abe2e86ce13e24043412020220`.

```bash
BIOMASK_QA_PHASE=calibration CHROMIUM_PATH=/tmp/chromium \
  node scripts/qa-biomask-fit-v1.mjs
```

Pour une correction ultérieure, choisir un autre `BIOMASK_QA_OUTPUT` afin de
conserver ce passage de référence et ses réserves.

## Lecture des images

[Planche des douze raccords portés](contact-12-attachments.jpg).
[Empreintes et sources de la planche](review-index.json).

| Numéros | Masque | Gabarits dans l'ordre | Résultat conservé |
| --- | --- | --- | --- |
| 01–06 | Jungle | classic, elder, super, feral, huntress, young | Hérité, chemin technique testé ; revue artistique non acquise. |
| 07–12 | City | classic, elder, super, feral, huntress, young | Hérité, chemin technique testé ; réserve spécifique City/Super. |

Chaque préfixe possède quatre images :

- `attachment` compare le DOM et le Canvas de traversée au repos.
- `folded-head` cache seulement la coque et ses effets : la tête choisie sous
  le masque reste exactement la même. La région du visage évidée dans ce
  fichier ne doit pas être interprétée comme une tête nue complète.
- `silhouette` montre le corps entier dans le DOM.
- `jump-left` montre le raccord en saut, tourné à gauche.

Pour chacun des douze couples, cinq états de matrice sont conservés : repos à
droite, course à droite/gauche, saut à droite/gauche. Les deux contours de
lentille et les trois ports sont comparés aux fonctions de production. Les
différences d'armure entre DOM et Canvas font partie des deux hôtes utilisés.

## Réserves visuelles et diagnostic de pixels

La revue assistée des douze raccords ne justifie pas une translation générale
de la coque. Elle identifie un fragment rouge et clair sous l'arrière du masque
City porté par Super, ainsi qu'un raccord visuel étroit entre certaines têtes
et le torse. Ce constat ne vaut pas revue artistique humaine.

Le [diagnostic numérique](asset-diagnosis.json) sépare les deux causes :

1. **City/Super : reliquat dans la ressource de tête.** Le pixel `(520,1000)`
   du fichier `public/game/customisation/biomasks/rig-heads/super-reference.webp`
   possède RGBA `[250,228,220,252]`. Le placement réellement utilisé le
   projette en `(131.556764,84.268785)` dans le rig. L'alpha de Jungle vaut
   `253` à cet endroit, celui de City vaut `0`. Le pixel rouge voisin
   `(540,1010)`, RGBA `[183,60,58,253]`, présente la même différence de
   couverture. Voir le [détail source de la mandibule](super-jaw-source-crop.png).
   Aucun clip CSS de tête ne crée ce fragment. Le ratio `1199×1312` du fichier
   reste respecté par son placement `85.07095×93.08848`.
2. **Cou : forme d'alpha à reprendre, sans rupture totale de l'attache.** Dans
   les matrices du repos joué, les découpes tête et torse se chevauchent encore.
   Une grille de `0,25` pixel rig, avec alpha supérieur à `32`, mesure environ
   `147,81 px²` pour classic, `143,56` pour elder, `31,06` pour super et
   `100,81` pour feral dans la zone observée. Le creux avant du cou, par exemple
   aux points rig `(145,94)`, `(148,96)` et `(150,98)`, est transparent dans la
   tête, le torse et la coque City. Ces valeurs décrivent une découpe et sa
   couverture ; elles ne donnent pas une anatomie à peindre automatiquement.

Une retouche future doit conserver le crâne, les repères des yeux et l'échelle,
replier réellement la mandibule concernée et reprendre le raccord du cou
avec la référence du torse. Un asset spécifique City/Super permettrait de
borner la correction sans changer toutes les coques qui utilisent actuellement
la même tête Super. Une nouvelle image demanderait ensuite ses propres
captures et contrôles ; aucun déplacement de masque n'est inventé ici.

## Persistance et limites

Les quatre suites suivantes donnent **28 tests réussis, 0 échec** après
matérialisation des trois manifestes JSON transitifs nécessaires aux sauvegardes :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/biomask-fit-profiles-v1.test.mjs \
  tests/biomask-modular-fit-v1.test.mjs \
  tests/biomask-native-render-fit-v1.test.mjs \
  tests/user-hunter-part-fit-v251.test.mjs
```

Ces tests couvrent notamment les profils inactifs, les changements de tête et
de tenue, le catalogue, les sauvegardes, l'import/export et les refus d'écriture.
La recette navigateur monte les composants de production dans une fixture ;
elle ne constitue pas un parcours complet de GameClient. Elle n'ajoute pas de
vues face/dos ni de certification canonique 1:1.

Le [protocole](../../../docs/biomask-calibration-20261210.md) décrit les critères
de reprise. Les preuves historiques du dossier `browser/` restent distinctes.

## Suite conservée séparément

Le [correctif City/Super V2](../calibration-20261210-city-super-v2/README.md)
traite ensuite le reliquat de mandibule et le cou avec une source dédiée à ce
couple. Les images et mesures ci-dessus restent celles du passage avant
correction, afin de permettre une comparaison réelle.
