# Couronne osseuse — référence fournie

Variante `observations-bone-crown`, associée au profil descriptif
`bone-crown-user-reference`. Le dessin a été fourni par l’utilisateur. Son titre,
son auteur et son appartenance canonique n’ont pas pu être confirmés. Le numéro
DeviantArt calculé depuis `d6xqm5u` est une piste de recherche, pas une attribution.

## Production et reconstruction

Une planche a été produite avec l’outil intégré `image_gen`, à partir de la
référence originale conservée dans `source/`. Le prompt exact et la provenance
sont enregistrés. Aucun second essai n’a été utilisé. L’original généré est
conservé sans modification ; les exports retirent uniquement les résidus d’alpha,
isolent les zones mesurées et enregistrent les placements.

Le sous-corps complet est découpé en **15 segments anatomiques permanents**. Les
caps d’articulation reprennent les pixels du même corps. La recomposition statique
des segments correspond exactement au sous-corps nettoyé : **erreur RGBA maximale
0**. Cette mesure porte sur les pixels et ne certifie pas la morphologie ou les
articulations en mouvement.

Les **17 équipements amovibles** sont le masque et sa couronne, les dreadlocks,
le plastron, deux épaulières, deux brassards, la ceinture, les trois crânes réunis
en un module, les pans du bassin, le pagne, deux genouillères, deux grèves et deux
protections de pied. Les pans du bassin sont extraits de la silhouette équipée
par un polygone mesuré ; les autres viennent des pièces détachées de la planche.

Les **six armes ou dispositifs séparés** sont l’arme d’hast à deux lames, la lance,
le disque à lames, l’arme de poing courbe, les lames de poignet et le dispositif
cylindrique d’épaule. Leur famille technique est un raccord au gameplay existant,
pas une identification canonique. Les deux petits projectiles de la planche
restent une référence visuelle sans entrée jouable autonome. La variante ne
distribue pas automatiquement d’objets dans l’inventaire.

## Écarts et limites conservés

- La planche équipée générée montre cinq crânes de ceinture. Le montage réellement
  exporté utilise les **trois** crânes isolés, conformément au dessin fourni.
- La résille n’est pas disponible comme couche indépendante. Le montage modulaire
  utilise donc le sous-corps à peau découverte. Il n’est pas présenté comme une
  reproduction complète du dessin.
- Le visage nu, la peau cachée et les surfaces arrière sont reconstruits. La
  source ne fournit ni dos ni profil ; aucune fidélité de ces vues n’est affirmée.
- Les contours, matières et petits détails sont une adaptation générée. Les
  armes ont des pivots et placements de travail. Le statut reste
  `generated-unvalidated` et `not-certified-1-to-1`.
- La planche QA contrôle l’assemblage frontal et les vrais fichiers exportés.
  Les transitions animées, montures et substitutions entre corps sont vérifiées
  par la tâche d’intégration ; ce dossier ne les déclare pas certifiées.

## Reproduction

Depuis la racine du dépôt :

```bash
python production/user-body-observations-20261208/bone-crown/build.py
python production/user-body-observations-20261208/bone-crown/qa.py
```

Le wrapper appelle seulement `build_one` de l’extracteur déterministe existant.
Il n’appelle jamais sa commande `main` et ne modifie aucun manifeste agrégé. Le
record à intégrer est `compiled/observations-bone-crown.json`. Le rapport de
contrôle et la comparaison visuelle sont dans `qa/`.
