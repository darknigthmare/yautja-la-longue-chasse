# Apprentis V6 — géométrie des masques sans équipement

## Correction réalisée

Le défaut relevé sur Narek dans la V5 venait du rendu des images enregistrées dans `HunterRigPreview`, après le calcul du raccord. La feuille globale applique `max-width: 100%` aux images. Les anciens masques de clan sont des images transparentes qui contiennent le repère complet du rig ; leur rectangle enregistré peut dépasser 256 × 384. Le navigateur limitait leur largeur, tout en conservant la hauteur calculée et la position. La peinture se déformait alors que l’émetteur laser utilisait toujours la bonne transformation.

La correction ajoute `maxWidth: "none"` à l’image de `registeredLayerBase` lorsque cette dernière possède un rectangle enregistré. Elle rétablit les dimensions demandées par le registre partagé avec le Canvas. Elle ne modifie aucun fichier d’image, aucune apparence d’apprenti, aucun socket, aucun pivot et aucun réglage personnel `biomaskFitsV1`.

### Mesure du cas Narek

Mesures CSS locales, avant transformation de l’os de tête, pour `clan-carapace-sombre × super × legacy-clan` :

| Grandeur | Avant | Après | Valeur demandée |
| --- | ---: | ---: | ---: |
| Largeur de l’image | 256 | 364,078 | 364,08832 |
| Hauteur de l’image | 546,125 | 546,125 | 546,13248 |
| Contrainte maximale | `100%` | `none` | Aucune contrainte responsive sur cette pièce enregistrée |

Les différences inférieures à 0,05 unité viennent de la précision de mise en page et de sérialisation CSS du navigateur. Les deux captures comparatives utilisent exactement la même recette et les mêmes ressources. Seul `HunterRigPreview.tsx` change parmi les sources de la recette :

- [Avant : Narek, Vorr, Mahka et Tseya](baseline/apprentices-9-12.png)
- [Après : mêmes quatre personnages](corrected/apprentices-9-12.png)
- [Narek aux archives après correction](ceremony-corrected/narek-archive-rig.png)

Le nom du fichier source est `berserker.webp`, mais cette sélection correspond à la **Carapace sombre**, création de clan conservée dans le catalogue. La correction ne la requalifie pas en reproduction du masque du film.

## Qualification sans armure

La recette utilise le vrai `HunterRigPreview`, les apparences des vingt profils et la feuille globale passée dans PostCSS/Tailwind comme dans l’application. Les vues de calage désactivent l’armure, les pièces natives d’armure, le brassard, les armes et les équipements. Les dreadlocks anatomiques sélectionnées restent présentes. Le retour dans la cérémonie équipée est un contrôle d’intégration effectué ensuite ; il ne sert pas au calage.

| Contrôle | Résultat conservé |
| --- | --- |
| Vingt profils × trois poses × deux orientations × porté/retiré | **240 cas** avant et après |
| Déformation du rectangle enregistré avant correction | **108 cas**, sur les dix-huit apprentis originaux ; les deux cadets aux petites images ne présentent pas ce défaut |
| Déformation après correction | **0 cas sur 240** |
| Sources des images et rectangles DOM/Canvas | Identiques au registre natif dans les cas portés |
| Contrôle des équipements masquant la tête | Aucun dans les 240 vues |
| Images choisies | **126**, soit **3 309 515 octets**, vérifiées par OID Git et SHA-256 |
| Erreurs JavaScript / ressources absentes | **0 / 0** |
| Affichage tactile | 390 × 844, aucune largeur de page débordante |
| Tests existants de profils, normalisation, import, lasers, Canvas et THE PIT | **23/23** |
| ESLint du renderer et de la recette | **Code 0** |

Les vingt profils utilisent actuellement quatre gabarits natifs : `young`, `huntress`, `super` et `feral`. La passe ne revendique pas vingt anatomies nouvelles. Les orientations sont gauche et droite du rig 2D existant ; aucune vue de face ou de dos supplémentaire n’a été produite.

### Planches inspectées

