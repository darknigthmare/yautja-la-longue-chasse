# Parcours de vie V7 — accompagner les vingt apprentis

## Résultat

Cette continuation reprend « Vérifier et développer le code 2-Old » après la V5 publiée dans la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315). La V6 locale et ses 59 captures/journaux sont conservés dans les checkpoints `d76c83bf` et `ff5e9b55`. La V7 complète le suivi jouable de l’épreuve personnelle et sa qualification sur les vingt apprentis.

Le panneau de la triade explique maintenant ce qui demande l’intervention du mentor : approcher avec la formation, ouvrir la trajectoire de frappe, replacer le témoin, laisser le temps d’observer, employer un médicomp ou préparer le retour. Son affichage suit les observations et les actes effectivement enregistrés.

## Accès dans la partie

Le parcours reste celui des [épreuves personnelles V5](apprentice-trials-v5-20261210.md). Après ses trois enseignements, un apprenti disponible peut accepter sa proposition. Le mentor part avec cet individu et son témoin dans les deux places de la triade. Pendant cette chasse, ouvrir **Capsules au sol / Vaisseau posé → Triade · ordres et état** : l’épreuve acceptée maintient cette section ouverte.

Le nouveau suivi précède les commandes habituelles **Suivre**, **Tenir**, **Couvrir**, **Regrouper**, **Extraire** et **Stabiliser**. Ces commandes gardent leurs conditions physiques. L’instruction du panneau aide le joueur à choisir son action et à déplacer son propre personnage.

| Situation observée | Ce que le panneau explique |
| --- | --- |
| Adversaire visible, premier engagement encore trop éloigné | Conduire la formation jusqu’au contact en gardant la trajectoire libre |
| Mentor ou équipier dans le couloir de frappe | Déplacer le corps qui gêne ; conserver la vue du témoin |
| Observation ou tenue encore incomplète | Laisser l’apprenti accomplir son geste avant la prise |
| Témoin derrière un obstacle ou trop éloigné | Le replacer avant le coup décisif |
| Apprenti ou témoin blessé | Employer un soin réellement disponible, ou rejoindre un appui assez proche et dégagé |
| Première frappe trop tôt, aide excessive ou prise sans témoin | Préparer une autre proie pour cette épreuve |
| Prise accomplie, retour personnel encore incomplet | S’éloigner, donner Regrouper, puis rejoindre l’apprenti après son trajet |
| Preuve complète | Achever la mission et extraire les deux compagnons vivants avant la reconnaissance aux archives |

Les mesures de déplacement deviennent un pourcentage lisible. Les gestes chronométrés gardent leur durée en secondes. Le panneau ne prononce pas Blooded pendant la chasse : cette reconnaissance appartient toujours à l’assemblée des archives.

## Une progression qui suit la bonne proie

Le suivi V5 choisissait principalement la ligne ayant le plus de dégâts personnels. Une ancienne prise incomplète pouvait donc rester affichée pendant que l’apprenti commençait une nouvelle tentative valide.

La projection V7 conserve d’abord une preuve complète ou un regroupement encore dû après une prise attestée. Ensuite, elle privilégie un adversaire actuellement vu et dont l’épreuve reste réalisable. Les lignes historiques demeurent dans le journal ; le nouvel affichage ne leur ajoute aucun geste.

La part des dégâts affichée est arrondie vers le bas : 49,9 % reste affiché 49 %, avec une part encore à accomplir. Les conditions restent au moins deux frappes personnelles, la moitié des PV maximaux, le coup décisif, le geste propre à l’apprenti et son témoin vivant au bon endroit.

La visibilité du suivi emploie la même portée et les mêmes obstacles que l’épreuve native. Quand la proie disparaît, le panneau conserve les faits observés et invite à retrouver une ligne de vue. Sa position et sa santé actuelles ne sont pas révélées à travers le décor.

## Le témoignage survit à la blessure

Un témoin à terre avant le coup décisif ne peut pas attester ce coup. Un témoin qui tombe après l’avoir vu garde son témoignage : le suivi demande sa stabilisation et rappelle que le reçu existe déjà. Le soin consomme la charge normale, conserve les actes et permet de préparer le retour.

Le décès ou l’abandon d’un participant reste un obstacle à la reconnaissance de cette sortie. La V7 ne recrute aucun remplaçant à partir d’un texte de journal et n’altère aucun registre de perte ou de résidence.

