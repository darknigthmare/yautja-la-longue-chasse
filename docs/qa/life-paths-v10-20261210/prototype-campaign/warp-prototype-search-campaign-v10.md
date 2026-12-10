# V10 — transactions de la recherche du prototype

## Périmètre

`tests/warp-prototype-search-campaign-v10.test.mjs` et son helper utilisent les modules de production, le véritable `save.ts`, son export/import et sa réconciliation. Le stockage en mémoire simule seulement la frontière `Storage`, avec quota et erreur de relecture du primaire. Aucun module de progression ou de vol n’est remplacé.

La dernière passe complète avant le correctif des droits sociaux a réussi **21 tests sur 21**, sans échec ni test ignoré, en **26,64 secondes** selon Node (**26,71 secondes** mesurées autour du processus), avec `NODE_OPTIONS=--max-old-space-size=640`. Son reçu et son log sont conservés avec le suffixe `pre-social`.

Trois régressions natives supplémentaires sont présentes pour l’exil, la détention (V9 et V10) et le rapport historique après changement de statut. La première exécution de ces **24 cas** a été interrompue par `SIGKILL` après 11,75 secondes au niveau du processus de fichier, sans résultat individuel des cas ; elle ne qualifie pas ces ajouts. Le lint ciblé des deux fichiers sort avec le code 0, sans avertissement, et les vingt-deux entrées directes suivies sont restées inchangées. Le diagnostic est conservé séparément sous `social-sigkill`. Aucune nouvelle suite lourde locale n’est lancée ; la CI V10 doit exécuter les vingt-quatre cas et le contrôle TypeScript global.

Le reçu `warp-prototype-search-campaign-v10-verification.json` consigne les commandes, les empreintes et le lint. Les premières passes à vingt cas sont conservées séparément. Ce résultat local V10 est distinct du run CI V9 réussi, conservé dans `v9-ci-success.json`.

## Origine des prérequis

Le helper reprend la fixture V9 et les admissions déclarées de `warp-contract-admission-20261203.mjs` : seuil d’honneur et prérequis historiques des missions principales. La formation, le rite Blooded, l’acquisition V161 de la coque, le retour du Berceau, le pack et la nomination M029 proviennent des commandes natives de cette recette. Il ne s’agit pas d’une qualification de campagne complète ni d’une victoire native de reine.

OR-7 est ensuite parcouru et rapporté avec de vraies écritures. Le registre V159 initial est créé par son constructeur natif et écrit/importé : il atteste sa position initiale Oseris, sans fabriquer une arrivée ou avancer le calendrier. La fixture principale n’a pas de module Warp installé.

## Parcours effectivement enregistrés

| Parcours | Preuve |
| --- | --- |
| Intention conseil | 106 commandes campagne, du départ au rapport final ; deux prélèvements de la source |
| Intention indépendante | 124 commandes campagne, du départ au rapport final ; trois prélèvements de la source |
| Approche | Faux écho inspecté, balise récupérée, prélèvements espacés et approche tenue par les ticks de vol natifs |
| Retour | Vol réel jusqu’à la base, puis rapport ; le simple ordre de retour laisse la sortie active |
| Retrait | Départ réel jusqu’au faux écho, retour, rapport `withdrawn`, libération et nouveau départ explicite |

Les déplacements utilisent exclusivement `plot` puis des commandes `fly` bornées. Le moteur produit les coordonnées ; le test ne les injecte pas. Les observations, prélèvements et le retour passent par rechargement et export/import. Le parcours complet conserve le relevé V9 et tous les autres faits de campagne, y compris le registre des arrivées et son horloge.

## Frontières transactionnelles vérifiées par la passe pré-sociale

