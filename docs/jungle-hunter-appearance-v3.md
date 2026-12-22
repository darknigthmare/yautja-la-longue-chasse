# Jungle Hunter — identité commune et sprites indépendants V3

État du 11 décembre 2026. Base de travail : `b897c8e2bb91bd59cf7956787c90b190a81ce984`.

## But et distinction des identités

Chaque vue doit lire les mêmes choix d'apparence et d'équipement pour un individu.
Chaque dessin garde son propre fichier, ses dimensions et sa révision. Changer une
couleur ne crée pas un nouveau personnage ; redessiner un profil ne change pas
l'identifiant de la pièce équipée.

| Identité | Source / rôle |
| --- | --- |
| `actorInstanceId` | Individu joueur ou PNJ, distinct d'un autre individu portant le même preset. Contrat `systems/hunterAppearanceIdentityV3.ts`. |
| `appearanceProfileId` | Profil d'apparence du porteur. Ne remplace pas les tenues par mode existantes. |
| `character.yautja.jungle_hunter` | Référence de design existante dans `alienBaseYautjaBindingsV1.ts`. Ce n'est pas une identité de sauvegarde ou de PNJ. |
| `pieceId` | Identifiant logique déjà utilisé par le système concerné : biomask, pièce `userVariant`, modèle produit d'arsenal. |
| `assetId` | Fichier dessiné pour une vue, pose, état, frame, morphologie et côté anatomique précis. Distinct du `pieceId`. |
| `version` et `sha256` | Révision du calque et du corps sur lequel il a été dessiné. Un changement du corps invalide l'ancien raccord. |

Les clés V146 comme `biomask`, `gauntlet` ou `caster` désignent des catégories de
couleur. Elles ne deviennent pas des identifiants de modèles. Les références
`officialSelectionsV181` ne sont pas automatiquement des pièces rendues. Les
choix `producedArsenalSelections` conservent leurs identifiants de modèle stables,
et l'armure/les armes réellement équipées restent dans `Loadout`.

## État partagé et raccordement

`captureHunterAppearanceChoicesV3(appearance, loadout, context)` capture et gèle
une copie des choix existants. `context` peut porter l'identité persistée, la
clé visuelle complète, la signature de diagnostic, le gantelet actif et l'usure
structurée. Une capture sert à toutes
les vues jusqu'à la modification suivante. Aucun champ de couleur n'est sauvegardé
une seconde fois pour le dos, le FPS ou un portrait.

Le type de présentation `HunterViewLoadoutV3` accepte des listes d'équipement
vides ou partielles pour une inspection. Le `Loadout` sauvegardé à deux armes et
deux accessoires reste inchangé et compatible avec cette capture.

`resolveHunterAppearanceViewV3({ choices, view, pieces, registry })` transmet la
même capture à chaque vue et résout les pièces demandées. Les `null` explicites
de pièces retirées ou de couleurs d'origine restent présents. La clé `visualKey`
complète issue du module d'identité sert aux caches ; `visualSignature` n'est
qu'une empreinte courte de diagnostic.

Les tenues campagne, multijoueur et Pit continuent à être résolues avant la
projection. Choisir volontairement une tenue différente pour le Pit n'est pas une
désynchronisation. Les ajustements de lisibilité destinés aux autres joueurs
peuvent aussi modifier le rendu final sans modifier les couleurs canoniques.

Point de raccord existant : `/dev?lieu=dev-hunter-appearance`, via
`app/dev/appearance-exercise.tsx`. Son aperçu de profil emploie déjà
`HunterRigPreview`. `HunterRearInspectionV180` reste un schéma technique à
couleurs fixes ; il ne constitue pas une preuve de propagation sur un sprite dos.

## Contrat multivue

`app/game/hunterAppearanceViewsV3.ts` étend les quinze vues V187 avec
`FPS-PLAYER` et `FPS-OBSERVED`. Les familles, états de production, couches et
vérifications des manifestes V187 sont réutilisés ; le module V187 n'est pas modifié.

Chaque demande précise `pieceId`, `slot`, `view`, `pose`, `state`, `frame`,
`morphId`, `anatomicalSide`, `body` et `layer`. Les correspondances sont exactes.
Les slots du rig `front`/`back` décrivent le proche/lointain. Ils ne sont jamais
convertis automatiquement en gauche/droite anatomique. Une latéralité non
enregistrée reste `unspecified`.

