# Abordage V17 — dangers atmosphériques et protection du captif

## Point de reprise

Ce lot reprend la PR [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) depuis son dernier état conservé, le commit V16 `1fb989279a93e86fadc93b76b4f3b93299e5996b`. La branche de travail isolée est `feature/ship-boarding-hazards-v17-20261209` ; la publication cible la branche existante de la PR, `feature/ship-boarding-sabotage-escape-v2-20261207`.

L’ancien fil annonçait une V17 et neuf images, sans publication correspondante retrouvée. Ces fichiers et preuves n’ont pas été retrouvés dans les copies disponibles. Le présent lot reconstruit les ajouts utiles depuis V16, avec de nouvelles ressources et de nouvelles preuves. Le décompte historique annoncé de 404 tests n’est pas repris comme une qualification de ces fichiers.

Les dégâts persistants après désarmement du réacteur étaient déjà implémentés dans `shipBoardingNativeSystemsV13.ts` et appliqués dans `HuntCanvas.tsx`. V17 rend leur état visible, ajoute la protection du captif et vérifie leur reprise ; il ne revendique pas la création de toute la mécanique de pression.

## Comportement relié au jeu

### Compartiments dangereux

`shipBoardingAtmosphereV17.ts` lit les brèches non isolées de la session native. Les intervalles en progression inverse sont convertis vers les coordonnées de la coque originale. La zone dessinée couvre toute la hauteur du compartiment, puisque les règles de pression existantes ne rendent pas les passerelles hautes automatiquement sûres.

`shipBoardingArtV17.ts` compose les effets de dépressurisation, incendie ou fuite cryogénique derrière les acteurs et les commandes. Les textures restent dans les vraies limites de la zone. Le désarmement du réacteur conserve les effets des fuites ouvertes ; la fermeture effective de la vanne ou du sas les retire. La position et l’opacité sont calculées depuis `state.elapsed`, pas depuis une horloge murale. La pause immobilise ainsi la présentation avec la simulation ; les mouvements réduits conservent une image statique.

L’HUD affiche la réserve respiratoire, le nombre de compartiments encore dangereux, le type de fuite, l’exposition en cours et la direction de la vanne la plus proche. Après désarmement, il prévient que les fuites n’ont pas été fermées. Après isolation, il distingue la zone sécurisée de la récupération de la réserve respiratoire. Les indications de vanne reprennent la portée et l’approche du réducteur natif ; l’altitude correcte et le maintien restent nécessaires à l’interaction.

Aucun réducteur supplémentaire n’applique des dégâts. Les blessures, l’oxygène, les fractions restantes et la fermeture du sas gardent leurs propriétaires existants.

### Réaction du captif aux tirs

`shipBoardingProtectionV17.ts` produit une intention à partir des projectiles hostiles actuels, des adversaires vivants observés, des obstacles intacts et des dangers actifs. Un captif libéré et posé sur un support peut rejoindre un abri proche sur le même pont. La décision refuse un couvert brisé, un passage interrompu, un détour non disponible dans le graphe V16 et une destination exposée à un danger connu.

Le déplacement passe par `stepBoardingCaptivesV10` et le solveur natif à sa vitesse existante. Il ne téléporte pas le captif. Le statut `shelter` décrit une interception géométrique de la trajectoire observée, sans modifier la santé ni le collider de 48 × 94 unités. Une caisse peut arrêter un tir au torse alors qu’un tir passant au-dessus atteint toujours la tête. Si aucun couvert utilisable n’existe, l’intention `brace` conserve le suivi ordinaire ; elle ne bloque pas arbitrairement l’escorte.

Deux poses de protection sont choisies lorsque le captif original est immobile, posé au sol et réagit à une menace. Les autres poses V16, l’affichage du captif porté devant le chasseur et le repli visuel en cas de texture absente restent disponibles. Les poses ne changent aucune collision. Le retour normal du suivi ne dépend d’aucun nouveau chronomètre ni champ de sauvegarde.

