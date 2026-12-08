# SYS-01 — Chasse, pistes, prélèvement et retour · R6

**8 décembre 2026 — conception approfondie, nouvelles boucles non implémentées par cette passe.** Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c** ; code principal inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La [fiche historique SYS-01](01-chasse-de-la-traque-au-trophee.md) et ses livraisons ciblées restent conservées. R6 désigne ici la sixième passe documentaire commune ; ce numéro ne signifie pas que tous les lots de code historiques portant « R6 » sont réalisés.

Le [catalogue](SYS01-CHASSES-R6-20261208.json) décrit quatre situations originales ; les [douze recettes](SYS01-SCENARIOS-R6-20261208.json) restent non exécutées. L'objectif est une chasse dont les faits survivent au changement de scène : cible réellement rencontrée, blessure constatée, prise obtenue, objet transporté et récit reçu. La [bible principale](../BIBLE_DE_CAMPAGNE.md), ses 68 missions, L-01 à L-10, les 40 quêtes biomask et le programme des compagnons gardent leur portée.

## 1. Audit : reprendre les fondations existantes

| Source inspectée | Contrat observé | Limite conservée |
| --- | --- | --- |
| [Repli physique](../../../app/game/systems/huntRetreatV1.ts), `huntRetreatRefusalV1`, `physicalHuntRetreatCompletedV1` | Ordre admis selon phase, santé et mains disponibles ; extraction confirmée seulement avec transport terminé et chasseur vivant. | Le bouton de repli ne livre rien. Abandon direct et défaite ne sont pas un embarquement. |
| [HuntCanvas](../../../app/game/HuntCanvas.tsx), `orderHuntRetreatV1`, `resultFor` | Même boucle de transport pour victoire et repli ; seuls trophées secondaires prélevés et spécimens effectivement portés peuvent rentrer par le repli. | Le repli ne donne ni victoire Apex, ni trophée Apex, ni déblocage de mission. |
| [Continuité des proies](../../../app/game/systems/huntPreyContinuityV1.ts), `preyContinuityFromContactV1`, `normalizePreyContinuityV1` | Blessure, fuite et dépouille non réclamée sont des faits distincts du résultat du chasseur. Le contrat est lié à une cible et une tentative. | Pilotes Vey et Cryostalker ; pas de population universelle ni de simulation interplanétaire. Une copie de boss hébergée reste hors de ce contrat. |
| [Poursuite entre secteurs](../../../app/game/systems/huntPreyIntersectorR4.ts), `intersectorRouteForPreyR4`, `oldPreyEvidenceScanR4` | Vey utilise une liaison à pied réellement écrite ; ancienne piste consignée après scan local à portée. | La dernière position connue n'est pas la position actuelle cachée. Le Cryostalker ne reçoit pas cette route par analogie. |
| [Terrain régional](../../../app/game/systems/homeworldRegionHuntLedgerV1.ts), `chooseHomeworldRegionTrailR5A` | Réemploi du dernier seed d'une région après sortie inachevée sans trophée historique. | Même terrain sous générateur compatible ne prouve ni même Alpha, ni mêmes blessures, ni migration inter-régions. |
| [Prélèvement physique](../../../app/game/systems/trophyHarvestV111.ts), `trophyHarvestSourceForDrop`, `trophyHarvestInReach` | Dépouille réelle, identité du drop, appui, portée et absence de paroi solide ; contrôle jusque dans le dernier geste du Canvas. | Aucun prélèvement au travers du sol depuis une carcasse surélevée ; le graphisme seul n'atteste pas l'accès. |
| [Rite](../../../app/game/systems/trophyRitual.ts), `createTrophyRitual`, `stepTrophyRitual` | Gestes, erreurs, variantes de timing et fin du rite ; prise secondaire avec séquence courte dans son appelant. | Un rite réussi n'est pas la preuve que l'objet est revenu au clan. Les réglages d'accessibilité ne changent pas sa provenance. |
| [Dépôt de terrain](../../../app/game/systems/fieldStashV112.ts), `moveFieldSpecimenV112`, `carriedFieldSpecimensV112` | Un prélèvement posé reste dans le stock anatomique consommé, avec son emplacement ; seule la partie portée est extraite. | Reprendre la même pièce ne prélève pas une seconde fois la dépouille et n'use pas une seconde fois l'outil. |
| [Conservation](../../../app/game/systems/harvestInventoryV112.ts), `deliverHarvestV112`, `startConservationV112` | Identité de rencontre, borne monotone par mission, dépôt limité, usure et opérations payées avec gestes confirmés. | Ce registre de spécimens ne reçoit pas un prisonnier vivant et ne remplace pas le registre des trophées. |
| [Sauvegarde de campagne](../../../app/game/save.ts), `applyMissionResult` ; [GameClient](../../../app/game/GameClient.tsx), `completeMission` | Règlement de la tentative, préflight de récolte, bilans d'équipe et propriétaires natifs avant écriture. | Le débrief peut être affiché après un refus d'écriture, avec résultat terminal en attente ; sa présence visuelle n'est pas une preuve de durabilité. |
| [Découverte de corps](../../../app/game/systems/corpseDiscoveryV112.ts), `stepCorpseDiscoveryV112` | Perception locale, radio conditionnelle, réactions d'espèce et registres bornés. | Découvrir un corps ne révèle pas automatiquement le chasseur et ne constitue pas un dossier judiciaire complet. |
| [Affaire de trophée](../../../app/game/systems/clanShipTrophyCase.ts), `CLAN_SHIP_TROPHY_CASE` ; [audience](../../../app/game/systems/clanShipTrophyHearing.ts), `reduceClanShipTrophyHearing` | L'affaire originale C-37 distingue prélèvement et portage, preuves et témoins réellement réunis. | Elle concerne un objet d'exposition du clan ; elle ne confisque ni ne transfère un objet de l'inventaire personnel. |

