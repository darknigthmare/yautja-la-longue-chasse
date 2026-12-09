# Qualification médicale sur 1c68f2ed — 9 décembre 2026

Source exacte : `1c68f2ed6fe646a538dc36ef585c05d65a186bef`.
Run : `48313578346`, job : `148336886953`, artefact : `16291347359`.
Le SHA-256 du ZIP téléchargé correspond au digest fourni par l'API GitHub :
`4ffd50976caa387f7bca7f92660c36ee2873a815284ac94d2c325c2ba29e3207`.
Les rapports, contextes CI et empreintes des sources sont conservés sans
réécriture ; les journaux bruts `.log` portent ici l'extension `.txt`.

## Résultats observés

La recette médicale historique réussit ses **19 contrôles**, y compris les deux
rechargements complets du navire et du clan. Les soins gratuits, l'intervention
volontaire, les coûts, l'historique et la présence physique restent conformes.

La nouvelle recette de retour de chasse **échoue** après deux contrôles : la
rencontre initiale ne contient pas de traumatisme et GameClient l'admet sous un
nouveau bail. Le script ne voit ensuite aucune perte de bras dans les 45 secondes
prévues. Il n'observe ni soin, ni reconstruction, ni reload de cette nouvelle
chaîne. Aucune exception navigateur n'est enregistrée, ce qui ne suffit pas à
qualifier le parcours.

## Cause vérifiée

Le checkpoint admis et le dernier sidecar montrent le chasseur au même endroit,
à huit points de vie avec son médicomp. Le Gardien reste à pleine santé ; son
attaque en attente et sa télégraphie ont été annulées. Le moteur a bien avancé.

La position initiale déclarée plaçait le chasseur à `6835.8`, avec une largeur
de `72`, devant un Gardien à `6910.8` : **trois pixels séparaient les volumes**.
Un chasseur immobile, sans impact récent et sans émission énergétique, ne donne
alors aucun signal selon `acheronReceivedSignal`. Le moteur annule normalement
une attaque du Gardien quand cette acquisition est perdue. Cette règle du vide
d'Achéron reste intégralement conservée.

## Correction du harnais, à requalifier

Le point de départ déclaré est calculé à partir des dimensions natives pour
mettre les volumes réellement au contact. La préparation vérifie ensuite,
avec les fonctions natives, un signal de **contact corporel** et l'absence de
barrière structurelle sur le trajet du coup. Elle n'injecte ni signal, ni
blessure, ni second souffle ; la simulation, ses règles de perception, ses
horloges et sa géométrie restent inchangées. Le monde et les ennemis originaux
sont conservés. Une nouvelle assertion obligatoire du workflow contrôle cette
précondition avant de demander le coup réellement joué.

Les **16 tests ciblés** du bilan et du vide d'Achéron passent, dont la
reproduction de l'absence de signal à l'ancienne position et l'acquisition
physique à la position corrigée. ESLint ciblé et le contrôle de whitespace
passent. Ces tests vérifient la précondition et les règles ; ils ne changent pas
le statut d'échec de ce run. Le passage de la nouvelle recette reste à établir
sur la prochaine source publiée.
