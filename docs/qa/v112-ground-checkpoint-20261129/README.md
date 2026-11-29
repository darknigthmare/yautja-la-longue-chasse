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

Le [workflow final](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244085856)
a réussi sur `a78a73f6696f0a2616708ec784dcfb78d276ccab` : **13 tests réussis**
(2 nouveaux et 11 du guide existant), puis lint strict sans erreur ni avertissement.
Le [rapport natif](native-report.json), repris du journal de ce même job, conserve
les empreintes des sources réellement exécutées. Le passage relie les centres
x=3240 et x=4140, sous la seconde route des marais. La charge de 2,4 kg et
3 volumes représente 12,5 % de la limite dimensionnante de l’armure hunter ;
la même pièce et sa qualité 79 sont conservées après la reprise. Santé : 160
avant et après, sans remplacer la santé ou l’invulnérabilité du joueur.

La première tentative refusait les objets JSON créés dans le contexte Node
extérieur au runtime VM. Le test final analyse le JSON dans le même contexte
que le véritable décodeur, comme le lecteur navigateur. Aucune garde de
sauvegarde du produit n’est modifiée. La relecture indépendante a vérifié les
limites de la fixture et la provenance du commit exécuté.

Portée : un passage local de simulation et un rendu React côté serveur, sans
canopée ni extraction. L’aller-retour du codec ne démontre pas la durabilité du
sidecar ou le parcours GameClient. Aucun navigateur, appareil physique ou essai
humain n’est déduit de cette recette. Le désert est traité séparément pour
`REM112-06` ; cette tranche ne modifie ni cette recette ni la Bible ou une route
`/dev`.
