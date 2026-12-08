# Reprise des sources · continuation du 4 décembre 2026

Cette livraison prolonge le contrôle des archives et images annoncées manquantes, à partir de `55814456bd4751b6a36c6f98aca3b09566f3b978` sur la branche de PR256. Le [rapport précédent](LOST_ASSETS_20261204.md) et ses reçus restent conservés comme point de contrôle historique.

## Résultat de cette continuation

| Ensemble | Ajout | Raccord effectif |
|---|---|---|
| RTS V238, PR254 | 32 PNG copiés à l’identique : 7 originaux et 25 images extraites, dont 16 poses de soutien et 9 objets ou états de mission. | Bibliothèque de sources V85, filtre dédié et liens des 25 images vers leurs 7 originaux. |
| Predator 2 / Killer of Killers | Trois portraits détaillés déjà présents dans le projet : City Hunter masqué V44, Oni et Warlord. | Une fiche statique dans le codex P2 et deux fiches statiques dans la galerie KOK. |
| Badlands | Deux nouvelles études natives : petit indicateur intérieur à sept cellules rouges et plafonnier ambré de la salle des trophées. | Pack de consultation distinct, avec les photos de plateau pour comparaison. |

Les 32 fichiers RTS sont un import de la livraison publiée, pas 32 personnages ni 32 nouvelles générations. Les trois portraits réemploient leurs chemins et leurs octets existants. Les deux luminaires sont de nouvelles productions ; ils ne sont pas présentés comme des PNG historiques retrouvés.

## Dernière livraison RTS vérifiée

La comparaison porte sur les neuf branches suivies par la reprise. Sept n’ont pas changé depuis le contrôle précédent, dont PR257 : le dernier lot de personnalisation reste LOT09. PR255 a avancé à `730bf15ae36594d05bce5d698f5c85f273a2fde0`, mais les onze nouveaux JPG de son delta sont des captures de QA ; aucun nouveau sprite ou pack n’y a été identifié.

PR254 a avancé à **`a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb`**. Les 32 PNG ajoutés représentent 25 365 979 octets uniques. Ils étaient absents de l’arbre complet de PR256, par chemin et par blob. Les 53 fichiers de source et de provenance repris sont comparés à ce commit ; sept copies publiques des originaux réemploient les mêmes blobs Git. Les fichiers d’extraction et de revue conservés dans `art-source/` sont la provenance de cette livraison, sans exécution automatique de leurs scripts.

Les 16 poses concernent les porteurs U17 et le soignant U18. Les neuf images de terrain comprennent les objets et états de relais, un pont de racines, des décombres et un transport côtier. Chaque découpe reste liée à la planche originale qui l’a produite. Le classement en références et décors empêche d’assimiler une pose de groupe à un nouveau corps de PNJ.

Le code de simulation RTS de PR254 n’est pas importé par cette reprise de sources. Les règles de combat, les contrats et les sauvegardes restent ceux de la branche courante. Les contrôles et les limites sont consignés dans le [reçu RTS](../production/rts-v238-source-recovery-20261204/manifest.json), le [delta des branches](../production/rts-v238-source-recovery-20261204/branch-delta.json) et sa [vérification datée](../production/rts-v238-source-recovery-20261204/verification.json).

## Trois portraits existants rendus consultables

Le portrait **City Hunter masqué** réemploie le PNG NECA V44 encore actif dans la réconciliation des 61 sources. Le lecteur P2 le présente comme adaptation NECA en fiche de codex. Il ne devient pas un acteur blessé ou démasqué de la scène P10.

**Oni** réemploie la planche KOK/PHG du projet et conserve ce libellé de provenance. **Warlord** réemploie son illustration fixe avec cape et hache. Ces images ne remplacent pas les bandes d’animation à six cellules du lecteur KOK. Les 46 dessins P2, 56 sources KOK et 68 SVG AVP déjà accessibles restent conservés. Une ouverture répétée des galeries ne duplique pas les nouvelles fiches.

Grendel est exclu de ce raccord : sa planche `kok-jotun` nécessite encore une comparaison de morphologie avec le modèle visé. Les photographies consultées pour Ursa et les protagonistes humains ne suffisent pas à documenter tous leurs corps et équipements. Aucun dessin complet n’est déduit des seules zones cachées ou hors champ.

Sources, empreintes et usages : [portrait-reuse.json](../production/lost-assets-recovery-20261204/campaign-films/portrait-reuse.json). Contrôle des lecteurs préparés : [rapport navigateur des trois portraits](../production/lost-assets-recovery-20261204/campaign-films/browser-static-portraits-20261204/report.json).

## Deux luminaires Badlands produits d’après les décors

