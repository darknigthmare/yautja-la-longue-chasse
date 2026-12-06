# Signaux orbitaux — extension des systèmes reliés, 3 décembre2026

## Périmètre réalisé

Base inspectée : main `843c3e21a7a7f4f7e23facdeff85818a2e623f84`.
Le chantier historique `LOT_XIX_SIGNAUX_ORBITAUX` / `L19-ORBITE-SUITE` ne proposait des gestes locaux qu’à Oseris et Nivalis.
Le registre galactique contient pourtant douze systèmes reliés par les routes existantes.

Dix rencontres locales ajoutées couvrent les dix autres systèmes. Chaque rencontre exige trois gestes successifs à portée de vrais repères du pilote : analyse, alignement/récupération d’une sonde, ou guidage/relais d’une capsule.
Il s’agit de dix occurrences des deux mécaniques existantes, pas de dix nouveaux systèmes de jeu.

| Rencontre | Système existant | Lieu de référence du registre | Gestes |
| --- | --- | --- | --- |
| `cinder-forge-sonde` | `system-cinder` | Sonde de l’Anneau Forge | Analyser, aligner, récupérer |
| `naraka-ghar-detresse` | `system-naraka` | Capsule du récif Ghar | Analyser, guider, relayer |
| `serekh-pelerin-sonde` | `system-serekh` | Sonde du Relais du Pèlerin | Analyser, aligner, récupérer |
| `pelagos-watcher-detresse` | `system-pelagos` | Détresse de la plateforme Watcher | Analyser, guider, relayer |
| `mycora-derive-sonde` | `system-mycora` | Sonde de la Dérive des Spores | Analyser, aligner, récupérer |
| `acheron-cite-sonde` | `system-acheron` | Sonde de la cité orbitale | Analyser, aligner, récupérer |
| `kaail-harde-detresse` | `system-kaail` | Capsule du Sanctuaire de Harde | Analyser, guider, relayer |
| `vardos-chantier-detresse` | `system-vardos` | Détresse du chantier Vardos | Analyser, guider, relayer |
| `umbra-pulsar-sonde` | `system-umbra` | Sonde de la Balise du Pulsar | Analyser, aligner, récupérer |
| `tempest-geante-detresse` | `system-tempest` | Signal du Cœur de Géante | Analyser, guider, relayer |

Les quatre IDs et leurs positions historiques restent inchangés. Le journal optionnel reste dans `spaceRoutesV159.orbitalSignals`, sans nouveau champ ni version de sauvegarde.
L’admission exige toujours la coque réellement acquise, le système réellement rejoint, la même coque pour toute une rencontre et un geste à portée.
Un rapport terminé n’est pas rejouable ; il ne donne ni trophée, rang, équipier ni récompense de campagne.

## Raccordements

- `GalaxyMapPanel.tsx` lit déjà `orbitalSignalsInV175(displayedSystemId)` : marqueurs, commandes de portée, pilote et rapports utilisent directement les dix ajouts.
- Le carnet de routes reste le propriétaire de la progression. Inspecter une carte distante ne déplace pas le navire ni n’enregistre un geste.
- Le pilote conserve ses conversions d’aspect et ses bornes. Aucun point d’accès n’est créé sur une planète non jouable.
- Les sondes, capsules, textes et trajectoires sont des incidents originaux du projet. Les systèmes et lieux sont repris du registre existant. Leur présence ne certifie aucun nouvel événement de franchise ou « traduction » yautja.
- Acheron conserve une origine indéterminée ; la rencontre n’attribue pas la cité à un constructeur canonique.

## Vérification préparée

État à la livraison de source : **implémenté, exécution intégrée à réaliser**.
Aucun résultat Node ou navigateur n’est inventé par ce document.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/orbital-signals-v175.test.mjs tests/orbital-signals-all-systems-20261203.test.mjs tests/space-routes-v159.test.mjs
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node scripts/qa-orbital-signals-v175-browser.mjs
```

La recette navigateur utilise le vrai GameClient et le serveur Vite desktop existant.
Seule l’admission M021/M023 provient des réducteurs de fixture documentés ; les trajets, incidents de route, approches et quarante-deux gestes par contexte sont joués au navigateur.
Les trois contextes sont bureau1440, tactile émulé390 et320px. La recette vérifie portée, refus d’inspection distante, rapport unique, largeur des commandes, reprise partielle d’un ancien et d’un nouveau signal, puis rechargement du journal complet.
Elle relève les erreurs de page, HTTP et requêtes. Les annulations `net::ERR_ABORTED` dues aux rechargements sont conservées séparément.
La liste des assets effectivement demandés figure dans `assetsRequested` du rapport ; les assets manquants ne sont pas remplacés par des mocks.

Les tests de modèle parcourent les douze destinations via les vrais réducteurs de routes, relisent la sauvegarde après chaque geste et contrôlent les quarante-deux repères avec le vrai pilote sous trois aspects.
Un carnet historique à quatre rencontres conserve sa validité. Les doublons, identités inventées, gestes hors portée, mauvais ordres et mauvaise coque sont refusés.

## Limites conservées

Le renouvellement à l’ellipse, l’abordage, le combat spatial et les suites d’incidents ne sont pas réalisés par cette extension.
Le statut global du chantier demeure partiel tant que ces critères et les qualifications physiques restent ouverts.
Les trois tailles de navigateur ne constituent pas une qualification sur téléphone ou GPU physique.
Aucune validation artistique humaine ni certification canonique1:1 n’est ajoutée.
