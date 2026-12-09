# V277 — continuité du portage, visibilité des suspensions et mémoire sonore

Cette passe poursuit V276 (`16c05dc941aa4b8bcd0e7367a39f794fac069699`) sur la branche de la PR #290. Elle corrige quatre raccords observés dans les systèmes déjà utilisés par la chasse. Les corps, leurs supports, les prélèvements et les enregistrements vocaux restent attachés à leurs véritables sources.

## Corps porté : suivre le mouvement du chasseur

Le portage affectait directement la position du corps à une ancre située à 38 unités de chaque côté du joueur. Un changement d’orientation déplaçait donc cette ancre de 76 unités en un seul pas. La reproduction native montre un déplacement du corps de **−74,859 unités** alors que le joueur avance encore de **+1,141 unité** par inertie. La prise initiale provoquait également un saut de 34 unités dans cette scène.

Le nouveau helper `stepCarcassTransportV277` fait suivre cette ancre au véritable acteur, à **360 unités monde par seconde maximum**, soit **6 unités par pas à 60 Hz**. Le transfert entre deux côtés immobiles prend environ 0,21 seconde. Il ne crée ni ressort, ni horloge persistée, ni doublure visuelle.

Seul le premier passage de `syncCarcassTransportV112` dans la simulation reçoit le temps écoulé. Les synchronisations du menu et de fin de rite utilisent zéro : elles peuvent réconcilier un support, mais ne déplacent pas une seconde fois le corps. Le registre continue de suivre exactement le même acteur.

La destination complète doit rester accessible, même lors d’une synchronisation sans temps. Un mur entre la carcasse et la prise libère donc le portage immédiatement. Le point intermédiaire est également contrôlé avec les dimensions du corps, afin de conserver les collisions avec un mur ou un surplomb. Le saut, les dégâts et l’escalade conservent leurs conditions de dépôt.

Les quatre nouvelles régressions couvrent la prise, le demi-tour avec inertie, les synchronisations répétées, la pause, les obstacles, le saut, la récupération et le crâne déjà prélevé. Les anciennes régressions de collision restent exécutées. Voir les [preuves de portage](../production/hunt-feedback-v277/checks/carcass-transport-notes.md).

## Corps suspendu : ordre de dessin et obstacles

Le chasseur pouvait masquer presque entièrement la carcasse lorsqu’il terminait sous le crochet. Le rendu distingue désormais deux passages : les corps au sol, portés ou en cours de hissage restent derrière le chasseur ; les corps réellement attachés passent devant lui, avant les véritables occludeurs de décor.

Pendant un dépeçage ou un prélèvement visant ce corps, celui-ci reste derrière les mains, la lame et le trophée du composite existant. Les gestes ne sont pas redessinés en dehors du camouflage. La sélection du passage ne déplace ni le crochet, ni l’acteur, ni la pose suspendue.

Un découpage visuel soustrait les plateformes solides et les couvertures intactes du corps et de son câble. Les obstacles qui se chevauchent sont soustraits successivement pour conserver leur union. Les éléments d’escalade ne servent pas de masque : le tronc utilisé comme support ne fait pas disparaître artificiellement sa propre suspension.

Dans la scène témoin, les pixels du corps encore visibles après superposition passent de **54 à 404 vers la droite**, et de **76 à 409 vers la gauche**. Le câble ne perd pas de visibilité. Ces chiffres décrivent ces cadres précis ; ils ne sont pas une mesure générale de qualité artistique. Les deux extractions, avec leurs véritables orientations de travail, et le dépeçage restent **identiques pixel par pixel** à V276. Les contrôles d’obstacles retirent 193 pixels concernés, sans laisser de pixel dans l’union des solides ni changer l’extérieur.

Le marqueur du trophée secondaire « plaque d’unité » peut encore encombrer cette zone. Il est conservé dans les captures et n’a pas été supprimé pour améliorer artificiellement la comparaison. Voir les [comparaisons et limites visuelles](../production/hunt-feedback-v277/visibility/README.md).

## Sang : appliquer une préférence de mouvement qui change en cours de chasse

L’émission connaissait déjà le mode de mouvement réduit, mais une goutte créée auparavant continuait sa trajectoire après activation de la préférence. Le monde transmis à `stepHuntBloodV270` fournit maintenant la préférence courante.

Une particule encore en vol s’arrête à son point actuel, perd sa vitesse et conserve au maximum **0,22 seconde** de durée restante. Sa durée de référence n’est pas remise à zéro, ce qui évite de raviver son opacité. Désactiver ensuite la préférence ne relance pas cette ancienne trajectoire ; les nouvelles émissions peuvent reprendre leur mouvement normal.

Un dépôt déjà attaché continue de suivre sa véritable surface. Si celle-ci disparaît en mode réduit, le dépôt s’efface brièvement sur place. La pause ne fait avancer ni position, ni âge, ni durée de vie. Trois nouvelles régressions couvrent ces transitions, dont le véritable `stepGame`, puis le parcours monté reproduit un changement de `prefers-reduced-motion` sur un jet initialement mobile.

