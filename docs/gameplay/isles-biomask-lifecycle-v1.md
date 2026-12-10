# Cycle du biomask dans The Isles — V1

État : 10 décembre 2026. Cette intégration remplace la bascule instantanée du masque du chasseur local de `IslesModeV1` par le cycle physique partagé avec la chasse. Le composant dessert l’île de test, la chasse inversée, la chasse libre de Verdant et l’archipel. La preuve navigateur ci-dessous porte sur l’île de test ; elle ne certifie pas chaque île ou chaque configuration multijoueur.

Le masque possède une seule identité, une intégrité et une position : porté, rangé ou au sol. Sa coque et ses capteurs évoluent à des repères distincts. La déconnexion coupe donc la vision et les aides électroniques avant que le geste ait fini de retirer la coque. Remettre cette coque n’allume les capteurs qu’au repère de démarrage.

## Commandes et déroulement

| Action | Commande dans The Isles | Résultat |
| --- | --- | --- |
| Retirer et ranger | **O**, bouton **Masque** ou panneau **Biomask** | Déconnecte, détache puis range le même objet. |
| Remettre | **O** ou panneau **Biomask** | Pose, connecte puis démarre le masque si son intégrité est supérieure à zéro. |
| Déposer | **Déposer le masque** dans le panneau | Dépose la pièce portée ou déjà rangée à proximité du chasseur. |
| Récupérer | **G** à proximité, **O** ou panneau **Biomask** | Prend et range la pièce au sol ; une nouvelle pose est nécessaire pour réactiver ses capteurs. |
| Changer la vision | **X**, lorsque les capteurs fonctionnent | Change le choix électronique mémorisé. Le retrait n’efface pas ce choix. |
| Pause | **Échap** | Fige la simulation et les phases du geste. |

Les mêmes commandes sont disponibles sur les contrôles tactiles. Le panneau affiche l’intégrité, la position, la phase en cours et la vision rendue. Un masque abandonné sur un autre terrain est signalé comme tel ; le panneau ne le téléporte pas vers le joueur.

La manipulation exige un appui, des mains disponibles et l’absence d’action incompatible. Les soins, le travail sur un corps, le transport, l’escalade, la nage et les actions d’équipement concernées conservent leurs restrictions. Une commande de mouvement, d’attaque ou une perte réelle de santé peut interrompre le geste. L’interruption règle l’état déjà atteint : elle ne reconnecte pas automatiquement un masque débranché et ne duplique pas une pièce.

Le retrait commencé pour un duel utilise aussi le cycle partagé. Les compagnons gardent leur propre apparence et ne reçoivent pas l’opération ou le masque au sol du joueur.

### Repères communs

Les durées sont des réglages de jeu, pas des mesures tirées d’un film.

| Repère | Standard / Jungle / Classic | Feral |
| --- | ---: | ---: |
| Retrait : déconnexion | 0,42 s | 0,28 s |
| Retrait : séparation du visage | 0,94 s | 0,62 s |
| Retrait : rangement ou contact au sol | 1,42 s | 0,96 s |
| Retrait : fin | 1,75 s | 1,20 s |
| Pose : coque sur le visage | 0,72 s | 0,55 s |
| Pose : connexion | 1,08 s | 0,72 s |
| Pose : capteurs disponibles | 1,40 s | 1,05 s |
| Pose : fin | 1,65 s | 1,30 s |
| Récupération : prise / fin | 0,48 / 0,85 s | 0,48 / 0,85 s |

Les événements de phase passent par `GameAudio`, avec ses réglages de volume et son nettoyage existants. Jungle et Classic utilisent le profil à raccords et son souffle synthétique ; Feral conserve son profil ouvert sans fuite d’air ou durites inventées. Les autres identifiants utilisent le profil standard sans leur attribuer arbitrairement ces raccords. Dessiner un masque n’avance pas son opération et ne rejoue pas ses sons.

## Objet au sol et terrain en trois dimensions

Le dépôt retient un point fixe du terrain, devant le chasseur lorsqu’il est accessible, sinon à son appui. Le point possède des coordonnées horizontales, une élévation et l’identité du terrain. Tourner la caméra ou déplacer le joueur ne déplace pas le masque. Il existe dans une entité de scène distincte du corps ; le rendu du porteur ne dessine pas une deuxième copie de l’objet au sol.

La récupération utilise une portée de main de **0,45 m**, un écart de hauteur maximal de **0,35 m** et le contrôle de visibilité géométrique de la scène. Ces conditions sont vérifiées avant le geste et au moment de la prise. La commande **G** réservée à cette récupération n’active pas en même temps une autre interaction. Le masque récupéré est rangé et conserve son intégrité ; aucune récompense ou quantité supplémentaire n’est ajoutée à l’inventaire.

