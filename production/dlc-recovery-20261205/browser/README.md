# Recette navigateur — raccord des sources DLC du 5 décembre 2026

## Résultat final

`result.json` contient la recette finale **PASS**, exécutée le 5 décembre 2026 à 02:00:24 UTC après gel du composant et des trois manifestes raccordés. Les huit captures PNG de ce dossier ont été produites pendant cette exécution puis inspectées visuellement.

| Contrôle | Résultat |
| --- | ---: |
| Contrôles fonctionnels consignés | 177 |
| Nouvelles sources natives décodées et vérifiées | 110 |
| Anciennes vues exclues, accessibles dans l’historique | 14 |
| Comparaisons avec les planches originales RTS | 80 |
| Référence photographique locale Fugitive décodée | 1 |
| Images distinctes servies, avec empreintes des octets transmis | 152 |
| Fichiers d’entrée empreintés et inchangés pendant l’exécution | 40 |
| Captures desktop et mobile | 8 |
| Erreurs de page / réponses HTTP en erreur | 0 / 0 |

Les 110 nouvelles sources comprennent les deux sources LOT11–12, les 107 PNG retenues V239–V241 et le candidat Fugitive reconstruit. Les raccourcis affichent respectivement 2, 41, 26, 40 et 1 fiches. Les anciens lots LOT08, LOT09 et LOT10 conservent 4, 3 et 2 sources dans la sélection courante ; les anciennes vues restent consultables après activation de l’historique.

La recette vérifie les raccourcis, le filtrage par famille et groupe, la recherche insensible à la casse et aux accents, les pages et leurs bornes, les liens de provenance, l’ouverture et la fermeture, Échap, le retour du focus et son maintien dans la boîte de dialogue. Le rendu mobile est contrôlé à 390 × 844, sans débordement horizontal. Les captures desktop utilisent une largeur de 1 440 pixels ; les captures des fiches correspondent à leur boîte rendue.

## Exécution et portée

Depuis la racine du dépôt, avec les dépendances existantes `esbuild` et `playwright-core` et un Chromium utilisable :

```bash
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node scripts/qa-dlc-recovery-20261205.mjs
```

Le navigateur effectivement utilisé ici est **Chromium 141.0.7390.0**, disponible sous `/tmp/chromium`. Le lanceur `/usr/bin/chromium` de l’environnement ne disposait pas de son binaire cible. Aucun changement de dépendances du projet n’a été nécessaire.

Le script monte le véritable composant `RecentSpriteLibraryV85` avec ses styles et les règles de base de `app/globals.css`, dans un banc React isolé. Le serveur lit uniquement les fichiers publics locaux et renvoie une erreur pour un fichier absent. Il ne substitue aucune image. Les fichiers publics déjà suivis dans Git nécessaires à la recette ont été matérialisés avec leurs octets d’origine, sans modification.

Le reçu identifie les entrées exécutées, le banc, les bundles, chaque image servie et chaque capture par SHA-256. Les dimensions et le décodage sont contrôlés dans Chromium ; les empreintes des nouvelles sources sont comparées aux manifestes. Les URL externes sont vérifiées dans les liens rendus ; la disponibilité des sites externes ne fait pas partie de cette recette locale.

Cette preuve couvre la consultation de sources dans la galerie. Elle ne constitue pas un lancement complet de Next.js ou du jeu, une validation d’animation, ni une validation artistique humaine. La conformité des extractions RTS à leurs planches est également documentée dans `production/rts-v239-v241-recovery-20261205/verification.json`.

## Captures

- `desktop-greyback-equipped.png` : source Greyback équipée et limites déclarées.
- `desktop-assassin-wrist-cannon.png` : source du canon de poignet et provenance.
- `desktop-u01-original-comparison.png` : pose V240 et sa planche originale corrigée.
- `desktop-empty-beacon-comparison.png` : tour V241 privée de son optique et original.
- `desktop-predator-2018-predator-2018-recovery-20261205-fugitive-armored.png` : candidat Fugitive et statut déclaré.
- `desktop-rts-v241-overview.png` : navigation, filtres et compteur V241.
- `mobile-greyback-source.png` : fiche et source sur écran de 390 pixels.
- `mobile-pack-navigation.png` : navigation des lots sur écran mobile.

Les fichiers `failure-*.json` conservent trois essais préparatoires : un sélecteur de libellé trop strict, un libellé d’interface corrigé pendant la mise au point du banc, puis un lancement avant que le raccord Fugitive soit terminé. Ils ne décrivent pas l’état final figé. Le résultat de référence est `result.json`.