## Vingt conduites éprouvées

La recette V5 couvrait huit profils dans le moteur natif. La continuation exerce les vingt : leurs propres gestes, frappes, attribution de dégâts, témoin, extraction physique, maintien du rang Unblooded au retour, reconnaissance Blooded aux archives et conservation après export/import.

Deux conduites ont demandé un accompagnement adapté :

- **Korr** doit pouvoir rejoindre son marine colonial. Le mentor marche et saute de l’autre côté pour ouvrir le premier engagement, puis prépare le vrai trajet de regroupement. La recette constate dix frappes et 100 % des dégâts personnels.
- **Rhaak** conserve le même adversaire puissant. Le mentor partage le risque, ordonne Tenir avant ses propres soins, revient et redonne Suivre, puis laisse de la place au témoin. La recette constate treize frappes, 55 % des dégâts et la consommation des trois charges originales.

La même graine de placement `0x20261210` est fixée avant chaque scénario. Les statistiques, les dégâts et les conditions du jeu restent ceux des modules existants. Le [rapport des vingt apprentis](../qa/life-paths-v7-20261210/apprentice-twenty/README.md) détaille les commandes et les résultats individuels.

## V6 récupérée et préservée

Le lot précédent était déjà écrit localement. Sa finalisation conserve les 46 PNG et 13 journaux auxquels les documents faisaient référence. Les 120 tests de succession ont été rejoués avec succès pendant cette reprise.

La [V6](life-paths-v6-20261210.md) comprend le legs après clôture réelle de la vie, la revue du descendant, les refus d’écriture et reprises sans doublon, la mémoire personnelle des apprentis Blooded, et le correctif des dimensions natives des biomasks dans le rig DOM. Les preuves de 240 combinaisons de poses et de masques restent celles de leur passage V6 ; elles ne sont pas réattribuées à la V7.

## Portée de cette qualification

Les vingt parcours natifs commencent dans les arènes de contrôle déclarées par V5. Les proies de plus de 75 PV conservent la blessure préalable de 45 % attribuée au mentor à l’admission du scénario. Les objectifs de route et le trophée Apex sont admis à la frontière d’extraction. Le combat, les soins, les déplacements, les témoins et l’embarquement sont réellement simulés.

Chromium vérifie le vrai composant React, ses styles et cinq instantanés produits par un déroulé natif de Velka-Shaar. Cette recette couvre la présentation bureau/mobile, pas une chasse complète pilotée dans le navigateur. Les captures et empreintes sont dans la [qualification V7](../qa/life-paths-v7-20261210/qualification.md).

Les vingt cartes complètes et toutes les difficultés restent à parcourir. Vorr, Veyra et Tseya terminent encore leurs scénarios avec peu de santé ; leur équilibre en campagne reste à approfondir. Le vieillissement continu, la fin jouable Bad Blood E2, la généalogie étendue et les nouvelles cinématiques funéraires restent les chantiers distincts déjà identifiés en V6. Cette continuation ne produit pas de nouvelles textures ni une certification artistique 1:1.

## Cohérence de la campagne

Les propositions et les marques restent les créations personnelles des clans du jeu déjà définies par V5. L’acte appartient à l’apprenti qui l’a accompli ; l’Ancien, le témoin et le mentor conservent chacun leur rôle. Les informations affichées suivent ce que les personnages peuvent percevoir. La [fiche culturelle](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md) guide cette distinction entre geste, observation, souvenir et reconnaissance.

## Points d’entrée techniques

- `app/game/systems/apprenticeTrialGuidanceV7.ts` : projection en lecture seule et sélection du relevé affiché.
- `app/game/systems/apprenticeTrialNativeV5.ts` : accès commun à la perception déjà utilisée par l’épreuve.
- `app/game/HuntCanvas.tsx` : snapshot et panneau de la triade.
- `app/game/ApprenticeTrialFieldHudV7.tsx` : présentation responsive sans annonce vocale à chaque trame.
- `tests/apprentice-twenty-v7.test.mjs` : vingt parcours natifs et deux diagnostics de conduite.
- `tests/apprentice-guidance-v7.test.mjs` : frontières de perception, de mérite, de témoignage et de soin.
- `.github/workflows/life-paths-v3.yml` : nouvelles recettes ajoutées aux validations existantes, avec conservation du TypeScript global.
