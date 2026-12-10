# SYS17 — radio locale et mémoire de contact, première tranche

10 décembre 2026. Base : `dac4b49f5c829aacbedc3a52392bedd7a5197aad`, même code applicatif que H. Ce lot reste autonome de la phase 1 et ne clôt pas AUD-07.

## Comportement raccordé

Le producteur est la vraie décision `stepAiBrain` de `HuntCanvas.tsx`. Seul un contact direct actuel peut émettre un nouveau rapport radio. Les acteurs doivent déjà disposer de l'équipement reconnu par `enemyUsesContactRadio`, appartenir à la même faction et rester dans les 540 unités locales. Cette politique historique d'équipement n'est pas étendue aux acteurs originaux des scènes ni à toute une espèce.

Le paquet copie position, date, incertitude et observateur au départ. La préparation prend 0,8 seconde de simulation ; une liaison interrompue avant réception recommence cette préparation avec le même identifiant. Le récepteur enregistre contenu et réception ensemble, puis entreprend une recherche sur le point reçu avec son âge réel. Sa propre vue actuelle reste prioritaire. Le retour d'accusé demande encore 0,4 seconde et la même liaison inverse disponible. Une source perdue après réception ne supprime ni contenu ni reçu. Aucun message reçu ne devient automatiquement une nouvelle observation : ce premier lot ne relaie pas les mémoires radio.

La voix garde son événement sonore réel. En l'absence d'un envoi radio autorisé, la réception locale nécessite les mêmes contrôles de portée, bruit, occlusion et vide que le filtrage acoustique existant. Elle indique le locuteur, pas la position cachée du chasseur.

Le propriétaire est `GameState.contactRadioV1`, capturé et restauré avec les mêmes acteurs et cerveaux. Les deux décodeurs natifs vérifient run, scène, temps, contenu et accusés. Une archive ancienne sans cette clé démarre avec un registre vide. Une réception historique peut survivre au départ de ses acteurs sans les recréer ; un envoi encore en attente exige des endpoints connus et équipés.

## Parcours existant à examiner

1. Entrer dans la chasse de Vey depuis la campagne, puis approcher un groupe humain réellement équipé.
2. Provoquer une observation locale, rompre le contact et observer la recherche du groupe sur la dernière information reçue.
3. Suspendre au point de reprise natif et recharger cette même sortie : une réception déjà appliquée ne recommence pas la recherche.

Ces étapes décrivent le raccord de production. La recette automatisée déclare séparément ses acteurs et conditions initiales ; elle ne prétend pas avoir joué tout le parcours de campagne.

## Périmètre Bible et limites

Les lignes `SYS17-R2-01`, `02`, `03`, `05` et `10` du [registre R2](campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-R2-20261208.csv) sont `not-implemented` dans la base. Ce lot en traite seulement la radio locale, sans cellule collective ni graphe général. Leur statut maximal après intégration et preuve reste `partially-implemented`.

Le registre conserve au plus 64 paquets par sortie, sans éviction : à saturation, aucun nouveau paquet radio n'est accepté. La voix et les observations individuelles continuent. Le lot ne revendique donc ni réseau durable à fort trafic, ni retransmission multi-sauts. Le reçu possède une incertitude conservée ; aucune nouvelle fouille de zone probabiliste n'est introduite.

Restent à produire : les deux postes authored d'AUD-07, le relais destructible, les canaux câblés/caméras/messagers, les quatre graphes R2, les rondes manquées, les réserves finies et leur marche, la mémoire de site entre visites et l'affichage de l'accusé à l'émetteur. `SYS17-R2-06` et `08` restent hors lot. Les découvertes de corps V112 et les exercices V115/V144 gardent leurs propriétaires.

## Preuves

- `tests/hunt-contact-radio-v1.test.mjs` : paquets, interruptions, accusés exacts, reprise stricte et plafond.
- `tests/hunt-contact-radio-runtime-v1.test.mjs` : vrais constructeurs/décisions/réception de HuntCanvas, vieillissement, refus de retransmission sans vue, priorité à la perception propre, capture/restauration et deux décodeurs.
- [Workflow exact-source](../.github/workflows/sys17-contact-radio-v1.yml) : Node 24, lock inchangé, permissions de lecture. Le résultat appartient au SHA du run ; aucune exécution n'est déclarée par la seule présence de ces fichiers.

La perception limitée suit les précédents contextualisés de [Perception et fausses pistes](campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md) et [Recevoir un signal avant de partir ensemble](campagne/culture-yautja/GROUPE_ET_RIVALITES.md). Les portées, délais et protocoles sont des règles originales du jeu. Aucune fidélité canonique 1:1, nouvelle animation, qualification sonore, revue artistique ou performance mesurée n'est revendiquée.
