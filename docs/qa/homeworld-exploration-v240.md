# Recette — Cartographie et sites V240

## Périmètre et résultat

Travail du **4 décembre 2026**, branche `feat/homeworld-traversee-v236`, depuis
`a12fa440dbeac14e3651873a1c0970ef12bb6803`. La PR de travail reste **#255**, en
brouillon sur `codex/bible-consolidation-20261203`.

La passe rend lisibles les relevés des vigies, les sources de connaissance
campagne/sortie et les confirmations des quatre fonctions de terrain. Le
[dossier de conception](../homeworld-exploration-v240.md) précise les contrats.

| Contrôle | Résultat | Limite de la preuve |
| --- | --- | --- |
| Régression Traversée, 22 fichiers | **229/229**, 0 échec, 0 annulation, 0 test ignoré, 101,224 s | Suites ciblées de la Traversée et de ses dépendances |
| Nouveaux cas V240 | **14** : 8 connaissance/feedback, 6 rendu | Commandes Canvas, simulation et projections pures |
| TypeScript strict ciblé | **8 fichiers réels**, 2 307 sources de dépendance, **0 diagnostic** | Analyse sémantique des cibles, pas du jeu entier |
| ESLint comparé à la base | **4 erreurs préexistantes, 0 nouvelle**, 0 avertissement | Neuf fichiers changés ; sortie ESLint toujours 1 |
| Fixture native | Compilation réussie | Bundle de recette isolé, pas build Next complet |
| Navigateur | **32 observations, dont 2 interruptions documentées**, 6 captures natives | Scènes de départ contrôlées ; mémoire de campagne simulée explicitement |
| Diff et empreintes | Vérifiés sur les fichiers finaux | Les preuves historiques V236–V239 restent inchangées |

Les [résultats structurés et empreintes](homeworld-v240/verification-final.json)
relient ces constats aux fichiers concernés. La CI du commit publié est à lire
dans la PR ; ce document local ne préjuge pas de son résultat.

## Régression et rendu

Le [journal complet](homeworld-v240/regression-final.log) contient les 229 cas.
La commande exacte, les compteurs et la durée sont enregistrés dans le bilan
structuré. Elle reprend les vingt fichiers du contrôle V239 et ajoute :

```sh
tests/homeworld-exploration-knowledge-v240.test.mjs
tests/homeworld-exploration-render-v240.test.mjs
```

Le helper est éprouvé avec de vraies interactions de vigie dans les **dix
régions**, puis avec le règlement V229 et une nouvelle sortie. Il vérifie la
provenance des secteurs, les doublons, les identifiants étrangers, les quatre
statuts et la disponibilité d'une halte rapportée. Une vigie ajoute six secteurs
et une seule découverte de site. Les connaissances ne sont jamais injectées
dans l'état de rejeu ou les récompenses.

Les retours visuels partent des événements acceptés du pas réel. Les tests
excluent le refus `rest`, la touche maintenue, la priorité F+E, les POI étrangers
et les snapshots restaurés. Ils vérifient les textes de consultation sans
altérer les motifs de refus de la simulation.

Les six cas de rendu contrôlent les contours et approches du terrain, leur
position sous les deux tracés V239, la réutilisation du cache géographique et
la limite de six noms détaillés pour la région choisie. Les soixante secteurs
connus ne produisent pas soixante étiquettes. La mini-carte n'affiche aucun nom
de secteur supplémentaire. Les confirmations des quatre fonctions sont
projetées au sol, expirent après 120 ticks et deviennent statiques avec la
réduction des mouvements. Le corridor du désert reste sans chaussée peinte.

Deux empreintes natives capturées sur la V239 avant modification restent
exactes lorsque la nouvelle vue optionnelle n'est pas fournie :