Le compositeur natif réutilise la pièce sélectionnée et ses réglages existants. Le masque possède son propre billboard, sans corps, à la position de terrain enregistrée. Les coordonnées du monde sont converties uniquement dans une copie destinée à ce dessin. Le pool graphique peut héberger les sept pairs, deux compagnons et ce seul objet local sans supprimer une place déjà prévue pour un chasseur.

## Vision et assistance

Les quatre modes sélectionnables restent naturel, thermique, électro et technologie Predator. Le choix du joueur et la vue réellement rendue sont séparés. Une fois le masque remis et démarré, le mode précédemment choisi revient ; le retrait n’impose pas le thermique au prochain démarrage.

Le profil natif `jungle-1987` produit des rouges et oranges à partir des signatures de chaleur des matières, du terrain et des sprites natifs. La boue et les matières froides conservent leurs réponses propres. Les shaders WebGL utilisent une palette supplémentaire et les textures natives déjà converties ne sont pas traitées une seconde fois. Il ne s’agit pas d’un filtre CSS rouge sur toute la page.

Ce profil est une adaptation de présentation documentée pour Jungle / Classic, avec priorité à l’identité de personnage lorsqu’elle est connue. Choisir un masque Jungle pour le chasseur original sélectionne cette présentation ; ce choix ne décrit pas une transformation biologique causée par le masque. Feral et les autres profils sans modèle validé utilisent une vue naturelle sans assistance.

La coupure désactive le scan de terrain, les marques électroniques, les révélations de traces, l’acquisition automatique de cible et les flashes des lentilles. La visée manuelle et les fonctions d’équipement indépendantes gardent leurs propres règles. La géométrie des obstacles reste utilisée lorsqu’une assistance est disponible.

## Intégrité : capacité du moteur et limite actuelle

L’adaptateur accepte un impact explicitement localisé sur la tête, applique la même règle d’intégrité que la chasse et conserve la panne, le retrait forcé et la récupération des pièces. Un impact de corps ou une valeur invalide ne devient pas un dégât de masque. Une coque encore sur le visage après déconnexion demeure physiquement exposée ; une pièce rangée ou au sol ne reçoit pas les dégâts corporels du porteur.

**Les attaques normales du moteur Isles ne fournissent actuellement pas de point de contact de tête.** Les tirs d’ennemis, plusieurs rencontres et les boss remontent des dégâts de santé agrégés. Cette intégration ne les transforme pas arbitrairement en tirs dans le masque. Leur perte de santé peut interrompre les mains, mais ne constitue pas une source de durabilité localisée. La panne est vérifiée par le test du véritable adaptateur et par une injection de contact de tête réservée à la QA navigateur, activée uniquement avec le drapeau QA et `navigator.webdriver`.

Il n’y a pas de réparation de terrain dans ce mode. Récupérer une pièce cassée garde son intégrité à zéro et n’autorise pas sa remise en service. Les services de réparation de la campagne V2 ne modifient pas le registre indépendant des Îles.

## Sauvegarde indépendante et données illisibles

Le registre optionnel `biomasksV1`, lui-même versionné, appartient au profil local `yautja.isles.profile.v1`. La chasse libre et l’archipel l’enregistrent avec le reste de la progression Isles. L’île de test et la chasse inversée le conservent pendant la durée du composant et ses reprises, sans leur ajouter une nouvelle sauvegarde durable. Quitter entièrement ces deux modes peut donc terminer cet état de session.

L’identité vient de `hunterBiomaskIdentityV2`, partagée avec la chasse : elle respecte la pièce modulaire réellement choisie, le repli historique prévu et l’absence explicitement sélectionnée. Reprendre une identité déjà enregistrée retrouve sa condition et sa position. Changer de terrain ou réessayer ne produit pas un second exemplaire de cette identité. Une pièce au sol sur un terrain reste indisponible sur un autre ; une pièce transportée accompagne le chasseur. Choisir une identité qui n’a jamais été enregistrée initialise seulement ce nouvel équipement.

Avant la sauvegarde, une copie de l’opération est réglée par la logique d’interruption. La simulation en cours n’avance pas. Une ancienne récupération inachevée ne peut donc pas être rejouée après une réapparition éloignée de l’objet.

Un ancien profil **sans** sous-document peut initialiser son premier masque. Un sous-document présent mais illisible suit une autre voie : version future, structure incorrecte, valeur nulle, identité dupliquée ou entrée incohérente rendent le registre indisponible. Le jeu conserve les données brutes, affiche un diagnostic et refuse les manipulations ou dégâts. Il ne déduit ni une intégrité de 100 ni une intégrité de zéro. Les autres progrès Isles peuvent encore être enregistrés en conservant ce sous-document opaque. Aucune valeur n’est écrite dans l’équipement de campagne.

## Portée réseau

