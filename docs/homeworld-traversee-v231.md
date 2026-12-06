# Monde natal — Traversée libre V231

## But et périmètre

Cette livraison agrandit la géographie de la Traversée libre et lui donne des reliefs jouables, des paysages propres aux dix régions et des fichiers graphiques indépendants. Elle s’appuie sur la branche d’intégration `codex/bible-consolidation-20261203`, commit `15c78e760604a2af57b90310f29e41d69f6d9ea1`.

La superficie du monde passe de **12 000 × 9 000** à **96 000 × 72 000 unités** : huit fois la largeur et la hauteur, soit **64 fois la superficie totale**. Les vitesses, dimensions physiques des acteurs et rayons d’interaction ne sont pas multipliés par huit. Les dix identifiants régionaux et leurs portes restent les mêmes ; les coordonnées des portes sont adaptées au nouveau territoire.

Le changement concerne le parcours libre entre la capitale, les territoires et leurs points d’intérêt. Les scènes de village et leurs intérieurs conservent leurs propres contrats d’accès.

## Géographie construite

Le module `app/game/systems/homeworldTerrainV231.ts` contient :

- **60 secteurs nommés**, six par région, avec orientations, dénivellations et formes de terrasses variables.
- **422 formes de terrain déterministes** : 360 éléments principaux, 42 compléments locaux et 20 grandes structures reliant les secteurs.
- **100 itinéraires et approches** : dix routes depuis la capitale, dix liaisons de frontière, vingt accès aux lieux existants et soixante accès aux secteurs.
- Des rampes, terrasses, ponts ou gués dans chaque secteur, ainsi que des cours d’eau, ravins, failles, crêtes, bassins, fumerolles et coulées selon le biome.
- Des détails locaux déterministes dans des cellules de 512 unités. Le cache de détails conserve au maximum 384 cellules ; la géographie n’alloue aucune image à la taille du monde.

| Région | Exemples de paysages et de secteurs |
| --- | --- |
| Couronne Froide | Dents du glacier, failles, plateaux de givre, crevasses et crêtes |
| Chaîne des Orages | Aiguilles de basalte, cols, ravins, terrasses des paratonnerres |
| Côte des Léviathans | Arches de la marée, deltas, estuaires, falaises, lagunes et gués |
| Réserve Interdite | Arches de confinement, gorges, plateaux des gardiens et ruisseaux |
| Marais Luminescents | Confluences, îlots de racines, tourbières, vasques et chaussées |
| Jungle des Piliers | Arbres piliers, canopée, ravins, ruisseaux hauts et cascades |
| Désert de Verre | Dunes vitrifiées, aiguilles, canyons, mesas et fissures |
| Grottes Thermiques | Paliers de sources, cheminées, fumerolles, bassins et terrasses |
| Marches de Cendre | Coulées de lave, crêtes de scories, bras volcaniques et îlots de croûte |
| Ruines de la Première Cité | Terrasses, aqueduc brisé, cours effondrées, colonnes et acropole |

Les formes majeures sont composées à partir de règles et de placements déterministes ; elles ne sont pas présentées comme 422 illustrations uniques dessinées à la main. Les collisions et le rendu consultent la même géographie. Une crevasse, un bassin profond ou une crête arrête le passage ; les rampes assurent un changement d’altitude continu. Les approches sont dégagées et les ponts ou gués donnent un chemin praticable.

La lave, les fumerolles et la tourbière appliquent leurs effets sur leurs zones physiques. Le simple fait d’être dans une région volcanique ne remplace plus un contact avec sa lave. Les compagnons, patrouilles et adversaires terrestres utilisent un évitement local des obstacles. Il ne s’agit pas d’une recherche de chemin globale ; les adversaires volants conservent leur déplacement aérien.

## Présentation et commandes

Le Canvas occupe la surface disponible et suit les redimensionnements. Le relief est projeté avec une hauteur apparente ; les falaises ont une face visible, les objets sont triés selon leur profondeur au sol et le feuillage qui masque le joueur devient partiellement transparent.

| Commande | Fonction |
| --- | --- |
| Flèches ou ZQSD / WASD | Avancer, reculer et tourner |
| E ou Entrée | Interagir |
| Maj | Accélérer |
| Espace | Freiner |
| M | Ouvrir la carte des dix régions |
| Échap | Ouvrir ou fermer la pause |
| Carte → destination | Placer un repère de direction et de distance |
| Pause → caméra | Choisir une distance de vue |
| Plein écran | Étendre la scène lorsque le navigateur l’autorise |

Le repère guide le joueur sans le déplacer. Carte et pause suspendent la simulation et libèrent les commandes maintenues. Les fenêtres retiennent le focus clavier ; leur fermeture rend le focus au Canvas. La suspension externe de la scène et l’inactivité de la page restent prises en compte.

La carte est un atlas borné de 960 × 720 pixels, avec les limites régionales, les grands reliefs, les routes et les portes. Le chargement des images dépend des objets visibles ; le cache conserve au maximum 64 images.

