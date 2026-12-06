# ClanWars V242 — pistes, liaison et dernier passage

## Point de départ

Branche `feat/clan-war-rts25d-assault-art`, PR 254, commit de départ
`b82968a2bee16dd816a36ef13bf99f0d8d8fe4ab` (V241). La tranche poursuit les
composants natifs du jeu et leurs règles V6. Elle ne modifie pas le propriétaire
des transactions de campagne et ne fusionne aucune autre branche du projet.

## Tranche visée

- RTS11, « La piste n’est pas la cible » : distinguer traces humaines et proie,
  observer des voyageurs autonomes, tenir une traversée praticable face aux
  rivaux, puis ramener les mêmes chasseurs.
- Assaut OR015, « Sauvetage du poste isolé » : rejoindre le poste et établir une
  liaison effectivement reçue, sans incorporer automatiquement sa garnison.
- Assaut OR009, « Dernière traversée » : conduire les personnes engagées à une
  sortie physique pendant sa fenêtre et conserver les conséquences de l’échec.
- Compléter les poses et objets nécessaires, en gardant les identités visuelles
  existantes, les originaux, les pivots et les preuves de découpe.

## Contrats techniques

| Domaine | Propriétaire et entrée | Vérification prévue |
| --- | --- | --- |
| Simulation RTS | Façade V242 déléguant V241, commandes/step publics, secondes de simulation | Parcours source, limites de perception, reprise des 24 scénarios |
| Simulation latérale | Operations V115 + terrain V238, échanges/AP/positions de formation | Parcours commandés, ennemis actifs, replay et registres de repli |
| Présentation | Canvas RTS V234, Stage latéral V234, panneaux React clients | Bundle natif, rendu serveur, navigateur si disponible |
| Art | Résolveur CombatArt V235 et manifestes V242 | Alpha, silhouettes visibles, bords, identités, empreintes et sémantique d’action |
| Sauvegarde | Checkpoint RTS versionné et propriétaire Operations existant | Anciennes versions intactes, identités et quantités non réinitialisées |

Les coordonnées, vitesses, budgets et fenêtres sont des réglages de jeu.
Les sources du projet et de la franchise sont distinguées dans l’audit culturel.
La génération ou un test ne vaut ni validation artistique humaine ni certification
canonique « 1:1 ».

## Répartition et références

Moteur RTS, contrats latéraux et audit culturel sont traités séparément ; le
raccordement UI/rendu, la vérification commune et la publication de la branche
restent coordonnés par le responsable de cette tranche. Aucun agent ne publie
une référence Git indépendamment.

Guides retenus : `docs/GAMEDEV_AGENT_GUIDE.md`, manifeste épinglé
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, `custom-engines`, `level-design` ;
`create-game-assets` pour les sprites. Guide Next local lu pour la frontière
serveur/client : les effets navigateur restent dans les composants clients,
et le rendu serveur seul ne prouve pas l’interaction Canvas.

## Statut

Plan de réalisation. Les résultats effectivement obtenus sont consignés dans
les audits et reçus de vérification V242 ; aucune ligne de ce plan ne vaut
preuve de réussite.