| Résultat | Comportement |
| --- | --- |
| `missing` | Pièce ou vue/pose/état/frame non produits. La sélection logique reste conservée ; aucun faux dessin de remplacement. |
| `incompatible` | Mauvais slot, morphologie, côté, corps, empreinte, décalage, masque matériel ou collision de registre. Aucun calque équipé. |
| `unreviewed` | Candidat existant mais revue artistique requise. Visible dans une interface de revue, absent du compositeur de production. |
| `ready` | Enregistrement exact et revu. La recoloration reste conditionnée à un masque matériel valide. |

Le résolveur n'appelle pas le repli V187 qui ne vérifie que l'identifiant de la
pièce de secours. Une vue absente n'est pas remplacée par une image de face, un
miroir global ou un nom de fichier calculé sans enregistrement.

## Dessiner sur le corps, puis détacher

Le corps de référence est identifié par fichier, version, SHA-256 et dimensions.
Un calque reprend cette référence exacte, possède son propre SHA-256 et garde
un `offset` entier sur la toile du corps. Une pièce découpée conserve ses pixels
natifs : elle n'est pas redimensionnée pour compenser une mauvaise perspective.
Les décalages hors toile et sous-pixel sont refusés.

La production doit d'abord fournir un corps propre, y compris les surfaces
découvertes lorsqu'on retire une pièce. L'équipement est dessiné en place sur ce
corps pour la vue, la pose et l'état concernés, puis exporté séparément. Un
simple découpage d'un personnage équipé ne reconstitue pas la peau cachée.

Les pièces asymétriques ne peuvent pas déclarer un miroir. Des empreintes
identiques entre profils droit et gauche sont signalées. L'ordre des calques et
les occultations restent propres à la perspective ; cette correspondance ne
remplace pas une revue artistique des proportions et de la profondeur.

## Couleurs limitées aux matières

Le schéma requis avant teinte est `rgb-material-zones-v1` : rouge = primaire,
vert = secondaire, bleu = accent, noir = pixels fixes. Le masque doit être revu,
avoir les dimensions du calque et cibler son SHA-256 et sa version exacts.
`hunterPieceHasMaterialMaskV3` valide ce lien ; le résolveur refuse une demande
de teinte sans ce masque. Le rendu peut ensuite réutiliser `recolorZonesV146`,
qui conserve l'alpha et les pixels hors zones.

Les zones de luminance provisoires V148 restent utiles aux plaques déjà isolées.
Elles ne démontrent pas la séparation peau/métal/filet d'une image complète.
Une image aplatie du Jungle Hunter n'est donc jamais déclarée teintable ici.
Les choix d'équipement ne remplacent pas non plus les objets déjà peints dans
ces études : ils sont conservés dans le profil commun, en attente des véritables
calques compatibles pour cette perspective.

## Masters Jungle Hunter disponibles

Le registre contient treize fichiers indépendants, couvrant douze des dix-sept
vues. La face conserve deux révisions distinctes ; V04 est le candidat proposé
en premier. Les douze sources V2 gardent les noms, dimensions et SHA-256 du
manifeste `Jungle Hunter — sprites indépendants`, version V2 du 11 décembre 2026.
Le nouveau `CU-FACE` V003 est une treizième source individuelle V3.

| Source | Vues / état |
| --- | --- |
| V2 | `SR`, `SL`, `F` V02 et V04, `B`, `F34L`, `T`, `T25`, `P34`, `CU-ARM`, `CU-BACK`, `FPS-PLAYER` |
| V3 | `CU-FACE` démasqué, candidat V003, 1254 × 1254 |
| Absentes du registre | `F34R`, `B34R`, `B34L`, `PF`, `FPS-OBSERVED` |

Tous ces fichiers sont `flattened-study`, `unreviewed`, `tintable: false`,
`visualCertified1to1: false`, sans enregistrement de corps modulaire. Ce registre
ne transforme pas les essais de partition de pixels V2 en pièces validées. Les
défauts connus de latéralité, de casque, de plaques et d'orientation du canon
restent documentés dans la note de chaque master.

## Vérification réalisée et limites

