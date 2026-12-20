# SPEE V8.7 — Tests et non-régression

Statut : spécification, aucun test runtime exécuté. 18 décembre 2026.
Révisions contrôlées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
Source : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/package.json

## Baseline et isolation
Exécuter sur checkout propre épinglé, Node selon engines, npm ci, conserver logs, empreintes et fixtures anonymisées. qa:release, qa:production, qa:desktop, qa:pit:v34, qa:menu-controls:v94, test:space:v14 et test:space-map:v14 sont déclarés. qa génère aussi des ressources : utiliser un worktree jetable, ne pas publier les sorties automatiquement. Comparer baseline et branche SPEE sur même environnement. Un échec préexistant est documenté, jamais masqué. Aucun remplacement du moteur historique. SPEE désactivé par défaut ; sauvegardes distinctes, aucun transfert de récompense. Les commandes spee:test et spee:qa restent proposées.

## Matrice d'acceptation (tous ouverts)
| ID | Test | Preuve attendue |
|---|---|---|
| QA87-01 | Démarrage historique SPEE désactivé | Même parcours menu/campagne et aucune requête asset SPEE |
| QA87-02 | Isolation des sauvegardes | SHA-256 sauvegarde historique inchangé après session SPEE |
| QA87-03 | Import personnage | Copie explicite, IDs inconnus conservés, aucune écriture source |
| QA87-04 | Retour au menu | 20 alternances sans accumulation de listeners ni contextes GPU actifs |
| QA87-05 | PIT et Clan Wars | Suites natives et archives indépendantes intactes |
| QA87-06 | Coordonnées | Aller-retour ECEF/ENU erreur cible 1 cm sur fixtures locales |
| QA87-07 | Streaming | Collider prêt avant entrée ; ralentissement sûr si données absentes |
| QA87-08 | Vol | Décollage, orbite, rentrée, atterrissage et retour même vaisseau |
| QA87-09 | Persistance | Recharger à chaque transition, pas de duplication |
| QA87-10 | Morphologie | Jungle Hunter puis Super/Feral, masque et sockets dédiés |
| QA87-11 | Animations | Contacts sol et branches, clips distincts, contrôle multi-angle |
| QA87-12 | Honneur | Civils protégés, mineurs exclus des interactions violentes SPEE |
| QA87-13 | Événements | Même graine et temps actif donnent même état, récompense unique |
| QA87-14 | Performance | 3 essais froids et chauds, p50/p95/p99, cibles 60 PC/30 mobile non mesurées |
| QA87-15 | Défaillances | Perte GPU, quota, réseau, arrêt brutal : récupération ou retour sûr |

## Parcours P0
Clan ship → cockpit → orbite → Terre → Verdant → débarquement → FPS/TPS → bâtiment → observation → retour au même vaisseau → orbite. Capturer chaque transition, sauvegarder/recharger et comparer identité, inventaire, état du vaisseau. Tester clavier, manette et tactile réel. P1 Calder, Shallows, Ember. Ne pas déclarer une capture SSR comme capture navigateur. Les références visuelles multiples et les droits restent nécessaires pour certifier le 1:1.

## Publication
Rapport par commit : environnement, commande, code de sortie, durée, logs, captures, défauts et décision. Aucun test ignoré silencieusement. Bloquer toute régression nouvelle, corruption de sauvegarde ou fuite de ressources. Les budgets sont des hypothèses jusqu'aux mesures. Excel natif non inspecté ; aucun code GitHub modifié. Suite V8.8 : diagnostics et outils développeurs.
