# Sixième passe parallèle — chasse, compagnons, armes et abordage

**8 décembre 2026 · R6 · Conception originale, non implémentée par ce lot.** Cette passe approfondit ensemble les quatre dossiers qui n’avaient pas encore de chapitre complet R1–R5 : **SYS-01, SYS-04, SYS-08 et SYS-19**. Elle respecte la [bible principale](../BIBLE_DE_CAMPAGNE.md), L-01 à L-10, les 68 missions, les 40 quêtes biomask, les compagnons historiques et leurs programmes de loyauté. Les livraisons de code déjà décrites dans les fiches restent distinctes de ces nouveaux contrats.

Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c**. Révision du code inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La tête de main observée au démarrage R6 est **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**. Les branches voisines sont référencées par leur SHA ; aucune n’est présentée comme fusionnée ou testée par ce travail documentaire.

## 1. Livrables et portée du cumul

| Dossier | Développement R6 | Catalogue déclaratif | Recettes propres |
| --- | --- | --- | --- |
| SYS-01 | [Chasse, pistes, prélèvement et retour](SYS01-CHASSE-PISTES-PRELEVEMENT-RETOUR-R6-20261208.md) | [Quatre chasses](SYS01-CHASSES-R6-20261208.json) | [12 recettes](SYS01-SCENARIOS-R6-20261208.json) |
| SYS-04 | [Compagnons, loyauté, captivité et relève](SYS04-COMPAGNONS-LOYAUTE-CAPTIVITE-RELEVE-R6-20261208.md) | [Quatre relations](SYS04-RELATIONS-R6-20261208.json) | [12 recettes](SYS04-SCENARIOS-R6-20261208.json) |
| SYS-08 | [Armes, modules, usure et récupération](SYS08-ARMES-MODULES-USURE-RECUPERATION-R6-20261208.md) | [Quatre assemblages](SYS08-ASSEMBLAGES-R6-20261208.json) | [12 recettes](SYS08-SCENARIOS-R6-20261208.json) |
| SYS-19 | [Abordage, sabotage, prise et extraction](SYS19-ABORDAGE-SABOTAGE-PRISE-EXTRACTION-R6-20261208.md) | [Quatre opérations](SYS19-OPERATIONS-R6-20261208.json) | [12 recettes](SYS19-SCENARIOS-R6-20261208.json) |

Chaque chapitre contient quatre parcours originaux en six phases et douze travaux de production avec acceptation. Les [huit recettes inter-systèmes](SCENARIOS-INTERSYSTEMES-R6-20261208.json) portent cette passe à **56 recettes non exécutées**. Le [suivi R6](SUIVI-PRODUCTION-PARALLELE-R6-20261208.csv) contient **48 travaux**, ajoutés sans réécriture aux 180 lignes antérieures du [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R6-20261208.csv).

Le [registre des 19 systèmes](COUVERTURE-19-SYSTEMES-R6-20261208.csv) atteint donc **19 dossiers approfondis, 76 parcours ou situations originaux, 228 travaux et 266 recettes déclaratives**. Ces nombres mesurent les livrables de conception. Ils ne mesurent ni un pourcentage du jeu implémenté, ni les assets qualifiés, ni des parties réussies. Les fonctions de service supplémentaires de SYS-11 restent des données de son catalogue ; elles ne sont pas ajoutées artificiellement au nombre de parcours.

## 2. Reconnaître ce qui existe avant d’étendre un cycle

Les quatre sujets possèdent déjà du code. SYS-01 dispose du repli physique, de continuités pilotes, de prélèvements, dépôts et livraisons. SYS-04 possède résidence, affectations, soins et contrats de loyauté. SYS-08 dispose de modèles, statistiques, charges, contacts, récupérations et forge. SYS-19 possède des issues spatiales et une boucle d’abordage que sa branche développe jusqu’au retour. Le rôle de R6 est de préciser la circulation des identités, des décisions et des conséquences entre ces fonctions.

