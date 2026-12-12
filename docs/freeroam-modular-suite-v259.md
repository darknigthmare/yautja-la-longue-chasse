# Personnages modulaires — continuation V259

## Point de départ et publication

Le lot V258 est publié dans la [PR #318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318),
en brouillon. Son commit distant `0b0501ab772a92987fabbbb04f6afc0e0683654c`
possède exactement l’arbre `9f38ad417609d5817a5bafdc5be6bfd0fad2847e`
du commit local autorisé `e861bbe3f9e7ce389572aea2d01f2155584daee0`.
Le transfert par la connexion GitHub a conservé tous les octets du lot.

V259 poursuit ce même chantier. La branche de travail a également intégré
`main` au commit `47e43fe35612d761af98f25980b3b424db43290c`, sans chevauchement
avec les modifications V259 alors en cours. Les preuves V258 sont conservées
comme résultats de cette version ; les preuves courantes vont dans
`production/freeroam-continuation-v259/`.

## Genouillères réellement sélectionnables

Deux sources Jungle déjà archivées deviennent des choix indépendants dans
**Catalogue des pièces** et **Pièces → Genouillère**. Le joueur peut appliquer
la paire, choisir une étude pour un seul genou, ou retirer un côté. Le retrait
rétablit la pièce antérieure. Le plastron Boar et les autres propriétaires
d’apparence restent indépendants.

Le nouveau champ facultatif `appearance.kneeGuardsV259` suit les mêmes flux de
sauvegarde, tenues, modes et codes de partage que l’apparence. Les anciennes
sauvegardes ne sont pas modifiées pour remplir ce champ. Les identifiants
inconnus, les clés héritées et les côtés invalides sont ignorés.

Les calques suivent le frame final posé : chasse native/modulaire, aperçu,
monture et traversée. Leur échelle est uniforme et ne déforme pas le squelette.
Les repères natifs arrière ont été relus sur les sprites nus ; l’avant réutilise
les mesures de rotule existantes. L’option d’inspection sans armure supprime
aussi ces nouvelles plaques dans les aperçus qui proposent cette option.

Les images conservent leurs couleurs d’origine. La Forge l’indique et garde les
commandes de pigments disponibles seulement lorsque des pièces antérieures
peuvent encore les utiliser. Il n’existe pas de segmentation inventée en trois
zones de couleur pour ces deux sources.

Voir [jungle-knee-guards-v259.md](jungle-knee-guards-v259.md) pour les sources,
empreintes, positions et vérifications de persistance.

## Découpe des mains natives

La revue des captures a révélé un fragment de jambe dans le sprite de la main
avant, qui recouvrait la genouillère. Le défaut existait dans les six corps
natifs. La découpe partagée emploie maintenant un rectangle mesuré pour chaque
morphologie : 3 599 pixels de vraie main à alpha supérieur à zéro sont conservés,
et 1 981 pixels parasites du corps sont exclus du rendu. Le pouce séparé de la
Huntress et les pixels d’anticrénelage font partie des éléments conservés.

Le filet suit la même enveloppe de main. Son extension sous la main disparaît ;
les comptages de filet décrivent cette enveloppe et ne constituent pas une
certification anatomique de chaque pixel. Les douze images d’origine conservent
leurs empreintes. Le clipping Canvas et le polygone CSS couvrent les mêmes
pixels source ; aperçu, chasse et traversée réutilisent ce helper commun.

La mesure complète, les rectangles et les SHA-256 sont conservés dans
`production/freeroam-continuation-v259/native-hand-clips/measurements.json`.
Le diagnostic initial et les captures de comparaison sont dans `knee-depth-probe/`.

## Sources optionnelles et reprise

V258 avait vérifié le cas d’un ordinateur City sélectionné mais inactif.
La continuation a identifié un défaut différent : une source City **active**
en échec faisait tomber une barrière globale de chargement dans l’aperçu et
masquait aussi un plastron sain. La composition montée conservait également
une barrière commune pour le corps, la monture et ces équipements optionnels.

Le chargeur expose maintenant les images réellement décodées par URL et
chaque assemblage utilise sa propre disponibilité. Boar reste visible lorsque
City échoue. Chaque genou possède son propre groupe de disponibilité. Un
ordinateur ouvert peut utiliser son intérieur disponible même lorsque son
extérieur, inutile dans cette pose, est en panne ; la pose fermée conserve
alors le brassard précédent.

Une erreur DOM tardive retire uniquement sa source. Un changement de sélection
annule les opérations précédentes. Les images saines de la sélection courante
restent disponibles pendant une reprise. La reprise utilise les URL exactes,
avec les contrôles de décodage et de dimensions.

Sur monture, les passes éloignée, proche et de prise partagent les mêmes
résultats optionnels. Un seul bouton de reprise répare donc aussi une pièce
dessinée dans la passe éloignée. Le chargement indispensable du corps,
de la monture et de leurs autres accessoires conserve son contrat existant.

## Équipements attachés et armes rangées

La règle de portage monté réutilise désormais la classification existante de
la chasse. Le bouclier Feral ne se dessine plus à la fois sur son poignet et
comme deuxième objet à la hanche. Le même contrôle couvre le brassard armé,
le bras articulé et le drone : leur propriétaire de rendu reste celui de leur
fonction. Une véritable arme de main, dont le combistick City testé, conserve
son rangement et sa place.

Voir [mounted-equipment-ownership-v259.md](mounted-equipment-ownership-v259.md).

## Correction du suivi du canon City

La recherche a retrouvé le canon `city-plasma-caster`, son master et ses deux
parties dans les objets Git existants. Le manque concernait son entrée de
personnalisation officielle. V259 ajoute `city-plasma-caster-reference`, qui
réutilise le modèle et les règles de gameplay existants. Le canon Jungle et
la référence d’explosion City restent des identités distinctes.

Le constat V258 « canon City dédié à produire » était donc trop large. Le
**support articulé City spécifique** reste absent ; le raccord de catalogue
ne prétend pas l’avoir produit. La provenance du canon conservé est le
catalogue Sideshow de la réplique Hollywood Collectibles Group, avec son
statut de référence secondaire et de fidélité artistique à valider.

Voir [official-city-caster-v259.md](official-city-caster-v259.md).

## Catalogue courant et archives

| Indicateur | V259 |
| --- | ---: |
| Références officielles uniques | 407 |
| Références reliées à l’arsenal | 48 |
| Références officielles à illustrer ou relier | 243 |
| Sources de genouillères archivées, raccordées séparément | 2 |

L’ajout de la référence City augmente le catalogue et les raccords d’arsenal
d’une unité. Les deux genouillères sont suivies séparément : elles n’étaient
pas des lignes parmi les 406 références initiales. Le compteur de 243 n’est
donc pas décrémenté artificiellement par ces travaux.

Commande d’export :

```sh
node scripts/audit-modular-recovery-v258.mjs --version=259
```

Le dossier `production/freeroam-continuation-v259/catalogue/` contient le CSV
complet, les totaux JSON, la liste des références restantes et
`archive-equipment.json` pour les deux sources raccordées. Les anciens textes
du catalogue restent nommés `noteHistorique` ; `status` décrit le raccord actuel.

## Vérification et limites

Les commandes exactes, résultats et périmètres figurent dans
`production/freeroam-continuation-v259/verification/`.
Le premier bilan Node couvre **248 contrôles** dans 32 fichiers : 245 réussites lors du
premier lancement et trois contrôles de sources résolus par une reprise ciblée
de 23 tests après restauration exacte des PNG absents du checkout partiel.
Après la correction des mains natives, 37 contrôles passent dans six fichiers :
trois nouveaux contrôles de pixels, trois contrôles historiques de tête/découpe,
et 31 régressions déjà comptées. Le bilan consolidé couvre donc **254 contrôles
distincts dans 34 fichiers**. Le reçu distingue ces exécutions et leurs recouvrements.
Le TypeScript ciblé passe après le dernier changement runtime. ESLint couvre
les **33 fichiers JavaScript/TypeScript modifiés**, avec zéro erreur et quatre
avertissements existants ; le bilan et son complément final sont conservés
avec les listes exactes de fichiers.
Les matrices de domaine sont dans `knee-guards/` et `mounted-ownership/`.
La recette de disponibilité et d’interaction se lance avec
`node scripts/qa-equipment-readiness-v259.mjs` et ses options documentées dans
le script. Les premiers échecs de recette restent conservés avec leur cause.

Les recettes finales navigateur passent après la correction de la main :
**12/12** scénarios de disponibilité, reprise et interaction dans la Forge,
et **9/9** régressions d’équipements officiels. Les 21 captures, les empreintes
du code et la revue visuelle sont conservées. Aucune erreur JavaScript,
ressource manquante inattendue ou modification de source pendant ces recettes
n’a été relevée. Le contrôle DOM observe le clip actif de la main et du filet ;
la capture finale montre la plaque dégagée avec la main conservée.

Les tests de géométrie des genouillères couvrent 2 848 frames et 5 696 calques
sur six corps natifs et 83 variantes modulaires. Cette mesure de raccord
reste distincte de l’inspection visuelle des captures et de la certification
artistique. Les images restent `generated-unvalidated` et
`not-certified-1-to-1`.

Le véritable corps Assassin, les nouvelles vues Canopy, les trois postes
utilitaires et le support City restent ouverts. La continuation ne revendique
ni un parcours complet de campagne ni une publication sur le site de production.

## Relecture culturelle

Référence : les études Jungle et le canon City identifiés dans leurs manifestes.
Point de vue : le chasseur équipe sa protection et son matériel dans la Forge.
Choix individuel : chaque genou et l’apparence du canon peuvent être choisis
indépendamment des autres pièces. Geste lisible : protection suivant la jambe,
équipement restant à son point de fixation et arme réellement rangée conservée.
Conséquence : personnalisation cosmétique et représentation cohérente, sans
nouveau rite, déblocage de campagne ou bonus d’armure implicite.
