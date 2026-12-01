# Hydre de vase · Naraka-Delta

Le bestiaire identifié montre les trois profils de la matriarche dans l’aperçu interactif des jauges. Morsure présente ses crocs, Feinte replie le cou et Bile porte une goutte verte à la lèvre. La création reprend les trois comportements de la mission R2-M024.4, les plaques et nodules turquoise du sprite V8 et le relief osseux du trophée V15.

## Sources visuelles

- `docs/campagne/BIBLE_DE_CAMPAGNE.md`, R2-M024.4, « Les gueules du delta ».
- `app/game/ecologyV8.ts`, espèce `delta-hydra-juvenile`.
- `public/game/sprites/v8/ecology/naraka-delta/delta-hydra-juvenile-sheet.png`.
- `public/game/assets/v15/trophies/trophy-swamp-hydra.webp`.
- `art-source/v211/hydre/releve-matriarche.png`, triptyque original peint à partir du sprite et du trophée du projet.
- `public/game/interface/v211/hydre/{morsure,feinte,bile}.webp`, trois extraits de 288 × 288 pixels.

## Vérifications

`node --test tests/hydra-heads-v211.test.mjs` fait avancer le boss de la mission avec `updateBoss`. Le test couvre l’enchaînement du jaillissement, de la préparation du jet, puis du tir. Il vérifie l’indicateur pendant les 900 ms du télégraphe, sa disparition, la lecture des PV communs et le cas de la cible morte. Une position initiale de confrontation est fournie au test.

Les captures du bestiaire suivent la sélection de Naraka-Delta dans le composant de production. Chromium affiche les trois WebP décodés dans la carte découverte aux largeurs de 390 et 1 440 pixels. La carte verrouillée masque l’archive. Les touches Début et Fin modifient la jauge Feinte entre 0 et 100. Les mesures figurent dans `interfaces.json`.

`combat-390.png` montre le fragment de rendu du bandeau de production pendant la préparation du jet. La capture emploie le véritable instantané du moteur après avancement du boss dans une confrontation initialisée à 450 PV. Les jauges du bestiaire restent des simulations réglables. Les entités indépendantes par tête et les neuf animations du corps adulte figurent encore au programme de R2-M024.4.