Les cinq planches corrigées ont été examinées visuellement, avec et sans masque :

- [Saar-Kesh, Vrakh-Sen, Kaïra-Thal et Drauk-Ven](corrected/apprentices-1-4.png)
- [Selka-Rin, Torek-Sa, Yhara-Kel et Keshri-Na](corrected/apprentices-5-8.png)
- [Vorr-Tek, Mahka-Ruun, Narek-Voss et Tseya-Ka](corrected/apprentices-9-12.png)
- [Rekhan-Sol, Veyra-Neth, Orrak-Tesh et Syra-Vaal](corrected/apprentices-13-16.png)
- [Korr-Nesh, Azhra-Sen, Rhaak-Tul et Velka-Shaar](corrected/apprentices-17-20.png)

La coque n’est plus rejetée sur le côté de la tête par un écrasement horizontal. Les variantes de clan, couleurs, dreads et lasers conservent leur sélection. Les [poses de Narek](corrected/apprentice-narek-poses.png) et la [planche tactile](corrected/mobile-narek-group.png) complètent ces vues.

Les banques de corps, de visages et les animations restent celles du projet. Les différences de texture entre tête Super et corps, les coutures visibles de certaines articulations et les détails individuels encore absents des portraits conceptuels ne sont pas déclarés corrigés. Un résultat de géométrie ne vaut pas validation artistique 1:1.

## Contrôle dans la cérémonie

La recette existante V5 a été rejouée en mode diagnostic avec le nouveau renderer. Le même Narek est mesuré dans `CompanionQuartersScene` et dans un rig isolé. Les ressources, transformations internes et proportions relatives restent identiques. La largeur du masque peut maintenant réellement dépasser celle du repère transparent, au lieu d’être plafonnée par le CSS.

Résultat : **réussi**, 83 images de la scène disponibles, aucune erreur JavaScript, aucune erreur de commande et aucune ressource absente. La fixture de retour reste explicitement admise par le moteur CPU ; cette passe ne prétend pas refaire une chasse dans le navigateur.

- [Rapport avant correction](baseline/report.json)
- [Rapport après correction](corrected/report.json)
- [Empreintes des images sans équipement](corrected/selected-assets.json)
- [Comparaison archives / rig isolé](ceremony-corrected/rig-comparison.json)

## Commandes exécutées

```bash
APPRENTICE_RIG_QA_BASELINE=1 \
APPRENTICE_RIG_QA_OUTPUT=docs/qa/life-paths-v6-20261210/apprentice-fit/baseline \
node scripts/qa-apprentice-rig-fit-v6.mjs

APPRENTICE_RIG_QA_OUTPUT=docs/qa/life-paths-v6-20261210/apprentice-fit/corrected \
node scripts/qa-apprentice-rig-fit-v6.mjs

APPRENTICE_TRIAL_QA_RIG_DIAGNOSTIC=1 \
APPRENTICE_TRIAL_QA_OUTPUT=docs/qa/life-paths-v6-20261210/apprentice-fit/ceremony-corrected \
node scripts/qa-apprentice-trial-v5.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/biomask-fit-profiles-v1.test.mjs \
  tests/biomask-native-render-fit-v1.test.mjs \
  tests/biomask-modular-fit-v1.test.mjs

npx eslint app/game/HunterRigPreview.tsx scripts/qa-apprentice-rig-fit-v6.mjs
```

Le mode baseline s’exécute sur le renderer antérieur à la correction et attend de reproduire le défaut. Il n’est pas destiné à réussir sur le nouveau renderer. La recette normale est celle à utiliser en CI. Les rapports conservent les empreintes exactes de chaque version.

## Références de travail

Lecture des consignes du dépôt, du guide gamedev, des règles de sprites et de la fiche culturelle de relecture ; lecture du guide Next installé relatif aux composants clients. Les références externes épinglées `custom-engines` et `create-game-assets` n’étaient pas accessibles via l’outil de consultation pendant cette passe. La correction repose sur les sources locales du renderer, les registres existants et la reproduction navigateur.
