# ClanWars V243 — glace, fausse piste et arsenal

## Point de départ

PR 254, branche `feat/clan-war-rts25d-assault-art`, commit publié V242
`009c81d9b7de0b621eb12cb4933600f6e1c44703`. La tête distante et le dépôt
restauré concordent. Les versions verrouillées des dépendances sont conservées.

Cette tranche poursuit les composants natifs, les règles V6 et les archives
existantes. Les résultats V242 restent historiques ; les nouvelles preuves
seront produites sur les sources V243 finales.

## Contrats retenus

| Chantier | Résultat observable attendu |
| --- | --- |
| RTS17, Le convoi sur la fissure | Examiner les plaques, stabiliser les appuis, déplacer les charges existantes et conduire les mêmes personnes au refuge. Le gabarit et la charge déterminent les itinéraires praticables. |
| OR003, Détourner les éclaireurs | Préparer une piste artificielle, la faire percevoir à une patrouille réelle, constater son déplacement puis intervenir au guet. Une préparation vue peut provoquer l'alerte. |
| OR024, Contrôle de l'arsenal | Inspecter localement le dépôt puis interrompre sa distribution. Préserver la provenance des pièces, les réserves non entrées et les conséquences de la destruction du site. |
| Art | U24 sondage et repos, U19 stabilisation, plaques et appuis, traîneau, piste artificielle, râtelier et distribution. Chaque ressource doit correspondre à un état utilisé. |

## Invariants

- Les effectifs et caractéristiques source restent ceux de la Bible. Une
  commande ne crée pas une formation, une personne ou une charge de remplacement.
- Perception, constat ancien et état courant sont distincts. Une donnée cachée
  ne devient pas un fait affiché dans le panneau, le Canvas ou la minicarte.
- Les objets occupent une position et, lorsqu'ils sont transportés, les mains
  ou le dispositif requis. La corde relie des points physiques ; un traîneau
  n'est pas simultanément dessiné dans les mains du porteur.
- Un passage effondré ou submergé change la navigation. Les personnes et les
  charges abandonnées gardent leur identité et leur lieu dans les archives.
- Le retour et les conséquences du mandat ont leurs conditions propres. Les
  transactions globales de campagne RTS restent un chantier distinct.

## Répartition

L'agent RTS possède la nouvelle façade V243, ses règles, ses tests et sa preuve
native. L'agent assaut possède les cartes, interventions, archives et composants
latéraux. L'agent art possède les sources, découpes, manifestes, résolveur et
galerie. L'intégration RTS, le rendu, les contrôles communs et la publication
restent coordonnés par le responsable de tranche.

## Références et vérification

Guide local `docs/GAMEDEV_AGENT_GUIDE.md` et références épinglées au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9` : moteurs personnalisés,
level design et création d'assets. Documentation Next installée lue pour la
frontière client/serveur. Le Canvas et les effets navigateur restent clients.

La relecture culturelle consulte la tête de PR236
`225cdaa8d5677b6c756aa3c98d875b85aaff4e83`, sans fusion de cette branche.
Les mandats créés pour le jeu, les précédents de franchise et les réglages de
simulation restent attribués séparément. `humanArtValidated:false` et
`canonCertified:false` sont conservés jusqu'aux validations correspondantes.

Les vérifications prévues couvrent commandes natives, sauvegarde/reprise,
régressions, compilation stricte, lint, rendu serveur, pixels et composition,
puis interactions navigateur. Aucun test de code ne vaut mesure de FPS ou
validation artistique humaine.

## Statut

Plan de réalisation. Les résultats effectifs seront consignés dans les audits
V243 et `validation.json` ; ce plan n'atteste aucun succès futur.
