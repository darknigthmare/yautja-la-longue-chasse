# Abordage spatial V14 — reprendre le combat engagé

## État et portée

Branche : `feature/ship-boarding-sabotage-escape-v2-20261207`. PR : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), conservée en brouillon. Base du lot : `a0041ef937386e183554707aed313d25ab581196`.

Le combat initial d'un abordage offensif rencontré sur une route possède maintenant une reprise durable. Cette reprise conserve le même monde et se prolonge dans la décision puis le retour natif V13. Un rechargement avant la prise de décision ne reconstruit plus une coque neuve avec des ennemis, des charges et un équipement réinitialisés.

Ce lot concerne les rencontres de route ayant un propriétaire de sauvegarde V14. Les anciennes archives d'évacuation et les hôtes qui n'ont pas ce propriétaire conservent leurs contrats. La continuité du retour, ses mécanismes et les preuves historiques restent décrits dans [le rapport V13](ship-boarding-v13-validation-20261208.md).

## Archive version 3

Le champ de campagne existant `spaceBoardingResumeV4` reconnaît trois enveloppes :

| Version | Contenu et lecture |
| --- | --- |
| 1 | Retour physique historique ; son moteur compatible reste utilisé. |
| 2 | Snapshot natif V13 aux phases décision et retour ; son lecteur et son propriétaire restent disponibles. |
| 3 | Snapshot natif dès le combat initial, configuration engagée et phases `hunt`, `decision`, `return`. |

La version 3 ne fabrique pas un rapport de victoire pour pouvoir sauvegarder le combat : `baseResult` reste nul pendant `hunt`. Le véritable rapport apparaît seulement à la décision. Les validations de décision et de retour réutilisent les invariants V13 sur une projection de cette nouvelle enveloppe ; elles ne convertissent pas l'archive enregistrée en version 2.

La configuration conserve le chargement, l'inventaire, l'apparence et la difficulté utilisés à l'insertion. Le host reprend ces valeurs lors d'un rechargement, même si l'équipement de la campagne a changé entre-temps. Les préférences de présentation et de commande proviennent du host. Le plan de la triade vient du snapshot restauré ; aucun témoin de sortie fictif n'est nécessaire pour reconstruire les compagnons au début du combat.

L'identité comprend le propriétaire, le voyage, le contact, la route, l'étape, la classe de navire, la graine et l'approche. Le validateur régénère les ponts et vérifie leur empreinte, les acteurs, les captifs réellement définis pour cette coque, l'insertion, les armes, les charges, les projectiles, les cerveaux et les rites. L'archive est du JSON borné à 512 Kio. Les versions futures restent explicitement refusées. Le décodeur complet du Canvas vérifie encore le snapshot avant de l'appliquer.

Le passage d'un point confirmé au suivant conserve les événements irréversibles : temps, objectifs, ennemis morts, alertes, honneur, prélèvements, charges et états des passagers. Les soins réels, le Second Souffle et la récupération d'une arme lancée conservent leurs règles et leur consommation. Un ancien tir ou un effet de matériel dépensé ne peut pas réapparaître en tant que nouvelle ressource.

`retryCheckpoint` vaut explicitement `null` dans cette enveloppe. Reprendre une rencontre restaure le snapshot courant en mode `resume`, avec ses blessures et ses adversaires ; cette opération n'utilise pas le relais qui remet une chasse à un état antérieur.

## Propriétaire de campagne et refus d'écriture

`prepareShipBoardingNativeCheckpointV14` est le contrôle partagé par GameClient et le parcours navigateur. Il relit le véritable contact en attente dans la campagne. Il refuse un contact étranger, une ancienne enveloppe remplacée par une nouvelle sur le même engagement, une configuration initiale différente de celle de la campagne ou une progression qui rembobine l'état précédent.

Le premier point exige `elapsed === 0` et précède tout pas de simulation. Le Canvas attend que son propriétaire ait réellement confirmé l'écriture du `SaveGame`. Le simple fait de construire un objet valide ne vaut pas confirmation. Les changements significatifs du combat déclenchent un point de reprise ; le mouvement et les horloges disposent aussi d'un point périodique toutes les quinze secondes. Pause, perte de focus et suspension demandent leur propre confirmation. Une reprise utilise le dernier point dont l’écriture a été confirmée.

