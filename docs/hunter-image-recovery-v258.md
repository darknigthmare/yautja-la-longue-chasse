# V258 — reprise vérifiée des images modulaires

## Correction

Le bouton « Réessayer les pièces » retirait l’erreur locale sans rafraîchir la
réponse HTTP mise en cache. Il pouvait ainsi réafficher le même échec. La reprise
utilise maintenant `useHunterImageRecoveryV258` et le chargeur natif V94 : lecture
de la même URL avec `cache: reload`, décodage, puis retrait de l’erreur seulement
après réussite. La sélection, les couleurs et la sauvegarde ne sont pas modifiées.

Une nouvelle sélection annule la reprise en cours. Revenir ensuite à un ancien
corps ne relance pas une demande abandonnée. Une réponse ou un décodage tardif ne
peut confirmer une sélection remplacée ou un composant démonté. Aucun paramètre
de cache n’est ajouté aux URLs ni aux données sauvegardées.

`MountedHunterPreview` utilise le même chargeur natif pour les images de monture,
fourreau, backpack, armes rangées, mains et profils montés déclarés. Le chargement
est borné à six décodeurs, avec le délai existant de vingt secondes. Toutes les
dimensions de source déclarées restent exigées. Le bouton monté rafraîchit les
URLs originales ; les ticks d’animation et les copies identiques des objets ne
relancent pas les images. Les profils de biomask et le solveur de pose sont conservés.

## Contrat réutilisable

`useHunterImageRecoveryV258(sources)` reçoit les sources `{ src, width?, height? }`
et expose `status`, `error`, `attempt` et `retry(onRecovered?)`. Il ne lance aucune
requête avant l’action explicite. Le composant reste responsable de son affichage
d’erreur initial ; son callback de récupération n’est appelé qu’après validation.

`useHunterImageRecoveryV258(sources, { preload: true })` démarre aussi le
chargement initial de la sélection, avec le cache normal du navigateur. Les
équipements qui remplacent une ancienne pièce peuvent ainsi attendre un PNG
réellement décodé avant de masquer celle-ci. Une erreur initiale reste visible
jusqu’à une reprise réussie ; `retry` utilise toujours `cache: reload`. Le
préchargement initial possède les mêmes contrôles de dimensions, délai,
concurrence et annulation. Il est annulé lorsque l’option est retirée ou que les
sources changent. Les rendus avec des objets identiques ne le relancent pas.

Les dimensions facultatives représentent les pixels de l’image, jamais sa taille
affichée sur le rig. Le catalogue ancien des pièces modulaires enregistre des
placements mis à l’échelle : Spiked Tail utilise par exemple une tête de 236 × 265
pixels placée sur environ 81 × 91 unités. Ces pièces anciennes conservent donc un
contrôle de décodage non vide. Les équipements et profils dont le manifeste possède
les dimensions réelles conservent le contrôle exact de celles-ci.

## Vérification acquise

- Neuf tests du hook : URL exacte dédupliquée, HTTP 503 puis récupération,
  dimensions erronées, données corrompues, image vide, changement de corps,
  démontage, remplacement d’une tentative et absence de relance par les ticks ;
  préchargement initial opt-in, reprise après échec initial et annulation de ce
  préchargement sur changement de source ou retrait de l’option.
- Vingt-sept tests existants du chargeur natif et de scènes conservés réussis.
- Six tests du vrai composant monté réussis, avec 1 680 cas de caméra/contacts.
  Leur ordonnanceur contrôlé exécute le vrai chargeur borné ; les anciens tests
  supposaient une rafale illimitée et des callbacks `onload`.
  Un brassard City sélectionné mais masqué par un bouclier de poignet ne charge
  pas ses sources et ne bloque ni la monture ni le plastron Boar ; retirer le
  bouclier réactive sa vraie dépendance de chargement.
- Trois parcours Chromium réussis dans `HunterRigPreview` : panne HTTP contrôlée
  puis récupération des PNG de Spiked Tail ; même cas pour Hornhead ; changement
  de corps pendant une réponse retenue. Sélection identique après récupération,
  zéro exception JavaScript et zéro ressource manquante imprévue. Deux captures
  réellement inspectées montrent le retour des corps complets dans le cadre.

Le [rapport navigateur](../production/freeroam-continuation-v258/image-recovery/latest-report.json)
conserve les requêtes, les sources et leurs empreintes, les captures et les trois
résultats. Les tentatives précédentes sont conservées dans `attempts/` : wrapper
Chromium sans binaire, crash du renderer, reprise ne terminant pas lorsque les
sources sparse étaient encore en cours de chargement, puis arrêt au changement de
contexte du navigateur. La recette finale attend les images du fallback avant de
tester la reprise et réutilise une page ; elle n’allonge aucun délai de production.
La cause générale des arrêts précédents n’est pas déclarée établie.

Le passage final `2026-12-10T08-34-59-329Z`, après intégration des équipements et
de leur propriétaire de poignet, reproduit **PASS 3/3** avec `changedSources: []`.
Il ne signale aucune exception ni ressource manquante imprévue. Les deux captures
ont les mêmes SHA-256 que les captures effectivement inspectées. Empreintes des
sources exécutées : `HunterRigPreview.tsx`,
`51b1db49797f27541bc0f16daf03f42a92282157a7bbd1066924f1d31e0c1416` ;
`useHunterImageRecoveryV258.ts`,
`35e2e70f6a651d48258bcdc9809659d6aef83a845c4bae8b13e7e38fd5e50547`.

La validation porte sur le chargement, les annulations et la composition inspectée.
Elle ne certifie pas la fidélité artistique 1:1, toutes les combinaisons de greffes,
la mémoire d’une campagne complète ou de nouvelles poses Canopy.

## Reproduction

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/hunter-image-recovery-v258.test.mjs \
  tests/native-image-preload-v94.test.mjs \
  tests/scene-image-loader-v94.test.mjs \
  tests/golden-angel-mounted-preload-v252.test.mjs
CHROMIUM_PATH=/path/to/chromium node scripts/qa-hunter-image-recovery-v258.mjs
```

Le navigateur temporaire du contrôle utilise Chromium 158.0.1. Aucune dépendance
ni aucun fichier de verrouillage du projet n’a été modifié. Les règles du guide
de développement et la documentation Next installée sur les composants clients
ont été relues ; les rendus Canvas/DOM et leur propriétaire d’état sont conservés.
