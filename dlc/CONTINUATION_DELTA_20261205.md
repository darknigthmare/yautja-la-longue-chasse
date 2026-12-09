# Suite des DLC et des sources — 5 décembre 2026

## Point repris et résultat

Cette passe poursuit la PR [#256](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/256)
depuis le commit `d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37` : **3 086 fiches,
2 712 sources préférées et 75 lots**. La [continuation précédente](CONTINUATION_20261205.md)
conserve ses résultats et ses limites ; elle n’est pas réécrite.

Le raccord ajoute **71 PNG récupérés dans deux livraisons Git plus récentes**,
puis **un nouveau portrait candidat d’Ursa**. La galerie **Archives → Sprites**
compte maintenant **3 158 fiches, 2 784 sources préférées et 78 lots**.
Ces lots désignent des collections de consultation graphique, pas 78 campagnes
DLC jouables.

| Livraison | Ajout sélectionné | Octets des images distinctes | Provenance |
| --- | ---: | ---: | --- |
| ClanWars RTS V242 | 16 originaux et 52 images extraites, soit 68 fiches | 47 703 988 | PR254, `009c81d9b7de0b621eb12cb4933600f6e1c44703` |
| Customisation LOT13 | 3 PNG : Alpha équipé, hache Viking et marteau Norse | 4 552 625 | PR257, `f00bf1bae2ece08ede1d08aafee3474b5228ea6b` |
| Killer of Killers — Ursa | 1 portrait individuel nouvellement généré | 1 956 815 | Sortie native imagegen du 5 décembre 2026 |
| **Total ajouté** | **72 images distinctes dans trois nouveaux lots** | **54 213 428** | **71 récupérations et une reconstruction candidate** |

Les deux références photographiques d’Ursa ne sont pas comptées comme des sprites
nouveaux. Les copies publiques des originaux servent leur consultation et ne
multiplient pas le nombre d’images distinctes. Les planches RTS et leurs extraits
montrent les mêmes sujets ; ils ne représentent pas autant de nouveaux personnages.

## RTS V242 : derniers originaux et poses publiés

La [livraison productrice PR254](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/009c81d9b7de0b621eb12cb4933600f6e1c44703)
fournit **douze planches et quatre objets isolés**. Ses 52 images extraites
comprennent **32 poses de pisteur et de piégeur**, **16 poses de deux voyageurs
humains adultes**, et **quatre traces ou états de piège**.

Le raccourci **RTS V242 · 16 originaux / 52 images** donne accès aux sources
natives. Chaque extrait ouvre son véritable original ; les rectangles, pivots
et ancrages restent documentés par les reçus producteurs. Les PNG de portage
gardent les mains vides pour recevoir le piège séparé dans le moteur producteur.
Cette présentation ne fusionne pas les règles, cadences, actions ni sauvegardes
de ce moteur.

L’essai `u16-carry-left.png`, rejeté pour l’ajout d’un anneau à la hanche,
est exclu. La sélection retient `u16-carry-left-corrected.png`. La vérification
indépendante confirme l’absence de l’essai rejeté dans les nouvelles entrées
et sur les chemins de fichiers importés.

Sources et sélection : [manifeste RTS V242](../app/game/data/rtsV242SourceRecovery20261205.json),
[audit producteur conservé](../production/dlc-delta-recovery-20261205/producer/rts-v242/art-source/clan-war-v242/art-extraction-audit.json)
et [reçu d’import](../production/dlc-delta-recovery-20261205/manifest.json).

## Customisation LOT13 : une étude équipée et deux armes

La [livraison productrice PR257](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/f00bf1bae2ece08ede1d08aafee3474b5228ea6b)
apporte une étude frontale d’**Alpha équipé**, issue de sa référence NECA, ainsi
que la **hache Viking** et le **marteau Norse** de Hunting Grounds. Les deux armes
entières conservent leurs références de production et leurs limites d’interprétation.

Le raccourci **Customisation · LOT13 · Alpha / hache Viking / marteau Norse**
présente ces trois sources à leur définition native. Alpha reste une référence
individuelle : sa silhouette ne remplace pas tous les gabarits Classiques et
ne reçoit aucune attribution automatique à un profil PHG. Le raccord des armes
à l’arsenal, les statistiques et les attaches de la branche PR257 restent distincts
de leur consultation dans cette passe.

La demande Jungle Hunter LOT13 n’avait fourni aucun PNG. Elle reste documentée
comme refusée, sans image ni fiche fictive. Les anciennes études en tenue humaine
archivées lors de LOT12 gardent leur sélection historique.

Preuves : [manifeste LOT13](../app/game/data/archiveRecoveredCustomisationPr257Lot13.json),
[notice productrice conservée](../production/dlc-delta-recovery-20261205/producer/lot13/docs/customisation-lot13-delivery.md)
et [reçu d’exclusions](../production/dlc-delta-recovery-20261205/manifest.json).

## Ursa : nouveau portrait candidat, borné aux références

Le nouveau portrait d’**Ursa** est un PNG RGBA de **1 402 × 1 122 pixels**,
guidé par deux photogrammes de la
[galerie officielle de 20th Century Studios](https://www.20thcenturystudios.com/movies/predator-killer-of-killers).
Le raccourci **Killer of Killers · portrait d’Ursa** permet de consulter le portrait
et ses deux références locales.

Il montre la tête et les épaules, avec un cadrage au milieu de la poitrine.
Le visage, la coiffure et le costume sont documentés dans cette portée. Les
textures de peau et de fourrure, certains détails de broche et le rendu plus
réaliste demeurent interprétés. Les marges utiles sont étroites ; le faible
alpha résiduel aux bords est conservé avec les octets natifs.

La comparaison indépendante confirme que le fichier source et sa copie publique
sont identiques à la sortie originale de génération. Les deux JPEG de référence
ont également été comparés entre source et copie publique, avec leurs dimensions
et SHA256. Ces contrôles ne constituent pas une validation artistique humaine
ni une certification de fidélité canonique 1:1.

**Ursa reste un portrait candidat de galerie.** Aucun corps entier, rig,
cycle d’animation, état de combat ou remplacement de personnage n’est ajouté.
Il s’agit d’une nouvelle reconstruction, pas d’un ancien fichier retrouvé.

Preuves : [manifeste de galerie](../app/game/data/kokUrsaPortraitRecovery20261205.json),
[provenance de génération](../art-source/kok-ursa-recovery-20261205/generation.json),
[références primaires](../art-source/kok-ursa-recovery-20261205/references.json)
et [contrôle visuel documenté](../art-source/kok-ursa-recovery-20261205/qa.json).

## Jotun : aucune nouvelle sortie

Une demande distincte de candidat Jotun PHG a été refusée par le service de
génération en sortie. Le reçu enregistre **zéro image produite, zéro image
sélectionnée et zéro relance**. Aucun nouveau PNG ni aucune entrée Jotun
n’est ajouté à la galerie.

Les références officielles documentent l’adaptation Hunting Grounds. L’étude
d’arme V182 déjà présente dans le dépôt et la forge PHG conserve son statut
historique ; elle n’est pas comptée comme une nouveauté de cette passe.

Preuves : [refus sans sortie](../production/dlc-delta-recovery-20261205/art-reference-audit/jotun-blocked-attempt.json),
[audit des références](../production/dlc-delta-recovery-20261205/art-reference-audit/JOTUN_REFERENCE_AUDIT.md)
et [rapprochement de l’étude V182](../production/dlc-delta-recovery-20261205/art-reference-audit/jotun-v182-archive-gallery-audit.json).

## Archives déjà intégrées : 1 028 entrées recontrôlées

Le rapprochement des archives recense **37 candidats**, avec leurs identifiants,
métadonnées et preuves, et **35 anciennes versions explicitement exclues**.
Aucune nouvelle archive absente du dépôt n’est démontrée par cette recherche.
Les nouveautés importées ci-dessus proviennent de livraisons Git publiées après
les sources reprises précédemment.

Les identités de blobs enregistrées dans les reçus ont été comparées à l’arbre
Git du point repris :

| Archive ou sélection | Entrées comparées | Correspondances exactes |
| --- | ---: | ---: |
| Jim Hopper V0.5 | 59 | 59 |
| Killer of Killers V0.5 | 414 | 414 |
| Predator 2 V0.3 | 32 | 32 |
| Badlands V14 | 178 | 178 |
| Badlands LOT14 | 19 | 19 |
| THE PIT — 18 packs | 238 | 238 |
| Customisation LOT07 — sélection retenue | 88 | 88 |
| **Total** | **1 028** | **1 028** |

Ce contrôle constate la conservation des mêmes blobs Git à leurs chemins
documentés. Il ne prétend pas avoir retéléchargé ou décompressé de nouveau
ces archives. Aucune ancienne version n’est réinstallée et les ajouts Badlands
V15 restent conservés.

Deux anciennes archives gardent une identité limitée aux métadonnées dans
les rapports examinés : `YAUTJA_NECA_AVP_9_PNG.zip` et
`YAUTJA_TOUTES_LES_IMAGES_50_PNG.rar`. La première ne doit pas être assimilée
sans preuve à l’archive différemment nommée `YAUTJA_NECA_03_AVP_9_PNG.zip`.
Elles ne sont pas déclarées manquantes ni retenues pour un réimport.

Preuve complète : [rapprochement des archives](../production/dlc-delta-recovery-20261205/archive-reconciliation.json).

## Conservation du catalogue et qualification

La [revue indépendante finale](../production/dlc-delta-recovery-20261205/independent-review.json)
conclut **PASS**, sans point bloquant. Elle charge le véritable registre TypeScript
et le codex, puis compare les objets complets au baseline figé. Les **3 086 anciennes
fiches, leurs 3 086 entrées codex et les 75 anciens packs** conservent leurs valeurs,
contraintes, préférences et ordre relatif.

Les **72 nouvelles images** ont leurs octets et dimensions vérifiés. Les sources
récupérées correspondent aux blobs des commits producteurs et **13 cibles de
références Git** sont résolues dans leur commit exact. Le résolveur de corps PNJ
renvoie `null` pour chacun des 72 nouveaux identifiants : aucune image source
n’est attribuée implicitement à un acteur.

| Contrôle de cette passe | Résultat final | Preuve et portée |
| --- | --- | --- |
| Import, décodage et comparaison des rectangles | **PASS** | [Intégrité des images](../production/dlc-delta-recovery-20261205/image-integrity.json) : 71 PNG récupérés décodés, 52 rectangles RGBA comparés à leurs originaux |
| Six tests ciblés, rejoués après le raccord global | **PASS — 6/6** | [Journal final](../production/dlc-delta-recovery-20261205/tests-final.txt) : aucun échec, annulation ni test ignoré ; suite dédiée aux deux lots récupérés et à la conservation du catalogue |
| ESLint final | **PASS** | [Journal final](../production/dlc-delta-recovery-20261205/eslint-final.txt) sans diagnostic, commande terminée avec code 0 |
| Revue indépendante du raccord complet, Ursa comprise | **PASS** | [Reçu final](../production/dlc-delta-recovery-20261205/independent-review.json), comparaisons du baseline et empreintes des fichiers réellement examinés |
| TypeScript global 5.9.3 | **PASS** | `tsc --noEmit --incremental false`, configuration inchangée, heap de 6 144 Mo ; 1 562 fichiers racines et 1 575 sources TypeScript suivies matérialisées, aucune manquante |
| Recette navigateur du raccord final | **PASS — 102 contrôles** | [Rapport navigateur](../production/dlc-delta-recovery-20261205/browser/report.json) : 72 PNG natifs décodés, 54 comparaisons de références ou planches, 13 captures, aucune erreur JavaScript ou HTTP |
| Revue visuelle des captures finales | **PASS — 13 captures** | [Reçu visuel](../production/dlc-delta-recovery-20261205/browser/visual-review.json) : images, légendes et contrôles observés ; les deux vues LOT13 mobiles initialement tronquées ont été remplacées par quatre captures du viewport |

Le [reçu de qualification initial des deux lots](../production/dlc-delta-recovery-20261205/validation.json)
reste une preuve de son propre point de contrôle, antérieur au portrait d’Ursa.
Les journaux finaux ci-dessus sont conservés séparément. Le
[reçu global de la reprise](../production/dlc-delta-recovery-20261205/root-verification.json)
rassemble les commandes finales et leurs résultats, sans réattribuer les anciens
contrôles producteurs au raccord courant.

La recette utilise Chromium **153.0.8010.0**, fourni par le paquet de QA
`@sparticuz/chromium` **153.0.0** installé hors du dépôt. Elle exerce le véritable
composant React de galerie dans un banc isolé, avec les fichiers natifs et les
styles du projet ; les vues mobiles de **390 et 320 pixels** sont contrôlées.
Ces contrôles ne constituent ni un parcours complet de campagne ni un build
Next/Vercel complet. Les 102 contrôles, 72 images et 54 comparaisons décrivent
des mesures distinctes et ne sont pas additionnés en un nombre d’assets.

## Portée et suites ouvertes

Cette continuation raccorde les dernières sources sélectionnées et leurs accès
dans la galerie. Elle ne fusionne pas les moteurs, quêtes, systèmes d’équipement,
cadences ni sauvegardes des branches productrices. Les champs de validation
artistique humaine, certification canonique, animation et rig restent désactivés.

Restent notamment ouverts la production d’un corps complet d’Ursa, les références
certaines de Grendel et les travaux graphiques non livrés ou non validés déjà
identifiés par la continuation précédente. Un portrait candidat ne résout pas
automatiquement les autres poses, costumes ou animations du même sujet.

La présence des fichiers dans cette branche et les contrôles décrits ici ne
constituent pas une fusion dans `main`, une promotion en production, une nouvelle
construction Next/Vercel, un exécutable Windows distribué ni une partie complète
de validation des campagnes.
