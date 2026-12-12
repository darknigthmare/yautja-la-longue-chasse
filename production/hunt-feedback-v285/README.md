# V285 — registre de livraison et de vérification

**11 décembre 2026 — continuation de « Améliorer les animations gore 7-Old ».**

**Complément final : [dépôt pendant une victoire et raccord des anciens tests](ci-followup/README.md).**
La recette finale après ce correctif est `conservation/attempt05` ; les résultats
initialement consignés ci-dessous restent ceux de la première publication V285.

Base publiée : `5b7d112d05c21a0375431c5bbcd84f374ad9324c`.
Branche : `feat/hunt-anatomy-victory-v282-20261210`.
Publication dans la [PR #317](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/317).
Le [chapitre V285](../../docs/CHANTIER_GORE_V285.md) décrit le comportement,
la compatibilité des sauvegardes et les besoins artistiques encore ouverts.

## Livré

Trois PNG complémentaires, un contact de travail Hell Hound mesuré, la
préservation des empreintes anatomiques dans la réserve, une identité de
lot cohérente à la forge, des libellés lisibles et la correction des chemins
de textures dans les copies partielles des deux workflows concernés.

| PNG ajouté | Correspondance | États servis | Octets |
| --- | --- | --- | ---: |
| [cleaned-weyland-synth-optic.png](../../public/game/assets/v285/hunt-trophy-art/cleaned-weyland-synth-optic.png) | Synthétique Weyland / optique | Nettoyé, traité, séché, monté | 904 173 |
| [cleaned-weyland-synth-secondary-coupler.png](../../public/game/assets/v285/hunt-trophy-art/cleaned-weyland-synth-secondary-coupler.png) | Synthétique Weyland / coupleur secondaire | Nettoyé, traité, séché, monté | 908 822 |
| [raw-hell-hound-lower-jaw.png](../../public/game/assets/v285/hunt-trophy-art/raw-hell-hound-lower-jaw.png) | Hell Hound / mâchoire inférieure | Brut | 898 959 |

**Total ajouté : 2 711 954 octets. Registre cumulé : 11 PNG, dont 5 bruts
et 6 bases préparées.** Une base préparée sert quatre états. Les trois
fichiers sont les sorties originales de génération, sans modification
programmée de pixels. Les six points pivot/extrémité ont un alpha de 253.

Le [registre d’intégration](art/integration.json) contient les dimensions,
SHA-256, limites alpha, pivots, extrémités et hauteurs de référence.
Les [prompts synthétiques](art/synthetic-cleaned-prompts.json), leur
[provenance](art/synthetic-cleaned-provenance.json), le [prompt Hell Hound](art/hellhound-raw-prompt.json)
et sa [provenance](art/hellhound-raw-provenance.json) conservent les références
et les limites de fidélité. [L’inspection Hell Hound](art/hellhound-raw-inspection.png)
est une figure de contrôle du contact source ; ce n’est pas une autre image
destinée au jeu.

## Contrôles de code

| Contrôle | Résultat et périmètre | Preuve |
| --- | --- | --- |
| Tests Node | **122/122**, 11 fichiers ; aucune annulation ni omission | [Sortie TAP](checks/tests.tap), [commande exacte](checks/test-command.json) |
| TypeScript strict ciblé | **8 fichiers modifiés**, 1 186 sources chargées, 0 diagnostic et aucune modification pendant le contrôle | [Rapport TypeScript](typecheck/typescript-details.json) |
| PNG réels | Les 11 identités, SHA-256, dimensions, limites alpha et marges concordent avec le registre cumulé | [Tests des PNG](../../tests/hunt-trophy-sprite-art-v284.test.mjs) |
| Contact Hell Hound | Source épinglée, point `(187, 121)`, projection au sol et suspendue, refus des entrées non admises | [Tests des contacts](../../tests/hunt-corpse-source-work-points-v284.test.mjs) |
| Conservation et réserve | Prélèvements, reçus, retour, paiements, gestes, pauses, imports, archivage et débits de matériaux | [Six régressions V285](../../tests/hunt-trophy-conservation-v285.test.mjs) |
| ESLint | **16 fichiers**, aucune erreur ni nouvel avertissement ; deux avertissements `no-img-element` préexistants dans les aperçus de forge, identiques à la base | [Résultat et empreintes](checks/eslint-result.json), [diagnostics de base](checks/eslint-baseline.json) |
| Chromium final | **22/22 contrôles**, plus **4/4 sous-contrôles Hell Hound**, 10 captures, aucune erreur navigateur ou ressource | [Rapport attempt03](conservation/attempt03/report.json) |
| Workflows | YAML valide, dossiers V284/V285 inclus dans les filtres PR et extractions partielles des deux jobs | [Vérification](checks/workflows.json) |

La suite inclut les vrais callbacks de conservation extraits de `GameClient`,
les sauvegardes V112, la forge V146, les fragments V283, les rendus V282–V285
et les nouveaux cas d’archivage. Ce total est celui de la commande exécutée
pour V285, pas l’addition des résultats des versions précédentes.

Le contrôle TypeScript charge le graphe réel pour vérifier les huit cibles.
Les 1 186 sources chargées ne signifient pas que chaque dépendance a reçu un
diagnostic sémantique exhaustif. Il ne remplace pas un build Next global.

### Cas métier effectivement exercés

Les six pièces entières sont la mandibule Bad Blood, la mâchoire interne
Drone, l’optique, le coupleur et la tête synthétiques ainsi que la mâchoire
Hell Hound. Le septième sujet est une mandibule dont la dent est prélevée
avant la pièce parente. Cette dent est le huitième spécimen reçu.

Les huit reçus causent une usure totale de 40 au retour et un seul devis
d’honneur plafonné à 20. Ce scénario ne crédite pas les récompenses complètes
de mission dans `profile.honor` ; le règlement de mission relève des tests
V112 distincts. Les sept pièces principales effectuent chacune
quatre travaux : 28 jobs, 98 marques et 105 gestes. Les pauses conservent
le geste accompli et la somme déjà payée. Une reprise ne paie pas à nouveau.
La qualité, l’identité et les exclusions restent constantes pendant le
travail. Le rang et la collection des trophées sont contrôlés séparément.

L’archivage et l’import gardent la différence entre un lot complet, un lot
partiel et un ancien lot d’anatomie non consignée. Les doublons physiques
et les claims forgés sont refusés. Les tests de forge vérifient le débit
ciblé et combiné ainsi que la qualité résiduelle exacte des lots distincts.
Le test de présentation d’ancienne réserve refuse toute image intacte
inventée à partir de métadonnées absentes.

## Recette navigateur

Le [driver](../../scripts/qa-hunt-trophy-conservation-v285.mjs) utilise le vrai
`ConservationPanelV112` et les fonctions de conservation de production.
Le capital, les donneurs vaincus et le scénario sont des entrées contrôlées.
La recette n’affecte pas directement un état nettoyé ou monté pour l’obtenir :
elle actionne les boutons, paie les jobs et effectue leurs gestes. Les
rechargements navigateur exportent et réimportent les octets avec les
fonctions de sauvegarde du jeu, dans une enveloppe locale propre à la QA.
Ce n’est pas le démarrage intégral d’une campagne via `GameClient`, ni la
restauration d’une chasse en cours. Les contrôles d’état visuel utilisent le
résolveur de présentation du jeu ; l’identité indépendante des 11 fichiers
et leurs empreintes sont contrôlées par les tests de PNG réels.

La mâchoire Hell Hound dispose aussi d’un scénario de terrain dédié utilisant
`stepGame`, le rig et le rendu natifs. C’est une autre rencontre contrôlée au
sol, distincte du donneur de l’atelier. L’instrumentation expose les fonctions
internes et la banque d’images dans le bundle de preuve, sans remplacer le
corps de ces fonctions. Les résultats, captures et empreintes
du passage final sont consignés dans [verification.json](verification.json).

Le passage final valide **105 gestes, 28 jobs, 98 marques et deux rechargements**.
Les **11 PNG sont servis par l’atelier avant tout préchargement natif** de
la rencontre complémentaire. Les huit cartes conservent le stade DOM exact
et le cadre de montage uniquement lorsque la pièce est montée. En réserve,
la mandibule sans dent ne reçoit pas de PNG intact ; sa mention d’absence
reste à l’extérieur de la vignette compacte.

La scène Hell Hound dessine le PNG détaché zéro fois à la coupe, puis une fois
en tenue et une fois en victoire. Les vérifications de main, de contact et de
reçu s’ajoutent à cette preuve du rendu complet. Le terrain contrôlé ne teste
pas une nouvelle scène suspendue ; la projection suspendue du contact est
couverte par les tests de coordonnées.

**885 sources et 11 PNG sont inchangés avant/après ; 62 textures servies sont
identifiées.** Aucune erreur de ressource ou de navigateur n’est observée.
Les trois captures ci-dessous ont été relues individuellement ; leurs octets
sont identiques à ceux inspectés sur le passage précédent.

| Capture finale | Contenu |
| --- | --- |
| [01 — Retour brut](conservation/attempt03/01-real-return-raw.png) | Huit spécimens issus de leurs prélèvements, dont la dent séparée |
| [03 — Pause et rechargement](conservation/attempt03/03-paused-after-browser-reload.png) | Job conservé après un geste et paiement déjà acquis |
| [07 — Montage](conservation/attempt03/07-real-stage-mounted.png) | Six bases préparées et parent incomplet, dent toujours brute |
| [09 — Réserve rechargée](conservation/attempt03/09-permanent-reserve-after-reload.png) | Deux lots de mandibule et absence de dent lisible |
| [10 — Terrain Hell Hound](conservation/attempt03/10-hellhound-jaw-native-cut-held-victory.png) | Coupe, tenue et victoire issues de la simulation native |

Reproduction depuis la racine du dépôt avec les dépendances installées :

```bash
HUNT_CONSERVATION_QA_OUTPUT=production/hunt-feedback-v285/conservation/reproduction node scripts/qa-hunt-trophy-conservation-v285.mjs
```

Le driver documente ses paramètres de Chromium et son répertoire de sortie.
La commande exacte de la suite Node est stockée dans `checks/test-command.json`.

## Diagnostics conservés

La première exécution simultanée de la suite et du compilateur a interrompu
le worker TypeScript par `SIGKILL` et le chargement du test de callbacks
V112. Elle n’a pas produit de diagnostic TypeScript exploitable. Les deux
commandes ont ensuite été exécutées séparément : huit cibles strictes
validées et 122 tests réussis. Les journaux initiaux restent dans
[diagnostics](diagnostics/) et ne sont pas des preuves de réussite.

La première recette navigateur a validé le retour, les 28 jobs et le
rangement distinct avant de s’arrêter sur une assertion de test obsolète :
elle exigeait le libellé à la fois dans la vignette compacte et à côté.
Le produit rend volontairement ce texte à l’extérieur pour qu’il reste
lisible. Le contrôle final vérifie le libellé externe et l’absence du doublon
interne. Le [rapport initial](conservation/attempt01/report.json) conserve
ce diagnostic ; ses captures ne sont pas présentées comme un passage final.
`attempt02` a réussi. `attempt03` est la preuve finale après renforcement des
gardes sur le rendu dans la scène complète, le stade DOM et l’attribution des
chargements à l’atelier avant préchargement terrain. Aucun correctif produit
n’a été nécessaire entre ces deux passages.

## CI et limites

Sur la base V284, [dev-travel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48786540252/job/149988266189)
avait réussi ses 19 scènes mais échoué sur quatre PNG V284 absents de son
checkout. Les chemins V284 et V285 sont désormais inclus dans ses filtres
et son extraction partielle, ainsi que dans le workflow gameplay. Ce dernier
exécute les régressions V285 même si une autre étape indépendante échoue,
dès lors que les dépendances ont été installées et le job non annulé.
Les résultats distants doivent être lus sur le commit publié de cette passe ;
les vérifications locales ne constituent pas une annonce de CI globale verte.

Les images restent `generated-review-draft`. Les corps redessinés après
retrait de pièces occultées, les autres espèces et vues, les images distinctes
de chaque degré de préparation et la validation artistique humaine restent
ouverts. Ni la campagne entière ni l’écoute des sons ne sont couvertes par
cette recette. La branche publiée n’est pas une fusion de PR.
