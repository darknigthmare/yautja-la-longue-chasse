# PREDATOR: HOPPER — La première chasse v0.5.0

DLC narratif privé pour **Yautja : La Longue Chasse**, conçu comme une préquelle jouable à *Predator* (1987). Le film laisse la mission de Jim Hopper hors champ : la V0.5 reconstruit ce trajet sans modifier le résultat que l'équipe de Dutch découvrira ensuite.

## V0.5 en chiffres

- **2 campagnes de 32 chapitres** : 64 chapitres au total.
- **120 espaces / 20 régions**, dont 6 espaces de canopée réservés au Predator.
- **32 événements miroir**, chacun lu depuis Hopper puis Jungle Hunter.
- **40 dossiers** de terrain et de continuité.
- **12 familles de rencontres**, **12 groupes d'objectifs facultatifs** et **16 maîtrises**.
- **96 assets séparés planifiés** pour la future passe graphique.
- 3 difficultés : Reconstruction, Canon, Hunter. Elles changent les paramètres de pression et de ressources, jamais le destin final.

## Ce que la V0.5 ajoute

### Campagne Hopper

- **Bruit systémique** : course, tirs, ralliement et actions tactiques modifient la capacité du Predator à resserrer la chasse.
- **Écoute directionnelle (`L`)** : réduit momentanément le bruit et la pression et affiche un relèvement de menace.
- **Ralliement (`C`)** : consomme un point de commandement et stabilise l'équipe au prix d'une signature sonore plus forte.
- La pluie étouffe progressivement le bruit humain.
- Les systèmes V0.4 restent actifs : formations, pistage, radio condamnée, couvert, blessures persistantes, triage, moral, discipline, munitions et attaques Predator esquivables.
- Quatre nouvelles régions prolongent la chasse : **Couloir des échos**, **Rideau de pluie**, **Anneau de rabattage** et **Marche des trophées**.

### Campagne Jungle Hunter

- **Chaleur de signature** : plasma caster, lames et medicomp augmentent la chaleur ; la pluie la dissipe.
- **Bioscan (`T`)** : consomme de l'énergie, marque une proie et aide à gérer la signature thermique.
- **Cloak perturbé par l'eau** : la pluie et les traversées humides réduisent sa stabilité et peuvent provoquer une coupure forcée.
- Le plasma devient un choix de puissance contre discrétion : il augmente à la fois chaleur et alerte humaine.
- Focus de proie, perchoir, medicomp, trois visions, mimétisme, canopée, profondeur et préparation rituelle restent jouables.

## Destin verrouillé

Le jeu ne crée aucune uchronie : **Hopper, Mace et Rook meurent ; Sparrow, Wire et Doc disparaissent de la scène finale**. Les noms Mace/Rook/Sparrow/Wire/Doc, l'ordre précis des pertes, les caches, la radio et les nouvelles régions sont des reconstructions du DLC, pas des scènes canoniques revendiquées.

## Lancer

- autonome : `JOUER_PREDATOR_HOPPER_V0_5.html`
- sources : `src/index.html`, `src/style.css`, `src/data.js`, `src/game.js`
- serveur local : `LANCER_LOCAL.bat` ou `LANCER_LOCAL.sh`, puis ouvrir `http://localhost:8765/src/`

## Commandes principales

### Hopper

- `A/D` déplacement ; `W/S` plan ; `E` objectif ; `Espace` rafale
- `Q` formation ; `T` piste ; `H` soin/triage ; `B` radio ; `X` couvert
- `L` écoute tactique ; `C` ralliement ; `G` profondeur ; `M` carte

### Jungle Hunter

- `A/D` déplacement ; `W/S` plan ; `E` objectif
- `C` cloak ; `V` vision ; `J` wrist blades ; `K` plasma caster ; `R` mimétisme
- `F` canopée ; `G` profondeur ; `B` focus ; `X` perchoir
- `H` medicomp ; `T` bioscan ; `P` rituel ; `M` carte

## Fidélité et production graphique

Le DLC distingue les faits du film, les raccords plausibles et les abstractions de gameplay. Aucun pixel, portrait d'acteur, son ou long dialogue officiel n'est redistribué. Les visuels actuels sont procéduraux/originaux ; le manifeste de production prévoit **96 éléments séparés** pour une passe future de proportions, équipement et silhouettes plus fidèle aux références, sans prétendre à une copie de photogrammes.

## Validation

- `python3 tools/verify_dlc.py`
- `python3 tests/browser_qa.py`
- `node --check src/game.js`
- `python3 tests/install_qa.py`

Les preuves V0.5 sont enregistrées dans `docs/QA_BROWSER_V0_5.json`, `docs/QA_INSTALL_V0_5.json` et `docs/QA_SUMMARY_V0_5.json`.

## Installation privée

`node install/INSTALLER_LOCAL.mjs <racine-yautja-la-longue-chasse>` copie seulement ce module vers `private-dlc/gameplay/predator-hopper-1987/`. Le désinstallateur retire uniquement ce dossier. Aucun push GitHub ni déploiement public n'est réalisé par ces scripts.