La perception peut utiliser un ennemi vu par le chasseur proche seulement si le chasseur et le captif gardent eux-mêmes un contact visuel. La revue a trouvé puis corrigé une propagation incorrecte de cette information à travers une cloison opaque. Un test reproduit la cloison et vérifie chacune des lignes de vue ; le maintien à couvert derrière une caisse basse reste vérifié sur 80 images.

## Ressources effectivement produites

Le [dossier artistique V17](../production/ship-boarding-v2-20261207/art-v17/README.md) conserve les cinq prompts complets, la référence d’identité, les sorties et les mesures.

| PNG | Usage en jeu | Dimensions |
| --- | --- | --- |
| `captive-brace-01.png` | Première pose debout de protection | 1024 × 1536 |
| `captive-brace-02.png` | Seconde pose debout de protection | 1024 × 1536 |
| `breach-vacuum.png` | Dépressurisation, condensation et petites particules | 1536 × 1024 |
| `breach-fire.png` | Flammes, braises et fumée | 1254 × 1254 |
| `breach-cryo.png` | Brume froide et cristaux épars | 1536 × 1024 |

Les deux poses reprennent le captif original V16 et sa combinaison gris sauge. Elles ne représentent pas un personnage canonique d’un film. Les trois VFX sont des textures composées par le moteur ; ils ne sont pas présentés comme des cycles complets dessinés image par image. Les cinq fichiers totalisent 7 309 484 octets, sans recompression ni retouche de l’alpha.

Les bornes alpha sont mesurées au seuil strictement supérieur à 8/255. Chaque PNG contient des pixels visibles et totalement transparents, sans pixel visible coupé sur les quatre bords. Les pivots et l’échelle de référence sont enregistrés dans `app/game/data/shipBoardingArtV17.json`. Le statut reste **`pending-human-review`**. Un chargement réussi et des contrôles d’alpha n’établissent pas une fidélité artistique 1:1.

## Sauvegarde et responsabilités

Le format d’archive V14 version 3 reste inchangé. La protection est recalculée depuis les corps, tirs et obstacles restaurés ; aucun état tactique caché n’est enregistré. Les métadonnées graphiques ne sont pas placées dans les sauvegardes.

Le test de reprise exécute `makeGameState`, la résolution réelle du trophée et sa présentation, l’armement puis le désarmement natifs, `persistencePayloadFor`, `captureShipBoardingNativeResumeV14`, `deserializeActiveHuntCheckpoint` et `restoreCheckpoint`. Pour chaque méthode de sabotage, une archive est capturée entre deux seuils de dégâts entiers, puis l’état original et l’état restauré sont comparés pendant 60 pas. Les blessures et fractions du chasseur, des acolytes et du captif restent identiques. Une vanne isolée est vérifiée pendant 90 pas supplémentaires après reprise.

Le premier essai isolé de cette fixture conservait la pose de victoire du trophée, qui suspend volontairement les dégâts au joueur. La fixture a été corrigée pour terminer cette présentation avec `stepTrophyVictory` avant les pas isolés d’atmosphère. Les assertions sur les dégâts sont restées strictes ; aucun comportement de production n’a été modifié pour faire passer le test.

## Vérification

Les journaux, captures, empreintes et limites des contrôles exécutés sont regroupés dans [qa-v17](../production/ship-boarding-v2-20261207/qa-v17/README.md). Les preuves V12 à V16 restent inchangées.

Passe ciblée finale : **22/22 tests**, aucun échec, ignoré ou annulé, avec :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/ship-boarding-atmosphere-v17.test.mjs \
  tests/ship-boarding-protection-v17.test.mjs \
  tests/ship-boarding-hazard-resume-v17.test.mjs
