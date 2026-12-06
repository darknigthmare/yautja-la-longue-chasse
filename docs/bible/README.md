# Bible — index des compléments de conception

## Version conservée

Les compléments du 3 décembre 2026 sont intégrés dans
[le dossier de campagne](../campagne/complements-20261203/README.md).
Le [dossier interactif autonome](../campagne/complements-20261203/DOSSIER.html)
et la [bible complète en français](../campagne/complements-20261203/BIBLE_COMPLEMENTS.md)
constituent les points d’entrée de lecture.

Le contrôle du 4 décembre 2026 rapproche l’archive
`Yautja_Bible_Concepts_20261203.zip` avec la consolidation du dépôt
`15c78e760604a2af57b90310f29e41d69f6d9ea1` et la base déclarée par l’archive,
`843c3e21a7a7f4f7e23facdeff85818a2e623f84`.
Ses **18 documents de conception sont déjà présents** : onze sont identiques
octet pour octet et sept ont une version ultérieure conservée dans le dépôt.
Aucun document de conception supplémentaire n’est à extraire de cette archive.

Le [rapprochement déjà intégré](../campagne/complements-20261203/RAPPROCHEMENT_20261203.md)
attribue le dossier conservé à la révision source
`39f69f705be422c19f47a964c0ef404cf4e2efc8` et distingue ses preuves documentaires
de la qualification du jeu. Il explique aussi le maintien de la bible courante,
des raccords du Mausolée et des liens HUD V210. La réimportation du patch livré
avec l’archive réintroduirait une version antérieure des compléments.

## Accéder aux contenus

| Contenu | Document | Données associées |
| --- | --- | --- |
| Domaines de conception et critères de fin | [Bible complète](../campagne/complements-20261203/BIBLE_COMPLEMENTS.md) | [JSON](../campagne/complements-20261203/BIBLE_COMPLEMENTS.json) |
| Missions et sujets transverses | [Registre](../campagne/complements-20261203/REGISTRE.md) | [JSON](../campagne/complements-20261203/REGISTRE.json) |
| Plans de chasse | [Niveaux](../campagne/complements-20261203/NIVEAUX.md) | [JSON](../campagne/complements-20261203/NIVEAUX.json) |
| Contrats terrestres | [Contrats Terre](../campagne/complements-20261203/CONTRATS_TERRE.md) | [JSON](../campagne/complements-20261203/CONTRATS_TERRE.json) |
| Scènes et gestes conditionnels | [Scènes](../campagne/complements-20261203/SCENES.md) | [JSON](../campagne/complements-20261203/SCENES.json) |
| Briefs sonores et visuels | [Dossier interactif](../campagne/complements-20261203/DOSSIER.html) | [Audio et VFX](../campagne/complements-20261203/AUDIO_VFX.json) |
| Briefs des décors V19 et disponibilité relevée | [Atelier du dossier](../campagne/complements-20261203/DOSSIER.html) | [Fiches V19](../campagne/complements-20261203/ASSETS_V19_MANQUANTS.json) |
| Références et décisions de continuité | [Sources](../campagne/complements-20261203/SOURCES_LORE.json) | [Arbitrages](../campagne/complements-20261203/ARBITRAGES.json) |
| Portée des vérifications d’origine | [Vérification](../campagne/complements-20261203/VERIFICATION.json) | [Rapprochement structuré](../campagne/complements-20261203/RAPPROCHEMENT_20261203.json) |

La version conservée précise notamment que 78 des 336 fiches V19 figurent dans
la projection de la PR source, avec 258 absentes de cette projection. Ces chiffres
restent attribués à cette révision. Les briefs et graphes décrivent la conception ;
ils ne deviennent pas des images, du son ou des campagnes jouables par cette
réconciliation.

## Traçabilité de l’archive

Le [reçu de réconciliation](../../production/archive-recovery-20261204/bible-concepts.json)
donne les empreintes SHA-256 et Git de chacune des 30 entrées de l’archive,
les correspondances dans le dépôt et la décision retenue :

- 11 documents identiques sont déjà intégrés ;
- 7 documents ultérieurs du dépôt sont conservés ;
- 5 outils historiques disposent de références Git immuables vers leur version
  ultérieure dans le rapprochement existant ;
- le patch, la notice et le manifeste de l’ancienne livraison restent des éléments
  de transport, sans réapplication ;
- 4 rapports historiques gardent leur portée d’origine et ne sont pas réimportés
  comme résultats d’exécution du jeu courant.

Ce contrôle ajoute l’index et le reçu. Il conserve les documents existants et
n’installe aucun ancien générateur ou test dans les chemins actifs du projet.

[Retour à la documentation de campagne](../campagne/README.md)