Un refus ou une exception d'écriture conserve les corps et fige le combat. Le dialogue propose une nouvelle tentative d'enregistrement. Une acceptation conserve une pause explicite ; elle ne soigne pas le chasseur, ne recrée pas les ennemis et ne réactive pas une commande maintenue. La sortie vers la carte attend elle aussi une écriture acceptée.

La décision reste une étape confirmée. Si son enregistrement échoue, choisir un départ réessaie d'abord ce même point de décision avant le preflight du retour. Il n'est pas possible de sauter directement d'une archive de combat à une archive de retour. Lors d'une reprise déjà à la décision, son rapport original et ses témoins sont conservés.

L'abandon d'un point V3 depuis la carte, le passage du contact et les actions de route sont bloqués tant que cet abordage est engagé. Masquer un bouton ne suffisait pas : les callbacks de GameClient vérifient aussi la campagne courante. Pour se replier, le joueur reprend la rencontre et regagne physiquement le sas. Les abandons historiques des versions 1 et 2 conservent leur comportement. Une archive V3 devenue incompatible reste conservée ; cet écran ne propose pas de la supprimer pour reconstruire une coque neuve.

## Mort avant la décision

Pour une rencontre possédant le propriétaire V14, le moteur applique d'abord son vrai Second Souffle. Une mort réellement définitive déclenche ensuite un seul résultat de perte, immédiatement, avant tout clic de débrief. Le propriétaire règle ce résultat avec les témoins d'acolytes et de captifs réellement présents et efface le point de reprise dans la transaction de campagne existante.

Le relais et le redémarrage du combat ne sont pas proposés pour cette rencontre engagée. Cette règle est annoncée dans son briefing. Les hôtes sans ce propriétaire conservent leurs comportements existants.

Si l'écriture terminale est refusée, le débrief garde le même résultat et propose **Réessayer l'enregistrement du résultat**. La sortie normale reste bloquée. Tant que le stockage n'a pas confirmé cette écriture, la fin ne peut pas être déclarée durable ; le message demande de conserver la page ouverte. Une acceptation ne rejoue pas le règlement à la fermeture du rapport et ne réintroduit pas un checkpoint vivant.

## Intégration de l'interface

La carte distingue la reprise du combat, la décision en attente et l'évacuation. Le montage d'une archive V3 en phase `hunt` affiche le combat et non le panneau de retour. Les props qui construisent le moteur restent stables malgré les clones produits par les écritures de campagne.

Une demande de retour faite pendant le chargement différé du Canvas reste en attente jusqu'à l'installation de sa référence. Elle est alors appliquée une seule fois après restauration, sans ajouter une dépendance qui remonterait tout le moteur.

Le premier essai navigateur à travers la vraie `SpaceTravelBoardingHandoffV1` a découvert un dialogue placé sous la surface plein écran : le Canvas interceptait les clics sur la nouvelle tentative. Ce défaut n'était pas visible dans la fixture V13 qui montait directement le host. La correction est limitée à la couche des dialogues du host d'abordage et à l'activation du focus lorsque le dialogue existe réellement. Les clics de validation utilisent l'interaction normale du navigateur.

## Contrôles de source et de comportement exécutés

| Contrôle | Résultat local |
| --- | --- |
| Régressions d'abordage et repli planétaire, 19 fichiers | **260/260 tests réussis**, aucun échec, test ignoré ou annulé ; 35,96 secondes. La matrice historique de 300 parcours demeure dans un test. |
| Nouveaux tests de cycle de vie V14 | **10/10**, moteur natif réel : point initial, refus/exception, projectile blessant, gel, reprise, cadence, charge consommée et mort terminale unique. |
| Nouveaux tests d'archive V14 | **12/12**, véritable sérialisation/décodage/restauration/import SaveGame : équipement figé, corps/IA/tirs, soins, Second Souffle, matériel, progression, décision et retrait. |
| TypeScript complet | `tsc --noEmit`, code **0**, journal vide. |
| ESLint ciblé | **14 fichiers**, code **0**, aucune erreur ni avertissement ESLint. |

Environnement : Node `24.22.3`, TypeScript `5.9.3`, dépendances du lockfile. La CI reste sous Node 22 et constitue une preuve séparée. Les notes Babel de lint concernent la taille des deux fichiers historiques GameClient et HuntCanvas. Un essai de lint lancé parallèlement aux tests a été interrompu par la limite mémoire (code 137) ; la passe finale isolée réussit. Les contrôles lourds et Chromium sont exécutés séparément.

