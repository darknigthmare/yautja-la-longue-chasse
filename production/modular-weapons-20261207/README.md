# Arsenal modulaire — 7 décembre 2026

Base : PR 265, commit `98d4603729464e752975daac1b8ab2074380faa4`.

La demande couvre chaque arme et variante, y compris les gantelets, canons,
bras articulés et lames de poignet. L'inventaire de recherche distingue les
armes absentes, les sprites déjà présents sans identité jouable et les pièces
ou états encore manquants. Il ne prouve pas l'exhaustivité de toute la franchise.

## Contrat graphique

Chaque master natif est conservé sans modification. Les découpes utilisent ses
pixels exacts : une unité de pièce reste un pixel du master, sans redimensionnement
individuel ni nouvelle perspective. `spec.json` décrit les régions inspectées,
les pivots, la hiérarchie, les limites et les rôles. La recomposition vérifie
chaque canal visible et chaque valeur alpha. Les pivots et la mise à l'échelle
du rig sont des choix d'intégration, pas des dimensions canoniques en mètres.

Les faces cachées ne sont pas inventées par la découpe : les ouvertures nouvelles
peuvent encore demander des dessins complémentaires. La fidélité de la silhouette
est à comparer à chaque référence ; une erreur de recomposition de zéro ne
certifie pas la fidélité à un film, une figurine ou un jeu.

## Sources et sorties

- `research/` : références officielles, limites et candidats manquants.
- `generated/` : sorties natives de la génération d'images intégrée.
- `*-generated.json` : prompts, provenance et revue de chaque génération.
- `spec.json` : choix de découpe et ancrages inspectés.
- `compiled-arsenal.json` : ajouts reproductibles au catalogue existant.
- `verification.json` : contrôle de l'alpha, des pixels, des dimensions et des empreintes.
- `public/assets/modular-weapons/` : PNG séparés consommés par les aperçus et le rendu.

## Reproduction

`node scripts/build-modular-weapons.mjs` construit les pièces et les manifestes.
`--check` reconstruit en mémoire et compare sans écrire.
La dépendance Sharp est celle du projet ; `YAUTJA_WEAPON_SHARP` permet de désigner
son module déjà installé dans un environnement de recette, sans changer le lockfile.

Le gameplay est une adaptation de La Longue Chasse. Les nombres de dégâts,
coûts, temporisations et améliorations ne sont pas présentés comme des valeurs
officielles des œuvres référencées. Les preuves techniques, les interactions
dans le navigateur et la validation artistique restent des résultats distincts.
