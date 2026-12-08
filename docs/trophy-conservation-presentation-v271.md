# V271 — Présentation des prises dans l’atelier

## Résultat

La prise humaine « Crâne et colonne » conserve désormais son illustration anatomique après le retour de chasse. Le panneau de conservation affiche le crâne humain V270 et les huit sections de la colonne déjà employée pendant l’extraction. Le montage ajoute un support, puis la réserve conserve une vignette de cette même pièce à côté de son espèce, de sa quantité et de sa qualité moyenne.

Le composant de présentation est `app/game/ConservationSpecimenV271.tsx`. Il est utilisé par le véritable `ConservationPanelV112`, dans ses cartes et sa réserve. Aucune page de remplacement n’est ajoutée au jeu. Les deux points d’entrée de `GameClient` transmettent les réglages de violence et de mouvements réduits au panneau.

## Identité et ressources

Le rendu détaillé exige simultanément `partId: "skull"`, une espèce appartenant à `HUMAN_SKULL_PREY_IDS_V270` et la désactivation de la violence réduite. Cette liste reste celle des **34 sources humaines explicitement admises** par le prélèvement V270. Le panneau n’étend ni le catalogue anatomique, ni les permissions de récolte. Les autres pièces conservent leur représentation symbolique et leurs libellés existants.

| Ressource existante | Utilisation |
| --- | --- |
| `public/game/rituals/v270/human-skull.png` | Crâne humain de 1254 × 1254 pixels, recadré à partir de `HUMAN_SKULL_ART_V270.source`. L’attache suit son point `neckSource`. |
| `public/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp` | Source de 256 × 384 pixels ; huit sections du même recadrage de colonne utilisé par le rendu du trophée en chasse. |

Le cadre de montage et les repères de préparation sont vectoriels. Le nettoyage, le traitement et le séchage ne remplacent pas la pièce par des anatomies inventées ou de nouvelles textures supposées représenter un état biologique. Ils rendent lisible la progression réelle, tandis que le support distingue la pièce montée. La colonne de cet aperçu est statique ; l’aperçu ne simule pas une nouvelle extraction ni une physique de suspension.

Le contrat d’inventaire reste inchangé : espèce, identifiant, partie, libellé, qualité, masse, volume, reçus, frais, usure et réserve appartiennent toujours aux systèmes existants. Les trophées d’équipement V18 restent distincts.

## Actions et états

Les quatre repères sont calculés depuis le stade sauvegardé du spécimen et l’éventuel travail actif ou suspendu. Ils indiquent une étape terminée, prête, en cours avec son nombre de gestes, suspendue, ou à venir.

| Étape | Frais existants | Gestes existants | Retour visuel après un geste accepté |
| --- | ---: | ---: | --- |
| Nettoyage | 2 marques | 3 | Passage de l’outil |
| Traitement | 4 marques | 4 | Repère de traitement |
| Séchage | 3 marques | 5 | Lignes d’air |
| Montage | 5 marques | 3 | Repères de fixation |

L’effet de 640 ms commence uniquement après un appel `onAction("work", id)` retournant `ok: true` pour un travail actif. Son délai local ne fait que supprimer l’effet. Il ne valide aucun geste et ne modifie aucun état de jeu. Un refus de sauvegarde laisse les gestes, les frais et les repères inchangés. La conservation reste manuelle : aucun progrès pendant une absence ou simplement parce qu’une animation se termine.

## Accessibilité et repli

`reducedGore` vaut **true par défaut**. Dans ce mode, le composant ne crée aucun élément SVG `<image>` : ni le crâne ni la colonne ne sont demandés au serveur. Cela vaut aussi pour les pièces montées et la réserve. Le nom, l’espèce, la qualité, le stade et les commandes demeurent lisibles à côté d’un symbole sobre.

Le réglage `reducedMotion` supprime le groupe de l’effet. La préférence système `prefers-reduced-motion: reduce` masque également cet effet par CSS lorsque la prop du jeu est désactivée. Les informations persistantes et la barre de gestes restent présentes.

Si une ressource anatomique échoue, l’aperçu revient au symbole et affiche « Illustration indisponible » ; les actions de préparation continuent de fonctionner. L’illustration est décorative pour les technologies d’assistance. L’identité textuelle, la liste des étapes, les commandes clavier et le focus visible portent les informations nécessaires.

## Vérification du 8 décembre 2026

### Navigateur avec les composants et règles de production

