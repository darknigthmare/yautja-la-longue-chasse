# Dernières archives DLC et packs — 4 décembre 2026

Cette note décrit la livraison initiale publiée au commit `d63172b`.
La [continuation du même jour](CONTINUATION_20261204.md) documente le raccord
du contre Tracker, les cinq sources LOT08 et les preuves de compilation
obtenues après cette première qualification. Ses résultats sont séparés des
preuves historiques ci-dessous.

## Périmètre et choix des versions

Cette livraison complète la branche de consolidation
`codex/bible-consolidation-20261203` au commit
`15c78e760604a2af57b90310f29e41d69f6d9ea1`. Elle récupère les contenus manquants
des dernières archives trouvées et raccorde les lecteurs ou catalogues appropriés.
Les anciennes branches de DLC ne sont pas fusionnées intégralement : elles
contiennent des moteurs et fichiers antérieurs à la consolidation.

Les versions sont déterminées par le contenu des archives disponibles, leurs
manifestes et leurs empreintes. Un titre de branche n'est pas une livraison :
la branche Predator 2 nommée « v04 » contient au plus le paquet V0.3 ; aucune
archive V0.4 n'a été trouvée dans l'inventaire consulté. De même, le nom « v06 »
d'une branche AVP ne constitue pas un paquet V0.6 : la livraison disponible est
V0.5. Les anciennes archives déjà présentes dans l'historique ne sont pas
supprimées ni ajoutées à nouveau.

## Campagnes du Mausolée

| Campagne | Version du paquet | Sources | Raccord |
| --- | --- | --- | --- |
| Predator 1987 | 0.3.0 | Déjà extraites | Nouveau lecteur préparé |
| Predator 2 | 0.3.0 | 32 fichiers extraits | Nouveau lecteur préparé |
| Jim Hopper | 0.5.0 | 59 fichiers extraits | Nouveau lecteur préparé |
| AVP 2004 | 0.5.0 | Déjà extraites | Nouveau lecteur préparé |
| AVPR / Wolf | 0.7.0-candidate.1 | Déjà extraites | Nouveau lecteur préparé |
| The Predator 2018 | 0.5.0-candidate.1 | Déjà extraites | Nouveau lecteur préparé |
| Killer of Killers | 0.5.0 | 414 fichiers extraits | Nouvelle chronique et nouveau lecteur préparé |
| Prey | 0.6 | Déjà extraites | Raccord antérieur conservé et retesté |
| Badlands | Lecteur V0.2 reconstruit | Déjà présentes | Raccord antérieur conservé et retesté |

