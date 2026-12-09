# Abordage spatial V13 — une seule simulation du combat au départ

## État et portée

Branche : `feature/ship-boarding-sabotage-escape-v2-20261207`. PR : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), conservée en brouillon. Base du lot : `48e839e2bf0dcbbdd2547cfaeb215d283b197d37`.

Les nouveaux abordages offensifs gardent maintenant **la même instance de `HuntCanvas`** entre l'aller, la décision et le retour. Le chasseur, les ennemis, leurs états d'IA, les projectiles, les acolytes, le captif et les objets de la scène restent dans ce monde. La décision suspend la simulation ; le choix de départ la reprend sans reconstruire une chasse.

Les anciennes archives de retour en version 1 utilisent encore leur moteur compatible. La défense du navire et le repli planétaire conservent leurs chemins existants. Ce lot ne certifie pas les ascenseurs dynamiques, une navigation globale entre tous les ponts, le remorquage, les épaves ou une cinématique artistique définitive.

## Continuité du monde et des commandes

`ShipBoardingV1` conserve le chemin React et la clé du Canvas, y compris sous le panneau de décision. Les objets de configuration du moteur sont fixés au montage : les nouvelles identités d'objets produites par une sauvegarde de campagne ne peuvent pas redémarrer les ennemis ou faire disparaître un projectile. Une reprise explicite après rechargement construit une instance depuis le checkpoint natif.

Le retour utilise les mouvements, armes, collisions, dégâts, couverts et cerveaux du moteur de chasse. `shipBoardingNativeSystemsV13.ts` ne traite que les mécanismes propres au bâtiment : armement, désarmement, avaries, vannes, fermeture du sas et séparation. Il ne fait pas marcher un deuxième chasseur et ne rejoue pas le combat.

Le sas est celui de l'insertion réelle. Sa position vient de `insertion.origin`, avec un contrôle du plancher, de l'appui et de la proximité. L'ancienne extrémité abstraite de l'évacuation ne remplace pas cette position. Les consignes natives sont adaptées au retour ; les objectifs de l'aller ne doivent plus envoyer le joueur vers la mauvaise balise. La pause conserve le wristcomp et masque les cartes planétaires, dont les lieux et chemins ne décrivent pas cette coque.

Les commandes supplémentaires sont accessibles dans le panneau de retour : interaction maintenue, désarmement maintenu, rassemblement, libération, portage et abandon confirmé. Le déplacement et l'armement restent ceux du Canvas. Les commandes maintenues du panneau sont relâchées à la pause, à la perte de focus, lors d'un onglet masqué, d'une déconnexion de manette ou du démontage. Cela ne constitue pas une qualification complète des contrôles manette ou tactiles.

## Mécanismes du réacteur et départ

L'armement exige la présence physique à la console des machines, au plancher, sans déplacement et pendant la durée requise. L'interruption remet le maintien à zéro. Le choix « sabotage » ne suffit pas à armer le réacteur ; renoncer reste possible avant l'armement.

Après armement, le désarmement demande **5,5 secondes** à la même console. Le compte à rebours continue pendant l'opération et la dernière frame reste exposée aux avaries. Désarmer laisse les brèches déjà ouvertes ; il faut encore évacuer. Une vanne demande également une interaction physique maintenue.

Les avaries de pression sont distinctes des dangers déjà simulés par le Canvas. L'exposition dépend du parcours réel dans le compartiment, dans les deux sens. La nouvelle couche renvoie les dégâts au moteur, qui les applique une fois au vrai chasseur et conserve notamment le comportement réel de Second Wind et sa consommation de médicomp.

La fermeture du sas exige les personnes comptabilisées, le bon plancher, l'immobilité et un maintien. Sauter, rester loin du sas ou laisser un compagnon sans décision explicite ne clôt pas le retour. Une fois la trappe fermée, le combat dans la coque ne continue plus à toucher les occupants embarqués. La séparation exige encore une poussée ; le compte à rebours d'un sabotage reste actif jusqu'à la distance de sécurité. Les gardes vivants laissés dans le navire sont comptés comme contournés, sans kill supplémentaire.

