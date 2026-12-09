# V239 — canopée, transport embarqué, rempart et galerie

## Résultat et références

Cette étape poursuit la branche `feat/clan-war-rts25d-assault-art` depuis le commit publié `a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb`. Elle conserve le moteur TypeScript, les commandes, les registres et les actifs existants. La PR empilée reste en brouillon ; ce document ne constitue pas une fusion en production.

La référence fonctionnelle est [la Bible V6 cumulée](../app/game/clanWarBibleV6Source.json), classeur **Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx**, SHA-256 `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Les situations d’assaut OR001/OR006 viennent du [catalogue de conception V120](../app/game/systems/clanWarVariantAtlasV120.ts). Les coordonnées, secondes, résistances, vitesses et capacités choisies dans cette adaptation sont des réglages de gameplay documentés.

| Partie | Ajout V239 | Preuve et portée |
| --- | --- | --- |
| RTS09 | Trois plans de marche, accès physiques, ancrages, équipe séparée et équipement, proie attirée par le bruit | Contrat spécialisé du moteur continu ; voir l’audit RTS V239 |
| RTS13 | Barque mobile, passagers réels, capacité et gabarits, débarquement sous garde, marée, charge et retour | Contrat spécialisé du même moteur ; aucun groupe supplémentaire inventé au quai |
| Assaut OR001 | Anneau à trois accès, rempart destructible, passerelle réparable, batterie active | Parcours natif jusqu’à la victoire et au retour, avec replay et relecture |
| Assaut OR006 | Pontons légers, galerie instable, route militaire et déblaiement | Parcours natif et sortie de secours sur le terrain conservé |
| Art | 31 PNG indépendants : 16 attaques, 7 accessoires, 8 poses de faune | Dix originaux conservés ; comparaison exacte des rectangles RGBA |
| Interface | Choix du niveau, projection des ordres et tirs, manifeste du transport, anciens fichiers de sauvegarde retrouvables | Vérifications de projection, contrôle de types, rendu serveur et revue d’import séparés de la recette navigateur |

## RTS : les hauteurs sont partagées par le moteur et l’affichage

Le [contrat de traversée V239](../app/game/systems/clanWarRtsTraversalMissionsV239.ts) délègue les autres missions au moteur V238. Une nouvelle partie RTS09 possède un sol, des passerelles intermédiaires et des branches hautes. Leurs empreintes et leurs hauteurs alimentent le déplacement, les collisions, les portées et la ligne de vue. Les marches ordinaires restent sur le plan courant. Les changements de hauteur passent par une liaison, avec progression, capacité et contraintes de rôle ou de charge.

L’équipe U17 séparée provient du déploiement réel. Son blessé garde ses PV, son porteur garde son équipement, et le retour compte chaque personne. Les ancrages doivent être vérifiés ; les rivaux peuvent les couper. La proie de sous-bois est un événement fini annoncé après une accumulation de bruit, puis une traversée au sol. Elle ne devient pas une formation recrutée.

Le [renderer Canvas](../app/game/clanWarRts25dRendererV234.ts) utilise les mêmes niveaux et la hauteur intermédiaire des personnes en franchissement. Le choix du niveau détermine la sélection et la conversion d’un clic en ordre. Une sélection répartie sur plusieurs niveaux doit être séparée avant un ordre de terrain. La caméra suit le changement de plan d’une sélection qui termine son franchissement.

Les plans supérieurs deviennent discrets lorsqu’on commande au sol. Les arbres qui recouvrent le corps d’un personnage sélectionné sont atténués uniquement dans le dessin ; leur collision et leur volume de visibilité restent actifs. Les obstacles artificiels servant à délimiter le domaine de marche ne sont pas dessinés comme des rangées de rochers. La côte montre l’eau en dehors des vraies empreintes terrestres. Les zones de feuillage représentent les volumes de visibilité du moteur.

La minicarte distingue niveaux, liaisons et coque. Les passagers ne sont plus dessinés comme des combattants à pied. La coque alliée reste localisable sans procurer une vision à travers ses passagers. Les ennemis et effets visibles continuent à provenir des résultats du moteur ; le masque de brouillard exploré reste un effet de présentation à résolution limitée.

Le [panneau de mission V239](../app/game/ClanWarRtsMissionPanelV239.tsx) expose les étages, les accès, la marée, les passagers, la charge et l’intégrité du transport. Les actions de navigation et de débarquement restent utilisables sans sélection à pied. Sur petit écran, le choix du niveau passe par le raccourci de minicarte et ce panneau, pour éviter de superposer les commandes au terrain.

## RTS13 : un transport et des occupants conservés

La petite équipe commence réellement à bord. Le groupe lourd attend au point de départ. Le transport possède une route aquatique, des accostages, une intégrité et six places d’exercice ; les porteurs lourds et les charges utilisent leur gabarit réel. Les réservations d’embarquement participent au contrôle de capacité.

Embarquer ou débarquer prend du temps et déplace les personnes entre la terre et la coque. La navigation attend la fin ou l’annulation de ces transferts. Les personnes embarquées ne marchent, ne tirent et ne dévoilent pas le terrain à travers la coque. Les accostages lourds demandent la garde effective du mécanisme, et les ennemis peuvent contester les transferts ou prendre le transport pour cible.

La garde est contrôlée pendant l’approche et le transfert. Si elle disparaît, la personne revient physiquement à son origine. Un naufrage conserve explicitement les identités des occupants perdus, y compris ceux encore sur la passerelle ; les corps gardent leurs coordonnées et la charge immergée reste une perte. Deux reproductions indépendantes ont confirmé ces corrections avec les vrais lecteurs de sauvegarde.

La marée change l’accès de la cavité littorale pour les nageurs admissibles. La mission compte séparément le débarquement du groupe prévu, la charge transportée et le retour par le point d’origine. Un repli anticipé ne devient pas une victoire. Le RTS autonome conserve `campaignApplied: false` ; cette étape n’invente pas une transaction de campagne ou une récompense intermode.

Les sources, conditions, reprises, valeurs de réglage et limites détaillées figurent dans [l’audit RTS V239](clan-war-rts-bible-audit-v239.md).

## Assaut : accès qui changent et secours sur le même terrain

**OR001, Briser le rempart**, offre trois approches. Le rempart détruit ouvre à la fois un passage et une ligne de tir. La passerelle brisée peut être réparée au contact. La batterie derrière l’ouvrage riposte selon une cadence et une portée réelles ; la neutralisation des objectifs doit être suivie du retour des formations.

**OR006, Ouvrir la voie de sortie**, distingue les pontons légers de la galerie plus large. L’effondrement annoncé ferme une arête et crée un écran de visibilité. Une formation engagée reste à sa vraie position, avec son patient si elle en porte un. Un chantier accessible permet de prévenir ou de dégager l’éboulement ; le verrou militaire ouvre une autre route durable.

Une sortie OR019 peut revenir sur chacun de ces deux terrains. Le registre conserve l’horloge active du site, les dégâts et travaux accomplis, les personnes, les PV et les liens patient/porteur. Les formations hors du lot de récupération restent conservées. Le temps ne s’écoule pas en arrière-plan entre deux sorties.

Les tests de retour ont permis de corriger deux blocages de navigation : un suiveur ne ramène plus son chef en arrière lors de son propre arrêt, et deux files alliées peuvent céder physiquement le passage à une jonction. Le recul est borné par la vitesse disponible, sans traverser un ennemi ni repositionner instantanément une formation.

Le runtime comporte maintenant **quatre géométries d’assaut et cinq contrats raccordés**, en comptant le secours qui réutilise un terrain. Les 300 variantes du catalogue restent une couverture de conception partielle. L’assaut avance continûment sur un graphe de segments avec hauteur ; il ne devient pas un déplacement libre dans tout le plan latéral.

La [note d’assaut V239](clan-war-assault-maps-v239.md) distingue les règles livrées, les adaptations d’exercice, les chemins de retour et les variantes encore absentes.

## Art : 546 PNG enregistrés

L’[inventaire calculé depuis les résolveurs runtime](../art-source/clan-war-v239/runtime-inventory.json) compte chaque ressource par son chemin distinct. Les planches originales sont conservées à part.

| Famille | Ajout V239 | Total cumulatif |
| --- | ---: | ---: |
| Poses latérales d’unités | 16 | 396 |
| Vues RTS fixes | 0 | 24 |
| Frames de VFX | 0 | 48 |
| Terrains, matériaux, structures et objets | 7 | 70 |
| Poses de faune | 8 | 8 |
| **PNG runtime** | **31** | **546** |

U08 reçoit quatre phases d’attaque par sens pour ses lames de poignet. U10 reçoit quatre phases par sens pour son coup de bouclier. Leur famille visuelle V236 reste commune à la marche ; leur provenance V239 est conservée séparément. Ces gestes suivent les reçus de combat de l’assaut et du RTS et se figent avec le temps de simulation. Une demande d’action incompatible ne déclenche pas arbitrairement l’attaque.

Les sept accessoires sont l’ancrage intact et coupé, une plateforme de canopée, le levier libre et tenu, le rempart intact et ouvert. Les états d’un même objet gardent une échelle commune. Le bateau, les verrous, les relais et les décombres existants sont réutilisés.

La proie brune à quatre pattes est une adaptation originale : la Bible ne nomme aucune espèce pour cet événement. Ses deux profils sont indépendants ; le trajet actuel RTS09 utilise le profil droit, tandis que le gauche est disponible dans la galerie. Un nouvel onglet permet d’examiner et de télécharger ses huit poses.

L’atelier garde désormais un cadrage commun et un pivot de sol stable sur toute une séquence. Une pose d’attaque plus large ne réduit donc plus artificiellement le personnage entre deux images. Cette correction porte sur la présentation des PNG ; elle ne modifie aucun pixel source.

L’[audit de découpe](../art-source/clan-war-v239/art-extraction-audit.json) vérifie **zéro échantillon RGBA différent** des rectangles sources, une vraie transparence et un alpha maximal aux bords de 2/255. Aucun miroir, repeint ou redimensionnement de source n’a servi à produire ces PNG. Cette exactitude concerne les découpes. Les variations fines d’armure et de mouvement restent à examiner artistiquement ; `humanArtValidated` et `canonCertified` restent faux.

La [note artistique et de provenance](../art-source/clan-war-v239/README.md) fournit les références, les prompts, les pivots, les limites et les commandes de reproduction des découpes. Le jeu dispose de la marche dans les deux sens pour 29 rôles, de dix associations rôle/sens avec une attaque animée, et de quatre associations de soutien. Les attaques restantes, blessures, chutes et cycles de déplacement RTS sous huit angles restent ouverts.

## Reprise et validation

La clé de travail passe à V239. Les clés antérieures et leurs archives restent conservées. Le menu retrouve aussi les archives V238/V237 ; leur simple inspection ne réécrit aucun octet, y compris si une archive est illisible. Si une ancienne partie apparaît après l’ouverture d’un emplacement vide, l’enregistrement automatique s’arrête au lieu de la masquer par une nouvelle partie.

Les protections V238 restent communes : comparaison du contenu attendu, verrou de navigateur pour les écritures, archivage avant remplacement demandé et annulation des imports retardés quand le joueur reprend une partie. Les nouvelles archives RTS portent la progression des niveaux, des accès, des transferts et du transport ; la géométrie est reconstruite depuis le contrat validé.

Les preuves et commandes de cette passe sont regroupées dans [validation.json](../art-source/clan-war-v239/validation.json). Les catégories restent séparées : tests comportementaux, contrôle TypeScript ciblé, lint, rendu serveur, comparaisons d’images et observation interactive. Un rendu serveur réussi ne valide pas les clics, le Canvas, les PNG décodés ou les FPS. Les parcours RTS dont les combats sont neutralisés vérifient la navigation et les conditions du contrat ; ils ne constituent pas une certification de l’équilibrage.

La passe commune finale compte **306 tests réussis sur 38 fichiers**, sans échec ni test ignoré, en 86,24 secondes. Le contrôle TypeScript strict de neuf entrées UI/rendu et de leurs imports termine sans diagnostic. Le lint termine sans erreur, avec cinq avertissements identifiés : quatre usages d’images natives et un type importé inutilisé. Les treize rendus serveur passent sans avertissement ; les sept cas d’import différé, les trois cas indépendants d’assaut et les deux reproductions indépendantes RTS sont consignés séparément avec leurs limites.

La recette de référence V238 a été ouverte sur le déploiement `a4c2465` : chargement du terrain et des sprites, sélection RTS12, refus du pont pour le groupe lourd et acceptation de l’ordre pour le groupe léger. Cette observation a motivé l’atténuation des arbres. Elle ne constitue pas une recette V239. Le statut du déploiement et les observations de la nouvelle version sont rapportés séparément dans la PR.

## Écarts encore ouverts

Les douze contrats spécialisés sont RTS01–09, RTS12, RTS13 et RTS16. **Douze autres scénarios gardent une résolution générique.** Toutes les branches des contrats spécialisés ne sont pas couvertes. Les ancrages et le transport de mission ne valent pas le raccord de tous les ateliers, quais et ouvrages constructibles de la Bible.

Le propriétaire de campagne commun, le contrôle héroïque du même individu, les transactions entre modes, la fatigue RTS, les spécialisations A/B, l’ensemble des structures et les variantes de terrain restent des chantiers distincts. Pour les deux nouveaux assauts, les conditions civiles, météorologiques et énergétiques absentes sont listées dans leur note. Aucun de ces écarts n’est déclaré terminé par la seule augmentation du nombre de sprites ou de contrats.
