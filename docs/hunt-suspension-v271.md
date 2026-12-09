# V271 — geste de suspension au câble

## Défaut constaté et résultat

Dans la version de départ `30bd3639`, le corps montait vers son support pendant le rite `hang`, mais `describeHuntFieldWorkV112` ne traitait que le dépeçage et les prélèvements. Le chasseur ne tirait donc pas visiblement le câble.

Le module `app/game/systems/huntSuspensionPresentationV271.ts` décrit une prise du brin libre, deux tractions successives, puis le blocage de la suspension. La pose dépend exclusivement du temps de l'opération réelle. Le câble porteur déjà attaché au corps reste dessiné par son rendu existant ; le nouveau brin passe du même support aux deux paumes du chasseur, puis à une courte extrémité libre.

La petite pièce de guidage et le brin libre sont des dessins vectoriels adaptés au jeu. Ils ne constituent ni un nouvel objet d'inventaire, ni un équipement certifié identique à un accessoire du film, ni une simulation physique de corde. Le rite reste propriétaire de l'admission, de la durée, du poids, des obstacles, de l'interruption et de l'attachement final.

## Proportions et contacts

Le solveur applique les proportions sélectionnées avant de mesurer les segments. Le bassin descend légèrement et le torse accompagne l'effort ; les deux pieds conservent leurs positions et leurs orientations. Les jambes gardent le côté de flexion de leur anatomie d'origine. Les bras restent dans leur portée naturelle : ils saisissent le brin qui descend jusqu'à eux, sans chercher à atteindre directement le support en hauteur.

La main avant utilise `frame.anchors.handGrip`. La main arrière réutilise le socket canonique `canopyBackHandGripV112`. Le dessin prend ces positions après résolution, y compris pendant l'entrée et la sortie de pose, plutôt que des cibles théoriques. Les membres gardent leurs longueurs et les anciennes visées d'armes sont neutralisées pendant le geste.

La pose reprend exactement les matrices debout aux bornes de la présentation. En mouvements réduits, le chasseur conserve une prise stable pendant le levage au lieu de répéter les tractions. Le déplacement indispensable du corps suspendu reste géré par sa présentation existante.

## API et raccord

`describeHuntSuspensionV271` reçoit l'opération courante, le même cadavre, le support vivant identifié par `operation.supportId`, l'état du joueur et la durée du rite. Il renvoie `null` pour une action différente, un support absent ou inadapté, un corps déjà accroché/effacé, une identité divergente, une entrée non finie ou un joueur sans appui.

```ts
const suspension = describeHuntSuspensionV271({
  operation: state.huntRites.operation,
  corpse,
  support,
  player: state.player,
  duration: riteOperationSecondsV77("hang", corpse.sourceEnemyId),
  reducedMotion: state.reducedMotionV270,
});
```

`currentHuntSuspensionV271` dans `HuntCanvas.tsx` dérive cette présentation uniquement pour le joueur actif, hors état mort/terminé, à partir du véritable ennemi vaincu et du support structurel courant. Les règles réelles de suspension conservent leur autorité.

`solveHuntSuspensionRigV271(rigInput, suspension, retargetFrame?)` est raccordé dans la résolution des actions du joueur après le dépeçage/prélèvement. Le callback correspond à l'apparence effectivement chargée, comme pour le dépeçage et le médicomp. Aucun état de présentation supplémentaire n'entre dans la sauvegarde.

`drawHuntSuspensionV271(context, suspension, frame)` se dessine dans le calque du chasseur après le corps et l'armure ; les deux mains sont ensuite redessinées au premier plan, sur le modèle natif comme sur les variantes. Le rendu range temporairement l'arme, le bouclier et le trophée tenu, et les restitue lorsque l'opération cesse. Les façades de compagnons reçoivent `operation: null`. `huntSuspensionCableV271` expose les points exacts de la ligne pour les contrôles de raccord.

Le module n'appelle ni événement de son, ni attribution d'honneur, ni remise de trophée. Il ne fait jamais avancer le rite. Une pause, un nouveau dessin ou une restauration au même temps reconstruit la même pose. Le brin libre s'efface en fin de geste ; le câble porteur demeure sous l'autorité du corps confirmé.

## Vérification du module

```sh
node --experimental-strip-types --test --test-reporter=spec tests/hunt-suspension-presentation-v271.test.mjs
```

Sept scénarios vérifient les identités et conditions de présentation, les 76 anatomies présentes dans les deux orientations sur neuf phases, les matrices des pieds, les longueurs des segments, les deux tractions, le retour aux poses de repos, le miroir, la portée naturelle, la restauration, les visées résiduelles et le mode mouvements réduits. Le contrôle Canvas vérifie que la ligne passe par les deux paumes, préserve l'alpha parent et équilibre ses transformations.

