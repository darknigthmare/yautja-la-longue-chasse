# Spiked Tail — corps modulaire d’après la photo utilisateur

Identifiant : `observations-spiked-tail`. Ce lot est additif : il ne réécrit aucun ancien corps, aucun ancien asset et aucun manifeste agrégé.

## Livrable

Le corps comporte **15 segments anatomiques permanents** et **17 équipements amovibles**. La couronne crânienne et les rayures font partie du sous-corps. Le respirateur, les plaques olive, la protection des pieds, le gant bronze et l’appendice dorsal restent séparables. Le gant bronze n’est activé que du côté présent sur la photographie.

- Record à fusionner : `compiled/observations-spiked-tail.json`.
- Assets : `public/assets/user-variants/observations-spiked-tail/`, depuis la racine du dépôt.
- Référence du catalogue : `public/assets/user-variants/observations-spiked-tail-ref.webp` ; c’est un véritable WebP sans perte, dérivé de la photo conservée à côté.
- Planche de contrôle : `qa/source-and-model.png`.
- Source utilisateur exacte : `source/user-spiked-reference.jpg`.
- Prompt exact : `prompt.txt`.
- Source générée retenue : `generated/observations-spiked-tail-kit-v1.png`.
- Traçabilité, empreintes et limites : `provenance.json`.

Une seule génération a été effectuée avec le **tool builtin image_gen**, en demandant un fond transparent. Aucune régénération, aucun appel CLI. Le fichier produit par l’outil reste aussi à son emplacement original, indiqué dans la provenance. L’autre image fournie à l’outil ne servait qu’à expliquer l’organisation d’un kit, pas l’identité du personnage.

## Reconstruction et articulation

`build.py` réutilise `scripts/build-user-variants-20261205.py:build_one` pour le découpage, les assets, l’assemblage, les empreintes et le record. Le wrapper contient seulement le profil de segmentation et les pivots mesurés pour cette anatomie. Le cou est à 23,5 % de la hauteur, afin de garder la tête couronnée entière ; les coudes et poignets suivent aussi le corps produit.

Les caps d’articulation répètent uniquement les pixels opaques du sous-corps. La recomposition des 15 segments donne une **erreur RGBA maximale de 0** par rapport au sous-corps normalisé par l’extracteur. Les 14 jonctions possèdent une zone opaque partagée ; la plus petite contient 1 155 pixels. Les seuils de nettoyage alpha historiques sont conservés et consignés dans `qa/anatomy-report.json`.

La planche navigateur utilise les vrais modules du renderer Canvas, avec un catalogue enrichi uniquement en mémoire pour le test. Les quatre poses chargent chacune **32/32 calques**, sans fichier manquant ni erreur JavaScript. Le record compilé vérifie également l’existence de chaque URL, y compris `referenceSrc`.

Reproduire l’export et la planche depuis la racine du dépôt :

```bash
python production/user-body-observations-20261208/spiked-tail/build.py
CHROMIUM_PATH=/tmp/chromium node production/user-body-observations-20261208/spiked-tail/qa.mjs
```

## Limites artistiques explicites

Statut : `generated-unvalidated`, fidélité canonique `not-certified-1-to-1`.

La photo ne montre pas la peau sous les plaques, la face sous le respirateur ni toutes les surfaces arrière. Ces zones et la pose neutre sont des reconstructions. La silhouette, la couronne, la palette, le respirateur et l’armure sont repris de la référence visible ; le visage caché ne doit pas être présenté comme un modèle canonique validé.

L’appendice dorsal est une pièce visuelle attachée au torse. Il n’a pas de squelette de queue autonome. Ce lot ne produit pas non plus de nouvelles vues latérales ou arrière de cinéma.

Aucun asset d’arme produite de cette identité exacte n’a été trouvé dans le catalogue inspecté. `weaponEntryIds` reste donc vide ; aucun canon d’épaule générique, aucune arme d’un autre personnage et aucun masque Kenner à visière orange n’ont été associés au record.
