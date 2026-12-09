# Amengi — production complémentaire v2

Cette livraison contient **11 nouvelles images finales** : huit poses clés pour quatre combattants et trois objets interactifs distincts. Les PNG sélectionnés sont des copies byte-identiques des sorties de l’outil intégré `image_gen.imagegen`. Les WebP sont des exports à dimensions conservées ; les pixels alpha sont vérifiés identiques à ceux des PNG. Les vingt masters antérieurs restent inchangés.

## Contenu livré

| Personnage / objet | Images finales | Fonction |
| --- | --- | --- |
| AME-P01 — Éclaireur des cendres | `AME-P01-attack-telegraph`, `AME-P01-attack-impact` | Préparation et fin de coupe au couteau |
| AME-P03 — Récupérateur de reliques | `AME-P03-attack-telegraph`, `AME-P03-attack-impact` | Préparation et fin de frappe au crochet |
| AME-P05 — Porte-carapace | `AME-P05-attack-telegraph`, `AME-P05-attack-impact` | Préparation et fin de poussée du bouclier |
| AME-I02 — Lancier des fosses | `AME-I02-attack-telegraph`, `AME-I02-attack-impact` | Préparation et fin d’estoc à deux mains |
| Relais d’entraves | `AME-PROP-RESTRAINT-RELAY` | Machine ancienne avec accès et conduites |
| Reliquaire ancestral | `AME-PROP-ANCESTRAL-RELIQUARY` | Conteneur fermé, trois verrous, raccord de lecture |
| Citerne paria | `AME-PROP-PARIAH-CISTERN` | Réservoir réparé avec vanne, conduite et raccord |

Chaque identifiant existe en `.png` source et `.webp` runtime dans `public/game/amengi-v1/production-v2/`. Les huit poses et le relais mesurent 1024 × 1536 ; le reliquaire et la citerne, 1536 × 1024.

Les quatre combattants ont été dérivés de leurs masters exacts actuels, inspectés avant l’édition. La morphologie statuaire de P01, la tête avancée aux grands yeux de P03/I02 et la face à nervures verticales de P05 sont maintenues. Les objets sont des conceptions originales du projet. Le reliquaire est fermé : aucune apparence de biomask d’Alpha n’est inventée dans ce sprite.

## Statut et limites

Les onze images ont été produites et inspectées par l’agent. La validation artistique humaine n’est pas acquise. Cette livraison ne certifie pas une fidélité officielle 1:1, un rig ou des cycles d’animation complets. Les poses ont été générées séparément ; les interpolations de membres et les raccords à l’échelle réelle doivent être appréciés dans le jeu. « Impact » est la fin du coup exécuté, pas une image de blessure.

La première tentative des deux poses P03 avait déplacé l’outil dans l’autre bras. Ces essais ne sont pas retenus. Les prompts et reçus correspondants restent dans `attempts/` ; les deux finals ont été régénérés depuis le master pour garder le crochet dans le bras d’origine. Une tentative initiale de P03 n’a pas donné de fichier récupérable et n’entre pas dans le compte des assets. Aucun essai rejeté n’est utilisé au runtime.

La transparence utile est définie par `alpha >= 16`. Tous les pixels répondant à ce seuil restent à l’intérieur du cadre. De très faibles pixels de bord `alpha=1` peuvent subsister ; ils sont déclarés dans le manifeste. Le fond brun visible dans certains lecteurs ignorant l’alpha n’est pas une couleur de fond à afficher. Aucune suppression de fond, retouche ou correction de pixels par code n’a été effectuée sur les PNG.

## Ancrages et échelle

`calibration.json` conserve les repères source : `pivot`, `bodyTopY`, `feetY`, `bodyHeightPx` et `scaleCorrection`. Le pivot se place sous les pieds, au point le plus bas visible ; les appuis arrière peuvent apparaître plus hauts à cause de la perspective. Le sommet du corps exclut la lance, le bouclier levé ou le sac dépassant la tête.

Le renderer utilise `scale = actor.height / referenceBodyHeight`, puis translate l’image par le pivot. `referenceBodyHeight = masterBodyHeightPx / scaleCorrection`. Il ne doit pas normaliser chaque pose par sa boîte alpha : une arme levée ferait rétrécir le personnage et une posture accroupie serait artificiellement étirée. Les facteurs sont des estimations artistiques par comparaison du crâne et du torse ; les repères manuels ont une précision indicative d’environ ±12 pixels.

Le manifeste expose directement `assets[].sprite` et `masters[].sprite` pour le renderer : `src`, `width`, `height`, `bounds`, `facing`, `pivot`, `referenceBodyHeight`. Les quatre masters runtime conservent leur ancienne réduction à 0,75 ; les onze nouveaux WebP sont à l’échelle 1 de leur PNG. Les deux ensembles sont calibrés explicitement.

## Provenance et reproductibilité

`manifest.json` contient les empreintes des PNG, WebP, prompts et références exactes ; dimensions ; poids ; bornes alpha ; reçus de génération ; notes d’inspection ; et vérification des vingt masters. Les prompts soumis sont conservés sans réécriture dans `prompts/`. Le manifeste distingue l’empreinte du fichier texte (avec son saut de ligne final) de celle du texte soumis à la génération.

Depuis la racine du dépôt complet, avec ses dépendances installées :

```sh
node art-source/amengi/20261209/production-v2/export-runtime.mjs
node art-source/amengi/20261209/production-v2/export-runtime.mjs --check
node art-source/amengi/20261209/production-v2/build-gallery.mjs
python art-source/amengi/20261209/production-v2/package-offline.py
```

L’export emploie Sharp 0.35.4 / libwebp 1.6.0, qualité 90, qualité alpha 100, effort 6, sans recadrage ni redimensionnement. `--check` régénère les WebP en mémoire, compare leurs empreintes, vérifie leur alpha et les deux copies du manifeste. Le reçu garde le chemin temporaire de l’outil pour l’audit ; après clonage du dépôt, si cette sortie temporaire n’existe plus, le script vérifie les PNG livrés contre l’empreinte de sortie déjà auditée et enregistrée dans le manifeste. La génération artistique elle-même est non déterministe : conserver les prompts n’implique pas que le modèle puisse recréer les mêmes octets. Les sources PNG exactes sont donc livrées.

## Galerie et archive hors ligne

La galerie `public/game/amengi-v1/production-v2/index.html` n’emploie aucune dépendance internet. Elle montre quinze cartes : quatre masters, huit poses clés et trois objets. Les fonds sombre, clair et damier permettent de revoir la transparence ; les aperçus appliquent la calibration des pieds. Les liens source utilisent les noms locaux `./ID.png`, `./ID.webp` et `../AME-P01.png` (idem P03/P05/I02).

Le ZIP complémentaire contient les onze PNG/WebP finals, les quatre masters de référence, leurs quatre exports antérieurs, la galerie, le manifeste, les prompts, les reçus et les scripts. Ouvrir `public/game/amengi-v1/production-v2/index.html` après extraction. Le lien de téléchargement de l’archive se masque automatiquement en ouverture locale pour éviter un lien vers l’archive elle-même. La galerie est utilisable sans installer le dépôt ; les scripts de vérification restent destinés au dépôt complet.
