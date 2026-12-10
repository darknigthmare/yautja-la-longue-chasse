# Profil biomécanique monté — intégration et revue

Suite du 6 décembre 2026, sur la branche de la PR 260, après la base `6233a9b826bc65370723bf92f56c7c5144b37f87`.

## Résultat et périmètre

Le cavalier `series02-biomech-rider` possède une vue montée en trois quarts droite. Huit découpes propriétaires remplacent ensemble la tête, les dreads, le torse, le bassin, le harnais, la ceinture et les deux épaulières. Les références et les recettes de découpe sont documentées dans `../biomech/README.md`.

Les identifiants de pièces et leur propriétaire restent ceux de la collection. Les bras, jambes, mains en prise, armes et pieds proviennent toujours des pièces sélectionnées. Le canon conserve ses supports articulés et suit la nouvelle attache de l’épaule ; les armes rangées conservent leur modèle et leur état.

Les six gabarits natifs et le cavalier rhino gardent leur vue corporelle existante. Les 78 nouvelles découpes d’accessoires natives sont un lot distinct, décrit dans `../native-accessories/README.md`. Elles ne constituent pas une nouvelle perspective des six corps.

## Contrats de rendu

| Situation | Comportement |
| --- | --- |
| Profil propriétaire complet, avec les pièces correspondantes | Vue montée en trois quarts après installation en selle. |
| Harnais, ceinture ou épaulières retirés | Les pièces retirées restent absentes ; aucune pièce n’est réintroduite par le profil. |
| Pièce critique empruntée, notamment plastron rhino ou masque Falmer | Le personnage conserve sa vue d’origine complète et sa sélection exacte. |
| Profil incomplet, mauvais propriétaire, mise à l’échelle non uniforme ou repères invalides | Le compilateur refuse l’ensemble du profil. |
| Image de profil momentanément indisponible | La composition propose une reprise du chargement ; les réglages restent conservés. |
| Personnage à pied | Image et squelette d’origine exacts. |

Le helper `app/game/mountedBodyProfiles.ts` applique les matrices inverses du master low-A. Il ne fléchit pas une seconde fois un personnage déjà assis. Seules les translations locales du cou, des épaules et des attaches de hanches changent avec la projection. Le support du canon suit le même déplacement que l’épaule proche. Les translations locales des coudes, poignets, genoux et chevilles restent strictement conservées.

Le coude éloigné adopte la branche qui descend le long du corps. Les deux solutions IK se rejoignent par une extension réelle au début de la montée : maximum à 3 % du trajet, raccord terminé à 6 %, avant que les doigts ferment la prise. La cible de la main suit cette courte approche. Les longueurs ne changent pas. La descente parcourt la même fonction en sens inverse.

Le dessin d’origine et le nouveau profil sont mélangés avec un poids continu entre 62 % et 100 % d’installation. Les attaches suivent le même poids. Les coordonnées autour de 0, 3 %, 6 %, 62 % et 100 % sont contrôlées ; aucune branche n’est commutée au seuil de changement d’image.

Chaque paire de vues est composée dans un groupe isolé au z-index de sa pièce. Le poids s’applique aux deux surfaces rendues, puis `plus-lighter` additionne leurs couleurs prémultipliées. Ce groupe conserve l’alpha prévu par les sources sans additionner les couleurs du bras, de l’armure ou de la monture voisins. Les vues uniques à pied et en selle gardent leur chemin de dessin habituel.

## Preuves finales

Les dossiers `first-pass`, `alternate-ik-review`, `second-pass`, `continuity-review` et `alpha-review` conservent les étapes de diagnostic. Ils ne remplacent pas les rapports finaux. Les premiers contrôles ont permis de détecter un sélecteur ambigu, un effet d’arrondi raster entre les deux colonnes et la perte d’alpha du premier fondu source-over. `alpha-review/source-over-before.png` conserve une capture représentative de ce dernier défaut, accompagnée des rapports antérieurs ; les 110 captures d’animation n’ont pas été dupliquées pour l’archiver.

