# Continuation des DLC — Ursa et Harrigan dans les lecteurs

## Résultat

Cette continuation de la PR #256 raccorde le portrait existant d’Ursa au Profil et à la Galerie de **Killer of Killers V0.5**, produit un nouveau portrait candidat de Harrigan et le rend accessible dans **Archives → Sprites** et le **Codex de Predator 2 V0.3**. Préparée à partir de `c452d231de2a7b9f6fc230d3723c43e55bad164e`, elle est finalement rattachée au parent `94ad9f3acb31019c7f137a23d1da52a05fb186c3`, reçu pendant la publication, afin de conserver aussi l’archive provisoire PHG V182.

Le travail reste sur `feat/latest-dlc-archive-integration-20261204`, avec la base `codex/bible-consolidation-20261203`. Ce reçu décrit le contenu et les vérifications de cette continuation ; il ne constitue pas un reçu de fusion, de déploiement ou de campagne terminée.

| Catalogue | Parent 94ad9f3, avec V182 | Après cette continuation |
|---|---:|---:|
| Fiches | 3 168 | 3 169 |
| Versions préférées | 2 784 | 2 785 |
| Packs | 79 | 80 |
| Fiches du codex de sources | 3 168 | 3 169 |

Les quatre collections du parent conservent leurs valeurs et leur ordre. Leur capture indépendante charge les 40 sources exactes de 94ad9f3 dans un dossier temporaire, avant ajout de Harrigan. Les tests projettent ensuite les collections courantes sur les identités de cette base et de c452d231, sans trier les données, puis contrôlent séparément chaque nouveau pack. Ils autorisent ainsi de futurs ajouts tout en détectant les suppressions, mutations ou réorganisations de la base.

Aucun ancien portrait n’est remplacé dans le catalogue. Le raccord d’Ursa réutilise le PNG et les deux références déjà intégrés dans c452d231. Les dix fiches historiques PHG V182 gardent `preferredVersion: false`, leurs comparaisons natives et leurs limites ; leur raccourci active l’historique, tandis que le raccourci Harrigan le désactive. Le codex V182 et son workflow restent ceux du parent.

## Raccords utilisables

### Killer of Killers : Profil et Galerie d’Ursa

Le lecteur préparé ajoute le portrait uniquement lorsque l’acteur courant est exactement `ursa`. Il attend son chargement avant de remplacer l’image du Profil. Une indisponibilité, un PNG invalide ou un chargement retardé conserve l’image native V0.5. Si le joueur change de protagoniste entre-temps, la fin du chargement ne substitue pas Ursa à Kenji ou à un autre personnage.

Le panneau donne accès au PNG original, aux deux photogrammes officiels, à la publication du studio et à la provenance épinglée sur c452d231. La Galerie propose le même portrait aux côtés des illustrations existantes d’Oni et du Warlord. Les images restent affichées en `contain`.

Le Profil reste masqué sous le seuil de 1 200 px prévu par la feuille de style native ; l’accès sur petit écran passe par la Galerie. Les vérifications à 390 et 320 px portent sur ce parcours. Les banques d’images et d’animations de combat, les récompenses de galerie et les données de sauvegarde sont conservées.

### Predator 2 : portrait de Harrigan

Une génération native, sans retouche de pixels, fournit un portrait de tête et épaules de **1 426 × 1 103 px**, RGBA, **1 874 161 octets**. Son empreinte SHA-256 est `909fa0ed67247acecc66bb8498ca86761c3b69542f78f143fa4c9059f640a3c6`.

Le photogramme de la galerie officielle du studio mesure **1 800 × 968 px** et conserve l’empreinte `4252f8b4ea97acf4e389a32952c20b777128c8c7be00cecb9aaa84b05d241c80`. Les deux fichiers sont conservés à l’identique dans les dossiers source et public. Le prompt, la demande de génération, les mesures d’alpha et la revue indépendante sont joints dans [le dossier source](../art-source/predator2-harrigan-recovery-20261205/).

Le raccourci **Predator 2 · portrait de Harrigan** ouvre sa fiche dans Archives → Sprites. Le Codex du lecteur V0.3 affiche également le portrait avec ses liens vers l’image originale et la référence. L’illustration City Hunter, le personnage jouable et la carte d’arme existante restent en place. L’identité et l’empreinte de la nouvelle source sont rangées dans un détail repliable ; aucun commit antérieur fictif n’est attribué à cette génération.

Le statut demeure **candidat à examiner**. La pose redressée, l’ouverture du col, le trajet de la sangle et sa boucle sont interprétés à partir d’un photogramme où Harrigan est accroupi. Le cadrage conserve la tête entière ; sa marge supérieure utile est de 16 px. Les faibles franges colorées d’alpha sont conservées. Ce portrait ne livre ni corps entier, ni fusil, ni rig, ni cycle d’animation. La validation artistique humaine et la fidélité 1:1 restent ouvertes.

## Vérifications

