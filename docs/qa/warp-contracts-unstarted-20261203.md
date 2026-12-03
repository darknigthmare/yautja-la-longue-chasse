# Sous-critères Warp encore vierges — W-05 et W-GB

Base inspectée : `843c3e21a7a7f4f7e23facdeff85818a2e623f84` (3 décembre 2026).
Le lot XVII ouvrait les deux reconnaissances, le lot XVIII les duels et trophées,
mais les contrats rejouables des deux branches restaient ouverts après le lot XIX.
Le module de contrats ne reconnaissait que W-03 et W-04.

## Raccord réalisé

Six terrains à pied (trois sur l'aérodrome de 1942, trois dans la crique)
rejoignent le moteur et l'interface existants. Un contrat n'est proposé qu'après
le duel achevé et le trophée archivé de sa propre branche. Deux traces situées,
des obstacles, une patrouille, le couvert et le retour à l'ancre produisent un
rapport : consulter une carte ou quitter en urgence n'en produit pas.

Le contrat consomme un nouveau voyage, conserve la réservation de retour et
n'ajoute aucun trophée, rang ou honneur. Les trois variantes tournent par numéro
de départ, y compris après un abandon. Le registre conserve les rapports par
époque ; l'historique W-03/W-04 reste lisible.

| Contrat moteur | Point vérifié |
| --- | --- |
| État | `contractsR2` et journal `consumedEventIds`, schéma V165 inchangé |
| Entrées | `WarpContractSceneR2`, commandes situées et clavier existants |
| Propriétaire de l'écriture | `WarpEpochsPanelV165.onPersist`, gardes de succession `isWarpContractSuccessorV165` |
| Reprise | `normalizeWarpEpochsV165`, `readWarpContractBook`, export/import réels |
| Admission | Trophée et duel de la même époque, fonction et coque requises au départ |
| Repli | `returnFromWarpV165`, réservation consommée, aucun rapport non terminé |

## Vérifications à exécuter sur le candidat assemblé

`tests/warp-epochs-v165.test.mjs` parcourt la liste réelle des branches : les
nouvelles W-05 et W-GB passent donc dans la même matrice de départ, trois variantes,
gestes, refus, export/import, abandon et rendu SSR que W-03/W-04.
`tests/warp-contract-branches-20261203.test.mjs` couvre les journaux
intercalés, l'ancien format, les compteurs indépendants, les reçus falsifiés,
le trophée de la mauvaise époque et l'accessibilité des six nouveaux trajets.

L'environnement local était indisponible pendant l'édition. Aucun PASS de build,
de test ou de navigateur n'est déduit de cette inspection. La qualification
commune consigne ensuite ses commandes et résultats exacts.

Ces terrains sont des adaptations des lieux écrits dans le jeu, sans nouvelle
affirmation canonique. Les chasses natives étendues en six secteurs, la chasse
aérienne complète et les assets nouveaux gardent leur suivi ; ce lot ne les clôt
pas et ne crée aucun binaire ou personnage.

La recette `node scripts/qa-warp-replay-contracts-20261203.mjs` ouvre le vrai panneau Warp dans une fixture isolée. Elle prépare les prérequis par le constructeur du banc puis joue les vrais réducteurs de reconnaissance et de duel. Les six contrats sont ensuite joués dans le navigateur, au clavier en 1440 px et en contextes tactiles émulés 390/320 px, avec refus d’écriture, reprise du checkpoint et relecture du rapport. Elle utilise `AUDIT_CHROME_EXECUTABLE` ou `CHROMIUM_EXECUTABLE` et écrit sous `outputs/qa-warp-replay-contracts-20261203`. Cette recette est ajoutée pour la qualification du candidat commun ; elle n’a pas été exécutée dans l’environnement local indisponible.
