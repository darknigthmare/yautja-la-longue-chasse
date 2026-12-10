# Reprise 4 — source composée et corrections de continuité

## État de cette source

La source publiée est [`d9338db893c5ac937aed83f5053fc651f95e2572`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d9338db893c5ac937aed83f5053fc651f95e2572). Son arbre `528186b7be06cf7076cc1c0b577510f015916e4c` est identique à celui du commit local `e239f79e43f39b438ef37952ca0b562c7dc5767b`, qui fixe les six fichiers du dernier lot.

La génération officielle correspond au [run 48589656671](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48589656671). Ce document décrit les changements et les preuves de source. La décision d’admission et la qualification générale de la PR ont leurs propres reçus ; elles ne sont pas déduites du seul résultat des tests locaux.

## Corrections réalisées

### Clôture d’une ancienne chasse

Une ancienne sauvegarde pouvait posséder un contrat de soutien et des consommables sans encore avoir de registre ni de contrat biomask. Si son checkpoint devenait illisible, le renoncement explicite arrivait malgré tout dans le validateur biomask et restait bloqué sur ce checkpoint.

Le cas désormais accepté exige un renoncement explicite, l’absence stricte de tout rapport terminal, un registre biomask absent et une véritable configuration de départ sans contrat biomask. Aucun masque ni registre n’est créé. Un registre ou contrat présent, nul ou invalide continue de suivre les validations ordinaires.

La relecture du sidecar compare le propriétaire, la mission, la rencontre, l’identifiant de sortie et la séquence. Le règlement utilise les véritables fonctions des soutiens et des fournitures. Une écriture en attente n’est reconnue que si son propriétaire et son contenu correspondent exactement au règlement recalculé. Une autre progression reste conservée.

Si les pertes sont confirmées mais que la suppression des archives échoue, la nouvelle tentative vérifie les reçus du même départ avant de nettoyer ces archives. Elle ne réécrit pas les pertes. Le soutien s’appuie sur son vrai validateur de répétition : le premier règlement peut enregistrer l’état du scout puis clôturer, et n’a donc pas un incrément de révision toujours égal à un. Les fournitures utilisent leur propre registre, leur bail et leur réducteur d’abandon. Les contrats biomask actuels conservent une reprise possible après quota ou lecture incertaine.

Le writer général, le callback de confirmation, `save.ts` et les modules métier de validation et de règlement sont inchangés par ce dernier correctif. Les 82 anciennes lignes d’assertions du test de récupération restent présentes dans leur ordre initial.

### Raccords de vérification et rendu

Les harnais de persistance, propriété et mimicry appellent les véritables fonctions biomask, d’apparence et d’apprentissage utilisées par les callbacks du jeu. Les anciens scénarios de refus restent conservés.

L’oracle de récompense du dépeçage transmet toujours le snapshot préalable et le même résultat de mission. Leur JSON est désormais décodé dans le contexte VM du validateur : ce changement évite de confondre un objet d’un autre contexte JavaScript avec un registre invalide. Il ne répare, ne vide et ne simplifie aucun registre.

Les lots précédents de cette même suite corrigent le typage de la vision `native-red`, les références React, le séquencement du cycle physique du masque dans The Isles et des imports manquants de harnais. Le test multiclient attend la fin de la pose réelle du masque et de son flash de démarrage avant de tester le flash manuel.

## Résultats à leurs sources exactes

| Périmètre | Résultat | Source et limite |
|---|---:|---|
| Reprise, propriété, persistance, mimicry | 65/65 | Quatre fichiers complets sur les six fichiers ensuite publiés dans d933. |
| Hôte biomask | 33/33 | Fichier complet sur le même lot figé. |
| Clôture et retour au vaisseau | 8/8 | Sélection exacte `retire\|retirement\|renunciation`, sans qualification nouvelle des 64 cas du fichier entier. |
| Catalogue actuel | 34/34 | Arbre acf2, identique à la source API 20bd. Les 274 images requises ont été matérialisées à leurs octets Git. |
| The Isles multiclient natif | 21/21 | Arbre acf2/API 20bd, Chromium 158.0.8127.0 ; aucun crash, erreur ou ressource résiduelle annoncée. |
| Harnais supplémentaires de vie | 31/31 | Quatre fichiers complets sur acf2/API 20bd. |
| Oracle dépeçage : domaine JSON | 9/9 | Probe du validateur ; ne remplace ni le navigateur complet ni une exécution du reducer de récompense. |
| Réserve : étapes officielles | 563/563 et huit recettes navigateur | Source AAEE. Le job complet restait en échec sur les harnais partagés et le lint ; les captures de cet artefact n’ont pas été relues ici. |

Les essais intermédiaires 51/54, 57/59 et 62/65 restent archivés comme échecs. Les tentatives interrompues par manque de ressources et les préparations arrêtées sur un fichier manquant ne sont pas transformées en réussites. Les tests Node locaux utilisent 24.22.3 ; les générateurs officiels utilisent Node 22.

Les preuves brutes, programmes de revue, index, captures et empreintes antérieures sont contenus dans les cinq archives `intermediate-evidence-part-*.zip`. Chaque archive est indépendante, avec son `PART.json`. L’index global `intermediate-evidence-index.json` permet de vérifier tous les fichiers. L’artefact officiel final et ses revues seront ajoutés séparément après leur réception. Cette observation ne contient pas encore de décision d’admission finale.

## Composition et limites du périmètre

La composition AAEE réunit les travaux PHG/audio, Réserve, parcours de vie/Enforcer, réglages des biomasks, anatomies de prélèvement, personnages modulaires, cycle biomask et page Dev. Les corrections 0722, 20bd et d933 prolongent cette composition.

Six PR sources ont reçu de nouvelles têtes pendant le travail. La [revue du prochain lot](next-source-pr-review/summary.md), reconfirmée le 10 décembre 2026 à 17 h 27 Paris, distingue les têtes composées des suivantes et compte 14 commits encore nouveaux. Le relevé antérieur `source-pr-heads-observed-late.json` reste conservé avec sa propre date. Une PR qui a avancé ne doit pas être fermée ou déclarée entièrement intégrée sur la seule preuve de sa version antérieure.

La suite de #315 contient neuf preuves actives d’une autre source : elles devront être archivées et ne pourront pas remplacer cette admission. La suite de #318 ajoute une étude de support City Hunter ; le futur catalogue devra reprendre sa provenance et passer à 408 lignes cohérentes. Les 29 nouveaux PNG recensés dans les six suites n’ont pas été examinés artistiquement ici. La PR #322 reste hors de ce lot.

La clinique composée préserve les bras absents ou reconstruits, le dossier du propriétaire et les règlements. Les jambes et les yeux restent incomplets dans la projection graphique ; la présence de sources de jambe ne démontre pas leur raccord dans le rendu du joueur. Les conséquences de modification élective sont des règles de clan du jeu, et ne sont pas présentées comme une interdiction universelle du canon.

Les états artistiques `generated-unvalidated` restent explicites. Une égalité d’octets, une image peinte ou un test navigateur réussi n’accorde aucune certification de fidélité 1:1, d’animation complète ou de conformité de tout le roster. Le classeur d’audit conserve ces limites et dix priorités concrètes, avec les six feuilles historiques intactes.
