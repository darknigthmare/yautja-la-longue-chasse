# Jungle Hunter V5 — skins d’armes et raccord morphologique

État du 11 décembre 2026. Suite des contrats [V3](jungle-hunter-appearance-v3.md) et
[V4](jungle-hunter-appearance-v4.md). La [PR 331](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/331)
reste en brouillon. Le lot V3/V4 approuvé a été publié : ses 86 fichiers et son
arbre Git ont été vérifiés. Ce complément conserve l’étalon Jungle Hunter avant
toute généralisation aux autres personnages.

## Résultat et portée

Le profil possède maintenant un choix de skin par ID d’arme. Il conserve ce choix
avec les couleurs, la tenue et le modèle d’arsenal. Les renderers concernés
repeignent les surfaces d’armes déjà séparées, sans changer le modèle, ses
articulations, son animation ou ses propriétés de combat.

Le contrat de raccord V5 choisit en priorité un dessin dédié à la morphologie.
Le réemploi des pixels d’un autre gabarit exige une preuve artistique précise.
Ce contrat ne fabrique pas les images : le masque Jungle Hunter adapté au Super
Predator et les corps de référence propres restent à produire. Les placements
du rig historique sont conservés comme aperçus provisoires.

## Identifiants : une sélection commune, plusieurs dessins

| Identifiant | Ce qu’il désigne | Quand il change |
| --- | --- | --- |
| `actorInstanceId` | L’individu joueur ou l’acteur concerné. | Lorsqu’un autre individu est créé, pas lors d’un changement de caméra. |
| `appearanceProfileId` | Le profil porté, ou la tenue résolue pour le mode. | Lorsque le profil porté change selon les règles de tenues. |
| ID de pièce, par exemple `jungle` | Le modèle de masque choisi. | Lorsque le joueur change le modèle logique. |
| ID d’équipement, par exemple `plasma-caster` | La famille d’arme effectivement équipée. | Lorsque l’emport change. |
| `producedArsenalSelections` | Le modèle d’arsenal choisi pour cet équipement. | Lorsque le joueur change ce modèle. Certains modèles ont des profils de combat distincts. |
| `weaponSkinsV5[equipmentId]` | L’habillage cosmétique de cette arme. | Lorsque sa finition change. |
| ID et révision d’asset | Le fichier de la pièce pour un corps, une vue, une pose et un état. | Lorsque le dessin approprié change ou est corrigé. |

Un masque Jungle Hunter porté par un Super Predator garde son ID de masque et
sa palette. Le dessin compatible peut avoir un autre ID d’asset. Une vue FPS,
une vue de dos ou une frame d’animation n’enregistre pas sa propre copie des
choix de customisation.

La clé visuelle conserve les **33 champs d’apparence**, dont les skins. Les
caches de pixels ajoutent leur source, vue, pose/frame, taille et révision.
Un identifiant d’acteur seul ne suffit pas à identifier un dessin en cache.

## Skins d’armes

### Trois finitions de palette initiales

| ID stable | Nom affiché | Principale | Secondaire | Accent | Finition |
| --- | --- | --- | --- | --- | --- |
| `field-patina` | Patine de chasse | `#353e3b` | `#171e1c` | `#8f9990` | Mate |
| `tempered-steel` | Acier poli | `#8c979d` | `#333d43` | `#c9d2d3` | Polie |
| `clan-ochre` | Pigments ocre | `#a27643` | `#303832` | `#d2b37b` | Mate |

Ces finitions sont des **créations originales du jeu**, sur les zones existantes.
Elles ne sont pas des textures PHG importées ni des répliques certifiées de
shaders nommés. Elles servent de finitions de base pour le système de teinture ;
les futurs motifs et habillages de collection conservent le principe de
déblocage prévu dans la bible. Aucun droit à une matière rare n’est accordé.