Les **505 fichiers** nouveaux des trois paquets manquants conservent les octets
des archives. [L'inventaire de provenance](qa/latest-film-extractions-20261204.json)
enregistre leurs tailles et empreintes. Les scripts historiques d'installation
pour Tantalus ne sont pas exécutés.

Le [catalogue](../app/game/data/archiveDlcCatalogue.json) pilote la préparation
des sept lecteurs sous `public/game/dlc/<id>/`. Ces sorties générées sont ignorées
par Git ; leurs sources, le catalogue et le générateur sont versionnés.
Le fichier `installed.json` est écrit après préparation. L'hôte contrôle sa
présence au chargement du Mausolée et à nouveau au lancement.

Le joueur doit satisfaire les conditions de galerie et de rang existantes.
Le retour au piédestal est enregistré avant l'ouverture de la modale. Chaque
lecteur utilise un espace de sauvegarde propre au DLC et au propriétaire de
la partie. Suspendre l'hôte arrête l'horloge, les animations, les timers et les
entrées du lecteur ; la reprise conserve le même iframe. Le bouton de retour
et `Alt + Échap` reviennent au Mausolée.

Les adaptations sont produites à la préparation : scripts inline externalisés,
handlers de Predator 2 convertis en actions déclarées, stockage et horloge
reliés à l'hôte. Le redimensionnement du canvas de Killer of Killers est différé
et ne réécrit ses dimensions que lorsqu'elles changent, pour supprimer sa boucle
`ResizeObserver`. Les originaux restent inchangés.

Les lecteurs gardent le statut **prototype récupéré**. Une installation, un
lancement ou une sauvegarde ne valide aucune victoire, aucun trophée canonique
ni la fidélité artistique complète de la campagne.

## THE PIT — 18 packs

La livraison `THE_PIT_DLC_V1_18_PACKS.zip` apporte les ressources manquantes de
18 packs. Le [dossier THE PIT](the-pit/README.md) décrit leur extraction et leur
raccord au moteur actuel. Les panoramas sont disponibles dans la collection
de stages ; les packs exposent 36 secteurs, 18 parcours et leurs défis.

Les combattants, rigs et recettes de combat actuels sont conservés. Les anciens
movesets du moteur V43 servent de sources documentaires. Les objets déjà
présents sont réutilisés par correspondance, sans recopier l'ancien moteur.

Les 54 défis sources sont conservés ; **53 sont compatibles avec les règles
actuelles**. Le défi historique de Tracker « Le gantelet attend » exige une
ancienne technique de contre qui n'existe plus dans son moveset actuel. Il
reste explicitement indisponible. Des blocages ordinaires ne sont pas comptés
comme cette technique. Les récompenses cosmétiques des défis valides sont
enregistrées séparément pour le propriétaire de la sauvegarde, sans modifier
la progression canonique.

## Le Serment des Trois Cendres

La dernière archive DLC, révision 3 du dépôt de fichiers, contient 263 fichiers :
116 étaient identiques, 32 remplacent leur version précédente et 115 sont
nouveaux. Aucun fichier propre au dépôt n'a été supprimé.

La mise à jour ajoute notamment les objets de terrain, les portraits et
l'inspection du biomask. Le composant d'entrée et la clé de sauvegarde v1
restent compatibles ; les contrats, chapitres terminés et verdicts existants
sont conservés. La livraison Sprites apporte 318 PNG sources. Ses 242 fichiers
de jeu déjà identiques à ceux du DLC sont réutilisés.

La [provenance Serment](../production/archive-recovery-20261204/serment-des-trois-cendres.json)
relie les sources aux atlas, frames et ressources du lecteur.

## Bibliothèque de sources — quatre packs, 378 fiches

Les deux dernières livraisons cumulatives complètent la bibliothèque existante
avec **238 PNG sélectionnés** : 88 pour Customisation LOT07 et 150 pour Homeworld
(marché, montures et chenils, 50 par famille).

La reprise du chantier a contrôlé les nouvelles livraisons : LOT06 est inclus
dans LOT07. Le ZIP LOT07 complet, ses 114 PNG et son empreinte publiée dans la
notice ont été vérifiés avant de figer la sélection. Les identifiants historiques
du filtre sont conservés pour ne pas casser les liens ; les libellés, les sources
et le reçu courant désignent bien LOT07.

Les variantes remplacées et les essais rejetés ne sont pas importés comme
contenu courant. Pour la main A du gantelet Feral, LOT07 retient explicitement
la révision R3 ; la révision R2 rejetée reste exclue. Deux corps
restent des références visuelles. Les images ne sont pas déclarées animées,
équipables ou liées à un PNJ si le paquet ne fournit pas ce raccord.

L'accès se fait par **Archives → Sprites**, avec les filtres Customisation et
Homeworld. Les [manifestes d'import](../production/archive-recovery-20261204/README.md)
décrivent les sélections, exclusions et empreintes.

La même bibliothèque reçoit **128 petits visuels du pack Galerie de trophées V1**
et **12 concepts statiques du pack Références THE PIT**. Ces derniers comprennent
dix PNG absents et deux déjà conservés dans les sources, désormais exposés au
lecteur. Les six sprites du Lot 2 étaient déjà présents et raccordés à leurs
identités `user-lot2` ; ils ne sont pas ajoutés à nouveau.

Ces quatre packs totalisent **378 fiches consultables**. Les trophées ne sont pas
attribués au joueur par l'import et les douze concepts ne créent pas de nouveaux
combattants. Les [preuves des références PIT](the-pit/reference-packs/source-map.json)
conservent leurs noms descriptifs, leurs limites et leurs correspondances.

## Catalogue des 100 humains

La version interne 2.0 de `Yautja_100_Humains_200_Images.zip` complète le catalogue
existant des fiches de conception du panneau du clan : **100 biographies et
200 PNG natifs**, dont 180 pixels sources absents et 20 déjà présents dans Git.
Les 452 membres de l'archive sont tracés ; 251 fichiers de métadonnées sont
conservés, et le HTML qui embarquait les mêmes images n'est pas recopié.

La recherche, les portraits, les vues en pied et l'ouverture à la taille native
sont raccordés au vrai panneau. Ces références statiques restent distinctes des
corps animés et des PNJ jouables. Le [reçu humain](../production/archive-recovery-20261204/human-concepts.json)
et sa recette navigateur documentent ce périmètre.

## Familles déjà présentes ou remplacées

Les compagnons, décalcomanies, clans et recettes, planètes/tribus, Xeno-Prime,
nurserie et les documents de Bible sont rapprochés des registres et versions
actuels. Les anciennes livraisons ne remplacent pas leurs successeurs.
Le [rapprochement Bible](../docs/bible/README.md) confirme que les 18 documents
de conception de son archive sont présents : onze identiques, sept ultérieurs.

Le catalogue de recherche recense 281 archives, dont des versions historiques
et des contenus d'autres projets. Cela ne signifie pas que 281 archives ont
été décompressées ni que chaque ancien pixel a été réaudité. Les preuves de
famille distinguent comparaison exacte des octets, présence dans un registre
actuel et remplacement documenté par une version ultérieure.

## RAR Badlands déjà présents

Les deux RAR pertinents, V14 et lot 14, ont été ouverts et comparés par contenu
au dépôt : **178 + 19 = 197 fichiers identiques**, dont 166 PNG. Les ressources
et leurs raccords existants sont conservés ; aucune copie supplémentaire des
mêmes pixels n'est ajoutée. Les ajouts V15 déjà présents ne sont pas remplacés
par la V14. Le [rapport de déduplication](qa/badlands-rar-deduplication-20261204.json)
donne les empreintes et chemins Git correspondants pour chaque membre.

## Préparation et plateformes

```sh
npm run dlc:prepare
```

L'orchestrateur prépare successivement Prey, les sept lecteurs d'archives et
les descripteurs des packs THE PIT. Il arrête la préparation si une étape
échoue. Les hooks de développement, de build local, de build desktop et le
pipeline de production l'appellent.

Avec `VERCEL=1`, seuls les packs THE PIT sont préparés. Les campagnes locales/PC
conservent leurs exclusions de déploiement. Badlands et le Serment conservent
leurs chemins de publication existants. La politique de sécurité desktop
autorise les neuf documents exacts de campagne dans le shell ; les scripts
des sept nouveaux lecteurs restent limités à `self`. Les exceptions de hashes
Badlands restent propres à son document.

## Vérification et limites

Les preuves consolidées et commandes reproductibles sont consignées dans
[le rapport de qualification](qa/integration-20261204.json).

Sur la sélection finale comprenant LOT07, **195 tests passent sans échec ni
test ignoré**. Les cinq groupes de recettes navigateur totalisent **42 contrôles
ciblés**, sans erreur remontée par leurs recettes. Le journal THE PIT porte
sur les erreurs JavaScript et ne constitue pas un relevé HTTP séparé. Les
rapports des campagnes et de THE
PIT conservent les empreintes exactes de leurs entrées ; Prey/Badlands a été
rejoué après la dernière modification du composant Mausolée.

- Les inventaires contrôlent les octets extraits, leurs empreintes et les
  correspondances de déduplication.
- Les tests comportementaux couvrent installation, accès au Mausolée,
  sauvegardes, règles et progression THE PIT, catalogues d'images et Serment.
- Chromium utilise le vrai composant Mausolée et les vrais lecteurs préparés,
  avec la politique CSP desktop : lancement, début de campagne par les commandes
  réelles, entrées clavier, pause/reprise, isolation du stockage, retour et
  rechargement. Les conditions de rang du harness sont synthétiques.
- Prey et Badlands sont retestés sur le composant final avec leurs lecteurs réels,
  leurs auteurs de sauvegarde, le retour au piédestal et le parcours clavier de
  la modale mobile. Ce serveur de recette n'envoie pas de CSP HTTP ; ce passage
  ne constitue pas un nouveau contrôle de la politique desktop.
- Le contrôle TypeScript porte sur les sous-systèmes modifiés et leurs imports.

Cette qualification ne couvre pas une victoire dans toutes les campagnes,
un build complet Next/Vinext, un exécutable Windows distribué, une mesure de
performance globale ou une certification artistique 1:1. Le contrôle TypeScript
global a dépassé la mémoire disponible ; les contrôles ciblés sont indiqués
séparément. Aucune mise en production ni fusion de la consolidation n'est
impliquée par ce rapport.
