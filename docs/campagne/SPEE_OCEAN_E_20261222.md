# SPEE — océan, rivages et lacs (LIQUIDES-E)

Story : LIQUIDES-E. Rendu seulement : niveau de la mer, houle géométrique, sauvegardes et sol praticable restent ceux de `main`.

| Élément | Règle |
|---|---|
| Profondeur | Déduite de la distance signée au rivage ; le rouge s'éteint d'abord, le bleu en dernier. Fond de sable ou de vase, herbiers, caustiques. |
| Déferlantes | Fronts nets côté terre, écume en dentelle côté large, sur 23 m au plus. |
| Jet de rive | La dernière vague monte et descend sur le sable (−0,6 à 1,3 m). Le sable reste sombre et brillant sous la marque la plus haute. |
| Large | Houle par trains, moutons sur les crêtes les plus hautes, crêtes traversées par le soleil bas. |
| Distance | Un motif plus fin que les pixels s'efface ; la rugosité élargit alors le reflet du soleil. |
| Végétation | Plus de touffes ni de cailloux dans le jet de rive ; les berges de lac ne changent pas. |

En qualité « eco » (`weatherTier` 0), l’ancien rivage est conservé : ni fond, ni jet de rive, ni moutons.

## Recette

`QA_OUT=<dossier> node scripts/qa-spee-ocean-20261222.mjs` ouvre la vraie `PlanetView` sur huit points de vue.
`QA_AVANT=<dossier>` rejoue d'anciennes versions de `planetSoil.ts` et `planetOcean.ts`.
Captures : `production/qa/evidence/ocean-spee-20261222/`.

## Limites

- Mesuré sur rendu logiciel seulement (1100×620, qualité haute) : plage ≈ 430 → 555 ms, large ≈ 475 → 580 ms, lac inchangé. Aucun GPU ni téléphone réel.
- La profondeur est une estimation par distance, pas une bathymétrie.
- Les lacs vus loin de la rive changent peu.
