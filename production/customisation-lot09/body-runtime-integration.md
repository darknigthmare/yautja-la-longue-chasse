# Personnalisation — raccord des corps, LOT09

## Contrat conservé

Les nouvelles images retenues rejoignent `app/game/data/producedBodyStudies.json`
et `public/assets/produced-bodies/`. Le tiroir **Corps** utilise toujours les
sélecteurs anatomiques existants. Une étude est visible uniquement pour son
couple exact `bodyMorphId` / `buildId` et pour les profils nommés explicitement
autorisés dans `profileIds`.

Une référence nommée Hunting Grounds (`phgBodyReferenceIdV177`) conserve un
état vide explicite : aucune étude actuelle ne lui est dédiée. Le morphotype
approximatif associé à cette référence ne suffit pas pour lui attribuer une
image générique, même si une seconde référence anatomique est présente. Cela
évite notamment de présenter le Super Predator du film comme le Berserker PHG
ou un gabarit d’entraînement inspiré de Valkyrie comme le costume de Cleopatra.
La référence PHG reste sauvegardée ; choisir explicitement un gabarit
anatomique générique utilise le comportement existant qui retire cette
référence nommée.

Les vêtements d’entraînement inventés sont des gabarits de travail et portent
`neutral-working-template`. Ils ne sont pas déclarés comme des costumes du
film, du jeu de référence ou d’une figurine. Les études équipées restent
`equipped-study`. Les nouveaux gabarits génériques n’acquièrent pas de profil
nommé automatiquement.

Le corps entier demeure une image d’inspection. Le raccord ne remplace pas
les calques équipables, les animations, les prises d’armes ou les collisions.
Toutes les images conservent `generated-unvalidated` et la fidélité
`not-certified-1-to-1`.

## Corps ajoutés dans le LOT09

| Étude | Couple exact | Dimensions natives | Portée |
| --- | --- | --- | --- |
| `huntress-balanced-training` | Chasseresse / athlétique | 1024 × 1536 | Tenue originale inspirée de Valkyrie ; jambes et pieds reconstruits |
| `huntress-lean-training` | Chasseresse / sec | 1024 × 1536 | Même source ; différence de carrure subtile, non mesurée canoniquement |
| `elder-balanced-training` | Ancien / athlétique | 1122 × 1402 | Tenue originale, visage et proportions réinterprétés depuis Greyback |
| `elder-powerful-training` | Ancien / puissant | 1121 × 1403 | Épaules, bras et cuisses sensiblement élargis |
| `young-lean-training` | Jeune sang / sec | 1024 × 1536 | Novice adulte original inspiré de Scar ; expression moins neutre que demandé |

Ces cinq études sont frontales et génériques. Leurs listes `profileIds` sont
vides ; aucune n’est attribuée à un personnage nommé. « Jeune sang » désigne
ici un novice adulte du jeu, sans mesure biologique de jeunesse.

Après ces ajouts, le catalogue contient **9 images / 9 études**, couvrant
**7 couples sur 17**. **6 couples** disposent d’un gabarit d’entraînement ;
les trois autres images sont des études équipées déjà présentes. Aucun corps
n’a encore un ensemble complet face / profils gauche et droit / dos. Les
quatre lignes historiques du catalogue et les documents des lots antérieurs
restent inchangés.

## Bilan recalculable

```bash
node scripts/audit-produced-body-studies.mjs
```

Le rapport `body-runtime-coverage.json` est calculé depuis le même module que
l’interface. Il vérifie l’admission de toutes les lignes du manifeste, les
dimensions et empreintes des fichiers natifs, la présence de pixels visibles
et d’une transparence réelle. Il détaille les 17 couples déclarés, les études
équipées, les gabarits de travail et leurs vues. Ces 17 couples ne dénombrent
pas les personnages ou classes PHG.

Un angle supplémentaire augmente le nombre d’images, pas le nombre de corps.
Face, profil gauche, profil droit et dos doivent appartenir à la même étude
pour former un ensemble de quatre angles. Une vue de trois quarts ne remplace
aucun de ces angles. Même un ensemble complet ne constitue pas un rig animé
ni une validation artistique humaine.

## Vérification

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/produced-body-studies.test.mjs tests/hunter-look-basics.test.mjs
node scripts/audit-produced-body-studies.mjs
```

Résultats de clôture : **13 tests réussis**, aucun échec ; lint ciblé sans
erreur ni avertissement ; typecheck des deux modules de corps, de leur appelant
et des déclarations CSS avec **0 diagnostic**. Le rendu React statique couvre
les 17 couples, y compris les états vides. Les 34 références PHG sont testées
sur leurs corpulences autorisées ; la sauvegarde de la référence et le retour
explicite au gabarit générique sont vérifiés.

Les preuves techniques sont `body-runtime-tests.tap`,
`body-runtime-typecheck.json`, `body-runtime-verification.json` et
`body-runtime-coverage.json`. Le contrôle des neuf PNG vérifie leurs dimensions,
leurs empreintes natives et la présence de transparence ; il ne valide pas
leur fidélité anatomique.

Le contrôle des chemins Chromium connus au début du LOT09 confirme l’absence
de binaire. Aucun téléchargement supplémentaire n’a été tenté après le
blocage HTTP 403 du LOT08. Les résultats de rendu React statique et de
métrologie sont distincts d’un parcours navigateur.
