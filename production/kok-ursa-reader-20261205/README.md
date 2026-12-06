# Portraits candidats dans les lecteurs KOK et Predator 2

**État : PASS technique — 5 décembre 2026.** Base des lecteurs : `c452d231de2a7b9f6fc230d3723c43e55bad164e`. Le reçu détaillé est [manifest.json](manifest.json).

Le portrait natif d’Ursa devient consultable dans le **Profil et la Galerie du lecteur Killer of Killers V0.5**. Le nouveau portrait natif de Mike Harrigan devient consultable dans le **Codex du lecteur Predator 2 V0.3**. Les deux fiches indiquent leur statut de candidat et donnent accès aux images originales et aux photogrammes de référence.

## Sources et usages

| Personnage | Source native | Références | Raccord |
| --- | --- | --- | --- |
| Ursa | PNG 1 402 × 1 122 ; SHA-256 `dcab6b6d8cd3062fc78b3e94612265cdc545f70db0aa620df22d5c0dc55258bb` | Deux JPEG officiels de 1 300 × 730, photogrammes 11 et 7 | Profil sur l’identité exacte `ursa`, puis fiche dans la Galerie KOK |
| Mike Harrigan | PNG 1 426 × 1 103 ; SHA-256 `909fa0ed67247acecc66bb8498ca86761c3b69542f78f143fa4c9059f640a3c6` | Un JPEG officiel de 1 800 × 968 | Fiche fixe dans le Codex P2 |

Ursa réutilise le fichier de `public/game/dlc-recovery/kok-ursa-20261205/` déjà intégré dans la base. Sa provenance pointe explicitement au commit `c452d231de2a7b9f6fc230d3723c43e55bad164e` et à `art-source/kok-ursa-recovery-20261205/generation.json`.

Harrigan utilise `public/game/dlc-recovery/predator2-harrigan-20261205/harrigan-portrait-three-quarter-candidate.png`. Son reçu est `art-source/predator2-harrigan-recovery-20261205/generation.json`. Le descripteur conserve `provenanceCommit: null` : aucune URL Git ancienne n’est attribuée à cette nouvelle source. Le Codex présente directement l’original, le photogramme local et la publication du studio. Le volet replié **Identité et provenance** contient l’empreinte et le chemin du reçu ; l’historique Git est porté par le commit d’intégration de ces fichiers.

Les métadonnées sont comparées aux manifestes de sources `app/game/data/kokUrsaPortraitRecovery20261205.json` et `app/game/data/predator2HarriganPortraitRecovery20261205.json`. Le raccord lecteur ne produit aucune copie ou transformation des images.

## Comportement vérifié

Le Profil KOK conserve son image V0.5 pendant le chargement du candidat. Une erreur de préchargement, un PNG indécodable ou une erreur du portrait affiché rétablit l’image V0.5. Le chargement tardif relit l’identité courante : un passage à Kenji conserve Kenji, puis un retour à Ursa peut afficher le candidat disponible. Le libellé et les liens disparaissent lorsque le protagoniste change.

Le CSS V0.5 masque déjà le Profil à une largeur inférieure ou égale à 1 200 pixels. La Galerie est donc le chemin de consultation sur écran étroit. Les fiches et liens ont été parcourus à 390 et 320 pixels.

La liste historique `FILM_STATIC_PORTRAITS_20261204` reste composée de City Hunter, Oni et Warlord, avec les mêmes valeurs, pixels et liens de provenance. La liste courante `FILM_READER_PORTRAITS` ajoute Ursa et Harrigan, puis filtre par lecteur avant sérialisation. La Galerie KOK contient trois portraits fixes ; le Codex P2 en contient deux.

Les banques de combat et les sauvegardes restent celles des lecteurs livrés. Le navigateur a observé l’animation Ursa native avec ses trames de 192 pixels et la carte d’arme Harrigan native. Les portraits candidats apparaissent dans le DOM de consultation. Les récompenses de galerie et les données sauvegardées sont identiques avant et après les ouvertures contrôlées.

## Preuves

| Contrôle | Résultat et preuve |
| --- | --- |
| Nouveaux tests de sources et raccords | 6 PASS — [tests-new.txt](tests-new.txt) |
| Régressions ciblées des lecteurs, superpositions, équipements et animations | 9 PASS — [tests-existing.txt](tests-existing.txt) |
| Journal regroupant les 15 tests et leurs deux commandes | [tests-15.txt](tests-15.txt) |
| ESLint sur les huit fichiers de raccord et de QA | Sortie 0, aucun diagnostic — [eslint.txt](eslint.txt) |
| Navigateur KOK réel préparé | 17 contrôles PASS, 5 captures — [browser/report.json](browser/report.json) |
| Navigateur P2 réel préparé | 9 contrôles PASS, 6 captures — [predator2-browser/report.json](predator2-browser/report.json) |
| Revue indépendante Ursa | Huit cas de chargement/repli contrôlés — [independent-ursa-review.json](independent-ursa-review.json) |
| Revue indépendante Harrigan et adaptateur commun final | Aucun constat bloquant — [independent-harrigan-review.json](independent-harrigan-review.json) |

Les deux passages navigateur utilisent **Chromium 153.0.8010.0**, fourni par le paquet de QA `@sparticuz/chromium@153.0.0` hors dépôt, et la politique CSP desktop réelle. Résultat cumulé : **26 contrôles, 11 captures, aucune erreur JavaScript ou HTTP**. Les clics sur les originaux et les références ouvrent des images dont les dimensions et SHA-256 sont vérifiés.

La première tentative KOK a révélé un défaut du harnais : après fermeture d’un second onglet propriétaire, le premier onglet n’avait pas été ramené au premier plan. Le pont du lecteur gelait correctement son horloge. Le harnais effectue désormais ce retour explicite avant les contrôles suivants ; cette correction n’a pas modifié le lecteur. Les scénarios d’échec utilisent un PNG volontairement invalide, un événement d’erreur injecté après chargement et une réponse volontairement retardée.

Les scripts reproductibles sont `scripts/qa-kok-ursa-reader-20261205.mjs` et `scripts/qa-predator2-harrigan-reader-20261205.mjs`. Ils acceptent `CHROMIUM_EXECUTABLE` et `CHROMIUM_ARGS_JSON`. Chaque rapport conserve les empreintes des entrées exécutées et de tous les fichiers du lecteur préparé. La QA commune `scripts/qa-film-visuals-20261204.mjs` a été actualisée pour la liste courante ; ses anciens reçus restent inchangés.

## Portée

Ces contrôles portent sur les lecteurs préparés, leurs interactions et leurs sources. Les chapitres ultérieurs sont sélectionnés par l’API de QA déjà présente. Ils ne constituent pas une campagne terminée, un build Next complet ou une validation du paquet Electron.

Les deux images restent des **portraits de tête et épaules candidats**. La validation artistique humaine, la fidélité canonique 1:1, le corps entier, les animations et le rig demeurent ouverts. Les revues indépendantes et l’inspection des captures sont des contrôles par agents.