Les anciens obstacles abstraits du retour ne sont pas ajoutés au moteur natif. Son archive exige `hazards: []` et `cleared: []` : marquer artificiellement un ancien verrou comme franchi ne valide pas un départ natif.

## Acolytes, captif et soins

Les passagers sont les corps déjà présents dans le Canvas. Les métadonnées du retour indiquent leur transport ; elles ne créent pas une seconde copie qui marcherait à côté de l'acteur natif. Un corps porté ou embarqué cesse d'être déplacé une seconde fois par son suivi habituel.

Une seule personne peut être portée, acolyte ou captif. Le ramassage demande une proximité physique, un support compatible et une ligne de vue libre. Le portage ne rend pas les PV. L'embarquement se fait au vrai sas avec le passager effectivement présent. Les morts, personnes embarquées et abandonnées gardent des statuts explicites.

Les soins natifs restent possibles pour les personnages concernés. Un acolyte porté qui reçoit réellement un soin peut se relever et libérer l'emplacement de portage. La progression d'une sauvegarde autorise cette hausse de santé seulement avec le budget des médicomps consommés ; les charges ne peuvent pas réapparaître. La revue du moteur n'a trouvé aucune collecte ou recharge de médicomp pendant ce trajet.

Le témoin final provient des acteurs à la fin du retour, blessures et soins compris. Cela évite de rejeter un soin honnête en le comparant au témoin plus ancien de la décision. Les identités, le plan de la triade, le contact et la partition des captifs restent contrôlés lors du règlement. Aucun décès ou sauvetage n'est déduit du seul fait qu'une coque explose.

## Archives natives et refus d'écriture

`spaceBoardingResumeV4` accepte désormais une union de deux enveloppes. **Version 1** reste le format de retour historique. **Version 2** contient le snapshot natif, son temps et une phase `decision` ou `return`. Le décodeur natif reste nécessaire avant d'appliquer le monde restauré.

L'archive est liée au propriétaire de campagne, au voyage, au contact, à la route, à l'étape, à la classe de navire, à la graine et à l'approche. Le plan du vaisseau est régénéré puis comparé. Les acteurs, leur projection vers le sas, les projectiles, l'IA et l'état des mécanismes sont vérifiés. Les alertes historiques sont maintenant sérialisées comme identités d'ennemis réels ; elles ne disparaissent plus à cause d'un registre temporaire en mémoire.

La progression interdit notamment de rembobiner le temps, restaurer un ennemi mort, faire disparaître une alerte connue, rouvrir le sas, annuler un sabotage armé sans désarmement physique ou restituer un passager déjà embarqué/abandonné. Les frontières version 1/version 2 ne peuvent pas être remplacées silencieusement sur le même contact.

La décision et le début du retour sont soumis à une confirmation d'écriture. Les transitions irréversibles, pauses et états médicaux sont enregistrés ; un intervalle périodique natif complète ces points. Un refus suspend la simulation. Le dialogue de pause contient une action **Réessayer la sauvegarde**, et la reprise reste bloquée tant que le propriétaire refuse. Une acceptation laisse une pause explicite, sans réactiver une commande maintenue.

L'abandon d'un passager dont l'enregistrement est refusé annule cette décision d'abandon. Les dégâts et le temps réellement écoulés dans la frame ne sont pas rembobinés. Suspendre et retourner à la carte n'est offert pour une session native que si un propriétaire durable et une sortie existent ; la sortie attend une écriture acceptée.

Le format version 2 commence à la décision et couvre le retour. **Il n'ajoute pas une sauvegarde de reprise du combat initial avant cette décision.**

## Résultat terminal et transaction de campagne

Pour un abordage natif de route, la fin physique transmet immédiatement son résultat à la transaction de campagne, avant la vignette et le bouton final du rapport. Trajet, journal, marques, état de la triade et suppression du checkpoint restent dans la même écriture. Un rechargement après confirmation ne reprend donc plus une évacuation déjà terminée, notamment après une perte.