| Cas | Commandes Canvas | SHA256 |
| --- | ---: | --- |
| Skimmer, trajet en deux étapes | 2 532 | `c7385613483f4fb97a0a5de5d50f0ad30b9b849182ca0ad8321de9b01851274a` |
| Kha'Rha, trajet en deux étapes | 2 512 | `de0b9af8cf22095923e155f2c689a3d029e28cc8d7693c496e45cffc0cac1bb0` |

Les suites V237–V239 conservent également leurs contrôles de collision, accès
par mode, dépose, stationnement, reprise et règlement. Une empreinte Canvas
établit les commandes de rendu ; les captures ci-dessous complètent la lecture
visuelle sans constituer une validation artistique ou une mesure de FPS.

## Contrôles statiques

Le [typage strict ciblé](homeworld-v240/typecheck-final.json) analyse la scène,
le renderer, le helper V240, les deux fichiers de développement et la fixture,
ainsi que les vrais consommateurs `MobilityGarage.tsx` et `GameClient.tsx`.
Les dépendances sont résolues avec leurs déclarations réelles. Deux incompatibilités
`undefined`/`null` trouvées pendant le contrôle préparatoire ont été corrigées
avant le gel ; la passe finale n'en contient aucune.

La [comparaison ESLint](homeworld-v240/lint-baseline.json) utilise `lintText`
pour la base et la version finale au même chemin absolu, sans correction
automatique et avec la configuration existante. Les quatre erreurs restantes
sont les trois affectations de refs de callback et la remise à zéro de la
navigation dans un effet, déjà présentes dans la scène V239. Les multisets
`ruleId + gravité + ligne normalisée` sont identiques. Aucune directive de
désactivation n'a été ajoutée. Le Garage inchangé n'entre pas dans cette
comparaison des fichiers modifiés : ses diagnostics historiques ne sont donc
pas présentés comme corrigés.

La relecture indépendante a également trouvé un décalage d'une image : le
feedback pouvait précéder la nouvelle connaissance dans la vue Canvas. La
boucle met désormais les deux à jour ensemble avant le dessin du pas accepté.

## Recette native dans le navigateur

Commande de compilation :

```sh
node scripts/qa-homeworld-traversal-v236.mjs /mnt/data/qa-v236
```

URL locale : `http://127.0.0.1:4173/qa-v236/`. Fenêtre observée : **1363 × 936**.
Les [observations détaillées](homeworld-v240/exploration-v240-browser-observations.json)
conservent les attributs du HUD et du Canvas, les textes du carnet et les
approches disponibles. Les actions passent par les commandes visibles et E.
Aucun état du jeu n'a été injecté depuis le navigateur.

La fixture propose explicitement le site, le mode, un départ fatigué et la
présence du site dans une **mémoire de campagne simulée**. Ces derniers scénarios
vérifient le raccord du prop de campagne à l'interface. Ils ne constituent pas
une preuve de retour et rechargement d'une vraie campagne dans le navigateur ;
le règlement et sa déduplication sont couverts par les tests de production.
La campagne isolée du Garage conserve ses quatre retours antérieurs et aucune
sortie en attente ; les scènes de sites n'y ajoutent pas de récompense.

### Vigie, atlas et guidage

- À la Vigie de la Vallée des souffles blancs, le carnet passe de **0 site et
  0 secteur** à **1 site et 6 secteurs** après E. Le Canvas indique une
  confirmation visible sur ce site et le texte **Paysage relevé**.
- L'atlas montre six noms et six approches. Le carnet conserve cinq sites
  **À explorer** ; il précise que leur secteur est cartographié.
- Le choix de l'approche du Lac sous la glace produit le guidage natif
  **Accès · Lac sous la glace**, à environ **9 840 unités par les passages**,
  sans déplacement ni nouvelle découverte pendant la pause.
- Une vigie déjà rapportée fournit les six secteurs dès l'ouverture, avec
  **zéro nouveau relevé** et aucun ancien effet visuel. Sa consultation garde
  le même total. Sélectionner le Désert de Verre non cartographié montre
  zéro approche ; revenir à la Couronne froide en montre six.
