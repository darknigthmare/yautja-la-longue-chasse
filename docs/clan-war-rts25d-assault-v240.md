# V240 — charges du ponton, guet et réparation sous le feu

## Résultat

Cette livraison poursuit `feat/clan-war-rts25d-assault-art` depuis la V239 publiée au commit `09db216ce22ab59d896be14fcf562ae19b468a16`. Elle ajoute un contrat RTS physique, deux terrains d’assaut et les actifs effectivement enregistrés dans le résolveur du jeu. La PR 254 conserve son statut de brouillon.

La référence fonctionnelle reste [la Bible V6 cumulée](../app/game/clanWarBibleV6Source.json), classeur **Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx**, SHA-256 `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Les assauts OR005 et OR020 reprennent les intentions du [catalogue V120](../app/game/systems/clanWarVariantAtlasV120.ts). Les secondes, coordonnées, capacités et résistances ci-dessous sont des réglages de gameplay de cette adaptation.

| Partie | Comportement livré | Limite de portée |
| --- | --- | --- |
| RTS14 — La dernière caisse du ponton | Kit existant acheminé par U20, treuil installé, lots alignés et treuillés, garde physique, transport et débarquement | Un contrat spécialisé ; les autres scénarios ne reçoivent pas artificiellement ces mécanismes |
| OR005 — Étouffer le guet | Émetteur et réserve indépendante, intervention U20 avant la transmission, retour et secours ultérieur | Les deux circuits sont nécessaires ; la réussite de leur neutralisation ne vaut pas extraction |
| OR020 — Réparer sous le feu | Réparation en deux étapes, panne de courant, commande mécanique dans la fosse, batterie et retour | La panne modifie réellement le travail et son accès |
| Interface | Manifeste des lots, garde, places à bord, marée, état du treuil et conditions des postes | Les données viennent des contrats du moteur |
| Art | U01 et états du treuil et des caisses | Les essais rejetés restent distincts des PNG runtime ; validation artistique humaine encore ouverte |

## RTS14 : des charges qui occupent réellement le terrain et le transport

Le [module V240](../app/game/systems/clanWarRtsCargoMissionsV240.ts) conserve les huit alliés et les adversaires issus du déploiement source. Les autres mandats sont délégués au moteur V239. Les régions terrestres, la rive de retour et les obstacles d’eau alimentent le déplacement continu ainsi que le dessin Canvas.

L’artisan U20 rejoint le kit, le prend, le transporte puis monte le treuil sur place. L’installation demande cinq secondes de travail après l’acheminement. Le kit est fini et conservé dans l’état du contrat ; lancer l’ordre ne crée ni objet supplémentaire ni opérateur. Les lots sont trois fractions identifiées de la charge lourde du scénario, chacune prenant deux places dans le transport.

Deux porteurs U19 doivent aligner un lot pendant quatre secondes. Le treuillage demande ensuite un artisan U20 et un porteur U19 pendant dix secondes, avec le bateau au bon amarrage et deux personnes effectivement en garde sur la voie haute. La perte ou le départ d’un garde suspend le travail. Une interruption garde l’avancement et la position déjà atteinte par le lot. La marée haute suspend le chargement ; les lots achevés restent à bord.

Le transport possède dix-huit places et une intégrité de 64 points. Les passagers, les charges et les réservations de transfert utilisent la même capacité. Le poids d’un porteur lourd ne disparaît pas lorsqu’il monte à bord. L’embarquement et le débarquement sont progressifs. Les occupants ne marchent et ne tirent pas à travers la coque ; l’arrivée du bateau ne suffit pas à compter chaque personne comme revenue.

Un bateau rival transporte les trois U26 déjà présents dans le déploiement source. Ils deviennent combattants sur le quai après leur débarquement réel. Sa représentation et ses informations suivent la visibilité commune ; le panneau ne révèle pas un transport encore hors de vue.

Le retour crédite uniquement les lots effectivement débarqués et les personnes réellement arrivées à la sortie. Un repli anticipé garde son résultat distinct, et les charges abandonnées ou perdues restent enregistrées comme telles. La mission RTS autonome conserve `campaignApplied: false`.

Les réglages, sources, invariants de sauvegarde et limites précises figurent dans [l’audit RTS14 V240](clan-war-rts-bible-audit-v240.md). La voie haute de ce contrat est un corridor gardé sur le même plan de marche ; les étages et la cavité de MAP07 restent à étendre.

Le [panneau V240](../app/game/ClanWarRtsMissionPanelV240.tsx) expose les opérations, les personnes sélectionnées, le manifeste des lots, la garde, la marée et le transport. Le [renderer](../app/game/clanWarRts25dRendererV234.ts) dessine les états du treuil, les caisses au sol ou sur la coque et le câble jusqu’à la position courante de la charge. L’eau visible suit les régions impraticables du contrat.

## Assauts : deux situations complètes

**Étouffer le guet** comporte deux circuits indépendants. Couper l’émetteur seul laisse sa réserve fonctionner. Une équipe U20 doit isoler les deux sources strictement avant l’échange de terrain 70, avec une alerte à partir de l’échange 50. Une coupure terminée à temps permet de poursuivre le retour au-delà de cette limite. Une transmission déclenche un rapport d’échec unique et laisse les personnes encore dehors dans le registre du terrain. Le secours OR019 reprend ce site sans rejouer l’échec du mandat précédent.

**Réparer sous le feu** fait intervenir U20 sur deux étapes de réparation dans un terrain de balcons et de fosse. La panne à l’échange 26 oblige à utiliser la commande mécanique de la fosse pour poursuivre une réparation restée inachevée. La batterie conserve ses tirs ; les opérateurs doivent travailler puis revenir physiquement. Les formations ont leurs PV, coûts et collisions normaux.

Les parcours natifs vérifiés comprennent les ennemis actifs et les mêmes effectifs de départ jusqu’au retour. Le parcours de secours conserve le terrain et l’ancien rapport d’échec. La [note d’assaut V240](clan-war-assault-maps-v240.md) précise les géométries, coûts, routes, interruptions et limites de chaque situation.

Le moteur comporte **six géométries d’assaut et sept contrats raccordés**, en comptant le secours qui réemploie le terrain conservé. Les 300 variantes du catalogue restent une couverture de conception partielle. L’assaut avance continûment sur des segments avec hauteur ; la couverture ne représente pas encore tous les terrains latéraux du projet.

## Sauvegardes et contrôles

La clé de travail RTS passe à `yautja.clan-war.rts25d.v240`. Les clés V239 et antérieures restent consultables, avec leurs archives. Les protections existantes contre un remplacement concurrent ou une importation différée restent actives. Les anciennes archives d’un RTS14 générique conservent leur interprétation d’origine ; elles ne sont pas transformées en partie de chargement déjà commencée.

Les états V240 enregistrent les identités, le kit, le treuil, les lots, la garde, la capacité, les transferts, les bateaux, les pertes et les retours. Le lecteur valide les relations de ces éléments avant reprise. La géométrie provient du contrat reconnu.

La recette multionglet GitHub avait révélé une attente obsolète : l’assaut s’ouvre désormais en pause tactique, alors que le script attendait directement l’avancement de son horloge. Le script V151 appuie maintenant sur **Lancer l’assaut** par sa commande native avant de vérifier le gel sous verrou puis la reprise après libération. Les assertions sur les écritures concurrentes, le délai de reprise et la sauvegarde de campagne restent présentes.

La suite commune compte **338 tests réussis sur 42 fichiers**, sans échec ni test ignoré. Après l’ajustement final de l’objectif de garde, les **13 tests RTS14** et son parcours natif ont été réexécutés avec succès. Le contrôle TypeScript strict final de dix entrées UI/rendu et de leurs imports termine sans diagnostic ; le lint termine sans erreur avec trois avertissements d’images natives dans la galerie.

La recette navigateur a vérifié les ordres du ponton, le recrutement U20, l’accès au guet, son lancement et sa pause, ainsi que les deux profils U01. Elle a permis de corriger le plein écran : à 1 363 × 936 pixels, le terrain latéral passe de 152 à 393 pixels de hauteur, sans étirement du SVG ; les commandes restent accessibles par défilement. Les captures et mesures sont dans [browser-review.json](../art-source/clan-war-v240/browser-review.json). Cette observation ne constitue pas une victoire complète dans le navigateur ni une mesure de performances.

Les commandes, hashes, résultats et limites de cette passe figurent dans [validation.json](../art-source/clan-war-v240/validation.json). Le bundle d’aperçu utilise les composants et commandes du jeu ; il fournit une surface locale de recette et ne constitue pas un build Next de production. Les contrôles statiques, parcours du moteur, vérifications de pixels et interactions observées dans le navigateur sont consignés séparément.

## Couverture et travail restant

Les treize contrats RTS physiques sont **RTS01–09, RTS12, RTS13, RTS14 et RTS16**. Onze scénarios gardent une résolution générique. Cette étape ne clôt pas toutes les branches de ces contrats, les structures constructibles de la Bible ou l’équilibrage complet sous toutes les compositions.

L’[inventaire calculé depuis les résolveurs](../art-source/clan-war-v240/runtime-inventory.json) compte **566 PNG runtime distincts**, dont vingt nouveaux : seize poses U01 et quatre états du treuil et des caisses. Le total comprend 412 poses latérales d’unités, 24 vues RTS fixes, 48 frames d’effets, 74 terrains/objets et huit poses de faune. Les originaux et tentatives rejetées restent hors de ce total.

Les trente rôles disposent désormais d’une marche animée dans les deux sens. Douze associations rôle/sens possèdent une attaque animée et quatre une action de soutien. La marche et le tir U01 ont chacun quatre poses par sens. Les prises sont distinctes : la marche droite tient l’objet abaissé de la main droite, la marche gauche utilise une prise basse à deux mains ; une transition de prise au changement de direction reste à produire.

Une pose de repli n’est pas comptée comme un cycle d’animation. Les découpes conservent leurs pixels sources ; cela ne certifie pas une fidélité canonique 1:1. Les indicateurs `humanArtValidated` et `canonCertified` restent faux. La [provenance artistique](../art-source/clan-war-v240/README.md) distingue les six originaux sélectionnés, les trois originaux écartés et les générations refusées.

Les cycles manquants d’attaque, de blessure et de chute, les animations RTS sous huit angles, le propriétaire de campagne commun, les transactions entre modes, le contrôle héroïque du même individu, la fatigue RTS et les spécialisations A/B restent des chantiers distincts.