## Biomasque : garder le résultat d’une écoute terminée

Après la fin réelle d’un fichier audio, choisir une autre phrase ou un autre mode de restitution appelait `stop()` et remplaçait l’état terminé par une interruption. La reproduction avec les MP3 originaux faisait disparaître le statut mémorisé et modifiait **69 des 72 colonnes** de l’aperçu complet. Le même chemin pouvait couper l’analyse après fin du signal.

`stop()` conserve maintenant les états terminaux `ended` et `failed`. La prochaine sélection ne réécrit donc plus le résultat de la lecture précédente. L’aperçu et le statut restent explicitement associés à cette ancienne source jusqu’à une nouvelle lecture. Une session encore active ou en pause est toujours interrompue par un changement de choix.

Les huit nouveaux parcours vérifient capture et restitution terminées, changement de phrase, analyse, interruption active ou en pause, échec puis nouvelle source, ainsi que l’affichage réduit et muet à 390 pixels. Trois parcours V274 de récupération réseau et changement de source sont également rejoués. Voir le [rapport audio](../production/hunt-feedback-v277/biomask/README.md).

## Vérification finale

| Contrôle | Résultat et portée |
| --- | --- |
| Tests ciblés | **149/149 dans 19 fichiers**, zéro échec, annulation ou test ignoré. |
| TypeScript strict | **5 fichiers de production**, **867 sources résolues**, zéro diagnostic ou cible omise. |
| ESLint | **14 fichiers**, zéro erreur ; un avertissement préexistant sur la vignette `img` de la banque vocale. |
| HuntCanvas réellement monté | **9/9 contrôles**, **152 ressources natives**, **16 captures**, zéro ressource manquante, erreur de page/HTTP ou crash. |
| Comparaison native du rendu | **13/13 contrôles**, **65 ressources**, même support et même pose ; orientations effectives des extractions vérifiées. |
| Biomasque dans Chromium | **8 nouveaux parcours + 3 régressions**, MP3 originaux ; zéro erreur JavaScript de page ou ressource locale manquante. Les HTTP 503 sont intentionnels. |

Le parcours monté final utilise les véritables boutons, le clavier et le `requestAnimationFrame` du composant. Il franchit le briefing, le soin avec pause/reprise et interruption, la préférence de mouvement, l’analyse, le dépeçage, le prélèvement du crâne, le demi-tour en portage, la suspension, la disparition/restauration du support, la réattache et l’éloignement du joueur. Il conserve un corps, un spécimen et un seul reçu de suspension.

Le cri du médicomp est émis par le système vocal synthétisé de production et observé dans un véritable `AudioContext`, avec un signal RMS non nul. Il n’est pas présenté comme un échantillon vocal extrait du film.

### Tentatives et corrections de recette conservées

- Le premier contrôle consolidé avait 144 réussites sur 149. Cinq tests V275 de réattache comptaient sur la téléportation du portage, après un détachement dont la gravité n’avait pas encore avancé. Leur préparation laisse maintenant les ticks natifs rejoindre la prise, avec une limite de temps et des assertions d’ancre. Les gardes et les reçus restent inchangés. La passe finale complète réussit ensuite ses 149 tests.
- Le premier parcours monté réussissait ses neuf contrôles, mais précédait le renforcement de la garde de portage sur la destination complète. Sa source exacte est archivée ; **seul attempt02 constitue la preuve montée finale**. Les deux nombres ne s’additionnent pas.
- Les comparaisons visuelles conservent les essais de préparation : chargement trop large d’assets lointains, attente trop forte d’identité lorsque le marqueur de butin chevauche le corps, puis vérification insuffisante de l’orientation réelle de l’extraction gauche. **Attempt04 est la comparaison finale**.
- Les échecs avant correction du sang et du lecteur, les rapports intermédiaires et leurs sources archivées restent disponibles. Les preuves historiques V275 et V276 sont intactes.

## Portée et publication

La recette montée utilise Chromium avec `--disable-accelerated-2d-canvas`, comme la passe V276 réussie. Aucun cache de rendu ni paramètre de contexte Canvas n’est ajouté au jeu. Le bootstrap de test omet uniquement l’import de compilation Tailwind absent du cache de dépendances ; il conserve les styles natifs disponibles. La cause des crashs historiques V275 reste indéterminée.

La rencontre est contrôlée : terrain dégagé, état de santé initial et proie introduite puis vaincue par le chemin natif de dégâts. Ces preuves ne constituent ni un parcours complet de campagne, ni un build de production, ni un benchmark, ni une validation artistique humaine ou une fidélité film image par image.

La publication avance la branche de la PR #290 avec contrôle de sa tête, sans réécriture forcée. La base `main` et le statut de brouillon restent conservés ; la réconciliation du conflit d’intégration appartient au chantier parallèle. Aucun déploiement n’est déclaré.

- [Commandes, captures et rapports](../production/hunt-feedback-v277/README.md)
- [Vérification de cohérence](../production/hunt-feedback-v277/verification.json)
- [Manifeste des preuves](../production/hunt-feedback-v277/evidence-manifest.json)
