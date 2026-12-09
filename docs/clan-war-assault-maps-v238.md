# Assaut V238 — terrains V120 raccordés et récupération des formations

## Portée

Cette livraison ajoute **deux géométries latérales jouables et trois contrats explicitement sélectionnés** au moteur d’exercice V115. Les cartes utilisent des chemins continus, des hauteurs, des rampes et des postes. Elles conservent les formations et patients laissés sur place après une fin forcée.

Le catalogue [V120](../app/game/systems/clanWarVariantAtlasV120.ts) reste un catalogue de conception : ses 300 variantes d’assaut ne deviennent pas 300 cartes terminées. Il décrit les situations et reliefs en texte, sans coordonnées ni coûts de parcours. Les coordonnées, distances, pentes, gabarits locaux, durées et coûts AP ci-dessous constituent l’équilibrage ajouté par V238. Les géométries sont appliquées au territoire V6 choisi pour l’exercice ; elles ne reproduisent pas toute la géographie et l’histoire du lieu cité par chaque fiche V120.

Les quatre modes partagent toujours le registre d’exercice V115. Aucun de ces résultats n’annexe un territoire de campagne, n’ajoute de butin à la sauvegarde principale, ni ne crée de personne pour compléter un détachement.

## Sources et couverture

La [Bible cumulative V6](../app/game/clanWarBibleV6Source.json), feuille W3, fournit les contraintes de personnes, de commandement, de visibilité, de moyens et de retour. Le catalogue V120 fournit les situations particulières.

| Source | Repère de feuille | Raccord V238 |
| --- | --- | --- |
| W3-R01, W3-R02 | lignes 6–7 | Identités et résultats conservés ; la clôture reste protégée par l’identifiant d’opération. |
| W3-R04, W3-R06 | lignes 9 et 11 | Les postes demandent une arrivée physique. Distance, hauteur, camouflage et relief opaque bornent les tirs et l’affichage des adversaires. |
| W3-R07, W3-R09 | lignes 12 et 14 | Le plafond PC de l’exercice et les passages source restent vérifiés. Les gabarits des rampes locales constituent un équilibrage V238 supplémentaire. |
| W3-R11, W3-R12 | lignes 16–17 | L’attaque, la défense, l’effectif apte, l’XP et la fatigue issus des équipes réelles restent ceux du déploiement V237. Une reprise ne recalcule pas les PV d’une formation isolée. |
| W3-R15, W3-R20 | lignes 20 et 25 | Un blessé garde son identité. Le retour ne résulte que de l’arrivée à la sortie et de l’extraction acceptée. |
| W3-R29, W3-R32 | lignes 34 et 37 | Ordres, positions, état du terrain, personnes et résultat restent enregistrés séparément. |
| W3-U17, W3-U18 | lignes 22–23 | Deux porteurs aptes transportent un patient ; le soigneur stabilise au contact et à couvert, sans résurrection ni guérison des blessures d’archive. |
| W3-UP07 | ligne 12 de la table des améliorations | Le bénéfice d’une extraction reste conditionné à une exposition réelle ; aucun aller-retour sans menace n’accorde d’XP. |

### Contrats sélectionnés

| ID V120 | Situation source | Mécanique jouable | Limites de couverture |
| --- | --- | --- | --- |
| `CW120-A-OR-004` | Ouvrir le double verrou ; terrasses concentriques et rampes décalées | Deux postes à neutraliser dans l’ordre ; premier verrou ouvrant la passerelle ; contournement inférieur et rampe orientale ; retour physique après les deux interventions. | Le poste de vie civile, les signaux entre balises et la pression des tuyaux décrits par la fiche ne sont pas simulés. Le relief est une interprétation latérale de ses terrasses. |
| `CW120-A-OR-010` | Rompre la batterie haute ; double amphithéâtre séparé par un lac | Occupation de la crête, puis destruction par tirs payés du relais haut ; détour par le bassin et passage supérieur ; retour physique. | L’échéance spécifique de sortie des unités lourdes n’est pas raccordée. Le vent, les cendres et les autres phases climatiques de la fiche restent absents. Le relais est un objet militaire à PV ; ce n’est pas une nouvelle unité dotée d’un tir autonome. |
| `CW120-A-OR-019` | Récupérer les blessés ; protéger les soins et l’évacuation | Rendez-vous avec les groupes isolés sélectionnés, transport U17 des patients présents dans le lot et extraction réelle. Les personnes conservent leur emplacement et leurs moyens. | Le contrat rouvre la géométrie enregistrée 004 ou 010. Il ne déplace personne sur la rampe suspendue décrite par OR-019 et ne prétend pas avoir réalisé ce troisième décor. Les signaux d’infirmerie, le courant transversal et l’évacuation spécifique par balcons ne sont pas implémentés. |

