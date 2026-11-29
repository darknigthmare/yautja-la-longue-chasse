# Repli au sol chargé et reprise — 29 novembre 2026

Base de travail : `6057558bf639363c909d3c0ea94a5d0efc6553ff`.
Le critère `REM112-08` garde son texte et reste ouvert : il demande les huit missions,
avec armures et charges déterminées, jusqu’à l’extraction.

Le guide donne maintenant les raccourcis réellement affectés à Gauche, Droite et
Pause, ainsi que le bouton de pause manette affecté. Il explique que déposer
allège le chasseur et laisse la prise sur place ; le déplacement et le saut au sol
restent soumis à la charge. Les obstacles et les vrais appuis doivent être repérés.
Aucun passage sûr ni transport automatique du dépôt n’est promis.

Le nouveau test monte les fonctions de production du vrai `HuntCanvas`, son
gestionnaire de sac extrait par AST et le rendu React du guide. Il vise le passage
au sol de 900 px sous la **seconde** route authorée de `swamp-hydra`, avec une
armure hunter et une peau obtenue par les vrais gestes. La position initiale et
un donneur ajouté sont des fixtures déclarées. Tous les ennemis, dangers,
collisions et objectifs d’origine sont conservés ; ni santé ni invulnérabilité
ne sont remplacées. Le passage est effectué par les entrées de `stepGame`.

À mi-chemin, le test ouvre la pause, tente des commandes pendant 120 pas et
contrôle l’immobilité des acteurs et du temps. Il dépose et reprend la même
pièce par le vrai gestionnaire, sérialise le checkpoint avec son checksum,
effectue un aller-retour JSON, puis restaure en mode resume. Position, santé,
ennemis, identité, source, qualité et charge doivent être conservés. Les 450 px
restants utilisent ensuite les mêmes commandes au sol.

```sh
YAUTJA_GROUND_FALLBACK_REPORT=outputs/qa-ground-checkpoint-20261129/native-report.json \
node --experimental-strip-types --test --test-concurrency=1 \
tests/hunt-ground-checkpoint-20261129.test.mjs tests/hunt-field-guide-v112.test.mjs
```

Le workflow dédié exécute ces tests et le lint strict, puis conserve le rapport
avec les empreintes des sources. **Exécution à confirmer en CI** au moment de
préparer cette note. La syntaxe JavaScript du nouveau test a été contrôlée.

Portée : un passage local de simulation et un rendu React côté serveur, sans
canopée ni extraction. L’aller-retour du codec ne démontre pas la durabilité du
sidecar ou le parcours GameClient. Aucun navigateur, appareil physique ou essai
humain n’est déduit de cette recette. Le désert est traité séparément pour
`REM112-06` ; cette tranche ne modifie ni cette recette ni la Bible ou une route
`/dev`.
