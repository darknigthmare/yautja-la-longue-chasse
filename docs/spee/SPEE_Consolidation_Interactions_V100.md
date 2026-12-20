# SPEE V10.0 — Consolidation des interactions Yautja
18 décembre 2026 — conception, non implémentée.

## Révisions consultées
- Yautja_Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f
- yautja-la-longue-chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189
Derniers commits retournés inchangés. Aucun changement distant effectué.

## Autorités et dépendances
| Module | Annexe | Autorité / dépendance |
|---|---|---|
| Vision | V91 | équipement, capteurs, occlusion |
| Camouflage | V92 | énergie, perception, rendu |
| Combat | V93 | simulation fixe, animation, collisions |
| Armes | V94 | instance équipement, projectile unique |
| Trophées | V95 | provenance, éligibilité, inventaire |
| Compagnons | V96 | catalogue V56, navigation, chenil |
| Prothèses | V97 | emplacements V180, morphologie, soins |
| Pièges | V98 | dispositif persistant, simulation |
| Honneur | V99 | journal, politique de clan, témoins |

## Contrat transversal proposé
Un HunterInstance possède une identité stable, des références d'apparence, des instances d'équipement, un état anatomique et des liens de compagnonnage. Chaque action possède actionId, actorId, worldKey, tick, policyVersion et résultat. Les événements validés alimentent inventaire, honneur et réputation sans double comptage. Le rendu FPS/TPS consomme le même état, ne crée aucun événement de dégâts. Les capteurs produisent des observations et non une vérité omnisciente. Les sauvegardes SPEE restent isolées; aucun transfert automatique de récompense vers le moteur historique. Les identifiants Base restent documentaires, les statistiques locales restent locales.

## Parcours vertical
P0 : Clan Ship V21/V22 comme référence, Jungle Hunter, biomask thermique, camouflage, déplacement et observation à Verdant, retour au même vaisseau, rapport. Combat non obligatoire. P1 : proie adulte éligible fictive, trophée unique, compagnon V56, soin, dispositif de reconnaissance. P2 : variantes City Hunter/Wolf/Feral, prothèses V180, cérémonies, mandats et réputation par clan. P3 : autres mondes, espèces, DLC et originaux. Chaque étape dépend de la validation de la précédente; aucune promesse de calendrier.

## Critères d'acceptation — tous ouverts
- [ ] INT100-01 — Démarrage historique sans chargement SPEE.
- [ ] INT100-02 — Sauvegarde historique inchangée.
- [ ] INT100-03 — Identités et provenance conservées.
- [ ] INT100-04 — Changement FPS/TPS sans duplication.
- [ ] INT100-05 — Biomask retiré puis récupéré avec même ID.
- [ ] INT100-06 — Camouflage et perception indépendants.
- [ ] INT100-07 — Animation et collision cohérentes.
- [ ] INT100-08 — Projectile résolu une seule fois.
- [ ] INT100-09 — Trophée unique et emplacement exclusif.
- [ ] INT100-10 — Compagnon embarqué sans duplication.
- [ ] INT100-11 — Prothèse compatible et côté anatomique correct.
- [ ] INT100-12 — Dispositif persistant après streaming.
- [ ] INT100-13 — Honneur calculé sur événement unique, mineurs exclus des interactions violentes SPEE.
- [ ] INT100-14 — Rechargement à chaque transition et retour au même vaisseau.
- [ ] INT100-15 — Mesures PC/mobile et captures réelles, régression historique contrôlée.

## Validation et limites
Avant implémentation : relire Excel natif, Bible, branches, inventaire physique et droits; fixer la localisation fictive de The Isles; confirmer budgets et moteur. Les valeurs natives de The Isles ne deviennent pas des statistiques universelles. Les hiérarchies et technologies non attestées sont des propositions originales. Aucun test runtime ni capture SPEE réalisé. Les critères documentaires ne constituent pas une mesure de complétion du jeu.

## Suite recommandée
V10.1 : matrice de traçabilité exigences → fichiers natifs → tickets → preuves, en commençant par l'Excel et les blocages G00. Éviter de multiplier les annexes sans résoudre ces blocages.