Les dossiers [repli R1/R2](SYS01-REPLI-PHYSIQUE-R1.md), [proies R3](SYS01-PROIES-PERSISTANTES-R3.md), [liaison R4](SYS01-POURSUITE-INTERSECTEURS-R4.md) et [terrain R5A](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md) restent des preuves datées de périmètres précis. Leurs cases de recette ne sont pas cochées par cette lecture. Les comportements encore attendus sont des raccords au-delà de ces pilotes, et non une raison de refaire leurs registres.

## 2. Une proie possède une identité, une piste possède une source

Le futur raccord conserve séparément individu, rencontre, espèce, monde, tentative et propriétaire. La fiche d'espèce fournit des capacités ; elle ne crée pas un individu. Une nouvelle tentative peut retrouver une cible déjà blessée lorsque le moteur l'atteste, mais une nouvelle scène ne reçoit pas automatiquement l'ancien boss d'une autre continuité. La cible historique, l'Alpha régional généré et un captif de Réserve gardent leurs identités propres.

Une observation contient ce qui a réellement été perçu : observateur, lieu, moment logique, canal, sujet possible et degré d'incertitude. Une empreinte indique un passage ; un signal indique une émission ; un témoin rapporte ce qu'il a vu ou entendu. Leur réunion peut améliorer la piste sans transformer trois copies de la même émission en trois témoins indépendants. Une information reçue continue d'exister si son auteur disparaît, avec ses limites d'origine.

La lecture doit rester jouable : retrouver un appui abîmé, contourner un couvert, observer un itinéraire de fuite, écouter puis rejoindre le dernier passage vérifiable. Le carnet conserve ce que le chasseur a acquis, tandis que le terrain et l'adversaire offrent encore des décisions d'approche. Le joueur ne résout pas la chasse en parcourant uniquement des écrans d'enquête. Les [réseaux d'alerte R2](SYS17-ALERTES-RECHERCHE-R2-20261208.md) et la [mémoire écologique](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) encadrent la circulation de l'information.

Les traces vieillissent selon l'horloge de leur moteur et les conditions effectivement simulées. Pause et temps civil hors application n'effacent pas arbitrairement un objectif. Une pluie future peut altérer un indice si sa règle est produite ; son animation ne supprime pas seule les données. Le dossier distingue piste perdue, cible non localisée et décès confirmé. Lorsqu'une dernière position est connue, la carte l'affiche comme historique, sans suivre secrètement l'acteur hors perception.

