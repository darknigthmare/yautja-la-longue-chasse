# V238 — reliefs d’assaut, quatre contrats RTS et sauvegardes protégées

Cette tranche poursuit l’audit de la Bible après `47f2f37b5788bf85224c5b490851732c7072664a` (V237), sur la branche `feat/clan-war-rts25d-assault-art`. Elle ajoute deux géométries d’assaut, la récupération de formations restées sur place, les contrats RTS07/08/12/16 et leurs ressources de présentation. Le RTS conserve un déplacement continu et une projection 2,5D. Les règles ne deviennent pas des déplacements case par case.

Le périmètre reste une livraison partielle du référentiel. Dix scénarios RTS possèdent maintenant un contrat physique spécifique : 01 à 08, 12 et 16. Les quatorze autres gardent leur adaptation antérieure. Le catalogue d’assaut V120 reste un catalogue de conception ; deux cartes et un contrat de récupération ne représentent pas ses trois cents entrées.

## Référentiel et décisions

| Source | Exigence retenue | Réponse V238 |
| --- | --- | --- |
| Bible V6, **W3-RTS07**, feuille Scénarios RTS, ligne 12 | Couper l’émission, récupérer l’opérateur ou le boîtier, traiter les panneaux et le choix de destruction. | Opérateur existant, capture et escorte physiques ; boîtier indépendant ; tirs sur panneaux/antenne ; états distincts et conséquences de renseignement. |
| **W3-RTS08**, ligne 13 | Personnes isolées, lots légers et lourds, deux issues et effondrement modifiant les accès. | Groupes nommés, trois lots finis, balisage, avertissement puis obstacle réel ; détour conservé et extraction individuelle. |
| **W3-RTS12**, ligne 17 | Deux groupes de gabarits différents, pont étroit et gué, manifestes de retour. | Barrière de rivière, passage léger et gué à capacité ; sorties propres aux groupes et positions par rive. |
| **W3-RTS16**, ligne 21 | Pièces disponibles, deux feux maintenus simultanément et transports déjà en approche. | Kits initiaux portés, installation U20, maintien U06/U28 admissible, trajectoires de transports et fenêtre d’arrivée. |
| Atlas V120, **CW120-A-OR-004 / 010 / 019** | Double verrou, batterie haute et retour des formations isolées. | Deux interprétations géométriques explicites ; le secours réouvre le terrain enregistré de l’opération d’origine. |
| **W3-U17 C22/N22**, **W3-U18 C23/N23**, règles de disponibilité et de retour | Portage, patient identifié et soin effectif. | Deux actions graphiques distinctes raccordées au soutien réel ; conservation des liens entre porteur et patient. |
| Compléments `saveSystems`, **W5-QA14** | Protection des données, reprise, concurrence. | Vérification du contenu présent, verrou de navigateur, comparaison du contenu exact, archives avant remplacement, import/export. |

La Bible utilisée est `app/game/clanWarBibleV6Source.json`, issue de `Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256 `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Les cellules W3-METH02/03/08 désignent des propositions du projet et des valeurs de prototype. Les coordonnées, PV de dispositifs, délais, vitesses, rayons et capacités numériques de cette adaptation sont des réglages de gameplay ajoutés, pas des valeurs canoniques tirées des films.

L’atlas `app/game/systems/clanWarVariantAtlasV120.ts` indique lui-même son statut `design-only`. Les cartes V238 reprennent les situations choisies et leur donnent une géométrie jouable ; elles ne certifient pas un lieu ou un événement de la chronologie Yautja.

## Assaut latéral : branches, hauteurs et retour sur le terrain

### Deux cartes avec des accès distincts

**Terrasses du double verrou (OR-004).** Le terrain associe une approche basse, un contournement inférieur, des rampes et une passerelle conditionnée par le premier verrou. Les deux interventions ont un ordre. Les formations ont une position sur un segment réel, avec progression continue ; deux segments qui se croisent à l’écran ne constituent pas automatiquement une jonction praticable.

**Deux versants et batterie haute (OR-010).** La carte propose une crête légère, une rampe orientale et un détour par le bassin. La prise de la crête et le relais de la batterie sont des interventions distinctes. Les limites de gabarit et les vitesses de rampe influencent le chemin choisi.

Les mêmes positions alimentent le déplacement, la portée, la ligne de vue, les actions de soutien et l’affichage. Les volumes opaques et les différences de hauteur peuvent interrompre une ligne de tir. Le moteur de dégâts simultanés existant reçoit ces calculs ; il n’existe pas un second moteur de combat concurrent pour les nouvelles cartes.