Ces raccords couvrent des mécaniques du catalogue. Ils ne constituent pas une validation complète de toutes les preuves de victoire narratives de ses trois fiches. Le journal source du rapport conserve le contrat, le layout et les règles W3 mobilisées.

## Déplacements, occupation et combat

[MapsV238](../app/game/systems/clanWarAssaultMapsV238.ts) définit les deux graphes. Un acteur possède, seulement dans ces nouveaux mandats, une position `{edgeId, offset}`. Sa coordonnée horizontale est dérivée du segment ; la hauteur vient de la même interpolation. Le lecteur d’archive refuse un décalage entre les deux représentations.

[NavigationV238](../app/game/systems/clanWarAssaultNavigationV238.ts) recherche les passages selon leur longueur réelle et leur vitesse. Une rampe coûte plus de trajet qu’une projection horizontale équivalente. Les passages fermés ou trop étroits ne sont pas traversés. Une formation peut néanmoins rejoindre une jonction par un autre chemin, même si l’arête utilisée pour nommer cette jonction est verrouillée. Une seule arête est parcourue par échange ; le reliquat de déplacement ne saute pas une seconde jonction.

Les groupes présents bloquent les trajectoires. Ils ne s’échangent pas leur position dans un passage, et un groupe du niveau inférieur ne bloque pas automatiquement le niveau supérieur. Un ordre « occuper » suit les chemins sans tirer, puis tient sa destination. « Pousser » conserve l’avance avec combat au contact possible. « Tenir » permet de combattre sur place. Les anciens boutons de déplacement instantané sont refusés sur un graphe : le Dock expose les destinations et le retour continu correspondants.

La résolution des dégâts reste celle de [ContactV141](../app/game/systems/clanWarAssaultContactV141.ts), avec intentions prises au début de l’échange et dégâts simultanés. Les nouveaux paramètres fournissent distance spatiale, ligne de vue, cible admissible et déplacement. Les adversaires réagissent à une cible visible, gardent un poste ou rejoignent un couvert en cas de blessure. Ils ne reçoivent ni soins gratuits ni nouvelles unités. Le plan de vagues source et son budget fini restent ceux du mandat.

Les couverts V236 absorbent réellement une partie des impacts lointains et perdent leur intégrité. La mêlée passe cette protection. Les masses opaques coupent la ligne de vue ; les adversaires hors perception ne sont pas révélés par la scène ni les commandes de tir. Ce système n’ajoute pas de mémoire persistante d’exploration : la géométrie du contrat est connue, la visibilité des acteurs est calculée au présent.

Les compétences existantes conservent leur portée physique : verrou de passage U07, rupture U14 et filet U15. Le ralentissement U07 utilise maintenant la distance et la ligne de vue du graphe. Un tir dirigé sur le relais impose sa cadence avant un autre tir ou une compétence offensive du même groupe.

## Interventions et fin du mandat

[MissionsV238](../app/game/systems/clanWarAssaultMissionsV238.ts) conserve l’avancement matériel des postes.

| Action | Condition et coût d’exercice |
| --- | --- |
| Destination ou maintien | 4 AP, groupe présent et libre ; le trajet doit être praticable. |
| Retour continu | 8 AP de coordination ; déplacement sans tir jusqu’à la brèche. |
| Premier ou second verrou | 4 AP pour commencer, distance réelle de 2 maximum et ligne de vue ; trois échanges de travail. |
| Crête | 4 AP pour commencer, même exigence de présence ; deux échanges. |
| Relais haut | Crête réalisée, portée et ligne de tir dégagées ; 12 AP par tir et dégâts issus du profil réel du tireur. |
| Rendez-vous | Un groupe libre rejoint à distance 3 une formation isolée, sans obstacle ; 4 AP. |
| Extraction | Groupe vivant à distance 3 de la brèche ; 10 AP. Aucun redéploiement pendant le mandat. |

