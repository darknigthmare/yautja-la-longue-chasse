# V10 — contrat de sauvegarde et préparation des vérifications

Base examinée : V9 `768d181085e2994785bda3c1940d8f994da8e996`, arbre `c647b13760979d0723d170a2b45a3eeaa6761084`.

## Preuve V9 acquise

Le run GitHub Actions `48582156001` et son job `149278563045` sont `completed/success`. Les 29 étapes retournées sont toutes réussies, dont `npx tsc --noEmit --incremental false` avec une limite Node de 4096 Mo. Les quatre suites V9 totalisent 42 tests réussis (7 + 13 + 3 + 19), sans échec ni test ignoré. Le script navigateur prototype rapporte 45 contrôles et 4 captures.

Reçus : `v9-ci-success.json` et `v9-ci-success-excerpts.log`. Le log complet est conservé temporairement, sans téléchargement de l’artefact de 83 Mo. Ce succès qualifie V9, pas les futures modifications V10.

## Défaut V9 reproduit avec les services réels

Le contexte du prototype V9 omet `firstInterstellarInFlightV173`. Une sauvegarde Adjutant importable, avec coque V161 réellement acquise, peut effectuer les huit inspections du prévol puis les commandes natives `plan direct`, quatre marches et `launch`. Toutes les écritures de ce voyage restent importables. En phase `travel`, le démarrage V9 est néanmoins accepté et enregistré à la révision 1, sans modifier le voyage.

Preuves : `v9-v173-concurrency.json`, `v9-v173-concurrency.log` et `reproduce-v9-v173-concurrency.mjs`. Le prérequis reprend les admissions historiques explicitement déclarées dans `tests/helpers/warp-contract-admission-20261203.mjs`; il ne revendique pas une campagne entièrement jouée ni un parcours navigateur.

## Frontières à préserver pour la sortie Saal

1. `prototypeSearchV10` est un registre optionnel du Warp. Son import exige le relevé V9 valide et `reported`, le même propriétaire, la même coque et la révision source exacte. Une ancienne archive ne crée aucun de ces faits à sa lecture. Une version future reste protégée.
2. Le service doit rejouer exactement une commande acceptée. La révision, la dernière commande et les preuves de vol dérivées doivent concorder. Une demande ancienne, une suppression, une double progression ou une modification simultanée d’un autre journal est refusée.
3. Pendant la sortie V10, l’exclusion est réciproque : les autres commandes de progression sont refusées même si elles conservent le journal V10 à l’identique. Les réglages et le temps de jeu restent autorisés. Le retour physique attesté puis son rapport libèrent cette exclusion ; une simple fermeture de panneau ne vaut pas retour.
4. Le contexte propre à V10 ne doit pas s’auto-bloquer. Il doit cependant refuser une coque indisponible, un autre système, un voyage V173 en vol, une route V159, une arrivée/visite/expédition ou une activité concurrente. Les chasses et opérations de sauvegarde détenues par GameClient demandent aussi leur garde runtime existante.
5. La sortie locale préserve la chronologie, les arrivées V159, le module Warp, ses destinations, ses voyages et ses retours réservés, le relevé OR-7, les autres équipements, l’honneur et le legs. L’approche d’une source mobile ne constitue ni un combat joué ni une arrivée temporelle ni une clôture BB-E2.
6. La visibilité reste fondée sur le dernier état confirmé. Quota et relecture en erreur ne permettent ni preuve visuelle anticipée ni seconde récompense. `reconcileSaveWrite` est lié à l’objet de tentative, au stockage, au propriétaire et aux octets exacts.
7. L’import explicite reste distinct d’une écriture de jeu. La création d’un descendant utilise une nouvelle campagne via `campaignSlots.ts` et ne transfère pas les registres d’activité. `successionV6.ts` ne considère actuellement comme clôtures que retraite, mort Hardcore clôturée et sacrifice ; l’énumération historique `bad-blood-e2` seule n’atteste rien.

Sources locales relues : `app/game/save.ts`, `app/game/systems/warpPrototypeLeadCampaignV9.ts`, `app/game/systems/warpPrototypeLeadV9.ts`, `app/game/systems/warpEpochsV165.ts`, `app/game/systems/lifeActivitiesV2.ts`, `app/game/systems/campaignSlots.ts`, `app/game/systems/successionV6.ts`, `app/game/systems/heritageV152.ts`, `app/game/GameClient.tsx`, `app/game/WarpEpochsPanelV165.tsx`.

## Vérifications campagne V10 prévues

Le fichier dédié sera `tests/warp-prototype-search-campaign-v10.test.mjs`, avec le véritable `save.ts`, les commandes natives, un stockage en mémoire simulant seulement la frontière de persistance, et les prérequis V9 joués. Les groupes utiles sont : départ et normalisation des clés ; trajet complet avec reprise/export/import ; retrait anticipé et libération ; quota/relecture au départ et au rapport de retour ; mauvais propriétaire/coque/source ; ancien/futur journal ; demandes périmées et progrès multiples ; exclusion bidirectionnelle avec activités natives ; réglages/temps de jeu ; conservation de la chronologie et des autres domaines.

Ce document conserve le contrat et le plan de vérification établis avant la réalisation. La passe précédant la correction des droits sociaux a donné **21 tests réussis sur 21**, lint ciblé réussi et vingt empreintes directes inchangées pendant l’exécution. Le cas supplémentaire rejoue un départ et un retour Tantalus V167 avant Saal et contrôle la migration d’un registre V164 vide. Après correction sociale, trois tests supplémentaires sont présents ; la tentative élargie a reçu `SIGKILL` sans résultat individuel des vingt-quatre cas. Le lint reste réussi et les vingt-deux empreintes suivies sont stables. La CI V10 doit fermer cette vérification. Les résultats détaillés et leurs limites figurent dans `warp-prototype-search-campaign-v10.md` et `warp-prototype-search-campaign-v10-verification.json`, séparément du succès CI V9.