Les ordres et les postes sont accessibles depuis le terrain et le panneau de commandement. La réussite de l’objectif ne remplace pas le trajet de retour. Les sessions anciennes sans géométrie V238 conservent leur axe historique.

### Formations isolées et contrat de secours

Le registre distingue les formations sorties de celles qui restent sur le terrain. Une formation non extraite conserve son identité, son état de combat, sa position, son terrain d’origine et les consommations déjà engagées. Un porteur garde son lien avec le patient transporté. Ces personnes restent indisponibles pour un redéploiement ordinaire.

OR-019 utilise le `layoutId` enregistré. Le `scenarioId` de récupération ne fabrique pas une troisième géométrie. Les anciens patients enregistrés uniquement sur un axe linéaire ne reçoivent pas une hauteur inventée.

La récupération respecte le plafond existant de groupes et de PC. Le briefing permet de choisir le lot secouru avec les formations de secours. Les personnes hors lot et leurs patients restent au registre, à leur emplacement, pour une autre sortie. Un rendez-vous effectif rend le groupe récupéré commandable ; son retour doit ensuite être réalisé. Les contrôles interdisent la duplication de l’identité ou la réinitialisation de l’équipement consommé.

Les détails, les valeurs ajoutées et les cas vérifiés sont décrits dans [l’audit des cartes d’assaut V238](clan-war-assault-maps-v238.md).

## RTS 2,5D : quatre contrats supplémentaires

### RTS07 — relais, opérateur et renseignements

L’opérateur est un U05 rival déjà présent. Lorsqu’il observe la menace, il peut se replier vers sa sortie. Sa position sous brouillard n’est pas divulguée par la liste d’actions ou par le panneau de mission. La capture exige deux personnes distinctes et un travail sur place ; une escorte doit ensuite conduire cet opérateur à l’extraction. Son identité et son camp d’origine sont conservés. Une fois capturé, son statut de non-combattant lui évite de contester lui-même le dépôt de son escorte.

Un U20 peut couper proprement l’émission avant la récupération du boîtier. L’antenne et les panneaux possèdent une intégrité ; les tirs utilisent portée, vue, cadence et consommation de munitions. Détruire un panneau retire son obstacle du terrain. Détruire directement l’antenne sacrifie le boîtier encore raccordé ; après une coupure propre, le boîtier détaché reste préservé. Le rapport suit l’état effectivement ramené.

La sortie vérifie séparément l’arrivée de l’escorte et du captif. L’escorte continue suffisamment loin à l’intérieur de la zone pour que le captif puisse entrer ; elle ne se fige pas au bord en laissant son suivi hors du rayon admissible.

### RTS08 — récupération et effondrement

Les personnes isolées sont prises parmi les formations initiales. Deux lots légers et un stock lourd existent comme objets distincts ; le lot lourd exige un U19 admissible. Les charges peuvent être déposées, reprises ou perdues. Les deux issues sont des dispositifs de balisage.

L’effondrement possède une phase d’avertissement puis un volume solide et opaque. Les chemins doivent être recalculés autour de ce volume ; la création de la mission vérifie qu’un détour reste possible. Les personnes et les lots pris dans la zone ne sont pas téléportés à l’abri. Les positions, la phase du terrain et les pertes restent dans la sauvegarde locale.

### RTS12 — pont, gué et sorties des groupes

La rivière devient une séparation physique, percée par deux franchissements. Le pont de racines limite le gabarit et la présence simultanée ; les porteurs lourds doivent employer le gué. La capacité agit dans la simulation, y compris pour un déplacement ordinaire, et ne dépend pas seulement d’un bouton de mission.

Les marqueurs légers, les récupérateurs et le soutien ont leurs sorties admissibles. Le panneau montre les traversées et les personnes encore présentes sur chaque rive. La carte et la minicarte affichent les passages à leur emplacement réel. Les anneaux de retour suivent les sorties effectivement assignées.

### RTS16 — feux tenus et transports mobiles

Les deux kits sont initialement portés par des U20 existants. L’assemblage consomme le kit correspondant, puis le maintien exige un opérateur admissible présent. Aucun nouveau U28 ou débarquement gratuit n’est ajouté pour satisfaire le scénario.

Deux transports parcourent des points d’approche. Leur dernière étape dépend de la présence simultanée des deux feux ; un feu non tenu ne vaut pas un signal actif. L’adversaire peut contester et saboter les dispositifs. Une fenêtre manquée n’est pas convertie en arrivée. Les feux affichés utilisent le même prédicat d’activité que le moteur.