## Production graphique

Les fichiers utilisables sont dans `public/game/homeworld/traversal-v231/`. Chaque nouveau sprite dispose d’un **PNG indépendant** avec transparence et d’un **WebP** de rendu limité à 1 024 pixels sur son grand côté. Les textures de surface remplissent leur tuile et sont opaques.

Le pack comprend vingt modules de paysage : crevasse de glace, crête basaltique, rochers côtiers, arche de réserve, îlot de racines, arbre pilier, aiguilles de verre, évent thermique, fissure de lave, obélisque ancien, pont, rampe, ruisseau, gué, cascade, canopée, champignons lumineux, îlot de lave refroidie, éboulis et balise cérémonielle.

Deux silhouettes de transport sont dérivées des références du dépôt : **Sand Skimmer** et **Kha’Rha**. Leur vue est zénithale, orientée au nord, avec un pivot central. Elles sont raccordées uniquement aux modèles correspondants. Ces silhouettes sont des poses fixes sans cavalier ; elles ne constituent pas des rigs animés.

Les dix textures matérielles ajoutent l’eau, la lave, le givre, le basalte, le sol forestier, la tourbe, le sable vitrifié, le sable côtier, le sol soufré et le pavement ancien. Elles sont appliquées aux surfaces géographiques ; les images d’objets ne sont pas transformées en textures par répétition de petits recadrages symétriques.

Les atlas natifs du jeune chasseur restent utilisés avec leurs rectangles de découpe, pivots et huit orientations. Le chien natif et sept silhouettes de faune déjà présentes sont raccordés aux identités disponibles. Les poses de faune statiques ne sont pas présentées comme de nouvelles animations.

### Fidélité et traçabilité

Les sources sont conservées dans `art-source/homeworld-traversal-v231/`, avec les prompts soumis, les empreintes SHA-256, les dimensions, les pivots, la provenance et les mesures de transparence. Les originaux ne sont pas repeints par un traitement automatique ; les formats de rendu sont produits par redimensionnement et encodage conventionnels.

Le statut artistique est **généré, intégré et vérifié techniquement**. Une revue visuelle automatisée des silhouettes et des captures a été effectuée. **Aucune validation artistique humaine ni certification canonique 1:1 n’est revendiquée.** Les régions sont des créations du jeu. Les deux transports reprennent leurs références du dépôt ; les nouveaux paysages suivent sa direction artistique de basalte, de métal usé et de végétation alien.

Les autres modèles de transport et les espèces dépourvues d’une identité graphique correspondante conservent leurs indicateurs. Cette livraison n’est donc pas un inventaire intégral de tous les rigs animés du catalogue de mobilité et du bestiaire.

## Compatibilité des parties

Les nouvelles traversées de l’interface créent explicitement `worldVersion: 231`. Les anciens relevés et états sans ce champ utilisent **V225**, avec l’ancienne géographie. Le rejeu suit la version enregistrée dans sa configuration. Le nom historique du composant et des fonctions est conservé pour éviter de modifier leurs consommateurs inutilement.

Les contrôles incluent un relevé de référence calculé depuis le code antérieur à V231, ainsi qu’un aller-retour JSON d’un relevé V231. Les identifiants de régions, de lieux et de modèles n’ont pas été renommés.

Le relevé garde sa limite historique de **30 minutes de simulation** et de **20 000 segments de commandes**. L’interface avertit deux minutes avant la limite de durée et termine le trajet avant de dépasser une capacité du relevé. Le retour enregistre donc un relevé encore valide. Les pauses ne consomment pas cette durée. Une nouvelle sortie peut ensuite être commencée depuis la capitale. Le rejeu du règlement reste synchrone ; la durée maximale n’a pas été étendue sans une refonte de ce traitement.

L’état et l’endurance initiaux d’une monture correspondent désormais à sa blessure et sa fatigue dans le registre, comme lors du rejeu. Une porte qui refuse l’accès ne règle plus le trajet avant sa décision ; maintenir la commande d’interaction ne peut donc pas répéter ce règlement via une porte fermée.

## Vérification et limites de validation

Les résultats détaillés et les commandes exécutées figurent dans `docs/qa/homeworld-traversee-v231.md`.

Le parcours d’essai existant dans `/dev` permet de choisir une région et l’un de ses six secteurs. Ces départs sont explicitement réservés à l’exercice et ne produisent pas de récompenses de campagne. La scène de vérification navigateur utilise le vrai composant et le vrai moteur ; elle ne remplace pas un build complet de production.

La vérification ne constitue ni une mesure de fréquence d’images sur appareils mobiles, ni une traversée manuelle exhaustive des 60 secteurs, ni une approbation visuelle humaine. Les commandes historiques du chien modifient encore son ordre local sans enregistrer ces changements dans le relevé compressé ; ce contrat préexistant reste distinct du nouveau terrain.
