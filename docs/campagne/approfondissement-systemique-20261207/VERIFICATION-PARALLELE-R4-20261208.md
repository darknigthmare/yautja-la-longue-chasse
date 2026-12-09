# Vérification documentaire — passe parallèle R4

**8 décembre 2026 · SYS-14, SYS-15 et SYS-16 · Conception vérifiée, gameplay non exécuté.**

Parent documentaire : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**, fusion de la [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286). Son arbre **94d958c94908867601d80f7f2cc483a9a40af3cd** est identique à la livraison R3 **1ff90dd377cb79971ffde64bb93fb046b233b470**. La fusion est survenue pendant la préparation ; R4 poursuit sur une [branche dédiée](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/docs/systemes-carriere-rangs-chronologie-r4-20261208), sans réintroduire les lots antérieurs dans le diff.

Sources de jeu inspectées : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Ce relevé accompagne le [lot commun R4](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md). Le [relevé machine](VERIFICATION-PARALLELE-R4-20261208.json) fournit les comptes et les empreintes des 23 fichiers de contenu ; les deux rapports sont exclus de leurs propres empreintes.

## Résultat et portée

| Ensemble | Contrôle effectué | Résultat documentaire |
| --- | --- | --- |
| Recettes R4 | Schéma, champs non vides, préconditions/actions/attendus/invariants, priorités et IDs | 12 SYS-14 + 12 SYS-15 + 12 SYS-16 + 6 communes = **42**, toutes non exécutées. |
| Recettes cumulées | IDs R1/R2/R3/R4 distincts et statuts antérieurs conservés | **168 recettes déclaratives**, sans promotion en résultat de gameplay. |
| Catalogue SYS-14 | Entrées, destinations, atteignabilité, issue accessible, terminaux et politique d'attribution | **4 carrières, 43 états, 68 transitions et 11 terminaux**. La série originale de six duels est bornée et distincte des parcours historiques. |
| Catalogue SYS-15 | Exigences, autorité, droits accordés/refusés, graphes et reprises | **4 rites ou mandats de raccord, 32 états, 49 transitions et 12 terminaux**. Le rapport partiel exige une confirmation durable. |
| Catalogue SYS-16 | Continuité, préavis, invalidation de l'accord, graphes et rapprochement | **4 fenêtres, 33 états, 64 transitions et 8 terminaux**. Une nouvelle mutation est revalidée ; un effet déjà durable est rapproché sans être rejoué. |
| Liaisons aux sources | Chemins suivis, symboles présents et limites déclarées | **50 couples fichier/symbole distincts** dans les trois catalogues, retrouvés dans les sources de la branche inspectée. |
| Production R4 | Lignes CSV comparées aux cinq colonnes des tableaux de chapitres | **36 tâches** uniques, avec priorité, dépendances et acceptation ; toutes à implémenter. |
| Production cumulée | Reprise exacte des 108 lignes antérieures, suivies des 36 lignes R4 | **144 tâches**, **345 dépendances nommées** après développement des plages, sans cycle de tâches. |
| Triage | IDs, fiches de base, périmètres et limites d'audit | **19 systèmes**, dont douze approfondis dans les quatre passes ; aucun taux d'achèvement runtime déduit. |
| Bible principale | Comparaison au parent après retrait du seul nouveau paragraphe R4 | Texte antérieur identique ; missions, décisions et programmes historiques conservés. |
| Livrables propres à R1/R2/R3 | Comparaison binaire avec le parent | **43 fichiers antérieurs inchangés** : 11 R1, 16 R2 et 16 R3, y compris les rapports. |
| Liens et chemins | Nouveaux liens des fichiers modifiés et totalité des liens des nouveaux documents | Cibles locales résolues dans l'arbre Git, y compris les sources non matérialisées dans le checkout partiel ; comptes exacts dans le relevé machine. |
| Périmètre et espaces | Diff limité à la documentation de campagne, contrôle Git des espaces | **25 fichiers R4**, dont 16 nouveaux et 9 index/fiches existants ; aucun fichier de runtime ou asset modifié. |

Chaque chapitre comporte quatre parcours originaux en six phases : douze pour R4, quarante-huit pour les quatre passes. Les catalogues totalisent **108 états de conception et 181 transitions**. Ces comptes ne prouvent aucun parcours jouable. Les 68 missions, les décisions L-01 à L-10, le programme des 40 quêtes biomask et les arcs de loyauté restent conservés.

## Méthode de contrôle

