# QA V0.5

## Structure

`python3 tools/verify_dlc.py`

Vérifie 120 salles, 20 régions, 32+32 chapitres, 40 dossiers, 32 événements miroir, 12 rencontres, 96 assets planifiés, 16 maîtrises, les routes sol/canopée/profondeur, l'accès humain sans canopée et le verrou final.

## Runtime navigateur

`python3 tests/browser_qa.py`

Le test Chromium parcourt les deux campagnes jusqu'au chapitre 32 et exerce notamment : patrouille, radio, couvert, triage, écoute, ralliement, dissipation du bruit sous pluie, focus, perchoir, medicomp, bioscan, chaleur du plasma, coupure de cloak sous pluie, canopée, rituel, nouveaux raccords V0.5, carte 120 nœuds et viewport mobile.

## Installation

Le test d'installation copie le DLC dans un faux hôte `yautja-la-longue-chasse`, vérifie la version, les nombres de salles/chapitres et l'absence de modification de `package.json`, puis exécute la désinstallation.

## JavaScript

`node --check src/game.js`

Les résultats consolidés sont enregistrés dans `docs/QA_SUMMARY_V0_5.json`.