## 3. Préparer l'approche et une sortie recevable

Le briefing réunit contrat de chasse, nature de l'objectif, état de la cible connu, équipement admis, individus disponibles, charge prévue et issue de repli. Chasse rituelle, défense, capture vivante et opération militaire gardent leurs règles respectives. Une interdiction ou obligation doit venir du contrat applicable ; R6 n'ajoute pas un code moral unique à toutes les espèces et tous les modes.

La préparation de l'équipe suit [SYS-04](SYS04-COMPAGNONS-LOYAUTE-CAPTIVITE-RELEVE-R6-20261208.md) : recrutement, accord, disponibilité, affectation et embarquement se vérifient séparément. Un compagnon blessé ne devient pas disponible parce que son portrait a été sélectionné. Une monture peut attendre sur une voie large pendant que le chasseur franchit une galerie à pied. Le plan annonce où chacun pourra réellement rejoindre le retour et ce qui se produit s'il manque à l'appel.

Les armes suivent [SYS-08](SYS08-ARMES-MODULES-USURE-RECUPERATION-R6-20261208.md). Posséder une arme ne prouve pas qu'elle est montée, chargée ou admise dans cette sortie. Un preset mains nues doit modifier capacités et représentation selon le contrat du mode ; cacher l'icône d'une arme tout en conservant son tir est insuffisant. Les outils de prélèvement, contenants et places de dépôt restent distincts des charges de combat.

Le retour se prépare avec le corps chargé : relief, appuis, largeur, sortie en sens inverse, capacité d'emport et réception. Une voie franchie sans trophée peut être inadaptée au même chasseur chargé. Une route de récupération peut exiger dépose, aide ou détour sans donner une traversée libre à tous les engins. Les [voyages R5](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) conservent leurs propriétaires ; un point sur la carte galactique ne fournit pas un transport.

## 4. Contact, blessure et poursuite située

La réaction appartient à la proie : perception, couverture, protection de son groupe, attaque, retrait, appel ou recherche d'un refuge compatible. Une cible intelligente peut préparer une évacuation si elle dispose effectivement d'un véhicule, d'un pilote, d'un quai et d'une route autorisée. Ces ressources ne sont pas créées au moment où sa santé passe sous un seuil. La fuite spatiale générale reste une extension de SYS-02 à produire.

Les pilotes actuels rendent la fuite interceptable. La blessure déclenche un avertissement, puis le corps se déplace ; une restriction réelle suspend la course et son temps. Le joueur peut encore vaincre la cible avant sa sortie. Le plafond de deux fuites des pilotes reste leur réglage de gameplay, sans devenir un comportement biologique universel. Le passage de Vey est une liaison précise ; les dimensions, obstacles et capacités des autres acteurs doivent être qualifiés avant extension.

La continuité distingue les faits du monde et les biens reçus. Une cible vaincue demeure morte même si le chasseur abandonne avant de prélever, lorsque son contrat natif conserve ce fait. Une cible blessée ne retrouve pas automatiquement sa santé au prochain écran. Cela ne signifie pas qu'un trophée, un spécimen ou une mission réussie est accordé : prélèvement et extraction ont leurs preuves propres. Les politiques corporelles du [lot R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) restent applicables au chasseur.

Pour les régions instanciées, le travail futur doit identifier l'individu et la version de monde avant de conserver sa trajectoire. Le seed réemployé par R5A conserve le terrain sous contenu compatible ; il ne suffit pas à réidentifier l'Alpha. Une mise à jour de générateur doit choisir migration vérifiée ou reprise explicitement compatible. Elle ne présente pas une nouvelle falaise comme le lieu inchangé de l'ancienne dépouille.

## 5. Prélever sans effacer le terrain ni multiplier les prises

Le prélèvement exige une dépouille reconnue, l'approche réelle, un appui stable, le bon outil et la portée utile. Le contrôle se fait au démarrage, pendant les gestes et à la fin. Un recul, une chute, une paroi ou la disparition du corps peuvent interrompre l'opération. Le trophée reste ancré à sa source, y compris en hauteur ; son prompt n'est pas projeté artificiellement au sol pour faciliter la collecte.

