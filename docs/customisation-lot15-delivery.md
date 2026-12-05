# LOT15 — Net Gun PHG et cadrage des aperçus d’équipement

Date de travail : **5 décembre 2026**. Base : `7105ad78ee799b075302bf3aed244d45dcf533cb`, branche `feat/customisation-arsenal-lot08`, dans la [PR brouillon 257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257).

## Résultat

Le LOT14 a été publié après l’accord explicite de l’utilisateur. Ses cinq contrôles GitHub Actions ont réussi ; son aperçu Vercel était encore en attente au relevé. Le reçu de publication est conservé séparément des résultats locaux du LOT15.

Ce nouveau lot ajoute le **Net Gun de Predator: Hunting Grounds** au choix de lance-filet existant, avec sélection, rendu, sauvegarde et fonctionnement de capture. Il corrige également les armes longues coupées dans les cadres d’arsenal et de personnalisation : un mode de cadrage explicite contient le personnage et ses équipements entiers, à partir de leurs transformations réelles.

Les acteurs placés dans les scènes gardent le mode de présentation précédent. Le lot ne change ni leur ancrage au sol, ni les collisions, ni les matrices de combat ou les sorties des projectiles.

## Nouveau lance-filet : Net Gun PHG

### Référence et image native

La référence primaire est le portfolio **Ophion Studios — Predator HG Hunter Weapons**, qui présente les armes réalisées pour IllFonic. La vue centrale complète de la planche `ophion-studios-netgun-thecnical-03.jpg` guide la face extérieure ; la planche `thecnical-02` documente les faces opposées pour vérifier l’identité. Le modèle PHG reste distinct du lance-filet City Hunter guidé par NECA déjà présent.