- `final-profile/profile-report.json` : comparaison A/B avec le composant de production, 9 contrôles, 120 combinaisons image/sens, 20 captures. Les 60 images réelles sont parcourues sur les deux montures avec le propriétaire biomécanique. Retrait, emprunt, Falmer, rechargement de sauvegarde, reprise d’image manquante, seuils de transition et alpha du fondu sont contrôlés.
- `final-animation/report.json` : 47 contrôles du parcours des ateliers et de la chevauchée V156, états des armes rangées, actions, pause, transitions et mouvement réduit ; 110 PNG et 5 GIF. La séquence montée/descente contient 54 captures avec une horloge suspendue entre les images. Les contrôles imposent des positions intermédiaires distinctes et un déplacement d’assise maximal de 0,1 par pas de 50 ms.
- Les deux rapports contiennent les empreintes des fichiers runtime, du manifeste et des huit PNG au début et à la fin de leur exécution. Une source modifiée pendant la vérification invalide le passage.
- `tests/mounted-body-profiles.test.mjs`, `tests/mounted-hunter-animations.test.mjs` et `tests/mounted-grip-hands.test.mjs` : 24 tests passés avec les images réelles. Ils vérifient notamment les points de prise peints, les longueurs de membres, les matrices source, l’extension réelle et la réversibilité du trajet.

Le contrôle pixel utilise le vrai renderer et garde les deux mêmes surfaces de peinture pour les sources et le milieu du fondu. Le masque comprend les intérieurs dont l’alpha observé atteint au moins 252/255 dans les deux vues, puis retire une frange de deux pixels. Il compare la réponse du milieu aux fonds clair, sombre et coloré à la moyenne des réponses des sources, avec une tolérance de quantification de 2/255. La transparence déjà présente dans les PNG est conservée. Le témoin négatif réactive source-over et doit retrouver une fuite d’au moins 40/255 sur ce même masque ; une simple vérification des styles CSS ne suffirait pas.

Mesure finale : 2 786 pixels intérieurs communs. La réponse maximale au fond vaut 1/255, pour une valeur attendue pouvant atteindre 1,5/255 d’après les sources. L’écart maximal à la réponse attendue vaut 1,5/255 ; celui du fond coloré vaut 1,083/255 et celui de la couleur prémultipliée 1,5/255. Le témoin source-over détecte le défaut sur les 2 786 pixels du masque.

### Captures à ouvrir

- `final-profile/biomech-idle-right-cannon-before-after.png` : même image de monture, même caméra, même sélection ; tête et torse orientés, bras éloigné abaissé.
- `final-profile/biomech-attack-03-cannon-before-after.png` et `biomech-hurt-03-cannon-before-after.png` : raccords et dégagement du canon aux réactions fortes.
- `final-profile/biomech-removed-equipment-before-after.png` : torse et épaules sans leur équipement ; pas de trou au raccord du bras proche.
- `final-profile/biomech-stowed-before-after.png` : identité du bâton et du disque rangés.
- `final-profile/on-foot-original.png` et `on-foot-profile-enabled.png` : captures au même emplacement écran, fichiers identiques bit à bit.
- `final-animation/series02-biomech-rider-mounted-walk.gif` et `series02-biomech-rider-mounted-run.gif` : six images par cycle, assemblées depuis les captures du composant réel.
- `final-animation/series02-biomech-rider-mounted-mount-dismount.gif` : descente puis installation via les boutons et l’horloge réels de l’atelier. L’horloge est suspendue entre les captures, pour que leur coût ne fasse pas sauter les positions intermédiaires.

## Commandes de vérification

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/mounted-body-profiles.test.mjs tests/mounted-hunter-animations.test.mjs tests/mounted-grip-hands.test.mjs

MOUNT_PROFILE_QA_OUTPUT=production/mounted-perspective-20261206/pose/final-profile node scripts/qa-mounted-body-profiles.mjs

MOUNT_QA_OUTPUT=production/mounted-perspective-20261206/pose/final-animation MOUNT_QA_BODIES=selected MOUNT_QA_RECORD_GIF=1 MOUNT_QA_GIF_CLIPS=walk,run MOUNT_QA_GIF_TRANSITIONS=1 node scripts/qa-mounted-hunter-animations.mjs
```

Le navigateur peut être fourni par `USER_VARIANTS_CHROMIUM_PATH` ou `USER_VARIANTS_BROWSER_PROVIDER`. Dans cette session, le fournisseur Chromium disponible sous `browser-tools/node_modules/@sparticuz/chromium/build/index.js` a été utilisé.

## Revue visuelle et limites

La revue des captures équipées et sans équipement montre le visage et le buste orientés vers la monture, des épaulières raccordées, les doigts fermés sur les prises, un canon dégagé du cou et une continuité du bassin. L’autre solution du coude éloigné évite le segment horizontal entre le buste et le cou de la monture observé au premier passage.

Le statut artistique reste `generated-unvalidated`. Cette production améliore la projection et le placement ; les contrôles géométriques et navigateur ne certifient pas une fidélité artistique 1:1 à la référence. Le mélange de deux vues pendant l’installation est un fondu de sprites, pas une rotation volumique du personnage. Aucun profil rhino ou natif inédit n’est annoncé par ce lot.