| Vérification | Résultat et portée |
|---|---|
| Tests ciblés du catalogue Harrigan | 5 réussis : octets natifs, décodage indépendant Sharp, alpha, référence, provenance, conservation complète des bases c452 et 94ad et rendu SSR du vrai composant. |
| Tests ciblés du lot V182 après union | 5 réussis : dix fichiers exacts de l’archive, neuf contenus PNG distincts, conservation de la base, statut historique et comparaisons natives. |
| Tests ciblés des lecteurs | 6 nouveaux et 9 existants réussis : sources conservées, contrats des adaptateurs et préparation des lecteurs. |
| Navigateur KOK | 17 contrôles réussis, 5 captures : Profil, références ouvertes par clic, changements de protagoniste, animations natives, Galerie, petit écran, isolation des sauvegardes, pause et repli sur échec/retard. |
| Navigateur Predator 2 | 9 contrôles réussis, 6 captures : démarrage humain et déplacement, carte d’arme, Codex, originaux, référence, réouverture et petit écran. |
| Navigateur Archives → Sprites | 28 contrôles réussis, 13 captures : raccourci, fiche unique, images décodées, recherche vide et remise à zéro, aller-retour Ursa, détour V182 → Harrigan → V182, références, absence de débordement horizontal et focus à la fermeture. |
| Erreurs navigateur | Aucune erreur JavaScript ou HTTP dans les trois recettes finales. |
| TypeScript | Vérification complète avec TypeScript 5.9.3, `--noEmit --incremental false`, sortie 0. |
| ESLint et espaces Git | ESLint ciblé sans avertissement ; `git diff --check` réussi. |

Les recettes navigateur utilisent Chromium **153.0.8010.0**. Les deux lecteurs sont les lecteurs réellement préparés par les scripts du dépôt, servis avec la politique CSP de bureau. La recette Archives → Sprites charge le véritable composant React et sa feuille de style dans un lanceur isolé ; elle ne revendique pas un parcours de toute l’application Next. Les tests ne constituent pas une compilation de production ni une validation du paquet bureau.

Les preuves des lecteurs gardent leur base historique c452d231. Le [reçu de compatibilité avec 94ad9f3](../production/kok-ursa-reader-20261205/parent-compatibility-94ad9f3.json) vérifie que le changement de parent ne touche aucune de leurs 29 entrées exécutées ni leurs huit fichiers de raccord et de QA. Une préparation déterministe en mémoire retrouve **245/245 fichiers KOK et 50/50 fichiers Predator 2** identiques aux rapports navigateur. Ces 26 contrôles navigateur ne sont pas rejoués pour un changement qui ne modifie aucun de leurs inputs. La galerie générale et TypeScript sont, eux, revérifiés sur les fichiers combinés.

Les preuves sont réparties dans :

- [KOK et Predator 2](../production/kok-ursa-reader-20261205/), avec les deux rapports navigateur et les captures ;
- [Harrigan et le catalogue](../production/harrigan-portrait-recovery-20261205/), avec la base de comparaison, les tests et la recette de galerie ;
- [union avec le parent V182](../production/dlc-reader-continuation-20261205/catalogue/README.md), avec la capture indépendante de 94ad9f3 et les dix tests du catalogue combiné ;
- [vérification finale](../production/dlc-reader-continuation-20261205/root-verification.json), qui rattache les preuves aux fichiers effectivement présents.

## Audit des livraisons existantes

Une nouvelle comparaison bornée des PR #245, #244, #243, #242, #241, #234, #231 et #236 n’établit aucun nouveau lot artistique livré à réimporter dans le périmètre examiné. Pour KOK et Predator 2, **446 membres des éditions sélectionnées** ont été comparés : **414 + 32 blobs identiques, aucune divergence**. Les archives n’ont pas été réextraites pour ce contrôle.

Les lecteurs et sources sélectionnées de Prey et Badlands, les lots V214, les biomasques et les sources narratives contrôlées sont déjà présents. Les 13 portraits V200 différents correspondent à des remplacements documentés par des redessins plus récents. Les 357 sprites et 260 tâches de vues listés dans PR #231 sont des productions prévues, sans images livrées manquantes démontrées.

Les **99 poses Masques Brisés** sont présentes dans leur lecteur de revue. Leur raccord aux états et aux temporisations du moteur de combat reste un chantier concret ; cet audit ne le réalise pas. Il ne couvre pas non plus le catalogue PIT élargi ni le chantier distinct des variantes.

Voir [l’audit producteur et ses preuves épinglées](../production/dlc-reader-continuation-20261205/producer-audit/REPORT.md).

## Références encore insuffisantes

La recherche conserve cinq images natives et leurs provenances dans [le dossier des références](../production/dlc-reader-continuation-20261205/reference-audit/README.md). Le photogramme de Harrigan permet le portrait livré ici ; il ne montre pas toute la silhouette du fusil. Les descriptions de props de deux ventes ne sont pas assimilées à une seule provenance.

Le fichier intitulé « Auvent courbe patiné de Njohrr » représente une structure architecturale et ne prouve pas l’identité de la troisième pièce annoncée. Les photos de plateau contrôlées n’établissent pas non plus un nouveau panneau WY distinct. Les légendes de concepts Wētā et les liens vidéo dont les images n’ont pas été inspectées ne sont pas utilisés pour certifier une forme.

Le corps entier d’Ursa, le fusil complet de Harrigan et ces identités d’objets restent donc ouverts. Les refus de génération déjà consignés pour Jotun, Upgrade et Jungle Hunter n’ont pas fait l’objet de nouveaux essais dans cette continuation.