Les commandes exactes, journaux et empreintes des sources sont conservés dans [le dossier de preuves V14](../production/ship-boarding-v2-20261207/qa-v14/). Le workflow d'abordage inclut les deux nouvelles suites et la fixture dans son checkout réduit. Les preuves V12/V13 restent conservées sans réécriture.

## Parcours navigateur exécuté

**Passe finale : 5/5 groupes de vérification dans quatre scénarios, huit captures, Chromium `158.0.8127.0`, viewport `1440 × 1100`.** Le parcours a duré 3 min 31 s. Il ne présente aucune erreur JavaScript, console, requête échouée ou ressource manquante. Les ressources absentes du checkout sont servies depuis leurs blobs Git exacts : 162 ressources dans cette passe. Les 20 empreintes de sources du rapport correspondent aux fichiers livrés.

1. **Point initial et accès au dialogue.** Une véritable erreur de `Storage.setItem` bloque l'ouverture du combat à `elapsed = 0`. Le clic ordinaire sur la nouvelle tentative, son focus, le fond `inert`, le transfert du focus et le nettoyage du dialogue sont vérifiés. Les boutons de départ restent désactivés tant que l'écriture échoue.
2. **Combat, suspension et rechargement.** Déplacement au clavier, mouvement d'un garde par son IA et impact d'un projectile hostile sont joués par le moteur. Le rechargement restaure exactement le temps de 2,5 s, le chasseur à **143/160**, Ka'rhek à **77/100**, Sa'keth à **120/120**, le captif à **49/60** et le projectile `900014`. La difficulté engagée `hunter` est conservée malgré un nouveau paramètre parent `elder`.
3. **Refus et changement de phase.** Pause et suspension refusées figent réellement les corps et les tirs. Le réessai accepté garde la pause. La décision refusée reste bloquée ; son acceptation permet ensuite `hunt → decision → return`, toujours en version 3 et avec le même Canvas et le même objet GameState restauré.
4. **Identité et concurrence.** Le helper réel refuse une archive étrangère, un autre contact, un ancien état, une autre configuration et un contact déjà réglé. Une modification externe confirmée du stockage déclenche `save-conflict`. La suspension et deux réessais conservent exactement les nouveaux octets sur disque.
5. **Perte terminale.** Un projectile fatal est traité dans un état où Second Wind a déjà été consommé. Deux écritures du résultat sont refusées, la troisième est acceptée. Le résultat reste identique, la route et les marques sont réglées une fois, l'archive vivante est effacée et aucun contact ni checkpoint ne réapparaît après rechargement. Le déclenchement réel et la consommation de Second Wind sont couverts séparément par les tests du moteur.

Les captures du refus initial, de la reprise du combat et du résultat terminal refusé ont été inspectées visuellement. Le script ne force pas les clics pour traverser un élément qui les intercepterait.

Un essai intermédiaire a subi un arrêt du renderer au chargement du second scénario, sans erreur JavaScript. Le script final recrée entièrement le navigateur entre scénarios indépendants ; la suspension et le véritable rechargement gardent leur session. Cette isolation a permis la passe complète et ne constitue pas une mesure de performance du jeu.

## Limites de qualification

La fixture navigateur monte la vraie Handoff, le host, le Canvas et les fonctions de préparation, d'écriture et de lecture du `SaveGame`. Elle construit un vrai contact en attente avec les reducers d'acquisition et de route. Elle utilise néanmoins des poses et des tirs contrôlés pour isoler les contrats. Les candidats de triade sont fournis explicitement à la fixture.

Le règlement navigateur vérifie la route, les marques et l'effacement du checkpoint ; il ne monte pas toute la campagne GameClient ni sa transaction complète de journal et de roster. Les contrôles de ces systèmes restent des preuves distinctes. Une écriture externe simulée sur le stockage vérifie le refus d'une sauvegarde périmée ; elle ne constitue pas un parcours simultané de deux campagnes pilotées dans deux onglets.

La navigation globale entre tous les ponts, les ascenseurs dynamiques, les prises/épaves, les variantes de navires, la manette, le tactile, les petits écrans et la revue artistique restent ouverts. Aucun résultat de performance, build de production, déploiement Vercel ou fusion sur `main` n'est déduit des tests locaux.
