# Vérification documentaire — passe parallèle R3

**8 décembre 2026 · SYS-07, SYS-09 et SYS-11 · Conception vérifiée, gameplay non exécuté.**

Parent documentaire : **91fa937784f99a37d298c9b671c59ba928612d41**. Sources de jeu inspectées : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La révision de publication et son arbre sont indiqués dans la [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286). Ce relevé accompagne le [lot commun R3](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md).

## Résultat et portée

Les contrôles portent sur les fichiers Markdown/JSON/CSV, leurs graphes de conception, les références aux sources et la conservation des contenus antérieurs. Le [relevé machine](VERIFICATION-PARALLELE-R3-20261208.json) fournit les comptes et les empreintes SHA-256 des fichiers concernés, hors ces deux fichiers de rapport. La validation structurelle de ces données ne constitue pas une exécution du jeu.

| Ensemble | Contrôle effectué | Résultat documentaire |
| --- | --- | --- |
| Recettes R3 | Schéma, champs non vides, préconditions/actions/attendus/invariants, priorités et IDs | 12 SYS-07 + 12 SYS-09 + 12 SYS-11 + 6 communes = **42**, toutes non exécutées. |
| Recettes cumulées | IDs R1/R2/R3 distincts, statuts antérieurs conservés | **126 recettes déclaratives**, sans promotion en résultat de gameplay. |
| Catalogue SYS-07 | Entrées, destinations, atteignabilité, issue accessible et terminaux sans sortie | **4 politiques, 34 états, 63 transitions, 11 terminaux** ; pas de retour vivant depuis une mort inscrite. |
| Catalogue SYS-09 | Étapes et issues, unités, propriétaires, quantités finies non négatives et contrats de bilan | **4 filières, 24 étapes, 42 transitions, 91 déclarations de ressources**. Les bilans illustratifs sont relus séparément ; aucune simulation économique n'est exécutée. |
| Catalogue SYS-11 | États et transitions, accès, personnel, capacités proposées et références des salles | **6 profils, 41 états, 88 transitions et 24 liaisons de salles**. Les capacités concernent des travaux et ne créent pas de places résidentielles. |
| Liaisons aux sources | Chemins suivis, symboles présents et limites déclarées | **41 couples fichier/symbole distincts** dans les trois catalogues ; chaque salle est retrouvée dans le fichier auquel elle est rattachée. |
| Production R3 | Lignes CSV comparées aux cinq colonnes des tableaux de chapitres | **36 tâches** uniques, avec priorité, dépendances et acceptation ; toutes à implémenter. |
| Production cumulée | Reprise exacte des 72 lignes R1/R2, suivies des 36 lignes R3 | **108 tâches**, **267 dépendances nommées** après développement des plages, sans cycle entre tâches. |
| Triage | IDs, fiches de base, périmètres et limites d'audit | **19 systèmes**, dont neuf approfondis dans les trois passes ; aucun taux d'achèvement runtime déduit. |
| Bible principale | Comparaison au parent après retrait du seul nouveau paragraphe R3 | Texte antérieur identique ; missions, décisions et programmes historiques conservés. |
| Livrables propres à R1/R2 | Comparaison binaire avec le parent | **27 fichiers antérieurs inchangés** : 11 R1 et 16 R2, y compris leurs relevés de vérification. |
| Liens et chemins | Nouveaux liens des fichiers modifiés et totalité des liens des nouveaux documents | Cibles locales résolues dans l'arbre Git, y compris les sources non matérialisées dans le checkout partiel ; comptes exacts dans le relevé machine. |
| Périmètre et espaces | Diff limité à la documentation de campagne, contrôle Git des espaces | **25 fichiers R3**, dont 16 nouveaux et 9 index/fiches existants ; aucun fichier de runtime ou asset modifié. |

Chaque chapitre ajoute quatre parcours originaux en six phases : douze pour R3, trente-six pour les trois passes. Ils complètent la bible sans remplacer les 68 missions, les règles L-01 à L-10, le programme des 40 quêtes biomask ou les arcs de loyauté. Les quatre politiques n'imposent pas une mort commune à tous les modes ; les six services n'annoncent pas six salles construites.

## Méthode de contrôle