1. Charger les sept catalogues/scénarios JSON, vérifier leurs statuts de conception et les champs attendus. Le huitième JSON R4 est le relevé machine de ce contrôle.
2. Parcourir chaque graphe depuis son entrée ; vérifier les destinations, l'accessibilité de tous les états, une issue atteignable depuis chacun et l'absence de sorties depuis un terminal. Examiner séparément le sens des conditions : une arête valide ne prouve pas une branche jouable.
3. Vérifier les contrats propres à chaque catalogue : admissibilité et refus de réattribution pour les carrières ; exigences, autorité et droits pour les rites ; continuité, préavis, changements invalidants et informations inconnues pour les fenêtres.
4. Retrouver les symboles déclarés dans leurs fichiers source. Lire les callers pertinents pour distinguer résultat enregistré, replay, écran de retour, reconnaissance de rang, ellipse et départ. La présence d'un symbole n'est pas une preuve d'exécution.
5. Comparer les tableaux et les CSV, puis contrôler le cumul exact et les dépendances développées. Les contrats entre systèmes restent à raccorder aux vrais propriétaires d'état lors de l'implémentation.
6. Résoudre les liens locaux contre l'arbre du dépôt. Pour les documents historiques longs, contrôler les seuls liens ajoutés ; les anciens liens extérieurs au périmètre ne sont pas recertifiés.
7. Retirer seulement le nouveau paragraphe de la bible en mémoire et comparer le reste au parent. Comparer les 43 livrables antérieurs sans les modifier ; contrôler le diff et les empreintes avant publication.
8. À la fusion de la PR précédente, comparer les arbres du parent R3 et du nouveau main. Reprendre sur ce parent identique dans une branche de suivi ; conserver la révision des audits et les rapports historiques.

## Relecture croisée et corrections intégrées

Les trois chapitres ont été relus entre domaines ; le lot commun et ses six recettes ont également été confrontés aux contrats observés.

- **Rapport partiel SYS-15 :** la fermeture exige désormais l'inscription durable de l'issue et du propriétaire de chaque obligation ouverte. Un refus d'écriture ou une confirmation incertaine maintient l'étape de rapprochement, sans libération prématurée. Le chapitre, le graphe et QA003 sont alignés.
- **Dernier contrôle temporel SYS-16 :** avant une nouvelle mutation, une incapacité, garde ou conséquence modifiée ramène au blocage ou au préavis approprié. Un ancien accord ne suffit pas à franchir le jalon.
- **Préparation du successeur :** la mission personnelle est préparée avant le préavis ; elle n'est engagée qu'après les conditions et l'accord requis.
- **Praticien réservé :** un secours concurrent n'autorise pas l'abandon d'un soin. Le cumul est refusé ; une interruption sûre ou une relève confirmée précède le départ effectif.
- **Confirmation perdue du second événement :** la reprise peut rejoindre directement l'événement déjà durable. Elle ne demande pas un nouvel accord pour le rejouer et ne réapplique pas le plan.

L'audit initial a aussi fixé des frontières conservées dans les livrables : le cache de 1 024 résultats Pit reste borné ; l'apparence personnelle n'est pas un recrutement ; le rang calculé et la reconnaissance rituelle ne sont pas déclarés harmonisés ; les ellipses narratives et les arrivées spatiales ne sont pas additionnées automatiquement ; une absence n'est pas un décès, et un souvenir transmis n'est pas un legs matériel.

## Sources voisines et limites

Les métadonnées et rapports de #266, #269 et #285 ont été consultés aux révisions indiquées dans le lot commun. Le rapport de présentation du PIT, le mentorat V25, le dossier des héros/représentants V20 et les modules du préavis, des échéances et du départ historique ont été lus pour préserver leurs propriétaires. Les parcours existants et leurs tests ne sont pas rejoués par R4.

Les sous-phases encore demandées dans S-V20-001 constituent un travail d'ordonnancement et de qualification des événements. Elles ne fournissent aucune nouvelle date canonique. Les quatre exemples temporels ne recataloguent pas les personnages et arcs déjà présents sur la branche voisine.

Les empreintes antérieures restent historiques à leurs livraisons : [R1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json), [R2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/91fa937784f99a37d298c9b671c59ba928612d41/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R2-20261208.json) et [R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R3-20261208.json). Les index recevant des liens R4 ne correspondent plus à leurs anciennes empreintes ; ces rapports ne sont pas réécrits.

**Aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique exécuté pour cette passe documentaire. Aucun sprite, animation ou son nouveau produit.** Les catalogues, parcours, adaptateurs et comportements ajoutés par R4 restent à implémenter et à qualifier dans les PR de code appropriées.