Une formation au travail ne tire pas. Mouvement, camouflage, impact ou contestation proche interrompent son intervention. Une annulation conserve les AP déjà dépensés et l’avancement matériel acquis ; elle ne termine pas le poste. Les deux verrous doivent être traités dans l’ordre. Le relais ne reçoit aucun dégât par la baisse d’un compteur de bastion générique.

004 dispose de 165 échanges et 010 de 150. Les objectifs achevés attendent encore le retour effectif des formations commandées. Une perte simultanée du bastion ne devient pas une victoire parce qu’une extraction vient de réussir. Une formation en réserve non déployée est libérée à la clôture ; elle ne reçoit pas le mérite d’une action jamais accomplie.

Une victoire de contrat 004 ou 010 peut laisser un patient blessé sur place : elle ne le soigne pas et ne le rapatrie pas. Il reste dans le registre pour un mandat de récupération ultérieur. OR-019 exige le retour des formations de son lot et des patients concernés pour valider son objectif ; un retour partiel reste un repli, avec les personnes non ramenées conservées.

## Formations isolées et lots de récupération

[RegistryV238](../app/game/systems/clanWarAssaultRegistryV238.ts) enregistre à la clôture chaque acteur allié vivant non extrait. Il conserve son équipe, son ID, ses PV, son profil initial, sa position exacte, son camouflage, son patient porté et les consommations de manœuvre spéciale, de compétence V236 et de soin U18. L’affectation persistante empêche son recrutement ou son redéploiement comme une nouvelle formation.

Une reprise sur le même territoire conserve également les postes et l’intégrité des couverts. Le profil de déploiement historique reste valide après la fatigue du rapport : la reprise ne réduit pas rétroactivement les PV et ne recharge pas le matériel.

Le briefing permet de choisir **le lot** à rejoindre. Les groupes du lot et le secours occupent ensemble au plus quatre formations et le plafond PC réel. Ainsi, quatre formations abandonnées ne rendent pas le secours impossible : elles peuvent être récupérées en plusieurs sorties. Un choix absent, dupliqué, sur un autre terrain ou au-dessus du plafond est refusé avant débit.

Les groupes hors lot restent affectés à leur record, avec leurs propres PV, matériel et patients portés. Ils ne sont pas simulés pendant cette sortie et ne sont ni déplacés, ni guéris, ni supprimés. Le briefing et le Dock les indiquent comme restant pour un autre mandat. Les patients au sol du terrain sont inclus dans la récupération ; un patient porté hors lot demeure attaché à son porteur hors lot.

Les origines importées comptent comme déjà déployées : pas de deuxième coût d’entretien ou de déploiement. Elles commencent isolées à leur position enregistrée, défendent leur place si leurs mains sont libres, et n’acceptent aucun nouvel ordre avant un rendez-vous. Un porteur isolé conserve son patient et ne peut pas le déposer à distance. Les formations du secours partent normalement du bastion avec leur coût source et leur admission AP.

Les validations de reprise corrèlent les snapshots avec les consommations et le sort physique. Chaque identité déployée est vivante, tombée ou extraite, sans disparition silencieuse. Une origine vivante est isolée ou rejointe. Le premier rendez-vous ne peut être reconnu tant qu’aucun secours extérieur au lot n’a été déployé. Les consommations déjà enregistrées ne peuvent être effacées ; les anciens timers de compétence ne sont pas réactivés à la reprise.

Ce lecteur vérifie des invariants d’archive, sans prétendre fournir une preuve cryptographique de tout l’historique des ordres et AP d’un fichier local modifié à la main.

## Patients et gestes de soutien

Les soins et le portage restent ceux de [CareV237](../app/game/systems/clanWarAssaultCareV237.ts), étendus à la hauteur et aux passages. Deux groupes à la même abscisse et à des hauteurs différentes ne sont pas automatiquement au contact. Un déplacement vertical interrompt aussi un soin déjà payé.

Un patient porté conserve son ID sur une fin forcée avec porteur vivant. La reprise restaure ce lien ; la perte réelle du porteur dépose le patient à sa position réelle et peut créer la blessure distincte d’un membre de l’équipe du porteur. Une annulation ne rembourse pas les AP/RAV et ne duplique pas le patient.

