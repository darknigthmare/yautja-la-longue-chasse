# Production observée — PR249

Le déploiement de production **ccef5165** est devenu READY le 2 décembre 2026.
Le journal indique « Deployment completed » à 19:02:26.990 UTC ; l'état READY
a été relu à 19:02:34.006 UTC. Les domaines unique et canonique renvoyaient
HTTP 200 avec le badge **version 1.6.1, build ccef5165**.

Le commit contenant ce dossier prolonge une archive de preuves UI ; son
ascendance ne représente pas le code publié et ne qualifie pas PR248.

Cette publication conserve l'arbre applicatif
6724ce45494194a4908225bb6f2ef0b9d37e39c4. **L'interface PR248 n'est pas
publiée par ce déploiement.**

Le pipeline complet a passé : clone autonome réel (already-self-contained,
sans repack ni quarantaine), audio, Next, TypeScript, CSS compilé, garde
d'origine native et compaction. Les deux gardes d'origine n'ont pas été
modifiées. Le compacteur rapporte 8 859 sorties, 8 619 liens et zéro mismatch
ou échec de lien. Il annonce 29 406 084 544 octets disponibles après les liens,
pour 9 224 380 216 octets à copier et 536 870 912 octets de réserve. Aucun
cache ni objet du clone n'a été supprimé. Les 32 121 644 octets logiques
non dédupliqués sont un calcul (taille à copier moins octets dédupliqués),
pas une mesure indépendante de blocs physiques uniques.

La garde V85 rapporte external-native-origin avec files=0 et bytes=0 :
aucune copie générée V85 n'est entrée dans son plan de hash/suppression.
Le rewrite lié au véritable SHA est conservé ; ce résultat ne signifie
ni zéro asset publié, ni vérification de toutes les réponses distantes.

Entre 19:04:33.649 et 19:09:02.376 UTC, les **35 images listées dans HTTP.json
et HTTP.csv** ont répondu HTTP 200 sur le domaine canonique : 28 nouveaux PNG
mobilité de PR246, six WebP déjà existants du vaisseau de clan, et un
échantillon V85 servi via le rewrite. Les types et Content-Length concordent
avec leurs fiches sources, et les contrôles de préfixe du texte retourné
par l'outil ont passé. Le header x-matched-path a été conservé pour les
34 images locales ; il n'a pas été retenu pour l'échantillon V85.

Aucun SHA du corps HTTP, comparaison brute des octets, décodage d'image
dans un navigateur, parcours de gameplay ou approbation artistique humaine
n'est attesté ici. Les six images console sont des illustrations existantes ;
leurs nouveaux usages dans PR248 restent distincts.

- production-report.json : identité, chronologie, résultats réels des gardes et limites.
- HTTP.json : deux lectures HTML et les 35 réponses image avec champs retenus.
- HTTP.csv : les mêmes 35 lectures image, sans données ajoutées.

Ce dossier sérialise les lectures déjà effectuées ; aucune nouvelle sonde
ou mutation de production n'a été exécutée pour créer ce reçu.

Les identifiants internes du fournisseur, la localisation et les ressources
de la machine, les chemins physiques et les identifiants de volumes sont
omis de cette version publique du reçu.