Le contrat ne construit pas encore l’alternative de halte de repli ni un feu de réserve. Le pont de RTS12 est un passage préexistant ; la construction générale S08 et le réseau complet de transports restent des travaux distincts.

Les détails source, réglages, compatibilités et résultats des tests sont conservés dans [l’audit RTS V238](clan-war-rts-bible-audit-v238.md).

## Sauvegardes : préserver d’abord la position existante

Le RTS autonome utilise désormais `yautja.clan-war.rts25d.v238` et lit les versions précédentes. Une position déjà présente, même invalide ou issue d’une version future, suspend les écritures automatiques de la nouvelle partie. Le contenu exact reste exportable. Une position récente illisible n’est pas silencieusement remplacée par une ancienne position plus facile à charger.

| Situation | Comportement |
| --- | --- |
| Aucun contenu existant | L’enregistrement automatique peut commencer. |
| Position lisible déjà présente | Reprise explicite, ou archivage avant remplacement. |
| Contenu invalide ou futur | Conservation exacte et export ; aucune réécriture lors de l’inspection. |
| Deux onglets chargent la même position | Verrou exclusif et comparaison du contenu de référence ; l’onglet périmé ne peut pas écraser le premier. |
| Remplacement demandé | Le contenu le plus récent est archivé et relu avant l’écriture de la nouvelle position. |
| Quota ou stockage temporairement indisponible | La position précédente reste intacte ; un réessai explicite est disponible, y compris si le premier enregistrement avait échoué sur un emplacement vide. |
| Navigateur sans Web Locks | Les écritures locales sont désactivées ; import et export restent disponibles. |
| Import lent puis reprise du jeu | La décision de reprendre, changer de session ou quitter annule l’import périmé. |

Les archives ne sont pas purgées automatiquement. En cas de manque d’espace, l’export permet de conserver la partie sans retirer de position à l’insu du joueur. Les clés des versions précédentes restent intactes pendant une migration.

L’interface propose export de la partie courante, export du contenu conservé, import en pause et export d’archive. Si le retour au clan échoue à enregistrer, le menu reste ouvert. Quitter sans enregistrer est une action explicitement nommée. La sauvegarde de fermeture de page reste une tentative sous verrou ; elle ne remplace pas une garantie du navigateur de terminer un travail asynchrone après fermeture.

Cette protection concerne les sessions autonomes coopérant avec la clé et le verrou V238. Elle ne constitue pas le raccordement encore manquant à un propriétaire commun de campagne.

## Art : 515 PNG indépendants enregistrés

| Famille | Ajout V238 | Total enregistré après ajout |
| --- | ---: | ---: |
| Poses latérales d’unités | 16 | 380 |
| Vues RTS fixes | 0 | 24 |
| Images d’effets | 0 | 48 |
| Terrains, structures et états d’objets | 9 | 63 |
| **Total** | **25** | **515** |

U17 reçoit quatre poses par sens de portage avec deux porteurs, une civière et un patient couvert générique. L’identité du patient vient du gameplay et de son libellé. U18 reçoit quatre poses par sens de stabilisation vers le patient rendu séparément. Ces gestes ne sont ni des attaques ni des marches supplémentaires. À l’arrêt ou en pause, les porteurs tiennent leur pose ; le soin n’est déclenché que par une progression de traitement effective.

Les neuf accessoires sont les états intact/détruit du boîtier et du panneau, les deux états du verrou, le pont de racines, les décombres et le transport côtier. Des ressources existantes de balise et de relais sont réutilisées. Les paires intact/détruit partagent une hauteur de référence source ; les débris ne sont pas artificiellement agrandis à la taille de l’objet entier.

Les sept originaux et leurs prompts sont conservés séparément des vingt-cinq ressources runtime. La découpe est géométrique : aucune mise en miroir, retouche de couleur ou reconstruction d’alpha. Les comparaisons RGBA ont trouvé zéro différence entre chaque fichier et son rectangle source. Les vingt-cinq empreintes de pixels sont distinctes. Ces vérifications prouvent la fidélité de la découpe ; elles ne remplacent pas une validation humaine de continuité d’animation ou de conformité artistique « 1:1 ».

L’inventaire conserve 29 rôles avec marche dans les deux sens, six associations rôle/sens avec attaque animée et quatre associations de soutien. Les rotations RTS restent des images fixes. Les animations de blessure et de chute, les attaques manquantes et l’animation U01 restent ouvertes. Les refus de génération antérieurs n’ont pas été relancés.