Le clic final ferme seulement le rapport déjà enregistré. Si l'écriture terminale est refusée, le débrief affiche le refus, garde le même résultat à réessayer et bloque la sortie normale. Tant que le stockage n'a pas accepté ce résultat, aucun écran ne peut rendre cette fin durable ; le message demande de conserver la page ouverte.

Un défaut d'intégration supplémentaire est corrigé : la santé native peut produire une protection de **73,1 %**, alors que le journal et le règlement de route exigent un entier. Seul le reçu final arrondit et borne ce pourcentage, avec au moins 1 % pour un retour vivant. Les calculs de santé du moteur conservent leur précision.

## Trajectoires de collision des anciennes évacuations

La compatibilité version 1 bénéficie également d'un correctif physique. `resolvePlatformMotionWithTraceV13` expose les segments réellement parcourus : approche du contact, glissement, contact suivant et temps immobile. Le solveur à quatre arguments et son résultat historique restent compatibles.

Les dégâts V7/V8/V10 reçoivent cette trace après les contraintes réelles, avec les fractions de frame. Un segment direct entre l'avant et l'après pouvait traverser fictivement un danger derrière un mur ou manquer celui réellement parcouru pendant un glissement. Les régressions couvrent ces deux cas, les cycles, le temps immobile et plusieurs subdivisions temporelles. Cette correction ne prétend pas ajouter des ascenseurs ou remplacer la navigation par un graphe global.

## Vérification et preuves

Les commandes, résultats finaux et captures du lot sont consignés dans `production/ship-boarding-v2-20261207/qa-v13/`. Les preuves V12 sont conservées comme historique de leur propre version.

| Contrôle local final | Résultat et portée |
| --- | --- |
| 17 fichiers de tests déterministes | **238 réussis, 0 échec, 0 ignoré**, 17,52 s lors du passage final enregistré. |
| Matrice des sabotages | **300 parcours** exécutés à l'intérieur d'un test ; ils ne s'ajoutent pas au total de 238. |
| TypeScript complet | `node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit` : **code 0**, journal vide. |
| ESLint de 26 fichiers | **Code 0, aucune erreur ni avertissement ESLint**. Modules modifiés, fixture/script natifs et tests ciblés ; pas un lint global du dépôt. |
| Empreintes | SHA-256 des 26 fichiers de code/tests/workflow concernés, plus celles des sources du parcours navigateur. |

Environnement local : Node `24.22.3`, Linux x64 et dépendances correspondant au `package-lock.json`. Le workflow GitHub conserve Node 22 ; son résultat reste une preuve distincte. Les seules notes de la commande de lint concernent la configuration npm de l'environnement et le générateur Babel pour le fichier historique Canvas de plus de 500 Ko.

Les nouvelles suites natives utilisent le véritable code du Canvas, son sérialiseur/décodeur et le véritable import de `SaveGame`. Elles vérifient notamment l'identité des acteurs, la reprise des projectiles/cerveaux/alertes, les soins consommés, le refus d'abandon, le sas, la poussée et le règlement d'une surcharge avec protection fractionnaire. Les corps sont parfois placés par les fixtures pour isoler un contrat ; cela ne prouve pas une traversée autonome complète du navire.

La commande complète des tests et celle du lint sont conservées dans `qa-v13/commands.json`. Le workflow `.github/workflows/ship-boarding-v2.yml` inclut les nouvelles suites natives et le solveur de collision, ainsi que les chemins et la fixture nécessaires à son checkout réduit.

### Parcours navigateur du host natif

Le script `scripts/qa-ship-boarding-v13.mjs` construit les vrais `ShipBoardingV1`, `HuntCanvas` et `ShipBoardingNativeHudV13`, avec leur CSS. Son bundle reste en mémoire ; les ressources absentes du checkout local sont servies depuis leurs blobs Git exacts. La fixture prépare des poses et des objectifs dans la Barge écorcheuse générée, conserve les ennemis natifs avec un délai d'attaque contrôlé et injecte un projectile de contrôle dans le vrai moteur.

