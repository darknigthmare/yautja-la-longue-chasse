# Reprise des correctifs d’intégration — 9 décembre 2026

## Point de départ et frontière

La reprise part de [`b0c64bb598737da206af4458fe145f2de8c39362`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/b0c64bb598737da206af4458fe145f2de8c39362), tête de la [consolidation #291](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/291). Une double lecture distante a trouvé 24 PR ouvertes : cette consolidation et 23 sources. Chaque tête source a été comparée séparément à `b0c64bb` : aucun commit de retard et base de fusion égale à la tête source. `main` restait à `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c` ; la branche de génération candidate, à `8b177415d661cca53073d1ec717e96ab036472a1`.

Les numéros sources sont #231, #252, #264 à #270, #278 à #285, #287 à #290, #292 et #293. Cette vérification protège leur ascendance ; elle ne transforme pas leurs brouillons ni leurs parties proposées en fonctions terminées. Toute nouvelle tête publiée doit être comparée à nouveau avant fusion. Les travaux encore locaux d’une autre branche Badlands sont distincts.

L’[audit jeu/bible/Excel](REPRISE_AUDIT_20261209.md) donne exactement dix priorités de production et conserve les classeurs historiques. Le présent document décrit les corrections et leurs limites techniques.

## Corrections apportées

### Reconstruction et consentement

Le poste clanique et la baie médicale du vaisseau existaient déjà. La reprise renforce le consentement électif : la confirmation correspond désormais au propriétaire, à la révision du dossier, au membre, au modèle, au motif, au prix et à la conséquence traditionaliste affichée. Un changement de contexte exige une nouvelle lecture et confirmation ; le reducer refuse aussi une ancienne clé accompagnée d’une révision rafraîchie. Un rendu du même devis conserve le choix.

La restauration médicalement nécessaire demeure gratuite, sans sanction ni consentement électif. Les réparations après augmentation imposée ont été vérifiées dans les trois modes de gravité. La transaction, la sauvegarde, les reçus idempotents, l’honneur et le rang gardent leurs contrats ; aucune migration de schéma n’est introduite. Les [preuves du panneau](../campagne/atelier-reconstruction-preuves-20261209/consentement.json) déclarent leur périmètre : composant réel, résolveurs de proximité et writer de campagne, avec blessures et observations de poste préparées par la recette. Ce n’est pas une traversée complète de GameClient.

Les règles culturelles et les sources sont détaillées dans [l’atelier de reconstruction](../campagne/atelier-reconstruction-v1-20261208.md). La défiance traditionaliste de −4 par premier membre électif reste une règle locale du jeu. Aucun interdit universel Yautja n’est attribué à toutes les continuités. Les modèles visuels restent `reference-only`.

### Confirmation pendant un trajet du vaisseau

Le journal CI et une reproduction locale concordent : après avoir choisi la baie médicale, une confirmation à proximité du nouveau seuil de la volière ouvrait cette dernière et sauvegardait la mauvaise pièce. Le même risque existait à proximité du retour vers la coque personnelle.

Le passage choisi conserve maintenant la priorité jusqu’au seuil réel. Le libellé et la disponibilité de l’interaction reflètent ce trajet. Une nouvelle destination explicite, Stop, un déplacement manuel ou Retour peuvent l’annuler. La revue indépendante a aussi identifié l’attente d’une escorte au seuil : elle doit rester annulable, sans disparaître lors d’une simple pause/reprise. La recette vérifie les vrais déplacements et sauvegardes ; elle ne déplace pas directement le personnage pour obtenir l’arrivée attendue.

### Durée des rites dans la recette montée

La reproduction du timeout de dépeçage montre une opération saine à **2,45 secondes simulées sur 3,2**, sans dommage, déplacement, pause ni annulation. Le moteur plafonne le temps simulé d’une image à 50 ms ; le rendu logiciel de la recette ne produisait donc pas 12 secondes de simulation pendant son ancienne attente de 12 secondes murales.

La recette lit les durées officielles de l’opération et attend son événement réel. Elle échoue sur annulation, changement d’identité, pause, fin anticipée ou dépassement de la durée simulée, avec une tolérance d’observation de deux images plafonnées et une limite indépendante de 45 secondes murales. Aucun temps n’est sauté, aucun callback de fin n’est injecté, aucune durée du jeu ni étape de rendu n’est changée. Les temps muraux observés sont rapportés séparément : **cette réussite fonctionnelle ne qualifie pas la fluidité interactive**.

Le parcours local final a confirmé l’analyse, le dépeçage et le prélèvement, puis l’extraction, la conservation, le refus/reprise d’écriture, le rechargement, les contrôles à 390 px et les commandes remappées. Les 157 ressources servies provenaient des objets Git natifs de `b0c64bb`, sans remplacement.

### Compilation et tests de production

Quatre jobs GitHub échouaient dans TypeScript après avoir abaissé un hôte de 15,7 Gio à un plafond V8 de 3 Gio. La politique ne réduit désormais la mémoire que si la sonde établit une capacité effective d’au plus 8 Gio. Elle propose alors 4 Gio et n’applique le changement que si une deuxième sonde confirme une réduction. Les hôtes plus grands et les plafonds explicites inférieurs sont préservés.

Sur les hôtes mesurés à 8 Gio ou moins, le seul processus Next reçoit un pool libuv d’un thread en l’absence de valeur explicite. Ce choix vise les minifications SWC simultanées ; les autres étapes du pipeline gardent leur environnement. Un essai synthétique à sortie SHA-256 identique a mesuré 323 644 Kio de RSS avec quatre threads contre 194 976 Kio avec un thread, avec un coût de temps de 1 677 à 5 970 ms. **Il ne s’agit pas d’une compilation de l’application ni d’une preuve de réussite Vercel.** L’échec Vercel sur `b0c64bb` était un arrêt mémoire pendant la compilation et doit être revérifié sur la nouvelle tête.

Les tests qui invoquent réellement le Worker Next sont placés dans la suite native du job qui installe les dépendances verrouillées. Ils ne sont plus lancés par le job léger sans Next. Aucun contrôle n’est supprimé ou rendu optionnel ; les huit étapes de production, le Worker et TypeScript sont conservés.

### Migration des commandes et recettes artistiques

Le test de sauvegarde compare maintenant le catalogue complet des actions au lieu d’un ancien total fixe de 76. La sauvegarde historique avec interaction F n’injecte plus artificiellement la nouvelle action de vision F : la collision créée par le fixture ne représentait pas une ancienne sauvegarde. La vérification conserve les touches personnalisées et les contrôles de sauvegarde, import et rechargement.

Le nuancier suit les surfaces peintes V251 réellement utilisées, en conservant les contrôles de pixels, alpha et persistance. Le banc des gantelets distingue le Jungle Hunter et ses découpes natives par morphologie des 53 modèles SVG individuels. Les contrôles portent sur les ressources exactes, la matrice de l’avant-bras et la charnière ; ils ne constituent pas une approbation artistique humaine 1:1.

## Vérification locale et qualification distante

Ces résultats portent sur les fichiers corrigés du checkout isolé, avant la génération du prochain candidat. Ils ne réattribuent pas un succès au commit historique `b0c64bb` et ne constituent pas encore le résultat CI de la tête publiée.

| Vérification | Résultat observé |
|---|---|
| Domaine, campagne et rechargement des prothèses | 31 tests réussis, également rejoués par la revue indépendante |
| Panneau de reconstruction dans le navigateur | 15 contrôles réussis ; contexte de poste déclaré |
| Sauvegarde et commandes clavier | 42 tests réussis |
| Suite légère V94 | 111 tests réussis |
| Worker Next réel | 3 tests réussis |
| Nuancier | 17 scénarios réussis, 60 ressources natives, zéro manquant |
| Cycle natif V112 | 12 scénarios réussis, 157 ressources natives, zéro erreur, zéro remplacement |
| Gantelets | 5 contrôles réussis, 54 identités, 24 cas de pose/morphologie/orientation, 397 ressources natives, zéro erreur |
| Circulation du vaisseau et attente d’escorte | 95 tests natifs réussis ; scénario réel d’attente/annulation réussi ; recette complète finale en cours au gel du commit source, résultat distinct à lire avant admission/fusion |

Les résultats de compilation globale, des workflows ordinaires et de Vercel doivent être lus sur la tête effectivement publiée. La procédure conserve l’inventaire courant, génère un candidat avec le générateur officiel, vérifie indépendamment son artifact, archive l’admission antérieure octet pour octet, puis admet les nouveaux octets dans le seul dossier exclu de son propre inventaire. Les contrôles stricts de PR restent obligatoires après cette admission.

Aucune fusion ni certification de campagne complète n’est annoncée par ce document de préparation. Le statut ultérieur est celui de la PR et de ses contrôles exacts.