Les références sont des photographies de plateau publiées par [Ra Vincent](https://www.ravincentworkshop.com/predator-badlands/). La photo d’intérieur native de 2500 × 1875 pixels est conservée à l’identique ; la photo de la salle des trophées, déjà archivée, est réutilisée par son chemin et son SHA256.

Le **petit indicateur intérieur** comporte sept cellules rouges sur une face sombre à cadre brun/bronze. Il est distinct de la grande grille externe alvéolée déjà conservée. Le groupe de cellules n’occupe qu’environ 55 × 48 pixels dans la photo : le détail de la patine, l’épaisseur du cadre et la géométrie fine des lentilles restent reconstruits. L’étude est plus éclairée que le module du décor, situé en ombre.

Le **plafonnier ambré de la salle des trophées** conserve un corps annulaire sombre et un diffuseur à motif irrégulier. Son premier essai était trop aplati ; une correction ciblée a rapproché la profondeur de l’ellipse de la photo. Seule la sortie révisée est retenue. L’essai écarté est documenté par son empreinte et son prompt, sans être ajouté à la galerie. La patine, le réseau lumineux et les parties mal résolues ne constituent pas une copie pixel pour pixel du décor.

Le plafonnier était un complément évoqué comme futur. Le voyant est identifié sur la photographie. Aucun des deux ne résout l’identité incertaine du panneau WY ou d’une troisième pièce Njohrr annoncés dans les échanges de novembre. Les identifiants historiques 168–173 ne leur sont pas attribués. Les cinq reconstructions de la passe précédente et les originaux V15 167/172 restent inchangés.

Les fichiers livrés sont les PNG natifs de l’outil d’image, sans retouche, recadrage, redimensionnement ou modification d’alpha. Ils sont consultables sur plusieurs fonds, avec leurs références. Ce sont deux études statiques : aucun rig, animation ou usage de gameplay n’est annoncé. La [provenance complète](../art-source/predator-badlands/lighting-studies-20261204/provenance.json) conserve les prompts, les références réellement utilisées, les dimensions, empreintes et limites.

## Sujets qui restent ouverts

| Sujet | État vérifié | Conséquence |
|---|---|---|
| Panneau de commande WY annoncé en novembre | Les recherches ciblées dans les échanges n’apportent toujours ni fichier ni désignation permettant de le distinguer des objets WY existants. | Aucun objet arbitraire n’est attribué à cette annonce. |
| Troisième pièce d’équipement Njohrr | La ceinture 167 est retrouvée et les jambières sont documentées ; la troisième identité n’est pas déterminée. | Aucun équipement inventé n’est compté comme récupération. |
| Fugitive et Upgrade, The Predator 2018 | Les deux refus de génération de la passe précédente restent le dernier résultat vérifié. | Aucune nouvelle tentative ni image fictive n’est ajoutée. |
| Fusil de Harrigan | La photographie du film contrôlée masque une partie de la prise et de l’arrière ; aucune vue complète exploitable n’a été obtenue dans cette passe. | Le dessin schématique existant n’est pas remplacé par une prétendue reconstruction exacte. |

La [notice Propstore du lot 1042](https://propstoreauction.com/lot-details/index/catalog/496/lot/193091) décrit un accessoire SFX en résine et précise que sa peinture a été refaite après production. Cette pièce peut renseigner la forme visible, mais sa finition actuelle ne certifie pas les couleurs du film. Elle n’est pas utilisée pour inventer les surfaces non contrôlées.

## Vérification de la continuation

Les **40 tests ciblés de sept fichiers** réussissent, sans échec, annulation ou test ignoré. Le **TypeScript global**, ESLint des huit fichiers de code concernés et le contrôle du diff passent. La première exécution TypeScript a été interrompue par le système sans diagnostic ; après libération d’un cache Git reproductible, le même contrôle complet a réussi en environ 80 secondes. Aucun fichier de travail, index, commit ou arbre Git n’a été supprimé.

Les **74 contrôles navigateur** se répartissent en 52 contrôles de galerie et 22 contrôles des lecteurs film. La galerie décode les 34 images de ses deux nouveaux packs ; les lecteurs vérifient les trois portraits à leurs chemins natifs. Les 32 entrées exécutées par la galerie et les 393 entrées des lecteurs film correspondent aux sources finales. Ces totaux décrivent deux bancs distincts et ne sont pas additionnés comme un nombre de fichiers uniques.

Le [reçu global de cette continuation](../production/recovery-continuation-20261204/verification.json) rassemble les tests ciblés, le contrôle TypeScript complet, les empreintes des fichiers réellement exécutés et les contrôles navigateur. La [revue indépendante](../production/recovery-continuation-20261204/independent-review.json) distingue conservation d’octets, raccords de consultation et revue des images.

Les reçus de la passe précédente restent des preuves de leur propre point de contrôle. Ils ne sont pas réécrits pour leur attribuer les résultats de cette continuation. La publication porte sur la branche de PR256 ; ce rapport ne prétend pas une fusion dans la branche principale, une livraison Windows ou un parcours complet de victoire dans toutes les campagnes. Aucun champ d’approbation artistique humaine n’est activé.