Commande ciblée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-appearance-views-v3.test.mjs tests/hunter-part-views-v187.test.mjs
node --experimental-strip-types --test --test-name-pattern="inspection may remove" tests/hunter-appearance-views-v3.test.mjs
```

Résultat : 25 tests réussis lors du passage complet, puis le cas supplémentaire
de retrait d'équipement validé isolément ; 26 cas vérifiés, dont 15 nouveaux.
Ils couvrent les dix-sept vues,
le partage des choix/couleurs, les individus distincts, le round-trip JSON de la
capture, la résolution exacte, les incompatibilités, les décalages de découpe,
les masques de matière, l'asymétrie et les doublons. Les onze tests V187 restent
inchangés et réussissent. Les treize PNG copiés sont aussi contrôlés par leur
SHA-256 et leurs dimensions natives. Le `CU-FACE` reste 1254 × 1254 et conserve
878 924 pixels d'alpha 252 et 1 042 pixels d'alpha 255. Son alpha dominant vaut
252, son maximum vaut 255 ; aucune normalisation n'est appliquée.

Ces tests vérifient le contrat et les décisions du résolveur. Ils ne constituent
ni une validation visuelle 1:1, ni une preuve de rendu de chaque vue dans le jeu,
ni une validation d'animation. La prochaine étape artistique est la revue du
corps et de chaque perspective, suivie d'un premier équipement réellement
détachable avec masque matériel et comparaison en jeu.


## Raccords du jeu et départs figés

Le résolveur partagé est utilisé par le titre, la campagne, les appels Pit/multijoueur de GameClient et vingt-cinq composants/modules descendants : monde natal, vaisseaux, réserves, secours, déplacements, chasses et Isles. [Audit détaillé des raccords](jungle-hunter-v3/qa/appearance-routing-audit.md). Les rendus des jeunes, souvenirs historiques, compagnons et transactions gardent leur apparence spécifique.

La référence de l’apparence de base et celle d’une tenue inchangée restent stables. Un rendu parent sans changement visuel ne doit pas reconstruire HuntCanvas. La tenue normalisée est mémorisée par normaliseur et par snapshot source, avec invalidation quand son contenu change.

Les nouveaux départs capturent la tenue portée via `captureHunterAppearanceForDepartureV3`. Le marqueur `appearanceSnapshotV3` du sidecar conserve identité et usure, en plus de l’apparence/emport déjà présents. L’arrivée, la chasse et la reprise consomment ce snapshot ; aucune réécriture de l’apparence éditable de campagne. Pour les anciens sidecars sans marqueur, la politique V147 est réévaluée à chaque montage : aucune capture historique rétroactive n’est prétendue.

## Atelier et preuves navigateur V3

Route ajoutée : `/dev/jungle-hunter`. Le même panneau est accessible dans la personnalisation et l’exercice d’apparence du banc développeur. La route utilise un personnage d’essai déterministe et ne modifie pas une campagne. Les couleurs changent réellement sur les deux orientations du rig existant ; les treize maîtres restent des références fixes, indépendantes, non teintables et non certifiées.

Douze contrôles navigateur passent sous Chromium 153.0.8010.0 : couleurs visibles sur les deux orientations (32 048 et 32 061 pixels modifiés), identité conservée, dix-sept changements de vue sans perte de choix, changement d’arme transmis au contexte FPS, cinq absences explicites, affichage 100 %, réinitialisation, mise en page à 390 px, aucune erreur JavaScript et aucune image demandée manquante. Les captures viennent du véritable composant monté dans un banc isolé, sans lancer une campagne complète ni le serveur Next de production. [Résultats](jungle-hunter-v3/qa/browser-results.json).

Le passage Node combiné final réussit 41 tests : 12 identité/départ, 15 registre, 11 V187 et 3 raccords de composants réels. La suite historique d’arsenal avait réussi 10 tests isolés précédemment ; sa relance combinée est interrompue au bootstrap Vite par SIGKILL avant assertions. Les autres suites save-v2/save-storage-status et les typechecks globaux ne sont pas validés localement, leurs processus ayant été interrompus par la contrainte mémoire. Le lint des nouveaux modules/UI passe ; plusieurs très grands composants restent sans résultat lint complet. Deux erreurs de lint Badlands ont été confirmées à l’identique sur HEAD. [Portée exacte des contrôles](jungle-hunter-v3/qa/verification-summary.json).

Ces preuves ne valident pas encore un parcours complet départ→arrivée→reprise dans le navigateur, ni les dix-sept rendus artistiques. La livraison reste à revoir avant fusion et généralisation artistique.
