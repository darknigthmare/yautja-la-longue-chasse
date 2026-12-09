# Matériaux de vision : peinture Canvas et effets additifs — V271

## Défauts constatés dans le rendu partagé

Le compositeur `visionCanvas.ts` convertissait les pixels des sprites et les styles
hexadécimaux longs. Les couleurs RGB/RGBA, les hexadécimaux courts et les arrêts des
dégradés Canvas échappaient à la conversion. La chasse utilise ces formes dans le
ciel, les faisceaux et les lueurs de secours. Un dégradé pouvait ainsi garder sa
couleur naturelle au milieu d’un décor thermique.

La conversion au moment d’affecter `fillStyle` ou `strokeStyle` attachait également
la couleur au matériau actif lors de l’affectation. Réutiliser le même style pour
dessiner un autre objet pouvait conserver la signature du premier. Enfin, les
planches VFX sur fond noir, dessinées avec `lighter` ou `screen`, transformaient le
noir neutre en une couleur spectrale : le rectangle de la planche contribuait alors
à l’image.

## Correction dans le chemin de production

`visionPaintV271.ts` résout les couleurs CSS, conserve leur alpha et calcule le RGB
depuis la signature de l’objet et la luminance de la peinture. Les formes usuelles
hexadécimales et RGB sont résolues directement ; le navigateur résout les noms et
formes moins communes sur une surface indépendante de 1 pixel. Cette résolution
ne lit aucun sprite. Le cache des couleurs résolues est borné à 512 entrées.

Le contexte de vision applique maintenant les couleurs pendant les appels de
dessin. Il restaure immédiatement les styles d’origine, y compris si le dessin
lève une exception. Les lectures de styles, `save`/`restore`, les autres contextes
et le retour à la vision naturelle gardent les couleurs de l’artiste. Les styles
convertis sont bornés à 256 entrées par contexte.

Les dégradés linéaires, radiaux et coniques créés par l’adaptateur conservent leurs
coordonnées et leurs arrêts d’origine. Une copie convertie est utilisée au dessin,
avec la signature courante. L’ajout d’un arrêt valide invalide les copies ; les
arrêts refusés par le navigateur ne sont pas enregistrés. Huit variantes au plus
sont conservées par dégradé, dans une association faible. Aucun prototype Canvas
global n’est modifié. Les transformations restent celles du dessin, conformément
au [contrat Canvas du standard HTML](https://html.spec.whatwg.org/multipage/canvas.html#fill-and-stroke-styles).

Pour les sprites et les peintures `lighter`/`screen`, le RGB spectral est modulé
par l’intensité d’origine : le noir reste une contribution nulle. L’alpha d’origine
reste inchangé. La famille de composition fait partie de la clé de cache afin
qu’un même sprite réutilisé en `source-over` conserve sa signature opaque normale.
Le budget existant des rasters de sprites reste de 8 388 608 pixels.

## Vérification

Commande Node ciblée exécutée :

```bash
node --experimental-strip-types --test tests/vision-paint-v271.test.mjs tests/vision-materials.test.mjs tests/hunter-vision-v269.test.mjs
```

Résultat : **23 tests réussis**, aucun échec ni test ignoré. Huit tests sont ajoutés
pour les formes CSS et leur alpha, la neutralité additive, les signatures au dessin,
les styles sauvegardés/restaurés, les trois géométries de dégradés, leur invalidation
et les exceptions. L’ancien test de séparation des matériaux par acteur mesure
désormais le style effectivement dessiné par `fillRect` ; il conserve ses assertions
de boue, de restauration après exception et d’absence de fuite entre acteurs.

Le contrôle Chromium `node scripts/qa-vision-paint-v271.mjs` a été exécuté :
**six contrôles réussis**, aucune erreur navigateur et aucune modification des
quatre sources pendant le contrôle. Il vérifie les pixels réellement rendus, les
transformations et l’alpha des dégradés natifs, la non-modification des sources,
les planches additives et la reprise naturelle. Les captures desktop et mobile
390 px et leurs empreintes sont conservées avec le rapport :
`production/continuity-20261208-v271/vision-paint/verification.json`.

## Limites de portée

Le correctif s’applique aux contextes qui utilisent déjà l’adaptateur partagé. Les
dégradés créés directement sur un autre contexte natif ne peuvent pas être analysés
par une API Canvas et restent inchangés ; les dégradés de la chasse sont créés dans
le chemin adapté à chaque image. Les `CanvasPattern` externes ne sont pas transformés
par cette extension. Les sprites dessinés avec `drawImage` gardent leur conversion
existante.

Une signature manquante reste le repli de matériau existant. Cette correction ne
déduit pas la chaleur physique à partir d’une couleur et ne remplace pas l’écriture
d’une signature d’événement. Les valeurs sont des réglages de jeu. Les tests ne
certifient ni les performances GPU ni la fidélité artistique à un film.