Le système doit décrire ce qui est déjà consommé lors d'une interruption : pièce effectivement prélevée, outil utilisé, temps engagé, blessure de l'acteur et état de la dépouille. Les opérations natives possèdent déjà leurs reçus d'usage et leurs règles ; la future animation ne débite pas une seconde fois à la dernière image. Reprendre une pièce posée n'est pas un nouveau prélèvement. Une variante visuelle atténuée conserve exactement les mêmes objets et conséquences.

La prise Apex, le trophée secondaire et le spécimen anatomique ne sont pas trois copies du même reçu. Leurs propriétaires, identités et usages restent explicites. Les gestes de rite peuvent produire leurs événements d'honneur natifs ; une présentation ultérieure au clan ne les repaie pas. Les dégâts et la qualité sont ceux des moteurs concernés, pas une formule nouvelle déduite d'un effet de sang. Une prise endommagée peut conserver une provenance recevable sans recouvrer sa qualité initiale.

Le dépôt temporaire de terrain conserve l'original et l'anatomie déjà consommée. La charge posée se trouve sur un appui réel, peut tomber si cet appui disparaît et doit être reprise à portée. Le bilan d'extraction ne reçoit que ce qui est effectivement porté ou transféré par un contrat produit. Les différences entre photographie, prélèvement matériel et constat de mise à mort restent visibles : chacun peut avoir une valeur de preuve, mais seul le bien réellement obtenu peut être monté ou vendu.

## 6. Extraction, dépôt et présentation

L'ordre de repli natif appelle un transport et laisse le terrain dangereux pendant la traversée. Les acteurs rejoignent le point admis, attendent l'appareil et embarquent selon leurs états. Un corps porté ou une opération de terrain active peut imposer de terminer ou d'interrompre le geste avant de demander ce repli. La recette suit cette condition réelle, au lieu de supposer que le menu libère automatiquement les mains.

Le chasseur doit pouvoir choisir un retour incomplet en comprenant ses conséquences : objet laissé, compagnon manquant, monture gardée sur place ou cible non retrouvée. Ces résultats ne sont pas rebaptisés victoire complète. La mort ou l'abandon direct ne livrent pas la cargaison. Un départ effectué sans un équipier ne le transforme pas automatiquement en captif ; la preuve de captivité relève d'un autre événement et d'un autre propriétaire.

À réception, le dépôt, l'atelier et l'audience ont leurs conditions propres. Le registre anatomique possède déjà une borne monotone de rencontre par mission : le même retour ne peut réappliquer l'usure ou les pièces à partir d'une simple liste récente. Le code courant prévoit aussi des limites de dépôt et de postes. Une capacité indisponible garde le résultat en attente de son traitement autorisé ; le nouveau raccord ne supprime pas un original pour afficher une réussite.

La conservation native enchaîne nettoyage, traitement, séchage et montage avec paiements et gestes. Elle ne se termine pas par l'écoulement de la nuit hors application. L'affaire C-37 illustre déjà la différence entre auteur du prélèvement et porteur du coffre, sur un objet du clan. Le futur contentieux d'une prise personnelle doit passer par les [preuves et audiences R1](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md), sans détourner cette affaire écrite en confiscation universelle.

## 7. Captures vivantes et Réserves : un raccord déjà avancé

