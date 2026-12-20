# SPEE 10 · Faune de la Terre continue

## Observer une piste

À pied, suivre les deux pointes des sabots vers l’avant de la piste. L’alternance gauche et droite vient des déplacements passés du groupe. Les gardes du sanglier laissent deux petites marques supplémentaires à l’arrière. La marque rétrécit à mesure que le signal fourni par la simulation baisse. Elle épouse la pente locale sans déformer le terrain. La lecture fine se fait en vision ordinaire.

Une empreinte de loup se reconnaît au coussinet large et aux quatre doigts. Les griffes des deux doigts du milieu pointent dans le sens de la marche. Le gabarit de l’animal influe sur la taille des marques. L’effacement se traduit aussi par une réduction de taille. Pour distinguer un jeune sur le terrain, recouper la piste avec la silhouette visible.

Le passage en thermique conserve le relief devant les animaux. Le thorax ressort en jaune ou en orange, les extrémités en orange, les cornes et les sabots en rouge sombre. L’isolation du renne atténue le contraste du tronc par rapport à celui de la gazelle. Les poils de garde du loup s’éclaircissent en hiver et sa signature thermique baisse progressivement. La saison s’inverse au sud de l’équateur et cet effet disparaît aux basses latitudes. Les empreintes restent froides. Ces couleurs guident la lecture de la scène et ne constituent pas une mesure de température.

## Six silhouettes

| Espèce | Repères visibles de près |
| --- | --- |
| Cerf | Long cou, bois ramifiés, taches claires sur les flancs du jeune |
| Renne | Poitrail profond, cou pâle, extrémités des bois aplaties |
| Bouquetin | Corps compact, barbiche, cornes épaisses recourbées vers le dos |
| Gazelle | Membres fins, cornes en lyre, bande latérale et masque contrastés |
| Sanglier | Garrot haut, groin large, défenses, pattes courtes, rayures du marcassin |
| Loup | Museau effilé, joues claires, pavillons pointus, iris ambrés, queue en brosse |

[Le cycle de vie](../../app/game/spee/planetLife.ts) fournit l’âge relatif et la taille des jeunes. Le corps s’allonge au fil de la croissance et la tête devient proportionnellement moins volumineuse. Les jeunes restent dépourvus de ramure adulte, de grandes cornes ou de défenses. Un petit adulte conserve ses attributs. La parade redresse l’encolure, gonfle le poitrail, accentue le mouvement latéral de la tête et relève la queue. Les dimensions et le pelage sont des choix de représentation. Les modèles procéduraux restent stylisés. La distribution par milieu est une hypothèse de jeu et ne documente pas la présence réelle de ces espèces.

## Lire l’approche du loup

Quand le loup approche sa proie, les épaules descendent et les pattes se posent près du sol. Le regard suit le cap de la proie présente dans la simulation locale, dans les limites du mouvement du cou. Le trot synchronise les diagonales. Au galop, les membres s’étendent, les oreilles se rabattent, la mâchoire s’ouvre et la queue remonte pour équilibrer la course. Lors du repas, la tête descend vers le sol et les mâchoires bougent. La scène reste sans représentation de blessure. Le loup chasse les ongulés et ne cible pas le pilote.

## Passage de la simulation au rendu

[PlanetEcology](../../app/game/spee/planetEcology.ts) détermine les individus, le milieu, les réactions et la durée des pistes. [PlanetView](../../app/game/spee/PlanetView.ts) transmet cette même image de la simulation à [PlanetFauna](../../app/game/spee/PlanetFauna.ts). Le rendu laisse les données de mission et la sauvegarde intactes. L’animal d’exercice des [sites de surface](ambiances.md) conserve son propre système.

Les positions partent des coordonnées géodésiques WGS84 et de l’altitude du sol en mètres. Les matrices passent dans le repère tangent mobile avant envoi au GPU. Un cap nul regarde vers le nord. La pente provient d’échantillons du même relief sous les épaules, les hanches, chaque sabot et le museau. Les empreintes réutilisent leur orientation entre deux images. Un nouveau relevé du relief, un changement de coordonnées ou un nouveau tri des marques entraîne un recalcul.

Chaque animal visible conserve sa phase de foulée. La vitesse, le gabarit et la durée d’appui règlent la cadence. Le pas décale les quatre membres, la fuite rapproche les appuis par paire. Le cou et le crâne passent progressivement du broutage à la vigilance. Les oreilles, la queue et la respiration ont un décalage propre à l’individu. Les appuis et les ombres de contact restent approximatifs sur une rupture de pente. Le cycle visuel repart après une longue interruption ou une sortie du champ de simulation.