## Raccord natif et preuves navigateur

Le fichier `tests/hunt-rituals-runtime-v270.test.mjs` passe ses **18 scénarios**, dont deux nouveaux consacrés au geste de suspension. Le parcours démarre les vrais rites de dépeçage, de portage puis de suspension. La pause arrête le temps et la pose ; les dégâts interrompent la prise sans attachement ni reçu. La restauration du registre par `restoreRitesRuntimeV77`, confrontée aux vrais acteurs et à la géométrie de la scène, reprend exactement les mêmes prises. L'opération conserve sa durée de 2,5 secondes et n'accorde qu'un reçu `hang`, avec un seul acteur et un seul corps. Le test vérifie les inventaires, trophées et honneur inchangés. Cette restauration ciblée du registre ne prétend pas simuler un chargement de campagne complet avec une carte arbitrairement déplacée.

Le contrôle des calques couvre le modèle natif et les variantes `series03-bone-shield-spear` et `series03-gold-trophy-red-cape`, dans les deux orientations. Il observe les appels Canvas réels : le brin part du support, passe par les deux paumes résolues, se dessine devant l'armure et derrière les deux mains ; les accessoires reviennent après interruption. Le cas voisin de support déplacé conserve ensemble le câble, le corps et l'ancrage sauvegardé, sans nouvelle date de suspension ni nouveau reçu.

Le runner existant reçoit une destination différente pour préserver les preuves V270 :

```sh
HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v271/qa \
CHROMIUM_PATH=/tmp/chromium node scripts/qa-hunt-feedback-v270.mjs
```

La passe V271 finale, refaite après réconciliation avec la base optiques/camouflage `1d5e4a0c` dans le merge `25d8171b`, comporte **17 contrôles réussis, 114 ressources effectivement chargées et 618 fichiers source empreintés**, avec zéro ressource manquante, zéro erreur navigateur et zéro empreinte périmée au contrôle qui suit la capture. Le composite conserve l'étendue nécessaire au guide tout en utilisant désormais l'amplitude réelle de la transition partielle ; seule la planche de décamouflage change visuellement par rapport à la passe préliminaire. Les nouvelles planches ont été inspectées visuellement :

- `native-hauling-sequence.png` : six phases admises par les règles, prise du brin, deux tractions, montée du corps et attache confirmée.
- `custom-hauling-left.png` : même parcours vers la gauche sur l'anatomie osseuse ; bouclier rangé pendant le geste puis restitué.
- `hauling-reduced-motion.png` : prise stable pendant le déplacement indispensable du corps.
- `lateral-hauling-during-decloak.png` : rendu complet par `renderGame`, pendant la transition réelle de camouflage, pour deux crochets latéraux.
- `medicomp-return-and-stow.png` : les instants exacts 1,64 et 1,82 seconde du traitement réel, avec pince rendue au tiroir avant sa fermeture. La charge et le cri douloureux restent uniques.

Les autres planches du même dossier revérifient le corps suspendu, les trophées articulés, les prélèvements, les anatomies personnalisées et les fluides avec les sources finales de ce lot. Elles ne remplacent ni une partie complète de campagne, ni une mesure de performances, ni une certification de fidélité au film.

## Cas de sortie du camouflage

La revue a identifié un défaut de composition indépendant des prises : pendant les 0,64 seconde de décamouflage classique, le tampon du chasseur pouvait couper le brin avant un support admis très latéral. `HuntCanvas.tsx` agrandit désormais les limites de ce tampon jusqu'à l'ancre, avec quatre pixels de marge autour du guide.

Le cas contrôlé prend un joueur sur une plateforme, un support à `(450, 858)`, puis son miroir à `(750, 858)`. Après 0,25 seconde de sortie de camouflage, la quantité de camouflage vaut environ `0.6614456` et le guide se trouve 19,2 pixels au-delà de l'ancienne limite. Le navigateur lit les pixels des **vrais trois tampons** produits par `compositeHunterCloak` : leur fenêtre de 9 × 9 pixels autour du guide contient respectivement **53 / 53 / 69** pixels alpha à droite et **57 / 57 / 71** à gauche. Le câble reste donc présent jusque dans ce guide, au lieu de s'arrêter au bord du personnage. Le test natif dédié `tests/hunt-suspension-cloak-v271.test.mjs` contrôle aussi les deux orientations et les transformations du Canvas.

Le guide local de développement, les modules voisins et la documentation TypeScript du Next installé ont été lus. Les références externes épinglées `custom-engines.md` et `game-feel/SKILL.md` sont restées inaccessibles lors de cette passe ; elles ne sont pas déclarées consultées avec succès.