**Passe finale : 4/4 scénarios réussis**, Chromium `158.0.8127.0`, viewport `1440 × 1100`. Aucun échec JavaScript, aucune erreur console, aucune requête échouée et aucune ressource manquante. **167 ressources exactes servies depuis Git** ; huit captures conservées. Il n'y a pas d'élément image DOM à compter : la scène est dessinée dans Canvas.

1. Même élément Canvas et même objet `GameState` de l'aller au retour malgré **14 rendus parent avec props clonées**. Décision et pause gelées ; reprise du projectile et de l'état d'un ennemi existant. Armement interrompu puis complet à **2,2 s**, pause du réacteur armé, désarmement à **5,5 s**, libération et embarquement, refus du sas pendant un vrai saut, fermeture au sol et poussée manuelle. Le callback terminal est accepté avant la vignette ; le callback de fermeture du rapport n'est appelé qu'une fois.
2. Acolyte blessé porté d'abord : même corps, santé toujours à zéro et refus de porter aussi le captif.
3. Captif blessé porté d'abord : vérification identique dans l'autre ordre.
4. Refus de checkpoint : gel, bouton de nouvelle tentative dans le vrai dialogue, reprise désactivée puis pause explicite après acceptation. Une vraie navigation/recharge restaure l'archive V2, les ennemis et les projectiles ; l'horloge reprend de **2,083333 s à 2,483333 s**. Le résultat terminal est ensuite refusé deux fois puis accepté une fois, avec exactement le même contenu, sans remontage du Canvas ni second callback final.

Les pauses vérifient aussi l'absence des composants de cartes planétaires, de leurs légendes et de la « Forge secondaire du Brasier », tout en conservant le wristcomp visible et ouvert. Les captures de refus de sauvegarde et de résultat ont été inspectées visuellement ; 11 empreintes de sources du rapport correspondent exactement aux fichiers livrés. Une ligne vide finale a été retirée de `shipBoardingResumeShapeV13.ts` lors du contrôle de whitespace ; une reconstruction avant/après avec les mêmes options et la même fixture produit des bundles JavaScript et CSS strictement identiques. Les deux empreintes et cette preuve figurent dans `qa-v13/format-equivalence.json`.

```sh
CHROMIUM_EXECUTABLE=/chemin/vers/chromium \
BOARDING_QA_OUTPUT=/chemin/vers/preuves \
node scripts/qa-ship-boarding-v13.mjs
```

Une passe intermédiaire avait rencontré `Target crashed` dans Chromium, sans exception JavaScript. Le script utilise un contexte neuf par scénario indépendant et conserve le contexte seulement pour la vraie recharge d'archive. Les attentes murales des maintiens permettent le rendu logiciel lent ; les durées physiques testées ne sont pas modifiées. La passe finale isolée réussit, sans en déduire une certification de performance.

La fixture vérifie le contrat des callbacks de résultat. **Elle n'exécute pas la transaction de campagne GameClient complète dans le navigateur.** Le règlement de route et le journal ont leurs tests déterministes ; le raccord React de la transaction terminale a également été relu séparément. La campagne complète, le stockage concurrent, la manette et le tactile restent à qualifier.

## Chantiers restant ouverts

- Reprise durable du combat initial avant la décision ; campagnes complètes et écritures concurrentes depuis plusieurs onglets.
- Navigation globale entre tous les ponts, ascenseurs dynamiques et portes mobiles ; autres classes et populations de captifs à définir à partir d'acteurs réels.
- Validation manette, tactile, petits écrans et parcours d'accessibilité complets.
- Droits de prise, équipage affecté, propulsion, remorquage, livraison au chantier et épaves persistantes.
- Conséquences de clans et d'honneur fondées sur les événements observés, sans population supposée.
- Sprites, animations, sons et cinématiques approuvés ; aucune certification artistique 1:1 dans ce lot.

Les tests locaux ne constituent ni une fusion sur `main`, ni un build de production, ni un déploiement Vercel. La PR reste en brouillon.