Source : [Ophion Studios — Predator HG Hunter Weapons](https://ophionstudios.artstation.com/projects/ob43oB).

| Propriété | Valeur |
| --- | --- |
| Modèle | `net-gun-phg` |
| Fichier natif | `public/assets/produced-arsenal/net-gun-phg.png` |
| Format | **1024 × 1536, RGBA** |
| Taille | **2 481 756 octets** |
| SHA256 | `811b1de87eec14b3e34dc4a4f88e94499983bc6924a23e56abd7a97feeacf5f4` |
| Association existante | `gear/netgun` |
| Calibration de travail | Pivot natif `(512, 768)`, montage `gear-mount`, taille de rig `85 px`, rotation `0°` |

Le PNG est une copie exacte de la sortie du générateur : aucun détourage logiciel, redimensionnement, nettoyage des pixels ou reconstruction d’une face opposée. Le contrôle alpha mesure un intervalle **0–254**, des pixels visibles et une silhouette entière. Quelques résidus d’alpha 1 au bord inférieur restent conservés. Les valeurs RGB grises hors silhouette sont sous alpha nul aux points vérifiés ; la composition navigateur sert de contrôle visuel complémentaire.

### Fidélité conservée et écarts

La coque ovoïde, les raccords asymétriques, la bande de cuivre et ressorts et les cinq reliefs longitudinaux restent identifiables. La partie basse est un peu plus étroite et élancée, le cuivre plus chaud et brillant, la perspective légèrement plus frontale ; les détails, l’usure et la patine sont régularisés ou redistribués.

Le modèle reste **`generated-unvalidated`**, **`not-certified-1-to-1`**, sans validation artistique humaine. La position de travail dans le rig ne constitue pas une mesure physique canonique.

### Usage en jeu

Le nouveau choix emploie le même équipement `netgun` que le modèle City : charges, délai entre usages et immobilisation restent ceux du jeu. Changer d’habillage ne crée pas une deuxième réserve, une statistique PHG ou une nouvelle condition de déblocage. Le comportement implicite des anciennes sauvegardes reste conservé.

Les tests exécutent les fonctions réelles `activateGearSlot` et `updateHuntTraps` pour les deux modèles. Ils vérifient la consommation d’une charge, le refus pendant le délai, l’immobilisation de la cible, l’arrêt de sa vitesse, le retrait de l’effet et le refus lorsque les charges sont épuisées. Le vrai sérialiseur conserve le parcours **City → PHG → City**, un seul emplacement de lance-filet et les armes déjà équipées.

## Armes longues : correction du cadre de présentation

### Défaut observé

Les cadres `.loadout-rig-stage` et `.customization-rig-stage` du véritable `GameClient` masquent ce qui dépasse. Le rig pouvait pourtant dessiner des armes au-delà de sa boîte de base `256 × 384`. Le fixture précédent rendait ce dépassement visible ; dans ces cadres du produit, il coupait une partie de l’arme.

Un changement global de taille aurait aussi déplacé les personnages des scènes, dont les pieds et interactions reposent sur leurs placements existants. Le nouveau réglage est donc explicite : seuls les deux aperçus concernés reçoivent `framing="contain"` et utilisent l’espace de leur cadre.

### Fonctionnement

Le composant collecte les rectangles complets depuis les mêmes appels qui créent les calques visibles. Il applique leurs matrices et pivots existants, puis calcule une échelle uniforme qui les contient dans le cadre avec une marge de douze pixels. Le choix de modèle, les pièces, les positions de combat et la sauvegarde restent inchangés.

Le calcul tient compte des deux orientations, des armes, de l’équipement porté, du corps, des dreadlocks, de l’armure et de la mire concernée. Les éventuelles proportions de l’étude de corpulence sont composées dans cette caméra de présentation. Aucun seuil d’alpha n’est utilisé pour ignorer un bord du PNG.

La taille disponible est mesurée au montage et lors des changements de dimensions. L’observateur est déconnecté au retrait du composant ; il n’est pas créé pour le mode acteur par défaut. Un cadre nul ou masqué attend une mesure exploitable. Le mode par défaut garde son chemin de présentation, y compris les anciens placements et styles.

### Limites

Ce cadrage conservateur inclut les marges transparentes des anciennes planches. Un grand équipement peut donc rendre le chasseur plus petit dans son cadre. Il ne crée ni une nouvelle pose de main, ni un zoom utilisateur, ni un nouveau sprite. La main générique ouverte et les animations existantes restent celles du rig.

La caméra applique une échelle uniforme ; l’éventuel étirement de corpulence déjà présent dans une étude reste celui du rendu existant. Les ombres décoratives CSS peuvent dépasser les rectangles mesurés : la garantie porte sur les rectangles natifs des images, pas sur ces ombres.

La correction porte sur les deux aperçus raccordés et sur le mode explicite du composant. Elle ne constitue pas une validation responsive de toute l’interface ou une mesure des performances du jeu complet.

## Demandes restées sans image

| Cible | Résultat de l’appel unique | Conséquence |
| --- | --- | --- |
| War Club PHG, source Ophion | `moderation_blocked` au stade de sortie | Aucun PNG ni nouveau modèle d’arme |
| Viking PHG, source Head Hoppers Game-res | `moderation_blocked` au stade de sortie | Aucune nouvelle étude de corps |
| Exiled PHG, source Head Hoppers Game-res | `moderation_blocked` au stade de sortie | Aucune nouvelle étude de corps |

Les trois refus de l’outil sont conservés avec les demandes et références. Aucune relance, reformulation ou ressource de remplacement n’est utilisée. Les cibles restent manquantes et aucune entrée runtime ne prétend qu’elles ont été produites.

Production du lot : **4 demandes, 1 PNG reçu et retenu, 3 demandes bloquées, aucune reprise de génération**. Le critère de fidélité 1:1 reste le même pour la seule image reçue et pour les futures ressources.

## État cumulé

| Mesure | Total après LOT15 |
| --- | ---: |
| Équipements d’arsenal | **43** |
| Modèles d’armes / modèles de lance-filets | **41 / 2** |
| PNG d’arsenal | **62** |
| Visuels liés / ressources auxiliaires | **53 / 9** |
| Octets natifs d’arsenal | **66 718 995** |
| PNG / études de corps conservés | **28 / 14**, inchangés |
| PNG / études actifs | **7 / 7**, inchangés |
| PNG / études archivés | **21 / 7**, inchangés |
| Couples morphologie-corpulence avec étude active | **5 / 17**, inchangés |
| Profils nommés servis / références PHG dédiées servies | **4 / 1**, inchangés |
| Études actives à quatre angles | **0** |

## Vérification

**188 tests distincts réussis dans 26 fichiers**, dans une passe commune sans échec, test ignoré ou annulation. Les entrées surveillées sont restées stables. Les 51 tests spécialisés de l’arsenal et les 39 tests ciblés du cadrage et de ses régressions se recoupent avec cette qualification et ne sont pas ajoutés au total.

Les tests de cadrage comprennent une régression avant/après, les rectangles complets transformés, les deux orientations, plusieurs dimensions, les modèles et leurs variantes, le second emplacement d’équipement, la visée, le redimensionnement et un cadre masqué. Le chemin de rendu par défaut reste couvert séparément du nouveau mode.

**19 parcours navigateur réussis** avec les composants React de production, le vrai sérialiseur et le rechargement de sauvegarde : aucune erreur JavaScript et aucune ressource manquante. Les 26 entrées surveillées sont restées stables pendant la passe finale de **97 574,889 ms**, exécutée avec Chromium **153.0.8010.0**. Le paquet externe utilisé pour lancer ce binaire reste séparé des dépendances du projet.

Le cadrage est mesuré **36 fois** : trois modèles — épée Bad Blood, lance Bad Blood et Net Gun PHG —, deux largeurs de fenêtre, trois largeurs de cadre et les deux orientations. Une comparaison supplémentaire vérifie que le mode précédent conserve son comportement et que le mode `contain` supprime la coupe sans modifier la tenue ou l’équipement. Trois contrôles de pixels vérifient aussi les canaux de couleur du canon d’épaule.

La capture comparative finale emploie la véritable ancienne taille de personnalisation `min(88%, 440px)`. L’ancien cadre montre le personnage entier avec la pointe de lance coupée ; le nouveau contient l’ensemble. Une première comparaison, trop grande pour représenter ce réglage historique, est conservée dans un dossier **intermédiaire** et ne sert pas de preuve finale. Les captures restent des preuves de composants : elles ne représentent pas une navigation complète dans `GameClient`.

**TypeScript ciblé : zéro diagnostic**, sur quatre racines sémantiques — `GameClient.tsx`, `HunterRigPreview.tsx`, le calcul de cadrage et le fixture navigateur — avec leurs vrais types importés. Le programme charge **1 565 fichiers du projet / 2 655 sources et déclarations** ; les contrôles de syntaxe et de configuration portent sur ce programme, mais les corps sémantiques de tous les sous-systèmes importés ne sont pas vérifiés. Les deux tentatives plus larges ont dépassé la mémoire disponible ; leurs résultats sont archivés et ne sont pas présentés comme des validations réussies.

Quatre manifestes JSON historiques absents du checkout partiel ont été restaurés exactement depuis la base, sans modifier leur contenu ou l’index. La passe finale utilise ces fichiers réels et des entrées stables. La résolution complémentaire contrôle **6 711 imports littéraux** : 6 368 résolus et 343 couverts par les déclarations CSS/images officielles déjà installées, sans import manquant. **ESLint : zéro erreur et zéro avertissement** sur `HunterRigPreview.tsx`, le calcul de cadrage et le nouveau test associé. Ce périmètre ne constitue pas un build complet de production.

Le constructeur de catalogue `--check` passe sur les **62 PNG d’arsenal**. L’audit global constate **89 anciens PNG sur 89 identiques à l’octet près**, soit 28 corps et 61 ressources d’arsenal. Les 28 anciennes lignes de corps, sept politiques, 61 lignes visuelles et 42 équipements sont profondément identiques à la base, avec leur ordre, identifiants, pivots et calibrations. Les 61 anciennes lignes de chaque inventaire sont également conservées.

Les dépendances verrouillées du projet restent inchangées. Les validations locales et les contrôles GitHub sur le commit publié sont rapportés séparément. La cible de publication reste la PR brouillon existante ; aucune fusion ni livraison de production n’est revendiquée.

## Preuves

- [Rapport consolidé LOT15](../production/customisation-lot15/verification.json)
- [Publication du LOT14 et contrôles associés](../production/customisation-lot15/lot14-publication.json)
- [Tests communs](../production/customisation-lot15/verification-tests.json)
- [Cadrage : portée et régressions](../production/customisation-lot15/preview-verification.json)
- [TypeScript : périmètre ciblé et fichiers résolus](../production/customisation-lot15/preview-typescript.json)
- [Résolution des imports réels](../production/customisation-lot15/preview-module-resolution.json)
- [Restauration exacte du checkout partiel](../production/customisation-lot15/preview-checkout-restoration.json)
- [Parcours navigateur](../production/customisation-lot15/browser/verification.json)
- [Comparaison des cadres](../production/customisation-lot15/browser/preview-framing-comparison.png)
- [Composition du Net Gun sur trois fonds](../production/customisation-lot15/browser/native-alpha-compositing.png)
- [Intégration du lance-filet](../production/produced-arsenal/lot15-integration-audit.json)
- [Revue artistique indépendante](../production/customisation-lot15/arsenal-independent-art-review.json)
- [Demandes de corps et refus](../production/customisation-lot15/body-generation.json)
- [Préservation historique](../production/customisation-lot15/preservation-audit.json)
- [Couverture des corps inchangée](../production/customisation-lot15/body-runtime-coverage.json)
- [Livraison LOT14 conservée](customisation-lot14-delivery.md)