```sh
CONSERVATION_QA_OUTPUT=production/hunt-feedback-v271/conservation \
CHROMIUM_EXECUTABLE=/tmp/chromium \
node scripts/qa-trophy-conservation-v271.mjs
```

**8 scénarios réussis, aucune erreur JavaScript et aucune ressource réelle absente.** Le fixture `tests/browser/trophy-conservation-v271.fixture.tsx` initialise un prélèvement avec `registerRitePreyV77`, `startHuntRiteV77`, `stepHuntRiteV77` et le contrôle d’emport réel. Il effectue le retour avec `deliverHarvestV112`. Le panneau utilise ensuite les véritables fonctions de conservation ; chaque action acceptée est écrite dans un stockage local de test puis relue avec `parseSaveImport`.

Les scénarios parcourus vérifient :

1. Une vraie prise humaine rapportée, les deux images réellement décodées à leurs dimensions attendues, les huit sections de colonne et la première étape prête.
2. Un refus d’enregistrement qui ne change ni l’inventaire, ni les marques, ni les gestes, et ne déclenche aucun effet de travail réussi.
3. La confirmation par Entrée au clavier, la pause, le rechargement du navigateur et la reprise avec conservation des gestes et des frais déjà payés.
4. Les **15 gestes**, les quatre étapes et leurs rechargements ; **14 marques** dépensées ; le support de montage puis une seule entrée dans la réserve, encore présente après rechargement.
5. Un écran de **390 px**, sans débordement horizontal, avec violence et mouvements réduits : zéro requête anatomique, zéro élément `<image>`, progression réelle conservée et aucun effet animé.
6. La suppression de l’animation par la préférence système de mouvements réduits, même lorsque la prop du jeu vaut false.
7. Une image de crâne volontairement interceptée en 404 : repli symbolique nommé et gestes toujours utilisables.
8. Un vrai prélèvement d’os xénomorphe : identité symbolique conservée, sans image humaine ni requête anatomique humaine.

Les captures ont été ouvertes et inspectées :

| Fichier dans `production/hunt-feedback-v271/conservation/` | État observé |
| --- | --- |
| `01-prise-brute.png` | Prise rapportée, identité, dimensions et première étape prête. |
| `02-prise-montee.png` | Même pièce montée, support et quatre étapes terminées. |
| `03-reserve.png` | Vignette montée à côté de la quantité, de l’espèce et de la qualité moyenne. |
| `04-mobile-reduit.png` | Présentation mobile sobre avec un geste de nettoyage confirmé. |

`report.json` conserve les résultats, les dimensions décodées, les empreintes des ressources réellement servies, du bundle et de ses sources. L’attente du rendu repose sur la présence du composant et le décodage explicite des deux images, pas sur une temporisation ou un état global `networkidle`.

Cette preuve utilise le panneau de production et les règles réelles dans un fixture navigateur avec un propriétaire de sauvegarde isolé. Elle ne prétend pas avoir joué toute la campagne, ni tester l’orchestration de stockage de `GameClient`, ni remplacer une revue artistique humaine. Le refus d’enregistrement est injecté par le propriétaire de sauvegarde du fixture. Le test d’image absente intercepte volontairement cette seule image et ne signifie pas qu’un fichier manque dans le dépôt.

### Régressions ciblées

```sh
node --experimental-strip-types --test --test-reporter=spec \
  tests/human-skull-conservation-v270.test.mjs \
  tests/trophy-conservation-presentation-v271.test.mjs
```

**8 tests réussis** au total, exécutés dans deux commandes ciblées. Les six régressions V270 couvrent le catalogue, la récolte, le retour, le cycle réel, les reçus, l’import et l’usure. Les deux tests V271 confrontent le rendu détaillé aux catalogues V7/V8 et vérifient l’absence de ressource anatomique pour les 34 sources à tous les stades, par défaut, en violence réduite explicite et en aperçu de réserve. Ces tests de rendu statique vérifient le filtrage des ressources ; le cycle de clics est couvert séparément par la preuve navigateur ci-dessus.

ESLint passe sur les deux composants, le fixture, le runner et le nouveau test. Aucun contrôle TypeScript complet du dépôt n’est revendiqué par cette passe.

## Guides et limites de référence

`AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, le catalogue local des références et les guides Next locaux sur les composants client/serveur et le CSS ont été consultés avant les changements TSX. Les références externes épinglées `custom-engines.md` et `game-feel/SKILL.md` n’étaient pas accessibles pendant cette passe. Les décisions reposent sur les consignes locales, les ressources existantes inspectées et les états de production exécutés.
