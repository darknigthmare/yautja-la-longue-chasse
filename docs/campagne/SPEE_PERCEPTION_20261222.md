# SPEE · Le temps qu'il fait et le leurre

Story : SPEE-PERCEPTION-1222. Bible SPEE : V98 (leurre sonore), V75 et V78 (la météo change la perception).

## Règles

- **Air.** `exoSenses.ts` tire de la météo quatre facteurs, tous entre un plancher et 1 : vue, ouïe, odorat, traces.
  La brume et la poussière raccourcissent la vue des bêtes **et** celle du masque ; la pluie couvre les pas et l'odeur,
  et lave le sang plus vite. Le HUD ne le dit que sous 0,8 (« Vue courte · pas et odeur couverts »).
- **Leurre.** Touche J, bouton « Leurre », appui du stick droit. Il coûte 14 de charge, tombe à 24 m au plus, appelle 14 s,
  puis demande 24 s de recharge. Les prédateurs qui l'entendent (72 m, moins sous la pluie) viennent le briser ;
  les troupeaux s'en écartent. Une bête qui a déjà senti le chasseur, qui fuit ou qui est jeune l'ignore.
- Le leurre vit en mémoire seulement : aucun format de sauvegarde ne change.

Valeurs : `app/game/spee/data/exoSenses.json`.

## Vérifié

- `tests/spee-exo-senses.test.mjs` : 7 tests ; suite SPEE : 125 fichiers sans échec.
- Recettes navigateur `leurre` (clavier, 1280 × 720), `leurretactile` et `tactile` (390 × 844), `moyen`, `masque`.
- Captures relues : `production/qa/evidence/spee-perception-20261222/`.

## Limites

Rendu logiciel seulement : ni carte graphique réelle ni téléphone réel. Les plantes chasseuses n'entendent pas le leurre :
elles ne sentent que les pas. Le capteur et le piège de la bible restent à faire.