La présentation réseau existante reçoit le booléen de présence **physique** du masque. Elle voit donc la séparation réelle de la coque plutôt qu’une bascule dès la commande. Le protocole ne transporte pas encore l’opération complète, l’intégrité, le repère distinct de coupure électronique ou l’objet local au sol. Les gestes et la possession de ce dernier ne sont pas certifiés chez un autre pair. Cette livraison n’annonce pas de parité biomask complète du multijoueur.

## Références et fidélité

Le [document commun du cycle V1](biomask-lifecycle-v1.md#références-et-niveau-de-preuve) consigne les références, leur niveau de preuve et les différences entre observation et adaptation. Trois sources expliquent notamment la séparation des profils et de l’état fonctionnel :

- Les [notes officielles de production de Prey, 20th Century Studios](https://lumiere-a.akamaihd.net/v1/documents/prey_final_production_notes_bios_59_82be4e25.pdf) décrivent le masque osseux et le matériel conçu pour Feral. Elles ne justifient pas de lui ajouter les raccords du modèle Jungle.
- Le [témoignage direct de Greg Nicotero sur Predators](https://www.comingsoon.net/horror/news/718246-a-set-visit-to-predators-part-1-page-2) et la [description Propstore de l’accessoire Classic identifié à l’écran](https://propstore.com/product/predators/lot-274-classic-predators-derek-mears-screen-matched-bio-mask-and-distressed-costume-with-decapitated-head/) soutiennent le masque récupérable et la distinction entre dommage visible et destruction fonctionnelle.
- L’[entretien direct de Dan Trachtenberg](https://www.avpgalaxy.net/website/interviews/dan-trachtenberg-2/) traite des variations de la vision Predator selon les films. La vue native de 1987 reste donc un profil explicite, pas une règle universelle attribuée à tous les chasseurs.

Les animations restent procédurales, les sons ajoutés sont synthétiques et les valeurs d’intégrité sont des règles originales du jeu. La revue des sources n’a pas constitué une mesure minutée des extraits ou de leur piste audio. Les tests ne certifient pas une reproduction artistique ou sonore 1:1 pour toutes les pièces et anatomies.

## Vérification reproductible

La suite ciblée suivante a passé **50 tests sur 50**, sans test ignoré : 20 tests de cycle, identité et sauvegarde ; 7 tests du renderer de production avec objets Three ; 4 tests de son pool natif ; 19 tests existants de scan, terrain et travail de chasse.

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/isles-biomask-lifecycle-v1.test.mjs \
  tests/isles-vision-render-v272.test.mjs \
  tests/isles-native-pool-v269.test.ts \
  tests/isles-fieldcraft-v268.test.mjs
node scripts/qa-isles-biomask-lifecycle-v1.mjs
```

La preuve navigateur monte le vrai composant `IslesModeV1`, son horloge, ses contrôles, le compositeur modulaire et les shaders WebGL. Elle vérifie le retrait avec **O**, la vision native, la pause, le retour au thermique choisi, le dépôt, la récupération avec **G**, puis une panne injectée par le crochet QA et la récupération des pièces. Les images et sons chargés proviennent des blobs exacts du dépôt. Les annulations normales de préchargement audio à la pause sont comptées séparément des ressources visuelles manquantes et des erreurs JavaScript. Les empreintes des sources exécutées et les captures sont consignées dans `production/biomask-lifecycle-v2/isles/gameplay/`.

La passe finale a réussi **4 scénarios sur 4** et produit trois captures, avec **62 ressources graphiques** et **29 ressources audio** exactes du dépôt. Elle ne contient aucune erreur JavaScript, ressource manquante, modification de source pendant la mesure ou avertissement navigateur. La revue de la capture a aussi permis de corriger l’étirement des boutons voisins lorsque le panneau Biomask est ouvert. ESLint a vérifié les six fichiers TypeScript Isles concernés sans diagnostic.

La preuve WebGL des matériaux existante a aussi passé ses cinq contrôles, conservés dans `production/biomask-lifecycle-v2/isles/legacy-vision/`. Cette passe complémentaire précède l’augmentation du pool natif de neuf à dix places ; son empreinte de pool diffère donc du code livré. Elle reste une trace historique distincte et n’est pas ajoutée aux quatre scénarios finaux ci-dessus, qui utilisent le pool courant.

La suite plus large `isles-parity-v268` présente quatre échecs d’identité d’arme pour wrist-gauntlet, wrist-shield, articulated-arm et recon-drone. Ils ont été reproduits sur le commit antérieur `7871035149e067f958bbaf3872e222ba8e450644` et sur le code courant : les quatre noms, assertions et codes d’erreur concordent. Le [rapport de comparaison](../../production/biomask-lifecycle-v2/isles/known-baseline/comparison.json), les deux journaux TAP et le harness épinglé sont conservés dans `production/biomask-lifecycle-v2/isles/known-baseline/`. Cette livraison ne les déclare pas corrigés et ne retire pas leurs assertions.