1. Charger les sept catalogues/scénarios JSON, vérifier leurs statuts de conception et les champs attendus. Le huitième JSON R3 est le relevé machine de ce contrôle.
2. Parcourir les quatre graphes de politique depuis leur entrée ; vérifier destinations, terminaux et possibilité d'atteindre une issue. Relire le choix de politique par acteur/mode, le caractère non létal des séances et la fermeture du portage sans perte d'ancre physique.
3. Vérifier les quatre filières, leurs unités et leurs droits de stock. Relire les bilans illustratifs : insert de 6 kg vers 4 kg utiles et 2 kg de rebuts ; lot de 2,6 kg vers cartouches, enveloppes intactes et résidu ; restauration de 5,2 kg vers original de 5,1 kg et résidu de 0,1 kg ; deux tranches de troc de trois rations contre deux cellules. Ces valeurs sont des paramètres proposés, pas des résultats mesurés.
4. Vérifier les six graphes de service, les capacités bornées et les liaisons de salles. Distinguer les huit espaces du vaisseau personnel, les sept IDs clan actuellement déclarés et la conception documentaire des ponts/paliers 7/13/19. Retrouver les symboles dans leurs sources sans assimiler leur présence à un nouveau comportement implémenté.
5. Comparer les tableaux et les CSV, puis contrôler le cumul exact et les dépendances développées. Les contrats entre systèmes restent à raccorder aux vrais propriétaires d'état lors de l'implémentation.
6. Résoudre les liens locaux contre l'arbre du dépôt. Pour les documents historiques longs, contrôler les seuls liens ajoutés ; les anciens liens extérieurs au périmètre ne sont pas recertifiés.
7. Retirer seulement le nouveau paragraphe de la bible en mémoire et comparer le reste au parent. Comparer les 27 livrables antérieurs sans les modifier ; contrôler le diff et les empreintes avant publication.

## Relecture croisée et corrections intégrées

La revue relie coût, garde des objets, position des personnes, disponibilité des spécialistes et reprise après interruption. Elle a conduit aux précisions suivantes dans les chapitres, catalogues et recettes concernés :

- **Soin et consommation :** le contrôle final rapproche les consommations du propriétaire. Une dose déjà engagée ne peut être débitée une seconde fois ; une nouvelle tentative reste soumise au coût de son moteur natif.
- **Réouverture du poste :** revenir à l'accueil conserve les effets et reçus acquis. La commande doit encore être admissible ; rouvrir le service ne réarme pas un traitement réglé.
- **Danger et évacuation :** le danger peut suspendre le geste même sans voie praticable. Le patient garde sa position ; le déplacement à l'abri exige un parcours réel.
- **Personnel concurrent :** un praticien réservé ne peut partir pour un second rôle avant interruption sûre ou relève confirmée. Sa salle reste présente pendant son absence.
- **Retrait du porteur :** clore un secours sans admission exige un dépôt réellement confirmé ou une remise avec reçu. À défaut, le lien et la position restent actifs ; aucune libération fictive de la capacité de portage.
- **Troc :** les deux inventaires, les contreparties et le reçu de tranche partagent une seule écriture native de campagne. Des sauvegardes autonomes rendent cette première tranche indisponible ; une livraison simple ne fournit pas une transaction bilatérale.
- **Original exposé :** la recette de transformation utilise un objet utilitaire autorisé. Un trophée encore exposé sert de témoin de refus ; la galerie n'accorde aucun droit nouveau sur les trophées ou reliques protégés.

Les recettes comprennent aussi les refus d'écriture, révisions périmées, reprises incertaines, doubles réservations et livraisons partielles. Leurs attendus sont des critères de production à démontrer lors des futures PR de code.

## Références, conservation et limites

Les rapports voisins #285, #278 et #270 ont été lus aux révisions indiquées dans le lot commun. Les six têtes voisines sont des observations datées : aucune fusion et aucune réexécution de leurs tests n'a lieu dans R3. Le [guide Save Systems à sa révision épinglée](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/save-systems/SKILL.md) a servi à la revue des propriétaires, versions, refus d'écriture et reprises ; aucune stratégie de fichier temporaire n'est transposée fictivement au stockage navigateur.

Les [empreintes R1 à leur livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json) et les [empreintes R2 à leur livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/91fa937784f99a37d298c9b671c59ba928612d41/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R2-20261208.json) restent historiques. Les index reçoivent des liens R3 ; leurs anciennes empreintes ne sont donc pas présentées comme celles des index actuels.

**Aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique exécuté pour cette passe documentaire. Aucun sprite, animation ou son nouveau produit.** Les 23 fichiers de contenu du lot ont leurs empreintes dans le relevé machine ; les deux rapports sont exclus de leurs propres empreintes pour éviter une référence circulaire.
