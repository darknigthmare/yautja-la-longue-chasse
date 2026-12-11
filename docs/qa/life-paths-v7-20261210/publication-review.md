# Lot V6–V7 prêt pour accord de publication

## Opération précise

Publier les modifications V6–V7 et leurs preuves dans le dépôt **public** `darknigthmare/yautja-la-longue-chasse`, sur la branche existante `feature/life-paths-v4-20261210` de la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315), puis actualiser le titre et la description de cette PR avec les résultats et les limites observés.

La tête distante relue au 10 décembre 2026 est `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2`. La PR est ouverte en brouillon. L'envoi prévu conserve l'historique publié par avance rapide. La fusion et le déploiement restent hors de cette opération.

## Contenu exact

Le [manifeste complet](publication-manifest.json) identifie les **200 fichiers de travail**, leur taille, leur objet Git et leur SHA-256. Ils représentent **32 126 803 octets** de fichiers, soit **32,13 Mo** en décimal. Les deux documents de revue — ce document et le manifeste — s'ajoutent à ce contenu, pour **202 fichiers au total** par rapport à la V5 publiée. Ce poids décrit les fichiers ; il ne prédit pas la taille du transfert Git compressé.

| Catégorie | Nombre |
| --- | ---: |
| Code, tests, scripts et CI | 45 |
| Documentation fonctionnelle et de qualification | 9 |
| Preuves et inventaires JSON | 40 |
| Captures de contrôle PNG | 76 |
| Journaux LOG | 30 |
| Documents supplémentaires de revue | 2 |

Les 76 PNG sont des captures de qualification ; le lot ne remplace aucune texture native. Les passages historiques et les passages finaux restent identifiés séparément dans les rapports. Les journaux bruts conservent leurs diagnostics d'origine, y compris les passes interrompues.

## Résultat préparé

- **V6 retrouvée :** clôture réelle de la vie, succession et legs, mémoire personnelle des apprentis, dimensions natives des biomasks ; 59 preuves auparavant absentes de Git sont conservées.
- **V7 nouvelle :** indications utiles pendant l'épreuve, choix de la tentative visible encore réalisable, perception partagée avec le moteur, part personnelle affichée sans arrondi trompeur, témoignage conservé après une blessure, présentation bureau/mobile.
- **Vingt apprentis :** gestes et combat natifs, retour physique, reconnaissance explicite et export/import ; Korr et Rhaak disposent d'une conduite de groupe adaptée sans modification des règles ou des statistiques.

Les contrôles finaux consignent 120/120 régressions V6, 22/22 cas des apprentis, 11/11 frontières de guidance, 104/104 régressions natives et 75 contrôles Chromium. Les cinq fichiers TypeScript ciblés passent avec zéro diagnostic ; le contrôle global reste une porte distincte. La relecture indépendante finale retrouve les mêmes empreintes dans les sources, les captures et l'inventaire officiel.

Le [bilan fonctionnel](../../gameplay/life-paths-v7-20261210.md) et la [qualification détaillée](qualification.md) expliquent les conditions admises des simulations, les difficultés restantes, les contrôles interrompus et les limites visuelles.

## Motif de l'accord demandé

Le contrôle automatique d'autorisation a **refusé la première tentative d'envoi** du code V6 et d'environ 20 Mo de captures et journaux. Il considère que la demande de reprise du développement n'autorise pas explicitement cette divulgation précise ni la mise à jour de la branche du dépôt public. L'envoi n'a pas été contourné ou réessayé.

Le lot final préparé comprend maintenant **V6 et V7**, avec les fichiers listés ci-dessus. L'accord demandé porte sur cet envoi public et la mise à jour descriptive de la PR. Le code et les preuves restent locaux tant que cet accord n'est pas donné.

## Vérification de la liste

Le manifeste est établi depuis l'index Git comparé à la V5 publiée. Il exclut uniquement ses deux propres documents de revue de la liste des empreintes pour éviter une empreinte récursive. Ces deux documents sont inclus dans le commit final, dont l'identifiant et l'arbre peuvent être comparés avant publication.

La vérification des espaces des sources et documents est réussie. Six lignes de journaux historiques comportent les espaces des diagnostics bruts ; ces journaux sont conservés sans réécriture.