Sources et vérifications reproductibles : [provenance des images](../art-source/clan-war-v238/README.md), [audit d’extraction](../art-source/clan-war-v238/art-extraction-audit.json), [inventaire runtime](../art-source/clan-war-v238/runtime-inventory.json).

## Écarts encore ouverts

Le RTS continu reste un exercice autonome : `campaignApplied: false`. Les gains d’XP, décès, ressources et reprises ne sont pas appliqués à un propriétaire de campagne commun absent de ses entrées. Le contrôle héroïque du même individu, les transactions communes entre modes, la fatigue, les spécialisations A/B et l’ensemble des ouvrages source demandent un raccordement explicite.

Les contrats ajoutés ne couvrent pas toutes les alternatives de leurs textes source. L’audit spécialisé conserve les éléments non implémentés. Les quatorze scénarios RTS encore génériques, les autres cartes de l’atlas et les capacités propres à chaque rôle restent des chantiers identifiés.

La transparence correcte et les fichiers indépendants ne certifient ni les proportions idéales en jeu, ni une cadence d’animation finale, ni la performance sur les appareils cibles. Les tests de moteur, les vérifications de types et l’examen des sources graphiques seront distingués de toute recette navigateur effectivement réalisée.

## Vérification de la tranche

Vérifications exécutées le 4 décembre 2026 sur les fichiers gelés, avec leurs empreintes dans [validation.json](../art-source/clan-war-v238/validation.json).

| Contrôle | Résultat observé | Portée et limites |
| --- | --- | --- |
| Régression Node commune, 32 fichiers de tests | **263/263**, 0 échec, 0 ignoré ; 80,04 s | Anciens comportements, 19 nouveaux cas assaut, 14 contrats RTS, 11 gardes de stockage, présentation du soin et art V238. |
| TypeScript strict ciblé | **Exit 0**, aucun diagnostic | Huit entrées UI/rendu et leurs imports ; ne vaut pas une compilation globale de l’application. |
| ESLint UI commun | **0 erreur**, 3 avertissements | Les trois avertissements concernent les images HTML de la galerie (`no-img-element`). |
| Bundle de prévisualisation | **Exit 0** | RTS, atelier et Operations compilés avec esbuild ; ce n’est pas le build Next de production. |
| Revue indépendante des imports retardés | **7/7**, test de sensibilité réussi | Vrais callbacks extraits par AST ; effets React et décodeur simulés, sans navigateur. |
| Revue indépendante des archives de récupération | **9 archives incohérentes rejetées sur 9** | Vrais moteurs et lecteurs ; certaines positions et clôtures servent uniquement à préparer les fixtures. |
| Rendus SSR | **9/9**, aucune exception ni avertissement | Briefing et panneau des quatre nouveaux RTS, galerie initiale ; CSS stubée, effets inactifs, sans hydratation ni Canvas. |
| Extraction graphique | **25/25**, zéro différence RGBA | Sept sources distinctes, alpha maximal au bord 2/255, vingt-cinq empreintes de pixels distinctes. |

Les deux parcours complets d’assaut gagnent par les commandes natives au 67e et au 70e échange, sans retouche des coordonnées, PV ou AP pendant le parcours. Le rejeu reproduit leurs résultats. Les fixtures d’autres tests isolent volontairement les systèmes ; elles ne constituent pas une preuve d’équilibrage général.

La prévisualisation partagée a été inspectée pendant cette livraison : `http://127.0.0.1:4173/` mène à `/qa-v236/`, titre « Recette Traversée · Guidage par étapes V239 ». Le workflow **Sites** impose un seul serveur de prévisualisation géré ; le serveur de cette autre tâche a été conservé. Aucune recette interactive, capture du champ de bataille V238, validation du décodage PNG en navigateur ou mesure de FPS n’est donc attribuée à cette tranche. Le build applicatif complet n’a pas été exécuté localement.

Rejouer les revues complémentaires depuis la racine du dépôt :

```sh
node art-source/clan-war-v238/checkpoint-import-review.mjs
node art-source/clan-war-v238/assault-registry-review.mjs --expect-fixed
node art-source/clan-war-v238/ssr-review.mjs
node art-source/clan-war-v238/build-runtime-inventory.mjs
```

Les logs, scripts et résultats détaillés sont conservés dans `art-source/clan-war-v238/`. Le statut du déploiement et du commit publié est rapporté séparément après la mise à jour de la branche.
