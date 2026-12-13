# Flaying Tool — dépôt, travail et remise du renfort

> Suite située : [postes physiques V2](field-tool-post-v2.md). Le présent dossier conserve le contrat et les preuves du lot V1 ; le parcours actuel lie dépôt, travail et remise au poste réel, avec prise en charge sur place des anciennes commandes sans poste.

Tranche adjacente à AUD-08, commencée sur `dac4b49f5c829aacbedc3a52392bedd7a5197aad`, puis raccordée à la composition documentaire H par `690a85721cd8f1b761b7e46e7c554efe3d0c18e1`. Elle avance la forge existante. L'identité universelle des exemplaires d'armes, leur perte et leur récupération physique restent ouvertes ; ce lot ne clôt pas AUD-08.

## Parcours de campagne

1. Acquérir le Flaying Tool à l'armurerie. Archiver deux os secondaires, ou échanger une prise préparée contre deux matériaux d'un clan admis (CL7 ou CL15).
2. À l'armurerie, utiliser la forge de l'atelier de conservation ; la recette d'os est aussi disponible au poste des Forges du Homeworld. Déposer le même outil et payer une fois les deux matières affichées. L'outil reste possédé mais indisponible au prélèvement ; le rachat demeure refusé.
3. Effectuer les trois gestes de forge. Suspendre, quitter puis reprendre conserve les gestes et les matières payées. Le travail ne progresse pas pendant l'absence. Reprendre l'outil au poste installe le renfort ; une seconde remise ne crée ni outil ni dépense.

La salle des trophées affiche la commande et indique où revenir. Elle ne la fabrique ni ne la remet. Le quartier du chasseur et le laboratoire médical ne reçoivent pas cette commande. Une chasse engagée ou suspendue interdit le dépôt et la remise pour conserver son outillage et son calcul d'usure.

## Contrats conservés

Les deux recettes natives conservent leur prix de deux matières, leur choix de lots et leurs arrondis de qualité. L'effet livré demeure l'usure de 5 à 4 points par geste de prélèvement terminé. La remise n'affûte pas le tranchant, ne soigne pas le porteur et ne remplit aucune munition. L'outil est accessible sans combat de forge ni minuterie d'attente.

Le registre additif `harvestV112.fieldToolServiceV1` possède une commande stable, sa révision attendue, son dernier geste, sa provenance payée et ses états de travail, suspension, attente de remise et réception. Les anciennes sauvegardes ne reçoivent aucune commande ni matière. Un ancien outil renforcé sans preuve de clan garde son état historique.

Le vrai writer relit le stockage puis applique `preservesFieldToolServiceV1`. Une ancienne copie de menu ne peut effacer une commande ou annuler ses gestes après une nouvelle lecture. L'import refuse une commande privée de l'outil original. Le réessai du même identifiant et de la même révision reconnaît l'effet acquis ; la réconciliation native traite l'écriture réussie dont l'accusé a été perdu.

## Qualification

Les tests ciblés et la recette navigateur sont publiés avec le code. Les résultats de ce nouveau lot sont **en attente d'exécution** dans le workflow dédié `field-tool-service-v1.yml` ; aucune preuve H, D ou d'un lot antérieur n'est transférée à cette source.

Le navigateur monte le vrai `ConservationPanelV112`, le callback `performConservationActionV112` extrait du GameClient courant et le vrai writer sur `window.localStorage`. Il prépare une campagne temporaire avec droits et matières ; il ne monte pas tout GameClient ni le trajet depuis une nouvelle partie. Il joue le dépôt, une écriture refusée, deux accusés perdus, suspension/reprise, refus au poste distant, reprise de page, tentative d'ancienne écriture et remise à 1280 × 900 et 390 × 844. Les rapports et captures ne contiennent pas de sauvegarde privée.

Aucun nouveau modèle ou mouvement sous licence n'est créé. Le renfort, la recette et les gestes de ce poste sont des règles originales de La Longue Chasse. Aucune validation artistique humaine ou fidélité franchise 1:1 n'est attribuée à cette livraison.

Lectures appliquées : `AGENTS.md`, guide GAMEDEV, chapitre culturel et fiche de relecture, bible SYS-08/SYS-09, audit AUD-08 et miroir CSV du classeur d'audit. Les méthodes épinglées save-systems et custom-engines sont traduites au stockage navigateur et aux moteurs existants, sans migration de dépendances.
