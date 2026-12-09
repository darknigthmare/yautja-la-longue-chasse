# Parcours médical natif — réussite sur `06ce895`

## Résultat exact

Le [run 48303455739](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48303455739),
[job 148301558869](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48303455739/job/148301558869),
a terminé avec **succès** sur
[`06ce89577d40f76aca8a8afa3aa1e5c37ef7e286`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/06ce89577d40f76aca8a8afa3aa1e5c37ef7e286),
arbre `1c7e8d0ea502222643405485e172a457ea85308e`.

**33 tests Node réussis sur 33 et 19 contrôles navigateur réussis sur 19.** Le
rapport ne contient aucune exception JavaScript ni ressource manquante. Les deux
rechargements complets exigés par le workflow sont présents et réussis. Les
comparaisons ont aussi été revérifiées dans le JSON brut : dossier clinique et
profil attendu sont égaux aux valeurs réellement relues.

L'artefact officiel **16285217496** est conservé octet pour octet dans
`github-artifact-16285217496.zip` : **134 026 octets**, SHA-256
`c6a71ccc0ee5162881ec485367c48aea90113f9f56ed0ce4bcb2b4857977f12d`.
Le checkout attendu et le checkout exécuté coïncident. Les neuf empreintes des
entrées de recette et cinq empreintes du runtime, dont `GameClient.tsx` et
`ShipInterior25D.tsx`, ont été comparées aux fichiers locaux ou au blob Git
exactement identique lorsqu'il n'était pas matérialisé. Les détails sont dans
`source-verification.json` ; le `source-binding.json` complet reste dans le ZIP.

## Parcours vérifiés

| Partie | Résultat observé |
| --- | --- |
| Vaisseau : trajet | Le vrai GameClient ouvre la campagne déclarée. Le chasseur marche, confirme les portes, entre dans la baie médicale et atteint le poste en `(600 ; 395)`. |
| Vaisseau : accès | Le poste ouvre le panneau réel de reconstruction ; l'overlay suspend alors correctement le déplacement. |
| Vaisseau : soin | La blessure sérieuse du tronc admise par la fixture est restaurée gratuitement, avec un reçu `ship-medbay`. Les 80 marques, l'honneur et le rang sont préservés. |
| Vaisseau : restriction | Même après consentement, la transformation volontaire réservée au clan reste indisponible à bord. |
| Vaisseau : rechargement | Dossier clinique complet, propriétaire, marques, honneur, rang affiché et rang acquis sont conservés à l'identique. |
| Clan : trajet | Une autre campagne déclarée commence à l'entrée de l'intérieur en `(269 ; 356)`. Les animations natives sont prêtes sans relance ; les commandes clavier atteignent le soigneur en `(139 ; 189)`. |
| Clan : soin et pose | Le dialogue natif ouvre le poste. Le tronc est restauré gratuitement, puis un bras sain peut recevoir la prothèse volontaire `clan-arm`. |
| Clan : transaction | Une écriture cohérente contient les deux reçus, la prothèse, le paiement unique de 40 marques et la variation locale de considération traditionaliste de `−4`. L'honneur global reste à zéro. |
| Clan : sortie et rechargement | La marche hors du poste, jusqu'à `(272 ; 393)`, retire l'interface médicale. Après rechargement complet, dossier clinique et profil correspondent exactement à leur état confirmé. |

Les prix et variations de considération sont des règles d'adaptation du projet.
Cette preuve n'établit pas une interdiction universelle des prothèses dans le
canon Yautja.

## Lien avec le correctif

Le [premier échec sur `886d455`](../../ci-886d455/medical-autosave/README.md) et ses
98 événements restent conservés séparément. Il avait identifié une autosauvegarde
de fond qui suspendait la scène et effaçait le trajet. Le correctif distingue
checkpoint automatique et manuel : les gardes transactionnelles restent actives,
mais la sauvegarde automatique ne déclenche plus cet arrêt de navigation.

Le `GameClient.tsx` exécuté ici porte le SHA-256
`9e51830f4e823228a7cf13a9cf92a8c9cb16ad15cc115ace9e3d9d7e41e77b7e`,
identique au fichier relu indépendamment et testé avant publication. La nouvelle
suite de dix cas fait partie des 33 tests de ce job. Aucun délai supplémentaire,
second clic automatique ou changement des positions n'a été ajouté pour masquer
le défaut. Le parcours et les deux rechargements sont maintenant passés sur cette
source corrigée.

## Fichiers et limites

`recipe-report.json`, `ci-context.json`, `execution-status.json`,
`medical-tests-33.log` et `browser-runtime.json` sont des copies exactes des
fichiers du ZIP. Le journal distant est conservé dans
`job-148301558869.log.gz` avec compression déterministe ; sa décompression a été
comparée aux octets d'origine. `archive-integrity.json` consigne les tailles,
empreintes et correspondances. Les métadonnées API sont conservées dans
`github-api-metadata.json`.

Le harnais monte le vrai `GameClient` avec son bundle, ses commandes et son
stockage navigateur. Il utilise **deux campagnes indépendantes déclarées** et des
blessures admises explicitement ; ce n'est pas une chasse complète ayant produit
ces blessures. Aucune capture d'écran n'a été produite. La trace passive détaillée
est écrite seulement en cas d'échec et n'est donc pas présente dans ce succès.

Cette qualification porte sur les déplacements, les lieux de soin, les
transactions et leur persistance. Elle ne qualifie pas les sprites définitifs,
la fidélité artistique 1:1, un build Next, son routage ou son hydratation, ni un
déploiement Vercel. Elle appartient à la tête exacte `06ce895` et ne doit pas être
réattribuée sans vérification à une intégration ultérieure.
