# Revue indépendante du candidat officiel S2

**Décision : PASS_READY_FOR_SEPARATE_ADMISSION. Aucune admission effectuée.**

Source : `70d8f6f58d964b885b858bd61bc6a830b9ae7904` ; arbre
`45bb4a74646d21cb58617f093d4083ee68c41ad9` ; arbre app
`f67b2ff1e9b8ac76a194f8e494abf076f14434ef`.

## Octets officiels vérifiés

Le ZIP officiel est `official-artifact-70d8f6f5.zip`, artifact GitHub
`16465446047` du run `48659347368`, job `149555763461`.
Sa taille est **352 707 octets** et son SHA256 est
`a87ec67416cd0bfe4f2cf0cd6e3e737c0802e8c8b0fe2553de70e12b7109eda8`.
Les métadonnées GitHub lient ce run et cet artifact à S2 exactement.
Les CRC ont été contrôlés. Le ZIP contient un seul fichier : `runtime-inputs.json`.

Le candidat extrait sans reformatage, `runtime-inputs.candidate.json`, mesure
**1 300 420 octets**, SHA256
`078087e36b5f8daf4cf2bd18388b9003809275dfd73d008e313a8d797d037242`,
objet Git `6d92749665140aca44b6b9e134ababf6e3bf3ec0`.

Il contient **6 710 entrées**, soit **2 761 159 104 octets** inventoriés :
**19 ajouts, 41 modifications, aucun retrait**. Les 6 650 autres lignes et leurs
triplets mode/type/blob sont identiques, dont 1 796 entrées publiques.
Les 60 nouveaux contenus ou contenus modifiés ont été relus depuis leurs vrais
blobs S2 et rehashés. La couverture de tous les fichiers app est complète.

## État historique du job conservé

Le programme officiel `--write` réussit à 22:47:06.2283458 UTC. Le `--check`
suivant recalcule exactement ce même candidat, puis refuse correctement
l'ancien inventaire de 1 297 106 octets au SHA256 `2d10352a…`.
Le job reste **failure**, le contrôle garde son **code 1**, et les étapes
suivantes de lint, gameplay, build et navigateur restent **skipped**.
Aucun passage vert de ces étapes n'est déduit de cette admission documentaire.

Le journal GitHub décodé complet est conservé dans
`official-job-149555763461.log`, avec une copie gzip et leurs empreintes dans
`artifact-extraction.json`. Les petits extraits sont des sélections littérales.
Les exports GitHub et le détail des étapes sont conservés séparément.

**Le ZIP ne contient aucun reçu de génération.**
`derived-runtime-generator-receipt.json` est donc explicitement dérivé du
journal officiel et du ZIP téléchargé, à l'aide de la fonction bornée existante
extraite du blob Git source. Il n'est jamais présenté comme un reçu brut du ZIP.
Il garde `CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`.

## Archives et reprise de l'admission

L'archive précédente est dans :
`/workspace/scratch/60a4955ce4c8/planetary-v2-admission-prep/history/74a20326/`.
Les **43 fichiers directs**, **17 585 184 octets**, ont été reconstruits depuis
les blobs du commit `47e43fe35612d761af98f25980b3b424db43290c` après la perte de
`/tmp`, puis tous vérifiés. Le manifeste préliminaire est identique à sa version
précédente, SHA256
`20e57b30619d0906afcda21323b46533ec0e2f59fb6ce98c31e8c51a6fdd808e`.
Il demeure sans source V2 assignée ni admission.

Le README, l'admission et les revues précédents sont inclus dans cette archive.
Le JSON admis précédent est lu à base47e43 ; les objets sources auxquels ses
lignes se rapportent sont ceux de la génération74a20326. Le dossier documentaire
est exclu du runtime pour éviter toute autoréférence.

Root peut effectuer sa revue distincte, puis préparer un commit D limité au
dossier d'admission, parent S2. Le `--check` officiel inchangé devra ensuite
passer sur D. Les treize gardes examinés et les anciennes preuves ne doivent
pas être assouplis ou réétiquetés.

## Limites

Cette revue porte sur l'identité du runtime V113 déclaré. Elle ne qualifie ni
la chasse, ni le navigateur, ni le build, ni le déploiement, ni les images.
Le snapshot V113 ne découvre pas automatiquement les nouvelles images publiques
planétaires et les nouveaux tests : leurs preuves dédiées restent distinctes.
Aucune reproduction locale de l'ensemble des 2,76 Go n'est revendiquée.

`independent-review.json` contient la décision structurée ;
`candidate-git-byte-review.json` détaille toutes les différences ;
`evidence-files.json` épingle les fichiers examinés.