- Une commande avance exactement une révision. Ancienne demande, suppression et saut de deux commandes sont refusés sans écriture.
- Les erreurs de quota et de relecture sont injectées au départ et au rapport de retour. La tentative garde l’état confirmé en mémoire. La réconciliation permet soit le nouvel essai depuis les anciens octets, soit la confirmation des octets déjà écrits ; un seul nouveau primaire est enregistré.
- Une copie du reçu de tentative, un autre propriétaire ou un autre objet de stockage ne permettent pas cette réconciliation.
- L’import refuse une coque ou un propriétaire étrangers, une révision/empreinte OR-7 différente, une source OR-7 absente ou encore non rapportée, et une position inventée.
- Une ancienne archive conserve l’absence du registre V10. Une version future reste protégée. La restauration explicite est vérifiée séparément de l’écriture ordinaire périmée.
- Un ordre V10 valide ne peut pas ajouter honneur, marques, amélioration d’équipement ou changement de nom. Les mutations collatérales choisies sont elles-mêmes importables, afin de vérifier la garde transactionnelle et pas seulement le parseur.
- Pendant la sortie, les écritures de gameplay étrangères sont refusées ; réglages et temps de jeu restent autorisés.
- Le démarrage natif de l’opération Adjutant AD-01 et le départ Saal s’excluent dans les deux sens, y compris à l’import. Après le rapport du retrait, AD-01 peut démarrer réellement.
- L’absence de registre de position, un trajet V159 engagé et son arrivée native dans un autre système empêchent le départ. Réciproquement, une sortie Saal active refuse un départ V159 produit par son véritable réducteur.
- Le voyage V173 est préparé par les huit inspections natives puis `plan`, quatre marches et `launch`. Cette phase `travel` bloque maintenant aussi bien le démarrage V9 que le départ V10, et les candidats écrits directement sont refusés.
- Une seconde campagne possède le module Warp réellement installé. Elle effectue le départ Tantalus V167, choisit Echo-8 puis revient, avant de jouer OR-7 et la sortie Saal. Ce voyage terminé et son choix restent strictement conservés. Un registre V164 vide distinct exerce seulement la migration prise en charge : son effacement et le départ Saal sont atomiques ; conserver une seconde copie est refusé. Aucun voyage V164 n’est inventé.

## Défaut V9 corrigé pendant cette continuation

Avant correction, ce même voyage V173 permettait un démarrage V9 à la révision 1, réellement persisté et importable. Le reçu `v9-v173-concurrency.json` garde la reproduction antérieure. La suite V10 vérifie le refus après l’ajout de `firstInterstellarInFlightV173` au contexte V9 ; elle ne réécrit pas les anciens résultats de qualification.

## Régressions sociales présentes, en attente du résultat CI

La revue indépendante a signalé deux acceptations antérieures : l’appui du conseil restait possible après `choose-origin rupture`, et un départ indépendant restait possible après la procédure native de détention. Ces constatations ont été transmises en session ; aucun fichier de log pré-correctif n’a été conservé pour ces deux cas. Elles restent distinctes du résultat de la nouvelle suite, actuellement interrompue.

Les trois tests ajoutés conduisent la justice par ses commandes natives et demandent :

- Après rupture, conserver la nomination historique M029 tout en refusant le conseil, y compris par écriture directe ou import d’une sortie conseil active. La voie indépendante doit rester disponible sans créer d’affiliation ou d’infraction.
- Après choix investigator, preuve forged-signature, identification par transpondeur, contrôle et surrender, refuser les départs V9 et les deux intentions V10. Aucun drapeau de détention n’est injecté dans la fixture.
- Après retour et rapport conseil terminé, garder le dossier lisible, importable et son dernier accusé de réception idempotent malgré un exil ou une détention ultérieurs.

## Limites

Ces tests vérifient les services et la persistance de campagne, sans monter GameClient dans le navigateur. Les captures, contrôles clavier/tactile, pause du composant et qualité artistique appartiennent à leur vérification dédiée.

L’annexe `activeHunt` n’est pas contenue dans une sauvegarde de campagne seule. Cette suite ne qualifie pas son association à une archive complète pendant Saal ; GameClient possède les gardes runtime correspondantes. Aucun défaut de cette frontière n’est affirmé sans reproduction native.

La comparaison des empreintes avant/après porte sur les vingt entrées directes de la passe pré-sociale, puis les vingt-deux entrées suivies pendant la tentative élargie ; elle ne représente pas tout le graphe transitif et ne transforme pas une exécution interrompue en succès. Aucun combat, décès BB-E2, nouveau legs, module ou voyage temporel n’est déduit de cette recherche locale.
