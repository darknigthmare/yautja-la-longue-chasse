# Jungle Hunter — identités et palettes partagées V4

État du 11 décembre 2026. Cette révision prolonge le lot V3 local
`f33be0d98eddace19d2e266935637e0813d3d7cf`. Elle ne crée pas une nouvelle
identité de personnage et ne généralise pas les études graphiques aux autres
chasseurs. Le contrat V3 reste décrit dans
[jungle-hunter-appearance-v3.md](jungle-hunter-appearance-v3.md).

## Une identité persistante, plusieurs ressources de vue

`actorInstanceId` désigne l'individu. `appearanceProfileId` désigne son profil ou
la tenue effectivement résolue pour le mode courant. Les identifiants de modèles
de masque, d'arsenal et de pièces restent ceux de leurs catalogues. Les fichiers
et révisions d'asset sont distincts : une caméra choisit une représentation du
même équipement, sans remplacer le choix enregistré.

La clé complète des choix visuels conserve maintenant les 32 champs actuels de
`HunterAppearance`. Deux champs jusque-là exclus ont un effet observé :

| Champ | Effet réellement présent | Correctif |
| --- | --- | --- |
| `officialSelectionsV181` | `dos` équipe ou retire le sac Feral V253 ; les références alimentent également l'inspection dorsale V180. | La clé inclut toutes ces sélections. |
| `phgBodyReferenceIdV177` | Les études de corps PHG choisissent des sources distinctes, notamment Valkyrie et Cleopatra, à morphologie/corpulence identiques. | Un changement de référence change la clé. Cela n'ajoute pas une nouvelle anatomie de combat. |

Le fourreau Golden Angel conserve ses deux conditions : un modèle d'épée
compatible choisi dans l'arsenal et une épée réellement équipée dans l'emport.
Une référence dorsale mémorisée ne suffit pas à l'équiper.

Le cache de normalisation conserve l'empreinte complète de la tenue source,
même si celle-ci est modifiée en place. Il réutilise la même référence d'objet
tant que les valeurs restent identiques. Les copies de départ de mission restent
indépendantes des modifications ultérieures.

La clé commune des choix ne comprend pas la caméra. Un cache de pixels doit
donc combiner cette clé avec sa propre source, sa vue, sa pose/frame, ses
dimensions et sa révision. L'ID d'acteur et la signature courte ne constituent
pas une clé suffisante pour mémoriser le résultat d'un dessin.

## Résolution des palettes par pièce

Le module `app/game/hunterAppearancePiecePaletteV4.ts` reçoit une capture commune
et un propriétaire de couleur explicite. Il transmet les règles des compositeurs
existants. Il ne modifie ni les données sauvegardées ni les priorités.

| Propriétaire | Source effective |
| --- | --- |
| Pièce de variante utilisateur | `userHunterColorDescriptor` : slot local, catégorie de pièce, puis canal commun. |
| Peau native, tête comprise | `chromaticsForPieceV146(..., "skin")` et zones de peau V148. |
| Plastron natif | Chromatiques et zones de la catégorie `chest`. |
| Biomasque natif | `maskChromaticsForAppearanceV131` et `biomaskZoneColorsV148`, avec les règles de matière et de double teinte existantes. |
| Articulation/canon natif | `casterZoneColorsV188` : la teinte spécifique de l'assemblage remplace seulement la zone principale de la couche concernée. |
| Modèle d'arsenal produit | Sélection par ID d'équipement et modèle existant ; couleurs de `producedArsenalZoneColors`. Une articulation native n'impose pas sa palette à un modèle monobloc. |
| Ordinateur de poignet natif | `gauntletRigColorsV139` et son modèle V132 ; ce système garde sa livrée et ses lumières propres. |

Un `null` explicite dans `userVariant.slotColors` signifie « dessin d'origine » :
ni pigment ni matière héritée ne sont appliqués à ce slot. Un slot absent hérite.
Cette convention n'est pas transposée arbitrairement aux champs natifs : les
couleurs natives nulles continuent de suivre leurs règles existantes.

`projectHunterAppearancePiecePaletteV4` transmet la même capture à la vue
demandée. Le résultat décrit une sélection de palette, jamais un statut artistique
`ready`. Les nouveaux exports raster requièrent toujours leur masque de matière
dessiné et validé, conformément au registre V3. Les modèles sans liaison ou les
visuels ne faisant pas partie du modèle choisi restent signalés.

## Atelier de vérification

La route `/dev/jungle-hunter` propose les canaux communs et six catégories de
pièces : plastron, biomasque, peau/tête, plasmacaster, ordinateur de poignet et
lames. Chaque catégorie expose trois zones et le retour aux couleurs communes.
Ces commandes concernent le personnage d'essai et ne réécrivent pas la campagne.