La [PR #289](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/289), observée à **2f659024b833d994e42acabacdb21b84a876d1d2**, dispose déjà d'une préparation avec captifs individualisés, d'un manifeste et de [territoires hybrides V2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2f659024b833d994e42acabacdb21b84a876d1d2/docs/gameplay/reserve-hunt-hybrid-v2.md). Cette branche ouverte distingue les sorties V1 engagées des nouveaux terrains V2 ; elle ne remplace pas les grandes traques historiques.

La vue suit le secteur réellement atteint : isométrie, traverse latérale à pied ou combat en profondeur. Les proies et soutiens gardent leurs identités entre les vues, avec contournements larges pour les montures. La capture exige une cible immobilisée, une élévation compatible et un maintien d'interaction. Le rappel attend le retour physique des auxiliaires, avec délai et bilan ; les manquants conservent leurs conséquences. La simulation et son writer ont leurs garanties propres sur le refus d'une commande.

R6 conserve ces acquis. Le travail de raccord porte notamment sur les autres modes qui n'émettent pas encore tous un événement de capture compatible. Un ancien trophée V66, une cible seulement immobilisée, une silhouette de caisson ou un résultat de coque « captured » ne deviennent pas un détenu vivant. L'adaptateur doit relier l'individu, sa santé, sa garde, les moyens de contention, le transport et la réception, sans introduire un second registre autonome.

Le sort d'un captif reste soumis à sa continuité : fuite réelle, blessure, recapture du même vivant ou décès attesté. Une évasion n'ajoute pas automatiquement une chasse réussie. Une nouvelle acquisition de stock fini doit fournir une nouvelle identité admise, pas réutiliser celle d'un mort. Ces règles décrivent les contrats du jeu ; elles ne certifient pas un modèle visuel ou une coutume canonique nouvelle.

Le [retour H après accueil E](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc/docs/campagne/approfondissement-systemique-20261207/SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md), publié sur #278, permet désormais une expédition distincte vers une coque d'intégrité positive. Il ne récupère ni trophée, ni captif, ni coque à 0 %, et ne remorque pas. Le retour F2 déjà engagé conserve son contrat différent ; les deux ne donnent pas une solution universelle à toute extraction de chasse.

## 8. Reprise, autorités et limites des preuves

Chaque future commande rattache ses effets à l'identité de rencontre et au propriétaire qui les admet. Les champs renseignés par une scène ne deviennent pas des preuves parce qu'ils portent le mot « success ». La reprise relit le résultat natif, la configuration engagée, les originaux et leurs reçus. Un terminal déjà durable est reconnu directement ; aucun nouveau consentement n'est demandé pour rejouer son effet.

Entre propriétaires distincts, appliquer le protocole R1 : réservation source, transfert matériel, effet et reçu dans une même écriture locale à destination, accusé puis clôture. Un accusé perdu laisse l'original indisponible à la source. Un retour ultérieur est une nouvelle opération physique. Ce protocole ne suppose pas de transaction globale entre tous les stockages. Les données inconnues ou d'une version future sont conservées récupérables, sans création d'une chasse neuve présentée comme une reprise.

Le Canvas général transmet encore certains callbacks sans acquittement structuré ; le GameClient peut afficher un débrief tout en gardant un résultat non confirmé. La nouvelle tranche doit rendre cet état lisible et ne promettre une clôture qu'après son writer. Les garanties renforcées du module Réserve ou de l'abordage V14 restent celles de leurs hôtes, comme précisé dans [SYS-18 R5](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md).

## 9. Animation, perception et intensité des actions

Le [guide Game Feel épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md) sert à relier le retour visuel ou sonore à un événement confirmé. Une blessure, un appui, une coupe, une mise en contenant et un embarquement n'ont pas la même intensité. La secousse agit sur la présentation ; elle ne déplace pas le corps simulé ni sa collision. Les effets reviennent au repos, restent compatibles avec pause et perte de focus, et ne déclenchent pas une nouvelle récompense à chaque frame.

Le plan artistique demande des poses de traque, arrêt, écoute, réaction à la blessure, fuite et portage propres aux gabarits ; un cavalier complet si la scène est montée ; des gestes de prélèvement dont mains, outils et cible restent en contact. Tête, colonne, attaches, contenants et segments articulés sont des parties à produire lorsqu'elles conviennent à la référence retenue. La variété vient des actions et des silhouettes, pas d'une recoloration comptée comme nouvelle animation.

Le sang et les signatures visuelles partent de l'état réel et des définitions d'espèce du projet. Les visions ne déduisent pas la chaleur d'une couleur choisie. La branche #267 **0c41709e384a198e4083f3bf564b17630d9d6bcc** annonce déjà des visions par matière/pièce et des raccords The Isles ; leur description observée ne fournit pas à cette passe une nouvelle preuve de rendu. Les animations de prélèvement, sang et vocalisation demeurent à confronter à leurs ressources et à leurs événements exécutés.

Le HUD doit distinguer indice ancien, cible observée, prise prélevée, charge posée, élément embarqué et réception en attente. L'information critique reste lisible son coupé et avec effets réduits. Un repère de reprise n'est jamais une localisation omnisciente. Aucune durée d'exemple du guide, aucune intensité de particules et aucune métrique d'un autre moteur ne sont importées comme valeurs mesurées du jeu.

## 10. Quatre parcours originaux en six phases

### SYS01-HUNT-01 — La piste passée, la cible absente

1. **Préparer.** Reprendre un contrat compatible avec la mémoire native de la même proie et vérifier équipe, outils et retour. La carte montre seulement le dernier passage connu.
2. **Rejoindre.** Parcourir le terrain réellement conservé, atteindre la trace et la scanner à portée. Une rumeur tardive enrichit le carnet avec sa propre origine.
3. **Retrouver le contact.** Observer la cible avant d'agir ; blessures et comportement appartiennent à son instance. Un indice seul n'active pas un nouveau boss.
4. **Poursuivre ou interrompre.** La fuite suit le passage admis. Le chasseur peut l'intercepter, renoncer ou perdre la piste ; aucun transport spatial n'est déduit du départ hors champ.
5. **Revenir.** Réunir le groupe et effectuer le repli physique. Une proie laissée vivante ou une dépouille non prélevée conserve son fait confirmé sans trophée livré.
6. **Consigner.** Rapprocher tentative, observation et bilan d'équipe. Une nouvelle information peut rouvrir la recherche, sans effacer une mort ni payer un résultat déjà enregistré.

### SYS01-HUNT-02 — La dépouille au-dessus du ravin

1. **Lire l'accès.** La proie est vaincue sur un appui élevé. Le chasseur repère un accès et une route de retour avec la charge prévue.
2. **Approcher.** Rejoindre le vrai corps, dégager l'outil, stabiliser les appuis et choisir une prise admissible. Un prompt sous la plateforme ne suffit pas.
3. **Prélever.** Jouer les gestes natifs sous menace. Un déplacement forcé interrompt l'opération selon son état ; les faits déjà consommés ne sont pas annulés par l'animation.
4. **Adapter la charge.** Déposer une pièce sur un support disponible, ramener celle portée ou revenir reprendre le même original. La dépouille ne regénère pas l'anatomie prélevée.
5. **Extraire.** Marcher vers le transport, réunir les présents et embarquer. Les prises laissées au ravin ne suivent pas la navette.
6. **Conserver.** Recevoir les seules pièces extraites, puis engager les étapes d'atelier admises. Une écriture refusée garde le même résultat et ses reçus en attente.

### SYS01-HUNT-03 — La prise disputée

1. **Recevoir la revendication.** Une prise originale existe et son porteur est connu. Un rival conteste l'auteur du prélèvement ; sa parole n'efface aucun titre.
2. **Rejoindre le lieu.** Le groupe sécurise l'approche et les personnes réellement présentes ; un témoin distant doit être contacté par un canal recevable.
3. **Établir les faits.** Rapprocher marque de prélèvement, trace de transport et observation. Un combat possible suit son contrat propre et ne prouve pas rétroactivement qui a prélevé.
4. **Garder l'original.** Confier la prise à un porteur ou dépositaire admis, avec réception confirmée. Un accord perdu en cours de transfert ne crée pas deux objets.
5. **Rentrer.** Transporter la même prise et les preuves effectivement obtenues. Une personne non revenue ne disparaît pas du bilan.
6. **Présenter.** L'autorité compétente distingue les rôles ou maintient une question ouverte. L'affaire C-37 reste son exemple natif séparé ; aucune seconde prime ni confiscation automatique.

### SYS01-HUNT-04 — Le vivant et le retour incomplet

1. **Choisir le contrat.** Préparer une sortie sur le propriétaire de Réserve retenu, avec individus admis, équipement autorisé et moyens de contention réels.
2. **Déployer.** Rejoindre le terrain de la version engagée. Les changements de vue conservent les mêmes proies et soutiens.
3. **Contenir.** Immobiliser puis rejoindre le vivant à son élévation ; confirmer la capture par l'interaction prévue. Une cible morte est exclue de cette issue.
4. **Rappeler.** Donner l'ordre de retour. Les auxiliaires empruntent leurs voies compatibles ; attendre ou accepter une issue incomplète selon les commandes du mode.
5. **Recevoir.** Le même individu et les présents suivent la réception native. Une évasion réelle conserve son identité ; un spécimen anatomique ne remplit aucun caisson vivant.
6. **Régler.** Confirmer coûts, blessures, absences et garde chez le propriétaire. L'adaptateur vers un autre mode reste indisponible tant que son événement de capture et sa réception ne sont pas produits.

## 11. Douze travaux de production

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS01-R6-01 | P0 | Fixer les autorités de cible, de rencontre, de prise et les frontières des modes. | Aucune | Pilotes historiques, régions et Réserves ont des identités et révisions explicites. |
| SYS01-R6-02 | P0 | Raccorder individu, état vital et version de terrain sans généraliser le seed R5A. | SYS01-R6-01 | Même cible attestée ou absence déclarée ; monde incompatible conservé récupérable. |
| SYS01-R6-03 | P0 | Relier pistes, observations, témoins et mémoire locale. | SYS01-R6-02 | Dernier contact distinct de position cachée ; copies d'une source non comptées plusieurs fois. |
| SYS01-R6-04 | P0 | Revalider objectif, groupe, outils, charge et issue de retour au départ. | SYS01-R6-01 | Personnes disponibles, restrictions réelles et voie de retour recevable. |
| SYS01-R6-05 | P1 | Étendre une poursuite située avec route et interruption attestées. | SYS01-R6-02, SYS01-R6-03, SYS01-R6-04 | Proie unique, immobilisation effective et passage adapté au gabarit. |
| SYS01-R6-06 | P0 | Qualifier les prélèvements interrompus sur dépouille et appui réels. | SYS01-R6-02, SYS01-R6-04 | Anatomie, outils et événements consommés une seule fois ; aucun geste à travers une paroi. |
| SYS01-R6-07 | P0 | Relier prise portée, dépôt temporaire, extraction et réception. | SYS01-R6-05, SYS01-R6-06 | Seuls les originaux réellement extraits sont reçus ; charge laissée localisée. |
| SYS01-R6-08 | P1 | Raccorder un événement de capture autorisé au propriétaire de Réserve. | SYS01-R6-02, SYS01-R6-04, SYS01-R6-07 | Même vivant, contention et réception attestées ; trophée et résultat de coque exclus. |
| SYS01-R6-09 | P1 | Produire la revendication située d'une prise et sa remise au bon dossier. | SYS01-R6-03, SYS01-R6-06, SYS01-R6-07 | Rôles, garde matérielle et preuves distincts ; aucune sanction issue d'une rumeur seule. |
| SYS01-R6-10 | P0 | Qualifier reprises, résultats en attente et versions inconnues. | SYS01-R6-07, SYS01-R6-08, SYS01-R6-09 | Terminal durable reconnu ; débrief distinct de confirmation ; aucune reconstruction gratuite. |
| SYS01-R6-11 | P2 | Produire les gestes, signaux et variantes accessibles des quatre parcours. | SYS01-R6-05, SYS01-R6-06, SYS01-R6-07 | Contacts, charge, indices et retours lisibles ; art et performance évalués séparément. |
| SYS01-R6-12 | P2 | Exécuter les douze recettes sur une révision intégrée identifiée. | SYS01-R6-10, SYS01-R6-11 | Preuves de réussite, échec et reprise liées aux vrais composants ; aucune réussite déduite du catalogue. |

## 12. Portée de cette livraison

Les recettes couvrent identité de proie, ancien indice, différence terrain/individu, poursuite retenue par restriction, prélèvement exposé, dépôt surélevé, repli réel, résultat en attente, contention vivante, provenance disputée, versions/modes et retours visuels. Les données sont déclaratives et restent sans import runtime.

Les contrôles de cette passe portent sur schéma, IDs, graphes, références, liens et suivi. Les rapports voisins sont lus à leur révision, sans réexécuter leurs tests ni certifier leur intégration commune. **Aucun nouveau gameplay, sprite, animation, son ou contrôle navigateur n'est livré par ce chapitre.**
