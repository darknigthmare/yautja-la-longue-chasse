# Biomasks — ajustement par gabarit et tête équipée

## Audit complémentaire du 10 décembre 2026

La [nouvelle revue](audit-20261210/README.md) corrige la reprise des images en panne,
les limites de taille de l’éditeur et un test adjacent des gantelets. Elle conserve
un nouveau passage de 42 captures sans équipement et un inventaire reproductible
des 475 options natives et des 83 presets modulaires, avec leurs preuves et leurs
manques de revue visuelle. Les résultats précédents ci-dessous restent historiques.

## Révision des essais du 10 décembre 2026

La vérification initiale affichait encore des accessoires différents entre les deux rendus.
À la demande de l'utilisateur, les nouveaux essais isolent l'anatomie et le biomask,
sans armure, filet ni accessoires séparés. Voir la [revérification sans équipement](bare-anatomy/README.md).
Les captures et reçus historiques ci-dessous restent conservés dans leur état d'origine.

## Résultat livré

Le jeu peut conserver un réglage indépendant pour chaque couple masque/tête.
Le changement concerne les données, l'éditeur, la sauvegarde et les renderers.
Il ne certifie pas l'essayage artistique de tous les modèles du catalogue.

Base examinée : `main`, commit `0165053d205959a1992e29d0fce58ea30dd5cf54`.
Implémentation initiale publiée : `0ed75da9725df8ac3b768a59d7462c0f05ae1380`.
Suivi : [PR #309](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/309).

## Identité du réglage

| Personnage | Clé du profil | Conséquence |
| --- | --- | --- |
| Corps natif | Identité du masque + morphologie + style de tête | Super, Classique, Ancien, Feral, Chasseuse et Jeune restent indépendants, pour les styles `reference` et `legacy-clan`. |
| Corps modulaire | Pièce de masque + pièce de tête effectivement équipée + variante de corps | Emprunter la tête d'un autre modèle sélectionne un autre profil, même si le corps est conservé. |
| Éditions d'un masque | Identifiant complet de l'édition | Un ajustement d'une édition ne se propage pas à une autre illustration. |

Au moment de la livraison, le catalogue natif contient **475 choix de masque**, donc
**5 700 clés possibles** pour six morphologies et deux styles. Il existe également
83 variantes de corps modulaires, 83 pièces de tête et 80 pièces de masque.
Ces nombres décrivent le contenu du registre, pas des calibrations visuelles réalisées.
Les têtes de référence Jeune et Chasseuse partagent encore la ressource anatomique
Classique ; leurs réglages demeurent distincts pour permettre leur évolution.

## Paramètres et repères

| Paramètre | Unité / limites | Fonction |
| --- | --- | --- |
| Position horizontale/verticale | Pixels du rig 256 × 384, −48 à +48 | Replacer la coque dans le repère local de la tête. |
| Largeur/hauteur | Facteurs 0,5 à 1,5 | Ajuster l'enveloppe ; l'éditeur conserve les proportions par défaut. |
| Taille générale | 50 à 150 % | Appliquer un facteur commun sans modifier le rapport largeur/hauteur existant. |
| Rotation | −30° à +30° | Incliner le masque autour de son pivot. |
| Pivot horizontal/vertical | 0 à 100 % du rectangle enregistré | Positionner le point de rotation et de mise à l'échelle indépendamment de la résolution du PNG. |
| Profondeur de superposition | Entier −8 à +8 | Changer l'ordre des calques proches de la tête. |

La composition suit l'ordre **rectangle de l'image → correction locale → os animé de
la tête → transformation du personnage**. Le miroir gauche/droite s'applique donc au
masque et à son réglage ensemble. La profondeur ci-dessus est un ordre de dessin 2D :
une autre forme de coque en profil ou un autre volume réel nécessite un sprite adapté.
Aucun fichier d'image existant n'est modifié par ce lot.

## Priorité et conservation

`app/game/data/biomaskFitCatalogueV1.json` reçoit les réglages communs de production,
consommés aussi par les PNJ. Son objet `profiles` reste **vide** dans cette livraison :
aucun nombre n'a été inventé pour prétendre avoir calibré les 5 700 couples.

La priorité est : réglage personnel sauvegardé, puis réglage du catalogue, puis
placement historique hérité. Les réglages personnels sont stockés dans
`appearance.biomaskFitsV1` ; seuls les couples effectivement ajustés sont écrits.
Les anciennes sauvegardes n'acquièrent pas ce champ si elles n'ont aucun réglage.

Les changements de corps/tête/masque, les préréglages complets, les kits du vaisseau,
les sélections du catalogue et le chargement d'une tenue conservent les autres couples.
Une tenue importée peut remplacer les réglages qu'elle contient explicitement.
« Réinitialiser ce masque sur cette tête » retire uniquement l'ajustement personnel
courant. Les opérations Annuler et Réinitialiser n'effectuent pas de fusion qui
réintroduirait l'ajustement retiré.

## Interface et raccords

L'éditeur est disponible dans l'onglet **Masque** et dans **Pièces → Biomask** de la
forge, avec un accès depuis **Corps et tête**. Le masque réellement équipé est remis
dans l'aperçu lorsqu'on règle son raccord après une inspection du visage.
Le profil opposé reste sélectionné ; seule une inspection de dos revient au profil.

| Chemin | Éléments raccordés |
| --- | --- |
| `HunterRigPreview` | Coque, teintes, décalcomanies, usure, lentilles, marques du masque et cadrage. |
| Homeworld DOM / déplacement Canvas | Matrice et ordre des couches du masque. |
| Chasse Canvas | Coque, lentilles, marques et tri local avec dreads/caster. |
| Personnage personnel The PIT | Plan, matrice portée, profondeur et cache du seul profil actif. |
| Personnage modulaire | Matrice de la pièce de masque ; catalogue source intact ; couches retriées sans mutation partagée. |
| Laser natif | Les trois ports suivent la même correction que la coque. |

La tête nue, les marques cutanées, le squelette et les règles de combat gardent leurs
transformations. Les halos du laser restent dans leur passe lumineuse existante ;
leur occlusion physique n'est pas ajoutée ici.

## Vérification et limites

- **28 tests réussis** : profils, clés indépendantes, pivots, laser dans les poses et
  orientations, normalisation, stockage de campagne, export/import, tenues, partage,
  rendu natif, pièces modulaires, cache The PIT et ancien retargeting des membres.
- **2 tests historiques réussis** : sockets hérités et maintien des mandibules ouvertes
  pour les masques concernés. Les tests d'empreintes et d'images du même fichier ne
  font pas partie de cette sélection et ne sont pas déclarés exécutés.
- L'ancienne assertion sur le backpack de `series03-bronze-engraved` a été corrigée
  après preuve : **232 couches identiques** entre le module de base et celui de cette
  livraison. Le test tient maintenant compte de la collection propriétaire et de
  l'attache explicite à l'épaule, sans modifier le runtime du backpack.
- ESLint des nouveaux modules/tests et contrôle des espaces du diff : réussis.
- Les exécutions TypeScript locales ont été interrompues par les limites de mémoire,
  sans résultat de conformité. Le workflow `Biomask fit by actual head` exécute ce
  contrôle et les tests sur GitHub ; consulter son état réel sur la PR.
- [Preuves navigateur partielles](browser/README.md) : trois parcours documentés et
  deux captures inspectées. Les arrêts du renderer Chromium ont interrompu la suite.
  Leur cause n'est pas établie. La vue mobile, le parcours intégral de GameClient et
  l'essayage visuel des six gabarits restent à qualifier.

Commandes reproductibles :

```bash
node --test --test-concurrency=1 tests/biomask-fit-profiles-v1.test.mjs tests/biomask-modular-fit-v1.test.mjs tests/biomask-native-render-fit-v1.test.mjs tests/user-hunter-part-fit-v251.test.mjs
node --test --test-name-pattern='every wearable|full shells' tests/biomask-socket-fit.test.mjs
node node_modules/typescript/bin/tsc --project tsconfig.biomask-fit-v1.json --pretty false
CHROMIUM_PATH=/chemin/vers/chromium node scripts/qa-biomask-fit-v1.mjs
```

## Calibrations artistiques à poursuivre

Pour chaque couple retenu : inspecter les yeux, le front, les pommettes, la place des
mandibules, le dégagement des dreads, les émetteurs, les poses animées et le retrait du
masque. Un profil de base disponible ne vaut pas une validation. Si une transformation
déforme l'identité du modèle, produire une variante de coque adaptée avec sa source
et sa vue propres. Les mesures validées peuvent ensuite entrer dans le catalogue
commun, avec les preuves de leur essayage.