## Budget de scène

- Cinq lots instanciés regroupent les troncs, volumes articulés, segments, empreintes et ombres de contact. La vision thermique désactive le dernier lot. Le crâne du loup emploie un sixième lot uniquement en présence de loups.
- Au plus 24 animaux et 100 traces. Cent traces de sanglier demandent 400 marques et cent pattes de loup en demandent 700.
- Détails du visage et des appuis à moins de 24 m. Articulations simplifiées au-delà de 48 m. Arrêt à 240 m de distance oblique ou de hauteur au-dessus du terrain.
- Empreintes à pied, à moins de 18 m de distance horizontale et de 12 m de hauteur. La portée d’observation dépend de la simulation et de la visée.
- Les buffers sont réutilisés. La fermeture de la vue libère les instances, les géométries, les matériaux et les poses.

## Vérification

Sous Node 24, depuis la racine du dépôt, exécuter `node --test --test-isolation=none tests/spee-planet-fauna.test.mjs`. Treize essais contrôlent le repère géodésique et l’échelle, les six morphologies, les allures et la pause, les pistes, la saison des deux hémisphères, le changement de vision, les parades, la croissance, la poursuite au Yukon et la libération des ressources.

### Rencontre à Yukon Flats

Le banc Chromium 154 hors réseau a chargé les textures locales et rendu la vue de terrain en 840 × 460. Pour chaque observation, la caméra est à pied, en première personne, camouflage actif, temps figé et sans historique d’alerte. Les coordonnées sont celles de l’observateur. Les individus proviennent de la simulation. Les trois vues de mars en journée suivent une autre chasse que les deux vues thermiques du lendemain. L’approche d’un observateur pendant la partie peut modifier le déroulement.

| Date et heure UTC en 2026 | Latitude et longitude en degrés | Cap et inclinaison en degrés | Contrôle visuel |
| --- | --- | --- | --- |
| 19 mars à 22 h 00 min 17 s | 66,7299175 et −145,9004004 | 322,51 et −30,65 | Approche basse du loup |
| 19 mars à 22 h 00 min 32,6 s | 66,7299732 et −145,8995541 | 335,32 et −27,22 | Poursuite de jour |
| 19 mars à 22 h 00 min 35 s | 66,7299936 et −145,9000072 | 89,91 et −64,76 | Pattes et griffes |
| 20 mars à 13 h 00 min 35,24 s | 66,7299721 et −145,8992951 | 359,95 et −18,48 | Loup et jeune renne en fuite, vue thermique |
| 20 mars à 13 h 00 min 37,2 s | 66,7299820 et −145,8991655 | 14,85 et −25,46 | Loup tête basse après la poursuite, vue thermique |
| 19 juin à 22 h | 66,9560291 et −145,9025483 | 244,17 et −9,09 | Jeune renne et adulte sur l’aire estivale |

Un banc graphique distinct a rapproché artificiellement les six modèles pour comparer les silhouettes. Aucun de ces cadrages ne mesure le débit d’images en partie ou sur téléphone.

### Coût du rendu

Le contrôle CPU de `PlanetFauna.update` sous Node 24.19 a utilisé un cas artificiel de 24 loups proches en poursuite et 100 empreintes de loup. Après 50 passages de chauffe, chaque série a porté sur 300 mesures sur machine partagée.

| Ordre des empreintes | Médiane | 95e centile | Maximum |
| --- | --- | --- | --- |
| Stable | 1,12 ms | 1,78 ms | 38,05 ms |
| Inversé à chaque passage | 0,98 ms | 1,91 ms | 19,81 ms |

Les charges concurrentes rendent les mesures variables. Ces chiffres excluent la simulation, le chargement du terrain et le dessin GPU.

### Repères antérieurs

Le banc SPEE 9 documentait aussi les points d’observation suivants au 20 mars 2026 à 13 h UTC. Les groupes et leur composition évoluent avec la simulation.

| Repère | Latitude et longitude en degrés | Cap et inclinaison en degrés | Contrôle visuel |
| --- | --- | --- | --- |
| Léman | 46,4105732 et 6,5317290 | 206,38 et −7,28 | Cerf de profil et pistes dans une prairie, vues ordinaire et thermique |
| Sahara | 24,3001761 et 9,4997467 | 338,36 et −14,57 | Gazelles de plusieurs tailles, vues ordinaire et thermique |
| Seine | 48,8599639 et 2,3500440 | 257,23 et −56,13 | Alternance des marques au sol |
