# Xeno Prime — huit états reconstruits

Les huit variantes annoncées le 6 novembre 2026 à 07:29 puis déclarées revues à 07:34 ne disposent d’aucun ancien nom de fichier, identifiant, lien ou hash vérifiable. Les 156 PNG du dernier manifeste récupéré — 150 sprites et 6 fonds — sont tous présents dans le dépôt, avec leurs empreintes Git exactes. Ce travail ajoute huit **reconstructions nouvelles**, distinctes des sources V2.3 et des originaux historiques introuvables.

Le choix des six bases de tentacules provient de l’inventaire natif et de la description précise des états demandés. Il ne faut pas attribuer rétroactivement les nouveaux identifiants à une ancienne livraison jamais documentée.

## Sélection retenue

| Base native | Nouvelle pose | Dimensions natives | Raccord effectif |
| --- | --- | --- | --- |
| 037 · Tentacule en arche | Arche affaissée, souche et pointe conservées | 1536 × 1024 | Bibliothèque ; décor après neutralisation, salles 03 et 12 |
| 038 · Tentacule en balayage | Balayage affaissé | 1774 × 887 | Bibliothèque, lien vers la base |
| 039 · Tentacule perforant | Perforant affaissé | 1024 × 1536 | Bibliothèque, lien vers la base |
| 040 · Tentacule planté | Arche affaissée entre la souche et la pointe dans la dalle | 1536 × 1024 | Bibliothèque, lien vers la base |
| 041 · Anse de capture | Anse affaissée | 1536 × 1024 | Bibliothèque, lien vers la base |
| 045 · Fouet diagonal | Fouet abaissé | 1536 × 1024 | Bibliothèque, lien vers la base |
| 044 · Constricteur sur pilier | Constricteur sectionné, pilier conservé | 1254 × 1254 | Bibliothèque ; décor après neutralisation, salles 04 et 10 |
| 059 · Matriarche intacte ; 095 en référence secondaire | Tête en recul, berceau fixe | 1671 × 941 | Bibliothèque, comparaison avec 059 et 095 |

Les huit PNG totalisent **11 277 947 octets**. Ils sont copiés tels que renvoyés par ImageGen, sans découpe, redimensionnement, recoloration ou modification de l’alpha par script. Sept premières sorties sont conservées. La tête retient sa seconde version : la première déplaçait le socle et utilisait une toile différente.

La tête finale reste un pixel plus étroite que sa base de référence 1672 × 941. Son PNG est conservé sans traitement ; le manifeste indique le cadre logique de référence. La borne basse opaque du socle est à **y = 788** dans la base comme dans la reconstruction. Cela étaye le calage, sans prouver une égalité des pixels ou de chaque détail.

## Intégration

Le pack « Xeno Prime · huit états reconstruits » est accessible dans la bibliothèque V85. Chaque fiche peut être recherchée par son numéro de base et possède un panneau « Bases natives de comparaison ». Les sources restent des décors ou des références ; elles ne deviennent pas des corps PNJ.

`BuriedCradleScene.tsx` utilise les variantes 037 et 044 uniquement lorsque les quatre décors concernés passent déjà à leur état après neutralisation. Les états avant combat, les pièges et les attaques actives restent inchangés. Les règles de combat et le format des sauvegardes ne sont pas modifiés.

Le moteur actuel n’a pas d’état de recul de tête distinct. La nouvelle tête reste donc associée à ses bases en bibliothèque. Les quatre autres tentacules restent des poses consultables, sans création d’un cycle animé ou d’un déclenchement supplémentaire.

## Vérification

- **Sources :** 156 blobs V2.3 vérifiés, aucune divergence ; liens et empreintes des neuf références natives contrôlés.
- **Nouveaux fichiers :** huit PNG RGBA distincts, dimensions et SHA256 vérifiés ; aucune coupe visible sur le bord à alpha significatif.
- **Compositing :** comparaison des huit bases et variantes dans Chromium sur fonds blanc, magenta et sombre. Le halo brun/bleu aperçu dans la sortie de l’outil provenait des couleurs RGB cachées sous un alpha nul. Il n’apparaît pas dans le rendu réel. Trois reprises d’alpha devenues inutiles sont exclues.
- **Revue visuelle :** deux agents ont inspecté les comparaisons : matière et identité reconnaissables, racines et pointe présentes, pilier complet, socle de la tête maintenu. Aucune validation humaine n’est ajoutée et la fidélité artistique ou pixel à pixel 1:1 n’est pas certifiée.
- **Tests ciblés :** six tests passent, dont le rendu de production avant/après dans les quatre salles concernées et la conservation des identités intactes.
- **Navigateur :** douze contrôles passent sur le vrai composant de bibliothèque : huit états trouvés par leur base, images et références natives chargées, exclusion du filtre PNJ, réinitialisation des filtres et fermeture clavier.

Ce contrôle ne remplace pas un parcours complet de combat ni une validation des cycles d’animation.

## Fichiers de preuve

- [Provenance, prompts, empreintes et sélections](xeno-prime.json)
- [Rapport technique et limites](xeno-qa.json)
- [Comparaison sur fond magenta](xeno-qa/comparison-magenta.png)
- [Comparaison sur fond blanc](xeno-qa/comparison-white.png)
- [Comparaison sur fond sombre](xeno-qa/comparison-dark.png)
- [Bibliothèque : état 037 et base native](xeno-qa/library-037.png)
- [Bibliothèque : tête en recul](xeno-qa/library-059.png)
- [Contrôles de la bibliothèque](xeno-qa/gallery-browser.json)

Commandes de vérification :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/xeno-reconstructed-states-20261204.test.mjs
node scripts/qa-xeno-reconstructed-states-20261204.mjs outputs/qa-xeno-reconstructed-states-20261204
```
