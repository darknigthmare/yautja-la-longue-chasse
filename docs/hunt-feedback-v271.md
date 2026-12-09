# V271 — traction du câble, présentation des prises et rangement du médicomp

## Résultat et périmètre

Cette suite prolonge le commit publié `30bd3639b5bbff6be1a898c4a77b12dd97bc9af9` de la [PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290). Elle corrige trois écarts de présentation constatés après la [suite V270](hunt-feedback-followthrough-v270.md) : le chasseur restait immobile pendant le levage du corps, les prises humaines redevenaient de simples pictogrammes dans l'atelier, et la pince du médicomp restait visible après la fermeture du tiroir.

Le prélèvement articulé, le sang propre aux espèces, la bioluminescence Yautja et la capture sonore du biomasque restent les systèmes de la PR. Cette étape poursuit leur intégration sans créer une autre progression ni un autre inventaire.

## Base de travail réconciliée

La dépendance [PR #267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267) a avancé pendant cette passe jusqu'au commit `1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f`. Ses améliorations de propriété des flashs, de camouflage partiel et de voix spatialisées sont intégrées avant la vérification finale. Le seul conflit de contenu portait sur l'import des fonctions du masque ; la résolution conserve les fonctions effectivement utilisées par le rendu réconcilié.

La PR de ce lot reste empilée sur cette dépendance encore ouverte. Les preuves de chasse et de conservation ont été régénérées avec les sources réconciliées. Les contrôles de masque, du cycle de vie des effets et des voix spatialisées complètent les tests du dépeçage, des trophées et du médicomp.

## Traction du corps suspendu

L'opération `hang` déjà admise par le jeu pilote une prise du câble, deux tractions et un verrouillage. Le personnage fléchit les jambes et accompagne l'effort avec le buste. Ses deux pieds conservent leur position et leur orientation ; les segments du rig gardent leur longueur. Les proportions de la variante chargée sont appliquées avant le calcul des articulations.

Le câble de traction passe par les deux points de prise réels des mains. Le support en hauteur ne devient pas une cible impossible à atteindre avec les bras. Le câble porteur reste celui du corps ; un petit guide les réunit au support existant. Le trait est dessiné après le corps et l'armure, puis les mains sont redessinées au-dessus. Le bouclier et le trophée cosmétique quittent temporairement les mains et retrouvent leur sélection après le geste.

La durée reste celle du rite existant, soit 2,5 secondes. L'horloge de simulation détermine la pose : un rendu supplémentaire ne fait pas progresser le travail. La pause garde le même instant ; l'interruption abandonne le geste ; la restauration du registre reconstruit la pose. L'attachement et le reçu final restent produits par le rite, une seule fois. Un compagnon ne reproduit pas l'opération du joueur. En mouvements réduits, une posture d'effort stable remplace les tractions répétées.

La revue indépendante a trouvé un cas de câble coupé pendant la sortie du camouflage : un support légal décalé sur le côté dépassait le tampon de rendu réservé au personnage. Les limites de ce tampon incluent maintenant le crochet et son guide pendant la suspension. Le câble reste dans le même composite que les mains, avec le même ordre de calques, pendant toute la transition.

La synchronisation du transport recopie également la position effective du support dans `hangingAt`. Le câble, le corps et son émetteur de gouttes utilisent ainsi le même point lorsque la géométrie est réconciliée. Le test déplace un support dans une scène contrôlée et restaure le registre contre cette géométrie ; il ne prétend pas ajouter des arbres mobiles ou une migration générale du monde sauvegardé.

Détails et contrats : [présentation de la suspension V271](hunt-suspension-v271.md).

## Les prises dans l'atelier

Les 34 sources humaines explicitement autorisées conservent la même tête mesurée et les huit sections de colonne que lors de l'extraction. L'atelier affiche l'anatomie de la prise, ses étapes de nettoyage, traitement, séchage et montage, puis son support et sa miniature dans la réserve. Les autres espèces et les autres parties conservent leur identité visuelle symbolique.

Une action de travail acceptée déclenche un bref geste graphique associé à l'étape. Le retour de l'action fait foi : le panneau n'anime pas un succès lorsque l'enregistrement a échoué. Les marqueurs d'étape lisent uniquement le spécimen et le travail enregistrés. La fermeture du panneau et les temporisations d'affichage n'effectuent aucun travail en arrière-plan.

Les deux accès à l'atelier reçoivent le réglage de gore de la sauvegarde et la préférence de mouvements réduits. Le mode de gore réduit n'insère aucune image anatomique et n'en demande pas le chargement. La préférence système de réduction des mouvements est aussi appliquée en CSS. Une illustration absente laisse un pictogramme accompagné d'un libellé et conserve les actions disponibles.

Détails du parcours : [présentation de la conservation V271](trophy-conservation-presentation-v271.md).

## Fin de la séquence du médicomp

Le retour de la pince précède désormais la fermeture du tiroir. Les mains maintiennent le coffret pendant le rangement, puis se libèrent pendant le redressement.

| Instant depuis le début du soin | Présentation |
| --- | --- |
| 1,49–1,62 s | Retour de la pince vers le tiroir ouvert. |
| 1,62–1,67 s | Disparition progressive de la pince dans le coffret. |
| 1,67–1,80 s | Fermeture du tiroir. |
| 1,67–1,90 s | Libération des mains et redressement. |
| 1,75–1,90 s | Fermeture du couvercle. |

La durée totale de 1,90 seconde, le coût de la charge, le soin, le marqueur du cri douloureux, les interruptions et la reprise conservent leur contrat. Le nouveau paramètre `toolVisibility` appartient seulement à la présentation. Le contrôle du retour dans le coffret couvre les 76 anatomies dans les deux orientations ; cela ne constitue pas une revue artistique de 76 personnages.

Détails : [animation du médicomp et complément V271](hunt-medicomp-animation-v270.md).

## Preuves et limites

Les nouveaux résultats sont conservés dans [`production/hunt-feedback-v271`](../production/hunt-feedback-v271/). Les rapports et captures V270 décrivent leurs versions historiques et restent intacts. Le [rapport consolidé V271](../production/hunt-feedback-v271/verification.json) précise les commandes, les résultats et les empreintes des fichiers vérifiés.

| Contrôle final | Résultat |
| --- | --- |
| Tests Node ciblés | **271 réussis sur 23 fichiers**, aucun échec, aucune annulation, aucun test ignoré. |
| TypeScript strict ciblé | **23 fichiers contrôlés intégralement, 2 553 sources distinctes résolues, aucun diagnostic**. Le fichier `GameClient` est contrôlé dans un processus isolé, puis les 22 autres cibles dans un second. |
| ESLint | **40 fichiers, aucune erreur** ; l'avertissement historique sur les vignettes `img` de la banque vocale demeure. |
| Chromium chasse | **17 contrôles, 114 ressources, 618 sources empreintées**, aucune ressource nécessaire manquante ni erreur JavaScript. |
| Chromium conservation | **8 parcours, 505 sources empreintées**, quinze gestes et quatorze marques jusqu'à la réserve, sans erreur JavaScript ni ressource nécessaire absente. |
| Cohérence des preuves | **1 256 comparaisons d'empreintes sur 659 sources distinctes**, 125 comparaisons de médias couvrant 123 ressources distinctes et 20 empreintes de captures liées : aucun écart. |

Les neuf contrôles navigateur antérieurs du biomasque sont conservés comme preuve V270 : leurs vingt sources, neuf médias et quatre captures sont inchangés. Ils ne sont pas présentés comme une nouvelle exécution navigateur V271.

Des tentatives de contrôle ont rencontré un manque de mémoire et une déconnexion de l'environnement. Après son retour, le navigateur exact a été restauré depuis son paquet local et les contextes de l'atelier sont fermés successivement. Le contrôle strict a également corrigé deux lectures de propriété dans les messages d'erreur de la fixture. Les résultats ci-dessus proviennent des passes finales réussies, avec leurs sources exactes ; les tentatives TypeScript sont consignées séparément.

Les scènes navigateur utilisent les fonctions et ressources de production dans des fixtures contrôlées. Elles vérifient les gestes, les calques, les préférences et les parcours de conservation ; elles ne remplacent pas une partie complète de campagne. Le contrôle TypeScript vise les fichiers modifiés et résout leurs dépendances réelles. Aucun build complet de production ni mesure de fréquence d'images n'est déduit de ces contrôles.

Les pages Movie Screencaps fournies et les références externes épinglées `custom-engines` et `game-feel` n'ont pas pu être récupérées. Le travail s'appuie sur les contrats locaux et les ressources du projet. Les timings du film ne sont pas certifiés ; la traction est une adaptation originale à l'action jouable existante.