- Pendant cette dernière lecture, le tick reste **1706** et celui du signal
  **1682**, y compris après les changements de région et de page du carnet.

### Cache, mémoire et halte

- Une cache inconnue affiche **Fouiller la cache**, puis **Cache fouillée** et
  **Relevé de la sortie** après E. Le coffre possède son symbole propre.
- Le même site déjà rapporté affiche immédiatement **Consulter la cache**.
  Après E : **Cache consultée**, toujours un seul site connu, zéro nouveau
  relevé et zéro secteur ajouté.
- La Mémoire du Lac sous la glace affiche **Honorer la mémoire**, puis
  **Mémoire honorée** avec la stèle et la confirmation locale correspondantes.
- À la Halte des Dents du glacier, la santé du chasseur passe de **60 à 85**.
  La relecture conserve **85** et le carnet indique que le repos de cette
  sortie est déjà utilisé. Le souffle continue sa récupération passive.
- Sur une nouvelle scène avec la même halte rapportée, **Se reposer** reste
  disponible et aucun ancien signal n'est rejoué. Le repos ne produit aucun
  nouveau relevé de site.
- Avec le skimmer, la réserve reste **40**, la condition **100** et la santé
  du chasseur **60** après le repos. Le message précise le refroidissement
  sans recharge ni réparation.
- Avec Kha'Rha, l'endurance passe d'environ **42,325 à 77,583**, variation qui
  comprend la récupération passive entre les lectures. La santé du chasseur
  reste **60** ; le message distingue le souffle de la monture de ses blessures.

### Interruptions et limites du navigateur

Deux arrêts du renderer de l'onglet ont interrompu la recette. Le premier est
survenu avant le scénario de cache, le second avant une lecture prolongée de
pause. Les actions interrompues ne sont pas comptées comme réussies. Un
rechargement de la fixture a permis de continuer ; la dernière série, après
la fin des contrôles lourds externes, a couvert les haltes par mode et la
cartographie rapportée jusqu'à la lecture stable au tick 1706.

La cause de ces arrêts n'est pas établie. L'échantillon final de vingt erreurs
de console contient des messages de l'extension du navigateur, sans lien
causal démontré avec les arrêts. Cela ne permet ni d'imputer l'arrêt au jeu,
ni de déclarer l'absence de défaut de stabilité sur une session longue.

## Captures inspectées

### Cartographie après une vigie

![Atlas après une vigie](homeworld-v240/exploration-v240-atlas.jpg)

### Confirmation du paysage

![Paysage relevé dans la scène](homeworld-v240/exploration-v240-vigie.jpg)

### Cache et mémoire

![Confirmation de cache fouillée](homeworld-v240/exploration-v240-cache.jpg)

![Confirmation de mémoire honorée](homeworld-v240/exploration-v240-memoire.jpg)

### Halte et registre déjà rapporté

![Repos utilisé à la halte](homeworld-v240/exploration-v240-halte.jpg)

![Carnet des connaissances rapportées](homeworld-v240/exploration-v240-rapporte.jpg)

## Ce que cette passe ne valide pas

Le build Next complet et le typage global ne sont pas déclarés validés. Les
tentatives globales précédentes avaient atteint la limite de mémoire de
l'environnement partagé ; cette passe utilise les cibles réelles, la fixture
et les suites indiquées. Aucune mesure de FPS, recette sur appareil mobile
physique ou validation canonique des assets n'est établie.

Les confirmations sont graphiques : elles ne constituent pas de nouvelles
animations corporelles de fouille ou de repos. Les règles existantes permettent
toujours d'examiner les sites dans les trois modes lorsque les conditions
réelles de l'interaction sont réunies. Les contraintes du réseau, la sauvegarde
et les récompenses gardent leurs versions et leurs autorités existantes.