```

Les 22 tests comprennent cinq contrôles d’atmosphère/rendu/ressources, treize comportements de protection et quatre parcours de sauvegarde native. La première passe comportait 21 tests réussis ; le test ajouté pendant la revue a d’abord échoué sur le partage de perception à travers une cloison, puis réussi après la correction. Les tests de rendu avec un contexte instrumenté ne remplacent pas la capture du navigateur.

La passe intégrée réunit **354/354 tests dans 29 fichiers**, dont ces 22 tests V17, sans échec, ignoré ou annulé. Le lint strict réussit sur les onze fichiers TS/TSX/MJS modifiés, y compris le Canvas. `npm run typecheck` termine avec le code 0 et aucun diagnostic TypeScript sur le `tsconfig.json` du jeu. Les journaux, commandes et parcours navigateur sont consignés dans le dossier de qualification final.

Le parcours final sous Chromium 158 en rendu logiciel réussit **4/4 groupes**, avec **12 captures**, les cinq textures V17 réellement dessinées et aucune erreur JavaScript/console de la page, requête échouée ou ressource manquante. Les 24 empreintes de sources du parcours restent identiques. Le navigateur part sans acolytes et observe le chasseur ainsi que le captif ; les tests Node V3 vérifient séparément les deux acolytes et leurs fractions de dégâts.

Les trois avaries persistent après le vrai désarmement et cessent après isolation des vannes. Le captif conserve 60 PV derrière la caisse sur le tir au torse, passe à 43 PV sur le tir à la tête, puis à 26 PV lorsqu’un tir l’atteint pendant son approche du couvert. Cette approche mesure 17,25 unités en 0,15 s, à sa vitesse native de 115 unités/s ; le point de reprise final accepte le corps blessé exact. La capture 05 montre réellement la pose défensive ; les captures 04 et 07, acquises après résolution du tir, servent seulement de contexte. Les traces temporelles prouvent le déplacement.

Le contrôle natif d’instrumentation demandé par la CI réussit également les deux issues succès/repli, chacune sur 471 images simulées. Il reste séparé des quatre groupes navigateur. Les deux essais navigateur antérieurs sont conservés : un arrêt du renderer de cause inconnue, puis un refus correct d’une position de fixture modifiée pendant la pause avant sa reprojection native. La préparation finale utilise de vrais pas actifs, sans assouplissement de la sauvegarde.

Le workflow `.github/workflows/ship-boarding-v2.yml` inclut les trois nouvelles suites, les modules et fixtures V17, le catalogue et les images dans son checkout restreint. Le typage global et la CI distante sont des résultats séparés de la qualification locale.

## Portée et manques conservés

Ce lot ne termine pas tous les systèmes d’abordage. Les transports mobiles et ascenseurs dynamiques, les écoutilles mobiles, une tactique complète de tirs de couverture des acolytes, les réacteurs détaillés par classe, les coques détruites, les tourelles articulées et la séquence extérieure complète restent à réaliser. Pour le captif, une libération animée complète, un cycle de panique et une mort dédiée restent ouverts dans le manifeste.

La perception et les couverts sont vérifiés dans des scénarios définis ; aucune campagne complète ni qualification manette/tactile n’est déduite des essais clavier/souris. Le rendu logiciel utilisé pour le navigateur ne constitue pas un benchmark GPU. Les réglages de pression préexistants, l’attribution des sauvetages, la transaction campagne et les droits de prise ne sont pas remplacés par ce lot.

La PR est conservée en brouillon. Une publication de ses fichiers ne vaut ni fusion dans `main`, ni déploiement Vercel, ni approbation artistique humaine.

## Références de méthode

Le [guide du projet](GAMEDEV_AGENT_GUIDE.md), les contrats V13 à V16 et les références épinglées [custom-engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md) et [game-feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md) encadrent la séparation entre simulation, présentation et preuves. Le captif et ces avaries appartiennent aux créations originales du projet. Aucune coutume universelle yautja ni récompense morale nouvelle n’est introduite par cette réaction de survie.
