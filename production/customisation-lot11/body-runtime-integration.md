# Personnalisation — prolongement des vues, LOT11

## Résultat

Six PNG natifs supplémentaires rejoignent trois études existantes. Le lot
corps comporte neuf demandes distinctes : six images retenues et trois refus
sans image, sans relance ni correction logicielle des pixels.

| Étude | Nouvelles vues LOT11 | Vues désormais consultables |
| --- | --- | --- |
| `elder-powerful-training` | Profil gauche, profil droit, dos | Face, profil gauche, profil droit, dos |
| `huntress-lean-training` | Profil gauche, profil droit | Face, profil gauche, profil droit |
| `super-balanced-training` | Profil gauche | Face, profil gauche |

Le bilan calculé est de **23 PNG / 9 études**, couvrant **7 couples sur 17**,
dont **6 gabarits d’entraînement**. Trois études disposent des quatre angles
principaux : Ancien athlétique, Ancien puissant et Jeune sang sec. Une nouvelle
vue ne constitue pas une nouvelle anatomie. Les dix-sept anciennes lignes
du catalogue restent inchangées.

Le dos de la Chasseresse sèche, le profil droit et le dos du Super athlétique
ont été refusés au stade de sortie, catégorie générique `other`. Aucune image
ni commande de vue n’est créée pour ces trois demandes. Le dos Chasseresse
athlétique refusé au LOT10 et les fronts anciennement refusés n’ont pas été
redemandés.

## Sens des angles et marges mesurées

Le profil gauche montre le côté anatomique gauche, regard vers la gauche de
l’image ; le profil droit montre le côté droit, regard vers la droite.
Le dos ne montre pas le visage. La légère obliquité due à la pose des membres
de l’Ancien puissant gauche est explicitée dans sa note ; la revue croisée
n’a pas demandé de changer sa classification.

Les marges ci-dessous sont mesurées sur le contour à alpha ≥ 8. Elles sont
plus courtes que les 8 % demandés. Les silhouettes restent entières à la revue.

| PNG ajouté | Dimensions natives | Marge haute | Marge basse |
| --- | --- | --- | --- |
| [elder-powerful-training-profile-left-lot11.png](../../public/assets/produced-bodies/elder-powerful-training-profile-left-lot11.png) | 1122 × 1402 | 34 px | 37 px |
| [elder-powerful-training-profile-right-lot11.png](../../public/assets/produced-bodies/elder-powerful-training-profile-right-lot11.png) | 1121 × 1403 | 41 px | 37 px |
| [elder-powerful-training-rear-lot11.png](../../public/assets/produced-bodies/elder-powerful-training-rear-lot11.png) | 1121 × 1403 | 42 px | 37 px |
| [huntress-lean-training-profile-left-lot11.png](../../public/assets/produced-bodies/huntress-lean-training-profile-left-lot11.png) | 1024 × 1536 | 7 px | 33 px |
| [huntress-lean-training-profile-right-lot11.png](../../public/assets/produced-bodies/huntress-lean-training-profile-right-lot11.png) | 1024 × 1536 | 9 px | 32 px |
| [super-balanced-training-profile-left-lot11.png](../../public/assets/produced-bodies/super-balanced-training-profile-left-lot11.png) | 1024 × 1536 | 14 px | 22 px |

Les fronts retenus servent de référence principale pour la tenue opaque et la
corpulence ; les photos officielles apportent les repères d’identité. Les
reliefs latéraux du masque, les arrangements de dreadlocks, les surfaces
cachées et le dos du vêtement sont des reconstructions de travail. Les membres
éloignés peuvent être masqués dans les profils. Aucun compte de doigts,
rotation de main ou raccord animé n’est déclaré certifié.

La photo NECA Series 2 du Super provient de l’archive de production antérieure.
Le lien source n’est pas présenté comme revalidé sur le Web pendant le LOT11.
La revue des six PNG est une inspection de travail ; toutes les lignes restent
`generated-unvalidated`, `not-certified-1-to-1`, sans validation artistique
humaine.

## Raccord conservé

Les vues sont regroupées par le `studyId` du front et héritent seulement de
son anatomie, de sa corpulence et de son rôle de gabarit d’entraînement. Les
six nouvelles lignes sont génériques (`profileIds: []`,
`matchWithoutProfile: true`). Le filtre des références PHG nommées reste
intact : aucune étude ne devient un costume de personnage PHG exact.

Le résolveur, le composant d’inspection et les tests existants n’ont pas eu
besoin de modification. Les boutons suivent les seules vues présentes. Ce
raccord de corps ne remplace aucun membre articulé, animation, prise d’arme
ou collision et ne modifie aucun champ de sauvegarde.

## Contrôles et preuves

```bash
node scripts/audit-produced-body-studies.mjs production/customisation-lot11/body-runtime-coverage.json
node --experimental-strip-types --test --test-concurrency=1 tests/produced-body-studies.test.mjs tests/hunter-look-basics.test.mjs
```

Les **13 tests ciblés réussissent**, sans échec, et recoupent la passe commune
du lot. Ils couvrent les identités de vues, les restrictions de profils,
le rendu React statique des dix-sept couples, les états vides et la sauvegarde.
La métrologie contrôle les dimensions, empreintes et transparence des
vingt-trois PNG. Aucun parcours navigateur, clic interactif, build global ou
typecheck global n’est revendiqué par cette vérification de catalogue.

Les cinq images produites dans ce sous-lot ont été transmises à `create_blob`
depuis les retours natifs du générateur. Chaque SHA Git distant concorde avec
les octets du fichier natif ; aucune branche ou référence n’a été modifiée.
Le profil Super possède son reçu séparé produit par root.

- [Couverture et empreintes des corps](body-runtime-coverage.json)
- [Bilan des contrôles ciblés](body-runtime-verification.json)
- [Résultats des tests](body-runtime-tests.tap)
- [Prompts et résultats Ancien puissant](body-generation-elder-powerful.json)
- [Prompts et résultats Chasseresse sèche](body-generation-huntress-lean.json)
- [Prompts et résultats Super athlétique](body-generation-super.json)
- [Revue indépendante des six vues](body-art-cross-review.json)
- [Reçus des cinq blobs Ancien/Chasseresse](body-blob-receipts-elder-huntress.json)
- [Reçu du blob Super](body-blob-receipts-super.json)
