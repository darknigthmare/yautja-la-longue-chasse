# Chitine verte — étude équipée et équipements séparés

Reprise du 7 décembre 2026. **Un sprite entièrement équipé et seize objets indépendants** ont été produits : treize éléments d'équipement/ornement, plus le canon d'épaule, la lame courbe et l'épée dentelée. Ce contenu ne fournit pas de nouvelle base anatomique et **n'admet pas encore ce personnage dans le catalogue modulaire**.

## Sources et sorties

- Référence exacte : `../../source/3dd93bfd7fe59b6c532c3ba083d7aa5c.webp` ; identité officielle non établie.
- Deux masters natifs : `../../generated/series03-green-chitin-warrior-equipped-20261207.png` et `../../generated/series03-green-chitin-warrior-gear-only-20261207.png`.
- Sprite équipé normalisé : `full-equipped.png`, 843 × 1505 pixels RGBA.
- Éléments séparés : `parts/`, seize PNG RGBA. `exports.json` contient rectangles d'extraction, dimensions, alpha et empreintes de chaque sortie.
- Provenance : `generation-result.json`, `equipped-prompt.txt`, `gear-only-prompt.txt` et `equipped-raster-report.json`.

Les demandes nouvelles portent sur une figure entièrement équipée et sur des équipements vides seuls. Les anciens refus de génération de corps restent inchangés. Les deux créations ont utilisé l'outil intégré `image_gen.imagegen`, avec `transparent_background=true` et les références locales indiquées ; aucun appel API externe n'a été utilisé.

## Découpe reproductible

Depuis la racine du dépôt :

```sh
python production/user-variants-series03/continuation-20261207/series03-green-chitin-warrior/export-parts.py
```

Le script réutilise `clean()` et `crop(primary=True)` du constructeur commun. Il applique le seuil alpha historique 16 et rend opaques les pixels de sujet au-dessus de 240. Il isole les composantes natives et recadre les marges ; aucune couleur, forme ou anatomie n'est repeinte, aucun redimensionnement n'est effectué. Les masters générés sont conservés sans modification.

## Revue effectuée et limites

La silhouette équipée entière, les deux pieds, le canon et les deux armes blanches ont été inspectés. Les seize objets sont distincts et les bords du master d'équipement ne contiennent aucun pixel alpha supérieur à 16. L'épée est entièrement conservée ; son effet bleu est également visible. Les espaces de la cage pectorale et de la coiffure sont transparents. Le fond apparent du master équipé provient principalement de résidus alpha très faibles : le contrôle du canal alpha puis l'export selon le seuil existant isolent correctement la silhouette.

Le personnage est une pose fixe. L'équipement est issu d'une seconde image et doit être recalé et observé dans le rig avant usage. La plaque crânienne est une étude d'armure isolée ; la référence ne démontre pas que la couronne biologique est amovible. Les genouillères et jambières sont regroupées par côté. Le statut reste `generated-unvalidated`, sans certification artistique humaine de fidélité 1:1, sans nouveau cycle animé et sans validation de campagne.