Le Stage utilise `carry-wounded` seulement lorsqu’un patient est porté. Le cycle de marche U17 avance seulement pendant un déplacement effectif ; à l’arrêt ou au blocage, il tient une pose. Le geste U18 `field-stabilize` accompagne une progression effective du soin. Pause, écran inactif et pas d’échange ne font pas progresser l’horloge d’animation. Le nom réel du patient demeure séparé de la silhouette générique de la civière. Les nouveaux props utilisent leur `referenceHeight` pour conserver l’échelle entre états intacts et neutralisés.

## Compatibilité et replay

Les champs V238 sont optionnels dans le registre V115 existant. Une ancienne session sans carte garde l’axe linéaire et ses trois positions V236, ses PV et ses identités ; aucune hauteur n’est inventée pendant la lecture. Les anciens patients sans position de graphe restent récupérables via l’exercice linéaire historique, conservé dans le sélecteur. Les mécanismes de verrouillage et de reprise d’écriture de l’archive sont inchangés.

Le [replay d’assaut](../scripts/replay-clan-war-assault-v115.mjs) accepte `assaultScenarioId`, `recoveryLayoutId` et `recoveryTeamIds`, ainsi que les ordres `navigate`, `post`, `cancel-post` et `rendezvous`. Ses frames incluent les positions de graphe, les postes, les personnes et le registre de formations. La limite de clôture suit la carte, sans imposer les 95 échanges historiques aux nouveaux contrats.

## Vérification ciblée

La suite [clan-war-assault-maps-v238.test.mjs](../tests/clan-war-assault-maps-v238.test.mjs) comporte **19 tests**. Elle vérifie les trajets et gabarits, le contournement d’un verrou, les tirs à différentes hauteurs, le travail interrompu, les coûts, les archives anciennes, les consommations historiques, les lots, le porteur/patient et la perte simultanée du bastion.

Les deux parcours complets utilisent uniquement les commandes natives après la création d’un roster source U07/U14/U01 : aucun déplacement de fixture, HP ou AP modifié pendant ces parcours. 004 se conclut au 67e échange et 010 au 70e dans ce scénario de vérification. Les deux recettes sont rejouées et leurs traces vérifiées. Le patient non évacué de 004 demeure blessé et enregistré après la victoire.

Le contrôle de régression assaut/replay précédent comportait 82 tests réussis, avant les quatre dernières régressions ciblées du lecteur, du ralentissement U07 et de la fin simultanée. Le lot final de 19 tests V238 passe également. Les résultats du typage, du lint, de la construction et de la revue visuelle communs sont consignés dans la [note générale V238](clan-war-rts25d-assault-v238.md) par l’intégrateur.

La revue indépendante a vérifié la restauration normale et le rejet de modifications incohérentes : consommations effacées, HP/charge augmentés pendant l’isolation, acteur disparu sans sort, faux rendez-vous sans secours lancé et patient séparé d’un porteur encore isolé. Elle ne constitue pas un audit exhaustif de toutes les corruptions de fichier possibles.

## Écarts qui restent ouverts

- Les autres variantes V120, leurs conditions civiles, signaux, climats et séquences complètes restent à raccorder. Les trois IDs présents conservent leur couverture partielle déclarée ci-dessus.
- Le mouvement suit des segments continus d’un graphe latéral. Il ne simule pas le saut, une navigation libre sur toute surface, la destruction des rampes ou la physique de chaque membre d’une formation.
- Les détachements et blessés d’un autre lot restent figés dans leur état enregistré. Il n’existe pas de simulation continue des combats hors écran entre les mandats. Chaque nouvelle récupération utilise son propre budget fini de vagues d’exercice.
- Le maintien des formations survivantes éloignées concerne les mandats équipés V238. Les anciennes fins d’assaut linéaire conservent la localisation des patients selon V237, sans reconstruire rétroactivement les formations que leurs anciens rapports ne contenaient pas.
- Les cartes sont disponibles dans le briefing d’opérations. Le catalogue intégral V120 reste une interface de conception, pas un lanceur universel de ses 300 variantes.
- Les spécialisations W5, les captifs, les conditions civiles et l’ensemble des gestes de combat propres aux trente rôles ne sont pas déclarés terminés par ce raccord de cartes et de récupération.
