# Bras absent avant reconstruction — qualification du 10 décembre 2026

## Résultat

Le bras réellement perdu est maintenant **omis avant le soin**, dès l’impact natif et après retour ou rechargement. Le soin gratuit installe ensuite les trois segments mécaniques du bras ; le second rechargement conserve cette reconstruction. Le parcours du vrai `GameClient` passe **21 contrôles sur 21**, sans exception JavaScript ni ressource absente.

Cette qualification porte sur la tête propre `ebc1d32e4098bba1f180e70c61dbadd885bad136` : correction applicative `9bcc315dd7b9e7b1e87e6886cd4e635b7d868de1`, suivie d’un ajustement de l’observateur de la recette. Les **175 tests ciblés** et le lint ciblé passent sur cette même tête. Le [reçu complet](../../production/player-prosthetics-visual-v1/missing-arms-20261210/verification.json) conserve les commandes, les journaux bruts, les empreintes et l’essai interrompu.

La composition ultérieure avec d’autres PR devra être qualifiée à sa propre tête. Aucun résultat de cette branche n’est transféré automatiquement à la version composée.

## Correction ciblée

La projection `PlayerProstheticsVisualV1` conserve le propriétaire, la version et la révision du dossier médical inspecté. Elle distingue désormais les bras mécaniques installés des bras absents sans prothèse active. Un tissu seulement blessé ou diminué reste visible ; une prothèse endommagée ne disparaît pas. Les dossiers étrangers, invalides ou d’une version inconnue ne produisent pas de projection.

Pendant la chasse, l’absence est dérivée du véritable événement `playerAnatomicalTraumaV1`, après validation de la mission, de la rencontre, du mode et de l’autorisation du parcours. Elle n’attend plus la transaction de retour pour apparaître. Le descripteur garde le propriétaire du dossier de départ ; il n’écrit ni l’apparence, ni un vêtement, ni le checkpoint. Les modes standard et assisté ne fabriquent pas de perte anatomique à partir de leur blessure grave. Le checkpoint natif restauré et le dossier médical rechargé rendent la même absence.

| Côté clinique | Os omis avant reconstruction | Segments mécaniques après soin |
| --- | --- | --- |
| Bras droit | `armBackUpper`, `armBackLower`, `handBack` | `upper-arm-back`, `forearm-back`, `hand-back` |
| Bras gauche | `armFrontUpper`, `armFrontLower`, `handFront` | `upper-arm-front`, `forearm-front`, `hand-front` |

Le retournement du chasseur conserve cette anatomie. Le DOM, la traversée Canvas et le rendu natif de chasse suppriment la peau, son motif, son filet et les mains de grip sur le membre absent. Le rendu natif ne peut plus réintroduire ce membre par son ancien sprite de corps complet. Les pièces attachées aux mêmes os — gantelet, boîtier, lames et arme de main — sont également omises. Les équipements d’épaule, de torse ou de ceinture gardent leur propre attache.

Les redessins de premier plan du corps modulaire passent par `redrawHandV1` : main mécanique si elle est installée, main source si elle existe, aucun dessin si elle manque. La lame de travail et les trophées portés vérifient leur main. Les illustrations existantes à deux mains du médicomp et des cordes sont omises tant qu’un grip manque ; aucune animation de substitution à une main n’est inventée.

Cette correction est visuelle : **les commandes, dégâts, munitions, dépenses et opérations du jeu ne sont pas modifiés**. Les banques de compagnons et des autres chasseurs ne reçoivent pas le dossier clinique du joueur.

## Parcours navigateur réellement joué

La seule initialisation de l’état du jeu est le checkpoint déclaré avant impact : risque sévère sélectionné, huit points de vie, un médicomp, zéro marque et aucune blessure. L’avancement préalable de campagne de cette fixture est déclaré ; il n’est pas présenté comme gagné en jouant.

1. Le vrai `GameClient` admet le checkpoint et le vrai Canvas dessine les deux bras intacts.
2. La frappe ciblée du Gardien dépense Second Wind et le médicomp ; l’événement natif inscrit le bras droit perdu.
3. L’observation des vrais appels `drawImage` constate que les sources de ce bras et de ses attaches ne sont plus dessinées, tandis que le bras opposé reste dessiné. La recette lit aussi les pixels du Canvas sans l’overlay de pause.
4. L’abandon natif produit un seul traumatisme et une seule tentative de mission, puis libère le sidecar de chasse.
5. L’acteur jouable du vaisseau affiche l’absence. Un premier rechargement complet conserve le dossier exact et la même absence ; aucun résident ne reçoit cette perte.
6. La marche et les portes réellement confirmées conduisent jusqu’au poste médical physique. Le panneau montre le bras absent et propose la reconstruction gratuite.
7. Le soin laisse la perte naturelle dans l’historique, ajoute le reçu médical et rétablit le bras mécanique sans perte de marques, d’honneur, de rang ou de considération culturelle.
8. Les trois segments mécaniques chargés remplacent les segments biologiques du même côté. Un second rechargement complet conserve le reçu et la reconstruction sur l’acteur du vaisseau ; le déplacement reprend.

L’observateur d’images ne change pas le rendu et ne fabrique pas d’événement. Il est arrêté après le constat d’impact et n’est pas réinstallé aux rechargements suivants.