L’inspiration fonctionnelle est documentée par les sources officielles :
[mise à jour IllFonic du 12 juin 2020, publiée sur PlayStation France](https://blog.fr.playstation.com/2020/06/12/mise-a-jour-de-juin-gratuite-desormais-disponible-dans-predator-hunting-grounds/)
et [catalogue officiel Predator: Hunting Grounds](https://predator.illfonic.com/).
Le premier décrit les shaders d’armes ; le second cite notamment des skins de
Smart Disc et de Hook. Ces références ne fournissent pas, à elles seules, les
textures exactes nécessaires à une reproduction 1:1.

### Sélection, priorités et persistance

```ts
appearance.weaponSkinsV5 = {
  "plasma-caster": "clan-ochre",
  "smart-disc": "tempered-steel",
  wristblades: null,
};
```

Une entrée absente garde l’héritage historique. `null` signifie « sans habillage
ajouté » et conserve les teintures manuelles. Un ID reconnu applique la palette
du skin. La normalisation élimine les clés et valeurs inconnues ; le paquet
multijoueur refuse un skin forgé.

La priorité demeure : choix local d’un slot utilisateur, couleurs manuelles de
pièce, palette du skin, puis canal commun lorsque le compositeur en a besoin.
Le `null` explicite d’un slot utilisateur conserve le dessin original de ce slot.
Une finition manuelle sans pigment reste prioritaire lorsque le skin fournit
les couleurs. La couleur spécifique d’une articulation du canon remplace
seulement sa zone principale.

Le champ est conservé dans la sauvegarde, l’export/import, les tenues, le code
de partage, les 17 captures de choix, l’instantané de départ et le paquet Isles.
Une tenue explicitement affectée à un mode garde sa priorité. Pour que le mode
porte une nouvelle finition, il faut enregistrer ce changement dans sa tenue
affectée ou revenir à l’apparence courante. Une chasse déjà commencée garde son
instantané selon le fonctionnement de ce mode.

### Rendus raccordés

| Chemin | Travail réalisé |
| --- | --- |
| `HunterRigPreview` | Armes natives, flèche de l’arc, netgun, lames et boîtiers ; ID d’arme explicite sur chaque surface. |
| `HuntCanvas` | Skin appliqué après identification de l’arme en main ; flèche, deux avant-bras et netgun conservent le bon propriétaire. |
| Canon natif V188 | Palette partagée sur montage, bras, articulation, canon et bouche, avec teintes propres d’assemblage prioritaires. |
| Arsenal produit | Résolution via l’ID d’équipement réellement lié au visuel sélectionné ; sources et placements conservés. Les effets ne sont pas pris pour des surfaces d’arme. |
| Portage sur monture | Armes natives et produites utilisent la palette de l’arme rangée, avec leur source et matrice existantes. |
| Variantes utilisateur | Les pièces portant un vrai `carriedWeaponEntryId` reçoivent le skin correspondant. Corps et accessoires sans ce lien en sont exclus. |
| The PIT | Les couches natives portent leur ID d’arme ; le dessin applique la palette sans recréer la banque ni changer le plan, les poses, les bounds ou le combat. |

Cette livraison porte sur les finitions des surfaces actuellement séparées. Elle
n’ajoute pas de nouvelle silhouette d’arme. Un futur habillage qui change la
forme doit disposer de ses propres sprites, par vue et état, et conserver les
propriétés de l’arme lorsqu’il est annoncé comme strictement cosmétique.

## Atelier et brouillon

La personnalisation de campagne propose l’onglet **Habillages d’armes** dans
`HunterPieceForgeV146`. Le sélecteur travaille sur le brouillon réellement
affiché, y compris après **Tenues → Essayer** ou le chargement d’un code.
Changer une arme conserve les skins des autres armes et les pigments du
brouillon. **Annuler** restaure le profil enregistré ; **Confirmer** réutilise
la transaction durable de Forge. Un refus d’écriture conserve le brouillon.

La sélection conserve l’origine effective du masque avant le passage au preset
personnalisé. La composition de l’aperçu chromatique hérite de cette origine si
le brouillon de teinture ne la renseigne pas. Les cas Alpha/Samurai restent
compatibles avec leurs règles existantes ; masque retiré ou coque incompatible
ne gagnent aucun droit à une matière.

Le laboratoire `/dev/jungle-hunter` possède un contrôle indépendant pour son
personnage d’essai, deux orientations du rig réel et une revue du raccord
Jungle Hunter/Super Predator. Cette revue ne change pas le joueur. Elle signale
le corps non enregistré avant toute tentative de résolution ; aucune empreinte
de corps ni preuve de compatibilité n’est inventée pour remplir l’écran.

## Raccord à une autre morphologie

`app/game/hunterAppearanceFitV5.ts` complète le registre strict V3.

| Situation | Décision |
| --- | --- |
| Dessin dédié, revu, correspondant exactement au corps/vue/pose/état/frame/côté/couche | Utiliser ce dessin et son décalage. |
| Dessin dédié présent mais non revu | Le garder candidat ; attendre la revue. |
| Réemploi explicite, revu et encore valable pour les révisions source et cible | Réutiliser les pixels existants avec le décalage validé. |
| Réemploi proposé mais non revu | Attendre la revue ; ne pas l’équiper. |
| Autre gabarit sans adaptation ni réemploi validé | Adaptation nécessaire. |
| Vue, pose ou état absent | Production manquante. |
| Corps de référence non enregistré | Enregistrer le corps avant de construire la demande de raccord. |
| Révision changée, données ambiguës, masque de matière périmé ou côté incompatible | Refuser le raccord et afficher sa raison. |

Un certificat de réemploi désigne les vrais assets et leurs SHA-256, versions,
dimensions, corps, vue, pose, état, frame, côté et couche. Il comporte un auteur
de revue, une trace consultable et six contrôles : silhouette, ancres, dégagement
des articulations, occultations, alignement des matières et échelle native.
Le décalage doit être entier et rester dans la toile du corps cible.

Le réemploi décrit des pixels inchangés, avec translation seulement dans le
repère du corps. Il ne valide ni étirement, ni rotation corrective, ni miroir.
Le changement d’échelle global du personnage dans la scène reste un travail du
renderer ; il ne constitue pas un ajustement anatomique de la pièce. Une simple
liste `compatibleMorphs` ne prouve pas qu’un PNG convient réellement au gabarit.

**État du cas demandé :** `classic-jungle-screen` et `super-berserker-screen`
restent marqués `reference-only-no-certified-1to1-rig`. Aucun dessin de masque
Jungle Hunter dédié au Super Predator ni certificat réel de réemploi n’est
installé. Les preuves positives des tests sont des fixtures, jamais des assets
de production. L’[audit morphologique](jungle-hunter-v5/Jungle_Hunter_V5_audit_morphologie_2026-12-11.md)
détaille cette distinction.

Le legacy `hunterMaskRigPath` choisit encore son image par ID de masque, puis
`hunterMaskRigPlacement` l’ajuste avec les sockets de tête. Cet aperçu ne
remplace pas un dessin spécifique et n’est pas promu en compatibilité V5.

## État des sprites indépendants

Les **13 PNG indépendants couvrent toujours 12 cadrages sur 17**. La face a deux
révisions. `F34R`, `B34R`, `B34L`, `PF` et `FPS-OBSERVED` restent absents.
Les 13 maîtres ont `bodyRegistration: null`. Ce sont des études aplaties à
revoir, sans nouveaux calques de matière permettant leur customisation.

La tentative V5 du biomasque frontal isolé a été refusée à la sortie par le
service d’image. Aucun PNG, corps propre, calque détachable ou masque de matière
n’a été livré par cette tentative. Le [journal](jungle-hunter-v5/Jungle_Hunter_V5_biomask_status_2026-12-11.md)
conserve la référence et le résultat. Les fichiers V2/V3 sont conservés à leur
résolution et avec leurs empreintes d’origine.

## Preuves et limites

Les preuves sont regroupées dans `docs/jungle-hunter-v5/qa/`. Le récapitulatif
machine `verification-summary.json` précise les commandes, nombres de tests,
échecs antérieurs et portée des résultats. Le contrôle CI dédié vérifie les
types de l’intégration réelle et les suites d’identité, palettes, vues, skins,
Forge, Canvas, PIT, morphologie et régressions.

Le passage local final réunit **147 tests réussis, aucun échec ni test ignoré**,
dans quatorze suites. Les contrôles ESLint séparés des modules et des composants
passent ; la Forge conserve deux avertissements `<img>` préexistants. Un passage
ESLint combiné et le contrôle TypeScript de l’intégration ont été interrompus
localement par `SIGKILL`, sans diagnostic. Leur réussite globale n’est donc pas
annoncée. Le workflow V5 vérifie les types sur le runner CI. La preuve finale de
publication rapporte séparément l’état de ce contrôle distant.

Le premier passage Node avait également interrompu le fichier V146. Son harness
importe désormais le même bundle depuis un `.mjs` temporaire, nettoyé après les
tests, au lieu d’une grande URL `data:`. Les mêmes douze assertions passent,
puis le passage combiné atteint 147/147. La cause du signal initial n’est pas
attribuée sans mesure. Les erreurs TypeScript V4 sur les pluriels d’un tuple à
deux éléments et les deux assertions de câblage antérieures à V3 sont corrigées.

La session navigateur V5 monte le vrai Lab, ses fichiers et ses compositeurs.
Elle réalise **13 contrôles dans deux sessions Chromium distinctes**, sans
erreur, requête manquante ni crash dans ce passage.

| Comparaison de pixels sur les figures | Droite | Gauche |
| --- | ---: | ---: |
| Pigments ocre contre aspect d’origine | 9 550 | 9 829 |
| Retour sans habillage contre aspect d’origine | 0 | 0 |
| Couleur principale manuelle contre skin seul | 3 225 | 3 204 |
| Trois couleurs manuelles conservées entre deux skins mats | 0 | 0 |

Les sept couches du canon gardent leurs fichiers, matrices, profondeurs,
opacités et découpes. L’écart maximal de sérialisation des placements CSS est
de 0,000192 pixel logique, sous la tolérance déclarée de 0,001. Les cadrages F,
T et FPS-PLAYER conservent le même snapshot et leurs dimensions natives.

Les captures sont des preuves du rig existant dans le laboratoire, pas d’une
partie complète ni d’un nouveau Jungle Hunter certifié 1:1. Les autres armes,
le portage monté et le PIT ont des tests ciblés de leurs renderers ; aucune
capture de combat entière n’est annoncée. La longue galerie V4 n’a pas été
revalidée par cette session courte.

La petite zone rouge peinte dans le PNG natif de la bouche du canon reçoit
également la teinte de sa couche. Le test ne démontre pas de masque de matière
isolant cette zone optique. Les paramètres de lumière, de laser et de tir
conservent leurs propriétaires ; il reste à séparer ce détail dans les futurs
calques avant de certifier la finition visuelle.

### Contrôles de suivi existants

Les classeurs suivis dans ce même dépôt ont été consultés en lecture seule :
`Yautja_PHG_QA_Visual_Morphologies_V141.xlsx` (`QA_1134`, `Projection_V139`,
`Portées_V141`) et `Yautja_PHG_Implementation_Status_V137.xlsx`
(`View_Coverage`, `Morphology_Coverage`, `Tests_Parcours`). Leurs états distinguent
déjà code, placement et preuve visuelle. Ce lot ne clôture pas leurs lignes de
fidélité ou de captures manquantes. La matrice V4 demeure la référence des 17
images ; la matrice JSON V5 ajoute les skins et le statut du raccord sans
annoncer de nouveaux dessins. Les classeurs historiques ne sont pas réécrits.

## Prochaine production à valider

1. Valider le corps Jungle Hunter propre, sans équipement amovible peint dans
   l’anatomie, dans une première vue indépendante.
2. Dessiner le masque sur cette base exacte, puis exporter son calque, son
   décalage et ses matières ; vérifier le retrait, les occultations et les
   proportions. Étendre ensuite aux autres cadrages.
3. Produire le corps Super Predator de référence, puis le masque Jungle Hunter
   adapté lorsque le raccord exige une forme différente. Réemployer un PNG
   seulement si une revue démontre qu’il convient tel quel.
4. Séparer les détails optiques des surfaces d’armes et préparer les habillages
   plus complexes avec leurs références, vues et états indépendants.
5. Soumettre l’étalon visuel au joueur avant la généralisation des autres
   personnages. Les captures fonctionnelles et les tests ne remplacent pas
   cette validation artistique.
