# Recettes et preuves — planètes vivantes

## Contrôles automatisés ciblés

Exécuter les suites en série pour limiter la mémoire du grand graphe de jeu :

```bash
YAUTJA_PLANETARY_NATIVE_REPORT=docs/campagne/planetes-vivantes-20261210/native-scene-validation-v1.json \
node --max-old-space-size=1536 --test --test-concurrency=1 \
  tests/planetary-catalogue-v1.test.mjs \
  tests/planetary-orbits-v1.test.mjs \
  tests/planetary-clock-checkpoint-v1.test.mjs \
  tests/planetary-clock-session-v1.test.mjs \
  tests/planetary-replacement-guards-v1.test.mjs \
  tests/planetary-routes-v1.test.mjs \
  tests/planetary-navigation-live-v1.test.mjs \
  tests/planetary-campaign-access-v1.test.mjs \
  tests/planetary-expeditions-v1.test.mjs \
  tests/planetary-persistence-v1.test.mjs \
  tests/planetary-art-v1.test.mjs \
  tests/planetary-native-scene-v1.test.mjs \
  tests/space-itineraries-v3.test.mjs \
  tests/galaxy-navigation.test.mjs \
  tests/galaxy-operational-radar-v4.test.mjs
```

Le banc navigateur se lance séparément avec `node --max-old-space-size=768 scripts/qa-planetary-expedition-browser-v1.mjs`. Il emploie les vrais composants et le vrai stockage du jeu sous une clé QA distincte, et écrit ses preuves dans `art-verification/expedition-ui/`.

`export-catalogue-v1.mjs` régénère les tables et le JSON depuis les données du jeu. Le rapport natif contient les empreintes des sources utilisées et les cas réellement parcourus. Le rapport artistique décrit la taille de fenêtre, les dimensions d’emploi et les captures inspectées.

## Carte et accès à une reconnaissance

Depuis une campagne de QA distincte, acquérir le vaisseau par le parcours du chantier, ouvrir le pont puis la carte. Vérifier le refus avec une coque uniquement débloquée, puis avec la mauvaise coque sélectionnée. Rejoindre Oseris, approcher Oseris-II et balayer son orbite. Le dossier doit maintenant autoriser le choix de voie. L’ouverture du dossier seul ne doit modifier ni l’inventaire ni les visites.

Répéter l’approche après un long temps actif contrôlé : le marqueur, le radar et le pilote automatique doivent suivre le même ID. La position ancienne doit refuser le départ. Masquer l’onglet puis revenir : aucun rattrapage du temps absent ne doit déplacer le corps.

## Terrain, sauvegarde et retour

Confirmer une voie et vérifier que le journal possède un run avant la descente. Préparer l’abri puis rejoindre l’indice. Pour la voie haute, utiliser la grimpe et maintenir le saut pour quitter le support ; un saut bref conserve la hauteur courte du contrôleur existant.

Mettre en pause, conserver la sortie, puis la rouvrir : même corps, voie, temps de départ, configuration de terrain, position et observations. Consommer de l’énergie avant un checkpoint et vérifier son maintien après reprise. Une identité de run étrangère ou des munitions invalides doivent refuser le décodage.

Après les deux scans, revenir à la balise et embarquer. Le rapport doit être reçu une fois et la sortie active doit disparaître seulement après confirmation de l’écriture. Les compteurs de missions historiques, l’honneur et les marques restent ceux de la campagne d’entrée.

## Refus d’écriture

Faire échouer la confirmation de lecture après une écriture réussie dans un stockage de test. Vérifier que la candidature conservée ne peut pas être remplacée par une horloge ou un autre résultat. Réessayer la même opération : si les octets sont déjà présents, les relire et les confirmer sans deuxième départ ni deuxième rapport. Si une autre session a écrit entre-temps, conserver le refus et ne pas écraser cette campagne.

Faire échouer un checkpoint pendant la scène : la physique et l’horloge doivent se suspendre. Reprendre, suspendre, abandonner, modifier le sac, programmer un leurre et donner un ordre restent bloqués tant que le checkpoint n’est pas confirmé ; le bouton de réessai visible en haut conserve cette même scène. Échap/Start/B ne doivent pas contourner le refus. Plusieurs images, une perte de focus et la fin du chargement des assets ne doivent pas modifier le candidat ni relancer l’écriture en boucle. Répéter avec le tout premier checkpoint : le briefing affiche le réessai et garde ses boutons de départ désactivés jusqu’à confirmation. Un échec du rapport garde le même rapport à l’écran.

## Import et changement de campagne

Importer explicitement une archive plus ancienne du même propriétaire uniquement après fermeture confirmée de la sortie et de ses écritures. L’horloge doit prendre le temps de l’archive, sans conserver l’ancien ancrage monotone. Changer de propriétaire doit réinitialiser tous les ancrages de session ; aucun checkpoint d’un propriétaire précédent ne doit être envoyé après le remplacement.

## Images

Examiner les 26 cadres à 160, 44 et 32 pixels sur le fond réel de la carte. Préserver les anneaux de Nacre, les détails distinctifs des continents et les anciens portraits. Provoquer une erreur de chargement : l’image historique ou le symbole du type doit rester disponible, sans erreur JavaScript. Les accessoires de terrain doivent charger l’atlas entier aux dimensions déclarées et respecter les contacts au sol définis par leurs pivots.

Ces recettes décrivent le contrôle attendu. Leur présence dans ce document ne constitue pas un résultat d’exécution ; consulter les rapports et le suivi pour la couverture obtenue.