### Captures relues

| Capture | Constat borné |
| --- | --- |
| [Canvas natif après impact](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/01a-missing-arm-native-canvas.png) | Pixels réels de la chasse, sans panneau de pause ; acteur à l’échelle de jeu. Le journal des sources complète cette vue de petite taille. |
| [Retour natif](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/02-native-return.png) | Diagnostic de perte du bras droit et accès aux soins gratuits. |
| [Absence après premier rechargement](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/02a-missing-arm-ship-after-reload.png) | Même membre omis sur l’acteur jouable du vaisseau. |
| [Avant soin](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/02b-missing-arm-at-physical-station.png) | Bras absent dans le panneau médical ; bras opposé conservé. |
| [Après soin](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/03-reconstructed-at-physical-station.png) | Bras mécanique gris sombre, sans doublon biologique. |
| [Après second rechargement](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/04-visible-reconstruction-after-reload.png) | Même reconstruction sur l’acteur en reprise de déplacement. |

Le septième PNG conserve le contexte de pause ; il n’est pas utilisé comme preuve anatomique. Cette relecture technique ne constitue pas une validation artistique humaine.

## Tests et liaison aux sources

| Vérification | Résultat exact | Portée |
| --- | --- | --- |
| [Tests comportementaux](../../production/player-prosthetics-visual-v1/missing-arms-20261210/checks/regression.txt) | 175/175, zéro échec, 58912.1574 ms | Clinique, persistance, combat anatomique, propriétaire, variantes, articulations, traversée et sept suites de rendu d’armes. Les 13 tests de projection clinique comprennent l’absence, les grips tardifs et le vrai point d’entrée Canvas. |
| [Lint ciblé](../../production/player-prosthetics-visual-v1/missing-arms-20261210/checks/lint-context.json) | Exit 0, aucun diagnostic | Projection, panneau médical, rig DOM, traversée, recette et test clinique. Pas une affirmation de lint global sur `GameClient`/`HuntCanvas`. |
| [Recette native complète](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/report.json) | 21/21, sept captures, zéro exception, zéro asset absent | Blessure réelle depuis la fixture déclarée, deux rechargements et traitement au poste physique. |
| [Binding des sources](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-02/source-binding.json) | 2 598 entrées, zéro divergence à la vérification locale | SHA256 de chaque entrée applicative et de contenu effectivement empaquetée. |

Rapport navigateur : `865cb39826e436f4456273f2e20634e190970eca539eb2b00831dca6c85af809`. Binding : `de7ce8fd922fb36cd13d5eba0c89bc841a39f8f2f20e180ae35449925882db28`. Le contexte des tests conserve la liste exacte des fichiers exécutés ; les imports des harnais Canvas désignent les vrais modules, sans remplacer la décision clinique par un stub.

La suite optionnelle `produced-arsenal-hunt-runtime.test.mjs` n’a pas pu démarrer : le blob de `production/modular-weapons-20261207/spec.json` n’était pas disponible dans ce checkout/cache sparse. Elle n’est pas comptée parmi les 175 succès. Aucune spécification de substitution n’a été créée.

## Essai incomplet conservé

Le [premier essai](../../production/player-prosthetics-visual-v1/missing-arms-20261210/native-clinical-01/report.json), sur `9bcc315dd`, a passé onze constats jusqu’à l’absence après rechargement. Chromium a ensuite interrompu la cible pendant la navigation vers l’infirmerie (`Target crashed`), sans exception JavaScript enregistrée. Il reste `passed: false` ; la cause précise du crash n’est pas établie.

L’ajustement suivant ne touche que la recette : observation bornée au premier document, arrêt après mesure, lecture directe des pixels Canvas. Les empreintes des 2 598 sources applicatives sont identiques entre les deux essais. Le PNG `01a` de l’essai interrompu était une capture de l’emplacement du Canvas recouverte par la pause ; seul le `01a` du second essai contient les pixels bruts attendus.

## Règles et limites conservées

Les soins réparateurs nécessaires restent gratuits. Une reconstruction élective exige toujours le consentement, le lieu autorisé et le coût prévu. La conséquence sociale est une convention **locale du clan**, avec l’exception Bad Blood existante ; aucune interdiction canonique universelle n’est affirmée.

La tranche reste limitée aux bras. Jambes, yeux et dessin artistique du moignon/cap restent ouverts. Aucun PNG supplémentaire n’a été fabriqué. Les six sources de la reconstruction restent l’adaptation originale `ref-12`, marquée `generated-unvalidated`, sans certification Bionic/Jotun ni fidélité 1:1.

Le host exécute le vrai `GameClient` avec React de production et le CSS PostCSS original, empaquetés par esbuild. Cette preuve ne qualifie pas Next, le routage serveur, le SSR, l’hydratation, un build global ou un déploiement. Les raccords d’inspection biomask, victoire V282 et les nouveautés PR318 appartiennent à la qualification séparée de la composition finale. Les autres hôtes non raccordés restent décrits dans le [README historique](../../production/player-prosthetics-visual-v1/README.md).

Le [précédent parcours de 15 contrôles](atelier-reconstruction-visible-v1-20261210.md) et ses limites restent datés et inchangés : son absence pré-soin n’est pas corrigée rétroactivement par le présent reçu.
