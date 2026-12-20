# SPEE · G00 — État de préparation et décisions restantes

**20 décembre 2026 · G00 / M0 / A01 partiel.** Le classeur principal et huit classeurs complémentaires ont été lus, les ressources prioritaires ont été échantillonnées et une première référence de tests historiques est reproductible. Trois éléments empêchent de clore cette vérification pour l’intégration prévue. La version courante de Base échoue à la validation, les droits des ressources à intégrer restent à établir et les suites historiques complètes restent à exécuter. Le dossier peut servir à préparer les lots. La cohabitation prévue par le lot G01 de V5.0 reste à démontrer.

## Références et étendue du contrôle

| Source | Constat au moment du relevé | Limite |
|---|---|---|
| [Jeu · main · 7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26) | 1 016 noms de branches distincts parcourus. 9 demandes de fusion ouvertes, dont 5 vers `main` | Le relevé des noms ne compare pas le contenu de toutes les branches |
| Arborescence du jeu | 51 251 entrées Git de type blob hors `public/` et 20 969 sous `public/`, soit **72 220 chemins** | Plusieurs chemins peuvent désigner le même contenu |
| Git LFS | Aucun `filter=lfs` dans les 9 fichiers `.gitattributes` hors `public/`. Aucun fichier d’attributs dans `public/`. Aucun pointeur LFS parmi les 322 fichiers contrôlés | Les autres octets, les archives et l’historique complet restent hors de ce constat |
| [Base · 77621eb9](https://github.com/darknigthmare/Yautja_Base/tree/77621eb9bcbe4db638edba7af91d1156cb71c1f1) | 47 branches recensées et 2 demandes ouvertes. La validation et l’export échouent sur **130 erreurs** relatives aux types de source (50), aux années absentes (78) et aux catégories d’entité (2) | Corriger en amont et régénérer avant toute adoption |
| [Base · f25ac689](https://github.com/darknigthmare/Yautja_Base/tree/f25ac689b62e9188aec6c489f7aac46fa9195203) | 12 tests sur 12 réussis. L’export existant est reproductible à l’octet près | **Repli réservé aux essais isolés H01.** Aucun déploiement, aucune substitution en production |

Les annexes antérieures fondées sur `d9d23e0e` et `32018b8d` restent datées de leur propre revue. Les [preuves Base](SPEE_Correspondances_Base_V105.md), l’[inventaire physique](SPEE_Inventaire_Physique_V103.md) et les [résultats du jeu](SPEE_Baseline_Historique.md) précisent les contrôles par révision.

## Travaux ouverts à rapprocher avant modification

Les identifiants courts ci-dessous correspondent aux têtes de branche relevées. Aucun de ces travaux n’est compté comme acquis sur la référence du jeu. Avant de modifier un fichier partagé, actualiser la tête et la cible de chaque demande concernée, puis comparer les changements effectifs.

| Demande | Tête | Cible | Point à comparer |
|---|---|---|---|
| [412](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/412) | `8df0e656` | `codex/retour-du-chasseur-20261215` | Îlots, plan de chasse et priorité des interactions The Isles |
| [331](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/331) | `3f132911` | `main` | Jungle Hunter, apparence partagée et variantes |
| [330](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/330) | `49a6733e` | `main` | Articulations, canon et établi |
| [327](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/327) | `67a26f2a` | `codex/bible-continuation-phase2-20261210` | Poignet, occlusion et sauvegarde |
| [326](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/326) | `8782a989` | `codex/bible-continuation-phase2-20261210` | Dépôt et reprise de l’outil de forge |
| [324](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/324) | `d514a787` | `integration/resume-github-3-20261210` | Réserve, largage et anatomie |
| [323](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/323) | `8514df20` | `main` | Gestes FPS et mémoire du masque |
| [319](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/319) | `d30d20b3` | `main` | Cycle du masque, réseau et persistance |
| [318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318) | `b8d8109c` | `main` | Personnages modulaires, guidage et forge |

Les extraits de fichiers associent `app/game/IslesModeV1.tsx` aux demandes 412, 323 et 319, et `app/game/GameClient.tsx` aux demandes 331, 326, 323, 319 et 318. Ce recoupement indique où relire les changements. Il n’établit aucun conflit de fusion.

## Réexamen des neuf points historiques

Cette grille reprend les identifiants de blocage de [V5.0](SPEE_Consolidation_AAA_V50.md). Ils sont distincts des tickets de réalisation de [V8.9](SPEE_Tickets_Codex_V89.md). Le [jalon M0](SPEE_Lancement_Codex_V90.md) demande de documenter les écarts. Les essais de vol, de rendu et de migration interviennent dans les lots suivants.

| Point | État vérifié | Preuve ou décision encore attendue |
|---|---|---|
| B01 · Suivi | Lecture directe acquise. [PROGRESSION.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/progression-20261214/PROGRESSION.xlsx) contient 47 feuilles et 2 683 lignes renseignées. [YAUTJA_V99_SUIVI.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/YAUTJA_V99_SUIVI.xlsx) en compte 15 et 1 208, en-têtes compris. Avec les sept autres classeurs, le [relevé détaillé](SPEE_Tracabilite_V101.md) atteint 239 feuilles. Aucune occurrence isolée de SPEE dans les valeurs extraites | Réviser les correspondances proposées avec la [Bible de campagne](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/campagne/BIBLE_DE_CAMPAGNE.md) par identifiant et révision. Les lignes ne mesurent pas la progression du jeu |
| B02 · Terre dans Base | Aucune ébauche de globe localisée dans les sources examinées | Vérifier les archives ou branches candidates avant toute nouvelle conception |
| B03 · Moteur | Three.js 0.186.1 déclaré | Comparer WebGL2 et WebGPU sur une même scène et conserver le fonctionnement historique |
| B04 · Géographie | Aucune autorisation globale établie | Documenter origine, version, attribution et redistribution par couche avant import |
| B05 · The Isles | 102 centres de zones vérifiés. Emprise locale de 48 × 49,2 km et tuiles de 2 m | Valider une ancre fictive et la conversion locale avant de placer les îles sur le globe |
| B06 · Ressources | 322 fichiers contrôlés, dont 80 GLB. Les 191 empreintes comparables concordent | Établir les droits par ressource retenue. Tester les échelles, squelettes, animations et collisions |
| B07 · Lore | 35 identifiants associés sur les 53 du lot historique `long-hunters`, 18 sans association | Documenter œuvre et continuité pour chaque correspondance incertaine |
| B08 · Performance | 97 tests historiques et 9 contrôles complémentaires réussis sous Node 24.24.0 | Mesurer le rendu et la mémoire sur appareils réels. Les objectifs de 60 et 30 images/s restent ouverts |
| B09 · Sauvegardes | Priorités de reprise et temps actif éprouvés sur des données de test | Comparer les empreintes des sauvegardes avant et après, tester l’interruption, le retour arrière et l’isolation PIT et RTS |

**Prochaine vérification.** Rejouer les suites historiques complètes sur une copie isolée, qualifier les seules ressources retenues pour le premier parcours et retester l’export corrigé de Base. Conserver les échecs et les limites dans le relevé A01. Le moteur historique reste le défaut et les sauvegardes restent séparées.