| Observation épinglée du 8 décembre | Fonction existante reconnue | Limite de l’observation |
| --- | --- | --- |
| [#268 · bf2f02d](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/bf2f02d3065eff26a3b18f3d08935a9fa339530e/production/modular-weapons-20261207/next-wave-gameplay.md) | Profils d’armes, pièces séparées, contacts et récupération sur support réel. | Branche ouverte ; une correction de pickup n’est pas encore une persistance générale des objets entre régions. |
| [#270 · 1b3e33b](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | Combat et approche intégrés, portage partagé, soins consommés, retour physique et archive V14. | Rapports V13/V14 lus ; les garanties diffèrent entre offensive, défense et hôtes historiques. |
| [#279 · 88ca2a3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/88ca2a3e0a5b97cfd90353a9450bde44624602d1/docs/gameplay/equipement-acolytes-forge-v24.md) | Brassard de l’Acolyte identifié, usure liée à la sortie et réparation physique. | Aucun prêt universel ni certification artistique générale à déduire. |
| [#282 · ed96b2a](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/ed96b2ab1039013e0119c39b58b4b91dc519e3d2/docs/gameplay/reconciliation-biomasks-asset-audit-v24.md) | Identités et sources des biomasks distinguées des fichiers, teintes et peintures. | Catalogue et présence de fichiers ne valent ni acquisition ni validation humaine 1:1. |
| [#284 · 83f9fdc](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/284) et [#285 · d9ec4fa](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) | Contrats de loyauté, préflight commun, soins et préparation d’embarquement des compagnons. | Les futures cartes, dialogues et présentations personnalisées approfondissent des contrats déjà présents. |
| [#287 · 069056e](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/069056e2215eb1cc529bd4b9c7820bfde98aa6d5/docs/gameplay/hunt-support-continuation-v3.md) | Services, doses Wolf, départ, reliquat et retour natifs. | Identité stable de rencontre distincte du bail navigateur ; pas de stock infini déduit d’un nouveau runtime. |
| [#289 · 2f65902](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2f659024b833d994e42acabacdb21b84a876d1d2/docs/gameplay/reserve-hunt-hybrid-v2.md) | Capture vivante, groupe, monture, terrains hybrides et rappel des Réserves. | La capture existe dans cette branche ; elle n’est pas émise par tous les modes. Les preuves isolées de composants ne certifient pas tout GameClient. |
| [#278 · 2401e5d](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc/docs/campagne/approfondissement-systemique-20261207/SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md) | Nouveau service H après réception E : retour du joueur vers sa coque immobilisée, puis retour du cotre vide. | Ne transporte ni fret, ni monture, ni autre passager ; ne remorque ni ne répare une coque. La coque doit conserver une intégrité strictement positive. |

Les preuves et chemins primaires détaillés sont conservés dans les quatre chapitres. Les observations héritées des passes précédentes restent datées, notamment la photographie E/F2 de R5. La disponibilité ultérieure d’un service H ne change pas rétroactivement les tests ou garanties du dossier R5.

## 3. Quatre faits qui ne doivent plus être confondus

**L’identité** répond à « de qui ou de quoi parle-t-on ? ». Une cible pilote, un modèle d’ennemi, un compagnon recruté, un lanceur, un projectile, une coque et un service de remorquage ne partagent pas une identité parce qu’un résultat possède le même mot. Le libellé `captured` de l’abordage n’est ni une capture vivante de Réserve, ni une acquisition de coque.

**La connaissance** décrit ce qu’un acteur a réellement observé ou reçu. Une piste ancienne, une blessure vue, un message radio et un témoignage sont datés et situés. Une trace ne montre pas automatiquement la position présente de la proie. Le décès du témoin n’efface pas une observation déjà reçue ; l’interruption d’une transmission n’informe pas ses destinataires manquants.

**La garde** décrit l’emplacement et la disponibilité de l’original. Un compagnon affecté n’est pas nécessairement embarqué. Une arme prêtée n’appartient pas à son porteur. Une dépouille exposée n’est pas du fret reçu. Une coque immobilisée ne suit pas le joueur rentré au clan. Une interface d’inventaire ou une scène d’accueil n’accomplit pas le déplacement.

**Le droit** dépend d’un contrat et d’un propriétaire recevable : recrutement, consentement, acquisition, prêt, garde provisoire, attribution de prise ou legs. Une victoire peut ouvrir l’examen du droit sans le trancher. Un nouveau représentant conserve une identité distincte ; une archive du précédent ne recrée pas sa personne, sa loyauté ou son matériel.

## 4. Préparation commune, responsabilités séparées

Le départ qualifie le groupe effectivement disponible, le mode, la mission, la coque, les équipements admissibles et le propriétaire de sauvegarde. Les conditions déjà livrées restent appliquées à leur point natif. Une ancienne partie autorisée ne reçoit pas de nouveau péage de recrutement ou d’acquisition au milieu du trajet.

La progression de loyauté, la maîtrise du terrain et un serment confirmé composent leur projection selon le contrat existant. Elles ne s’additionnent pas toutes librement. Le préflight commun lie les mêmes acteurs, mission, coque et bail ; la projection admise est figée au départ. Les futures scènes personnelles donnent un contenu situé à ces contrats, sans remplacer le programme des six missions de chaque compagnon narratif par quatre exemples R6.

L’affectation des spécialistes et leur présence gardent les règles du service. Le cas natif V25 du mentor peut suspendre une validation pendant une opération spatiale puis la rendre récupérable ; R6 ne transforme pas cette exception explicite en interdiction générale de partir. Les autres capacités et engagements de service gardent leurs propres réservations.

Un premier raccord doit utiliser les ressources représentées : coût de tir, charge de filet, dose Wolf, outil de prélèvement, place de soin, prise de main ou emplacement de portage. La blessure du porteur et l’usure d’une pièce ont des diagnostics différents. Réparer une armure ne soigne pas une main et ne recharge pas une arme. Le plasma manuel autorisé n’exige pas le masque comme condition générale ; le verrou du masque possède ses propres conditions.

## 5. Effectuer l’action et conserver sa conséquence

Le geste traverse préparation, engagement, résolution puis conséquence. Le point de consommation dépend du moteur : activation acceptée du filet, tir accepté du canon, geste Wolf réellement réussi, étape confirmée du prélèvement. Un échec de contact après un tir engagé ne rembourse pas la charge ; une interruption avant une réussite Wolf ne consomme pas sa dose. R6 ne remplace pas ces règles par un débit universel.

La proie, le corps et le matériel restent dans leur géométrie réelle. Une cible entravée sur une plateforme ne se capture pas depuis le dessous. Le prélèvement exige la dépouille, le bon support et l’accès au corps. Le projectile récupérable tombe sur le support admissible de la version qui l’implémente. Le porteur chargé garde son gabarit et ses restrictions ; des animations ne raccourcissent pas une lance pour passer un sas.

L’abordage V13 partage un emplacement de portage entre Acolyte et captif. Le joueur doit choisir ou accomplir un second transport recevable ; deux silhouettes dessinées ne prouvent pas deux capacités. Le sabotage conserve son objectif et son compte à rebours. Sauver un allié, sécuriser une preuve et prendre la coque peuvent donc aboutir à des issues partielles distinctes.

## 6. Réception, acquittement et suites physiques

Le contrat commun suit cinq étapes : **réservation de la source ; transfert physique admis ; effet et reçu dans une même écriture durable locale à destination ; acquittement reconnu ; clôture de la source**. Les identités, quantités, acteurs et capacités sont revalidés au bon point. Ce protocole ne suppose aucune transaction atomique globale entre propriétaires indépendants.

Un acquittement perdu ne rend pas l’original disponible à la source. Le destinataire conserve son effet déjà durable ; la reprise rapproche les reçus. Un retour ultérieur constitue une nouvelle opération physique. Le troc initial de SYS-09 reste plus strict : ses deux inventaires, contreparties et reçu doivent appartenir à la même écriture native de campagne. Un raccord entre stockages distincts ne contourne pas cette condition.

La réception peut être partielle : le blessé est admis, le captif reste ailleurs, une pièce manque et la coque attend encore son transfert. Chaque suite nomme l’original, le lieu, les droits et le responsable de l’obligation. L’opération de contact déjà réglée ne se rejoue pas parce que le trajet suivant échoue.

Cette séparation vaut aussi pour les services : après livraison d’une coque, le retour ou la perte du remorqueur se règle séparément. La coque reçue reste reçue. Le service H de #278 suit également une nouvelle opération après E, avec son propre engagement et le retour du cotre vide ; ce précédent ne lui attribue aucune capacité de remorquage, de fret ou de secours collectif.

## 7. Reprise et temps : qualifier la garantie réellement fournie

Le socle possède plusieurs niveaux de durabilité. Le résultat de chasse peut rester récupérable en mémoire alors que le debrief apparaît après un refus d’écriture. L’archive V14 de l’offensive et la scène Réserve V2 disposent de garanties plus fortes dans leurs hôtes. Un callback Canvas retournant `void` ne prouve pas une confirmation durable. Chaque nouvelle tranche doit nommer son propriétaire et son point d’admission.

Une phase physique ne reprend que dans un monde et une configuration compatibles, à son dernier ancrage attesté. En revanche, un terminal déjà écrit se reconnaît grâce à l’identité de l’opération et au reçu lisible, sans demander de reconstruire une ancienne scène. Cette reconnaissance ne rejoue ni consentement, ni récompense, ni coût, ni livraison. Une version future inconnue reste conservée ; un normaliseur capable de produire un état initial ne devient pas un outil d’effacement des archives.

Les protections contre le rejeu sont également situées. Le registre d’expédition des compagnons conserve un cache récent borné ; les prélèvements possèdent un watermark par mission. Aucun mécanisme isolé n’est décrit comme une preuve illimitée couvrant tous les modes. Les écrivains concurrents doivent être départagés par leur propriétaire réel, et l’identité stable de rencontre survit au changement de bail navigateur.

Temps simulé, tour, jalon, époque et temps civil restent distincts. Pause, perte de focus et chargement arrêtent ou reprennent ce que leur hôte prévoit. Le temps hors ligne ne fournit ni guérison, ni séchage, ni capture, ni trajet supplémentaire. Une nouvelle époque ne réécrit pas les identités ou règles de mort des modes ; présentation escamotée et trajet accompli restent deux faits différents.

## 8. Ressenti, art et premières tranches parallèles

Le [guide Game Feel épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md) sert à décrire des retours sensoriels attachés aux événements confirmés : départ du tir, impact, blocage, prélèvement acquis, personne embarquée, pièce reçue. Les paramètres de son exemple de moteur ne deviennent pas des mesures du jeu. Les signaux restent lisibles avec secousse, flash ou son réduits ; une caméra secouée ne déplace pas le corps physique.

| Première tranche | Boucle à produire et constater | Dépendance d’intégration |
| --- | --- | --- |
| Chasse | Une proie ou une dépouille identifiée, geste interrompu, original déposé puis réellement extrait et reçu. | Propriétaires des cibles, prélèvements, scène et règlement ; aucune capture multi-mode implicite. |
| Compagnons | Un accord existant, préparation réelle, présence au départ, retour incomplet puis admission ou recherche. | Registre individuel, loyauté, expédition, soins, amarrage et mode. |
| Armes | Un exemplaire avec montage admis, consommation, perte ou panne, récupération et remise. | Modèle natif, corps/rig, projectile, forge et droits de la pièce. |
| Abordage | Un objectif avec preuve ou personne, portage contraint, sortie réelle et conséquence durable. | Archive native, hôte de route, propriétaire de résultat et future garde avant retrait du checkpoint. |

Les contrats et boucles locales peuvent avancer ensemble. Les transferts ne sont déclarés intégrés qu’après raccord aux vrais propriétaires. L’art qualifie ensuite corps entier, prises, pivots, profondeur, occlusions, volumes chargés, poses, animations et effets. Un fichier présent, un rendu recomposé, un contact jouable et une validation humaine 1:1 constituent quatre preuves séparées. Aucun asset, verdict artistique ou statut canonique n’est fabriqué par cette passe.

## 9. Vérification et statut de publication

La [vérification R6](VERIFICATION-PARALLELE-R6-20261208.md) et son [résultat structuré](VERIFICATION-PARALLELE-R6-20261208.json) contrôlent schémas, identifiants, graphes de conception, sources et symboles, liens locaux, tâches, dépendances, couverture et empreintes. Les contrôles de graphe démontrent seulement que les états décrits sont raccordés et possèdent une issue ; ils ne prouvent pas qu’un solveur, une animation, une persistance ou un trajet fonctionne en jeu.

Les quatre chapitres ont reçu des relectures croisées sur les transferts, le portage, les coûts et les reprises. Les rapports R1–R5 restent des preuves historiques de leurs propres lots, conservées sans réécriture ; les lignes du suivi cumulé restent identiques. La bible reçoit seulement un paragraphe d’accès à cette sixième passe. **Aucun runtime, test de gameplay, scénario navigateur ou asset n’est exécuté ou modifié par R6.** Les 56 nouvelles recettes attendent les futures révisions de code qu’elles devront qualifier.
