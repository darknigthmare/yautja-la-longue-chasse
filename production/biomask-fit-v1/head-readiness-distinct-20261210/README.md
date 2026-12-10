# Six têtes de référence distinctes — contrôle des sources

Le relevé `report.json` suit les fonctions réellement utilisées par le jeu pour
choisir la tête nue, la tête repliée sous une coque et la tête conservée sous la
visière ouverte Feral. Il a été généré puis reproduit par `--check` sur les
empreintes enregistrées.

- Six gabarits et deux styles : douze couples contrôlés.
- Vingt-quatre sources de tête décodées, avec alpha et pixels visibles.
- Six dessins nus distincts dans le style référence, et six dans le style
  historique. Jeune et Chasseuse ont chacun leur source et leur état replié.
- Aucun pixel d’alpha supérieur à 16 ne touche les bords des images.
- Les sockets enregistrent séparément `scaleX` et `scaleY`. Les anciens sockets
  à trois nombres conservent une échelle verticale égale à l’horizontale.

## Raccord entre les deux états

Les mesures suivantes proviennent du test exécuté sur les quatre images réelles.
Leur méthode, leurs empreintes et le journal complet sont conservés dans
`facial-registration-evidence.json` et `facial-and-anatomy-tests.log`.

| Source | Iris gauche | Iris droit | Extrémité du cou |
| --- | ---: | ---: | ---: |
| Jeune | 0,0734px rig | 0,0647px rig | 0,1730px rig |
| Chasseuse | 0,0103px rig | 0,0308px rig | 0,0397px rig |

Les trois déplacements restent sous la tolérance de 0,5 pixel du rig dans les
deux cas. Les iris sont mesurés comme composantes colorées dans des régions
bornées ; le cou utilise la dernière rangée d’alpha supérieur à 32. Les couleurs
des deux états peuvent différer : ces mesures contrôlent le raccord des repères.

## Animations et inspection

Les deux nouveaux visages possèdent leurs propres points de clignement,
articulations des quatre mandibules, bouche et front. Les quatre registres
antérieurs de `facialPerformanceV267.ts` restent identiques. Les amplitudes
ajoutées sont des réglages d’animation du projet, et non des mesures canoniques.

La suite de six fichiers totalise **49 tests réussis**, aucun échec ou test ignoré.
Elle couvre les nouveaux repères liés aux pixels, le passage nu/replié, les
clignements et mandibules, le mélange voix/regard/effort, la relaxation après la
mort et l’orientation positive des triangles du maillage sur les six familles.
Elle vérifie aussi que les notices de vêtement ou casque incorporé suivent les
pièces réellement sélectionnées, y compris les emprunts entre personnages.

Ce contrôle technique ne qualifie pas la fidélité artistique 1:1, toutes les
combinaisons de biomask, les contacts avec les équipements ni les cycles rendus
dans une scène complète. Le statut des nouveaux dessins reste
`generated-unvalidated`.

## Reproduire

```bash
node scripts/audit-hunter-head-readiness-v1.mjs --check production/biomask-fit-v1/head-readiness-distinct-20261210
node --test --test-concurrency=1 tests/hunter-distinct-head-facial-v1.test.mjs tests/yautja-face-stealth-audio-v267.test.mjs tests/yautja-face-mixer-v269.test.mjs tests/yautja-face-restoration.test.mjs tests/yautja-face-lifecycle-v271.test.mjs tests/hunter-anatomy-readiness-v1.test.mjs
```

Une modification ultérieure des sources doit produire un nouveau relevé ; elle
ne doit pas être dissimulée en réécrivant ces empreintes.