Les deux aperçus emploient réellement `HunterRigPreview`. Ils vérifient le rendu
existant à gauche et à droite ; ils ne constituent pas deux nouveaux dessins
indépendants du Jungle Hunter. L'inspecteur des palettes affiche les valeurs
du corps, de la tête, du plastron et du masque natifs seulement en l'absence de
variante utilisateur. Il ne présente pas une palette native comme la palette
d'un slot utilisateur qui a son propre propriétaire.

Les 17 boutons de cadrage partagent les mêmes choix. Les études graphiques
indépendantes restent visibles dans leur état d'origine, avec un avertissement
explicite : elles ne possèdent pas encore les calques permettant d'y appliquer
ces couleurs et équipements.

## Images et production modulaire

Le lot conserve **13 PNG indépendants pour 12 cadrages illustrés sur 17**.
La face dispose de deux révisions. Restent absents : `F34R`, `B34R`, `B34L`,
`PF` et `FPS-OBSERVED`. Toutes les études restent candidates, non certifiées
1:1 et non enregistrées comme pièces prêtes à équiper.

La tentative V4 unique de corps frontal sans équipement a été refusée à la
sortie par le service d'image. Elle n'a produit ni nouvelle base ni calque.
[Journal artistique](jungle-hunter-v4/Jungle_Hunter_V4_base_front_status_2026-12-11.md).
Le registre et les maîtres V2/V3 sont conservés sans redimensionnement.

La prochaine étape artistique est un corps propre validé, puis une pièce pilote
dessinée sur ce corps pour chaque perspective. Le détourage doit conserver
dimensions, origine, zones de matière et occlusions ; la peau située sous la
pièce doit exister pour permettre son retrait. La généralisation aux autres
personnages attend la validation de cet étalon.

## Vérification

Les preuves finales sont enregistrées dans `docs/jungle-hunter-v4/qa/`.
Les tests ciblés portent sur les vrais modules d'identité, de sauvegarde, de
palettes et de registre. Le harnais navigateur monte le vrai composant de
l'atelier avec ses ressources ; il n'exécute pas la campagne complète ni le
serveur de production Next.

| Vérification | Résultat |
| --- | --- |
| Identité, sauvegarde et instantanés de départ | 16 tests réussis. |
| Nouveau pont de palettes | 13 tests réussis. |
| Registre multivue V3 | 15 tests réussis. |
| Contrat historique V187 | 11 tests réussis. |
| Composants réels de routage d'apparence | 3 tests réussis. |
| Passage Node combiné | **58 réussis, 0 échec, 0 ignoré**. |
| Session courte de captures | 5 contrôles réussis ; 3 captures réelles ; aucun fichier demandé manquant ni erreur JavaScript. |
| Parcours navigateur prolongé | **Incomplet** : 11 contrôles réussis, puis arrêt du renderer Chromium. Les 17 changements de cadrage, les palettes identiques, le changement d'emport, le FPS et l'affichage à 100 % avaient été vérifiés avant l'arrêt. |

La session courte mesure 51 580 et 51 575 pixels changés pour les couleurs
communes, puis 7 988 et 6 474 pixels changés pour le seul plastron dans les deux
orientations. Ces chiffres démontrent une modification visible du rig existant,
pas la conformité artistique du Jungle Hunter ni une recoloration des études.

Trois essais prolongés ont rencontré `Target crashed` : deux à l'inspection
`CU-FACE`, puis un après les dix-sept cadrages et l'inspection à taille native.
Le second essai a tenté une collecte mémoire explicite, sans résoudre l'arrêt ;
cette intervention n'est pas conservée dans le harnais final. Les captures ont
été obtenues avec `JH87_QA_CAPTURE_ONLY=1` dans une session courte séparée. Le
diagnostic de l'arrêt et la stabilité d'une session prolongée restent ouverts ;
aucune cause unique n'est démontrée par ces seuls logs.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-appearance-identity-v3.test.mjs tests/hunter-appearance-piece-palette-v4.test.mjs tests/hunter-appearance-views-v3.test.mjs tests/hunter-part-views-v187.test.mjs tests/hunter-appearance-routing-v3.test.mjs
JH87_QA_VERSION=V4 JH87_QA_CAPTURE_ONLY=1 CHROMIUM_PATH=/path/to/chromium node scripts/qa-jungle-hunter-appearance-v3.mjs
```

La validation globale de TypeScript et les suites générales interrompues dans
le lot V3 restent explicitement ouvertes. Les tests ciblés ne remplacent pas ce
contrôle de l'ensemble du dépôt ni une revue artistique.
