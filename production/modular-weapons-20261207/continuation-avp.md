# Reprise AVP — 7 décembre 2026

Cette passe raccorde six maîtres déjà générés et fournit trois bras articulés autonomes extraits de leurs pixels. Elle ne compte aucune nouvelle génération.

| Personnage | Arsenal raccordé | Bras autonome | Pièces nouvelles |
| --- | --- | --- | ---: |
| Scar | Plasmacaster et longues lames | `scar-articulated-arm-avp` | 8 |
| Celtic | Plasmacaster et lames courtes | `celtic-articulated-arm-avp` | 8 |
| Chopper | Plasmacaster et gantelet droit à trois lames | `chopper-articulated-arm-avp` | 9 |

Le lot passe de **32 à 41 kits**, et de **112 à 137 pièces**. Le catalogue au moment de ce contrôle comporte **204 entrées, 225 PNG et 202 modèles de type weapon**. Ces nombres décrivent cet instant ; les autres continuations peuvent les augmenter.

## Découpe et échelle

Les six maîtres AVP restent identiques octet pour octet à la base de reprise. Les trois supports sont extraits avec `sourceParts`, sur le canevas de leur canon parent. Ils conservent les coordonnées, pivots et pixels d’origine. Leur facteur de taille dans le rig est ajusté à celui du parent : écart mesuré **0** pour les trois modèles.

La découpe initiale de Celtic séparait horizontalement son capot arrière circulaire à mi-hauteur. Les régions sont corrigées en polygones suivant la silhouette visible : le capot reste avec le canon et le bord gauche du support demeure sur le bras. La grande lame latérale de Chopper reste fixe ; aucun mécanisme de repli caché n’est ajouté.

Le maître City Hunter montre uniquement son canon. Aucun `city-articulated-arm` n’est créé à partir d’une pièce absente : une référence et un maître du support restent nécessaires.

## Vérification

- `node scripts/build-modular-weapons.mjs --check` : **PASS**, 41 kits et 137 pièces reproductibles.
- `node --test tests/modular-weapons.test.mjs` : **6/6 PASS**, zéro échec ni test ignoré. La suite recompose exactement les pixels et l’alpha de tous les maîtres, contrôle le graphe, les pivots, la combinaison canon/support et l’échelle commune.
- Export du registre gameplay : **202 modèles compilés, 41 dans le lot, aucun identifiant rejeté**.
- Conservation de **195 entrées et 216 assets antérieurs**, toutes leurs valeurs et leur ordre inchangés.

Le premier lancement des tests manquait d’un manifeste de trophées dans le checkout partiel. Ce fichier a été rétabli à l’identique depuis HEAD avant le résultat ci-dessus. Il ne s’agit pas d’une modification du gameplay.

## Limites artistiques

Les maîtres restent **generated-unvalidated** et leur fidélité canonique **non certifiée 1:1**. Le contrôle de pixels prouve la correspondance des pièces au maître, pas celle du maître au modèle du film. Les surfaces cachées ne sont pas complétées. Les franges ou halos alpha déjà présents dans les sources restent conservés. Ce rapport ne revendique ni recette navigateur complète, ni mission jouée, ni validation artistique humaine.

Les preuves et empreintes exactes sont dans [continuation-avp.json](continuation-avp.json), avec les journaux du compilateur et des six tests.
