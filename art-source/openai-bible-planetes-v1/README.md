# Vague OpenAI fidèle à la bible — famille Planètes (v1)

## Objet

Soixante portraits orbitaux (planètes, géantes gazeuses, lunes, ceintures et
stations) qui prolongent les dix planètes du pilote `openai-bible-pilote-v1`
(PR #394). Chaque image est un fichier WebP 1024 × 1024 opaque généré par
`gpt-image-2`, qualité `high`, avec le gabarit du pilote : disque complet,
centré avec une marge, fond noir étoilé, éclairage par une seule étoile, aucun
texte.

Ces images sont des **sources d'art**. Elles ne remplacent aucun fichier de
`public/game/` et ne créent ni mission ni corps galactique. La colonne
« Équivalent runtime » indique le fichier existant qu'une intégration
pourrait remplacer après validation.

## Inventaire et choix

| Bloc | Source | IDs | Nb |
| --- | --- | --- | --- |
| Directions de `PLANETES.md` absentes du pilote | `docs/campagne/planetes-tribus/PLANETES.md` (Direction visuelle) | PLA-11 à PLA-16 | 6 |
| Autres chasses de la campagne (Naraka-Delta, Mycora-V, Acheron-Sigma) | `PLANETES.md` (Concordance) + `galaxyRegistry.ts` | PLA-17 à PLA-19 | 3 |
| Autres planètes `surveyed` de la carte galactique | `app/game/galaxyRegistry.ts` (origin/main) | PLA-20 à PLA-29 | 10 |
| Géantes gazeuses | idem | PLA-30 à PLA-32 | 3 |
| Lunes | idem | PLA-33 à PLA-39 | 7 |
| Ceintures, récif et stations | idem | PLA-40 à PLA-48 | 9 |
| Atlas V6 `PLAN02`–`PLAN24` (sauf `PLAN08` Xeno Prime, fait au pilote) | `RACCORD_EXISTANT.json#v6_atlas` | PLA-49 à PLA-70 | 22 |

- Les dix planètes du pilote ne sont pas refaites. Aucune variante distincte
  n'est requise par la carte : leurs fichiers `planet-*.webp` v10 ont le même
  cadrage.
- `app/game/data/planetVisualFidelityV132.json` est une file de formes
  procédurales, pas une carte stellaire. Elle n'ajoute aucun monde.
- Les palettes reprennent la table « Direction visuelle » quand elle existe.
  Sinon elles s'appuient sur les champs `environment`, `summary` et `hazard`
  du registre galactique, ou sur `biome` et `geography` de l'Atlas V6.
- Aucun rapprochement par biome seul (règle de `RACCORD_EXISTANT.json`). Par
  exemple, Kharuun/PLAN02 reste distinct de Serekh-9, et Dharos/PLAN09 de
  Vardos-III.
- Aucun personnage, aucune victime, aucun texte réel. La seule architecture
  yautja (PLA-46, Sanctuaire de Harde) suit l'identité bronze noirci et os.

## Reste à produire

- `anomaly-spore-drift` (Dérive des Spores, système Mycora) : seul corps du
  registre non produit, car le plafond est de 60 images. C'est un nuage
  organique et non un disque : il faudra un cadrage spécifique.

## Relecture par image

| ID | Titre | Équivalent runtime | Source bible | Verdict | Commentaire |
| --- | --- | --- | --- | --- | --- |
| PLA-11 | Ferrum-6 | `public/game/planets/v10/planet-ferrum-6.webp` | PLANETES.md#Direction visuelle et usages préparés | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-12 | Nivalis-C | `public/game/planets/v10/planet-nivalis-c.webp` | PLANETES.md#Direction visuelle et usages préparés | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-13 | Eryndor-V | — | PLANETES.md#Direction visuelle et usages préparés | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-14 | Sequoia-IX | — | PLANETES.md#Direction visuelle et usages préparés | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-15 | Khar-Sul | — | PLANETES.md#Direction visuelle et usages préparés | Retenu, réserve | Strates très régulières : se lit presque comme une géante gazeuse à petite taille. |
| PLA-16 | Vardos-III | `public/game/planets/v10/planet-vardos-iii.webp` | PLANETES.md#Direction visuelle et usages préparés | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-17 | Naraka-Delta | `public/game/planets/v10/planet-naraka-delta.webp` | PLANETES.md#Concordance des noms et des identifiants | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-18 | Mycora-V | `public/game/planets/v10/planet-mycora-v.webp` | PLANETES.md#Concordance des noms et des identifiants | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-19 | Acheron-Sigma | `public/game/planets/v10/planet-acheron-sigma.webp` | PLANETES.md#Concordance des noms et des identifiants | Retenu | Cité-monde sans atmosphère, grilles rouges discrètes. |
| PLA-20 | Oseris-II | `public/game/planets/v10/planet-oseris-ii.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-21 | Naraka-Theta | `public/game/planets/v10/planet-naraka-theta.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-22 | Serekh-Prime | `public/game/planets/v10/planet-serekh-prime.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-23 | Thalassa-8 | `public/game/planets/v10/planet-thalassa-8.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-24 | Acheron-Tau | `public/game/planets/v10/planet-acheron-tau.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-25 | Kaail-Rook | `public/game/planets/v10/planet-kaail-rook.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu (refait 1×) | 1re version trop grise, lue comme une lune ; refaite avec prairie gris-vert lisible. |
| PLA-26 | Carcer-7 | `public/game/planets/v10/planet-carcer-7.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Chaîne de satellites orbitaux en fin anneau pointillé (demandé). |
| PLA-27 | Noctis-4 | `public/game/planets/v10/planet-noctis-4.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-28 | Aeris | `public/game/planets/v10/planet-aeris.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-29 | Fulmen | `public/game/planets/v10/planet-fulmen.webp` | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-30 | Géante Boréal | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-31 | Géante Tempest | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Anneau fin vu par la tranche (demandé). |
| PLA-32 | Cœur de Géante | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-33 | Lune Khepri | — | app/game/galaxyRegistry.ts (origin/main) | Retenu, réserve | Le relais gravé dans le cratère n'est pas lisible : cratère noir seul. |
| PLA-34 | Lune Kite | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-35 | Lune Pyre | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-36 | Lune Blackwater | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Très sombre par intention (faible albédo). |
| PLA-37 | Lune Ossuaire | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Cairns en anneaux lisibles, aucun ossement figuré. |
| PLA-38 | Lune Quarantaine | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-39 | Lune Obsidienne | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-40 | Ceinture Saal | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-41 | Anneau Forge | — | app/game/galaxyRegistry.ts (origin/main) | Retenu (refait 1×) | 1re version boueuse et illisible ; refaite avec bande d'astéroïdes et fonderies. |
| PLA-42 | Récif d'épaves Ghar | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Épaves fusionnées en récif, lumière de nébuleuse verte. |
| PLA-43 | Relais du Pèlerin | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Architecture de pierre neutre, pylônes et balise cuivrée. |
| PLA-44 | Plateforme Watcher | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Station humaine générique, ne cite aucun design de film. |
| PLA-45 | Cité orbitale Acheron | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-46 | Sanctuaire de Harde | — | app/game/galaxyRegistry.ts (origin/main) | Retenu, réserve | Arche yautja en bronze noirci et côtes d'os : direction plausible, à valider par la direction artistique (pas de référence de vaisseau dans la bible). |
| PLA-47 | Chantier Vardos | — | app/game/galaxyRegistry.ts (origin/main) | Retenu (refait 1×) | 1re version sombre et sans silhouette ; refaite avec coques dans les échafaudages. |
| PLA-48 | Balise du Pulsar | — | app/game/galaxyRegistry.ts (origin/main) | Retenu | Pulsar à double faisceau en fond. |
| PLA-49 | Kharuun (PLAN02) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN02 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-50 | Vara-Kesh (PLAN03) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN03 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-51 | Nereth (PLAN04) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN04 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-52 | Oshara (PLAN05) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN05 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-53 | Rukh Tal (PLAN06) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN06 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-54 | Sileth (PLAN07) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN07 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-55 | Dharos (PLAN09) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN09 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-56 | Morrak (PLAN10) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN10 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-57 | Eshra (PLAN11) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN11 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-58 | Terek-Va (PLAN12) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN12 | Retenu, réserve | Lecture proche d'une lune ; les machines anciennes ne sont pas visibles à cette échelle. |
| PLA-59 | Namarra (PLAN13) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN13 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-60 | Qorr (PLAN14) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN14 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-61 | Asha-Ruun (PLAN15) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN15 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-62 | Vor-Kel (PLAN16) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN16 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-63 | Tala-Mor (PLAN17) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN17 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-64 | Enshar (PLAN18) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN18 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-65 | Korthas (PLAN19) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN19 | Retenu, réserve | Les six régions ne se lisent pas comme un découpage net ; pas de fumée visible. |
| PLA-66 | Vesh-Kar (PLAN20) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN20 | Retenu | Chaînes rocheuses lisibles, teinte froide. |
| PLA-67 | Oruun (PLAN21) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN21 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-68 | Sahr-Keth (PLAN22) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN22 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-69 | Ilyss (PLAN23) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN23 | Retenu | Conforme au prompt et au gabarit du pilote. |
| PLA-70 | Ura-Denn (PLAN24) | — | RACCORD_EXISTANT.json#v6_atlas/PLAN24 | Retenu, réserve | L'observatoire isolé n'est pas identifiable à cette échelle. |

## Fichiers

- `planetes/PLA-*.webp` : 60 images (WebP q90). Les PNG bruts sont supprimés
  après conversion. Leurs sha256 sont conservés dans `ledger.jsonl` et
  `provenance.json`.
- `prompts.jsonl` : prompt exact par image. Pour les trois images refaites,
  c'est le prompt de la seconde version.
- `ledger.jsonl` : 63 appels réussis, dont 3 régénérations (`regenerated: true`).
  Aucun refus de sécurité ni aucune erreur.
- `provenance.json` : id, titre, équivalent runtime, sources bible, modèle,
  taille, sha256 PNG et WebP.
- `planches/planche-planetes-01.webp` à `-05.webp` : planches de contact de
  12 images.
- Générateur : `scripts/generate-openai-bible-planetes-v1.mjs`. Il est copié
  du pilote, avec une concurrence de 2, un garde-fou disque à 500 Mo, la
  suppression des PNG, des planches de 12 images au plus et `--provenance`.
