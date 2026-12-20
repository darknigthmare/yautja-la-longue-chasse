# SPEE 9 · Faune de la Terre continue

## Observer une piste

À pied, suivre les deux pointes des sabots vers l’avant de la piste. L’alternance gauche et droite vient des déplacements passés du groupe. Les gardes du sanglier laissent deux petites marques supplémentaires à l’arrière. La marque rétrécit à mesure que le signal fourni par la simulation baisse. Elle épouse la pente locale sans déformer le terrain. La lecture fine se fait en vision ordinaire.

Le passage en thermique conserve le relief devant les animaux. Le thorax ressort en jaune, les extrémités en orange, les cornes et les sabots en rouge sombre. L’isolation du renne atténue le contraste du tronc par rapport à celui de la gazelle. Les empreintes restent froides. Ces couleurs guident la lecture de la scène et ne constituent pas une mesure de température.

## Cinq silhouettes

| Espèce | Repères visibles de près |
| --- | --- |
| Cerf | Long cou, bois ramifiés, taches claires sur les flancs du jeune |
| Renne | Poitrail profond, cou pâle, extrémités des bois aplaties |
| Bouquetin | Corps compact, barbiche, cornes épaisses recourbées vers le dos |
| Gazelle | Membres fins, cornes en lyre, bande latérale et masque contrastés |
| Sanglier | Garrot haut, groin large, défenses, pattes courtes |

Le dernier individu d’un groupe a une échelle réduite et porte la silhouette d’un jeune sans ramure adulte. Les dimensions et le pelage sont des choix de représentation. Les modèles procéduraux restent stylisés. La distribution par milieu est une hypothèse de jeu et ne documente pas la présence réelle de ces espèces.

## Passage de la simulation au rendu

[PlanetEcology](../../app/game/spee/planetEcology.ts) détermine les individus, le milieu, les réactions et la durée des pistes. [PlanetView](../../app/game/spee/PlanetView.ts) transmet cette même image de la simulation à [PlanetFauna](../../app/game/spee/PlanetFauna.ts). Le rendu laisse les données de mission et la sauvegarde intactes. L’animal d’exercice des [sites de surface](ambiances.md) conserve son propre système.

Les positions partent des coordonnées géodésiques WGS84 et de l’altitude du sol en mètres. Les matrices passent dans le repère tangent mobile avant envoi au GPU. Un cap nul regarde vers le nord. La pente provient d’échantillons du même relief sous les épaules, les hanches, chaque sabot et le museau. Les empreintes réutilisent leur orientation entre deux images. Un nouveau relevé du relief, un changement de coordonnées ou un nouveau tri des marques entraîne un recalcul.

Chaque animal visible conserve sa phase de foulée. La vitesse, le gabarit et la durée d’appui règlent la cadence. Le pas décale les quatre membres, la fuite rapproche les appuis par paire. Le cou et le crâne passent progressivement du broutage à la vigilance. Les oreilles, la queue et la respiration ont un décalage propre à l’individu. Les appuis et les ombres de contact restent approximatifs sur une rupture de pente. Le cycle visuel repart après une longue interruption ou une sortie du champ de simulation.

## Budget de scène

- Cinq lots instanciés regroupent les troncs, volumes articulés, segments, empreintes et ombres de contact. La vision thermique désactive le dernier lot.
- Au plus 24 animaux et 100 traces, soit jusqu’à 400 marques de sabots et gardes.
- Détails du visage et des appuis à moins de 24 m. Articulations simplifiées au-delà de 48 m. Arrêt à 240 m de distance oblique ou de hauteur au-dessus du terrain.
- Empreintes à pied, à moins de 18 m de distance horizontale et de 12 m de hauteur. La portée d’observation dépend de la simulation et de la visée.
- Les buffers sont réutilisés. La fermeture de la vue libère les instances, les géométries, les matériaux et les poses.

## Vérification

Sous Node 24, depuis la racine du dépôt, exécuter `node --test --test-isolation=none tests/spee-planet-fauna.test.mjs`. Huit essais contrôlent le repère géodésique et l’échelle, les cinq morphologies, les allures et la pause, les pistes, le changement de vision, le déplacement de l’origine, la liaison avec la simulation et la libération des ressources.

Pour la revue graphique, le banc Chromium 154 hors réseau a chargé les textures locales et rendu la vue de terrain en 840 × 460. La caméra est à pied, en première personne, camouflage actif, au 20 mars 2026 à 13 h UTC, temps figé et sans historique d’alerte. Les coordonnées sont celles de l’observateur. Une autre date ou un autre historique déplace les groupes.

| Repère | Latitude et longitude en degrés | Cap et inclinaison en degrés | Contrôle visuel |
| --- | --- | --- | --- |
| Léman | 46,4105732 et 6,5317290 | 206,38 et −7,28 | Cerf de profil et pistes dans une prairie, vues ordinaire et thermique |
| Sahara | 24,3001761 et 9,4997467 | 338,36 et −14,57 | Gazelles adultes et jeunes, vues ordinaire et thermique |
| Seine | 48,8599639 et 2,3500440 | 257,23 et −56,13 | Alternance des marques au sol |

Un banc graphique distinct a rapproché artificiellement les cinq modèles pour comparer les silhouettes. Aucun de ces cadrages ne mesure le débit d’images en partie ou sur téléphone.

Le contrôle CPU de `PlanetFauna.update` sous Node 24.19 a utilisé 24 animaux proches en marche et 100 traces de sanglier, 50 passages de chauffe puis 300 mesures par série sur une machine partagée. Avec l’ordre des traces stable, la médiane observée atteint 1,03 ms et le 95e centile 7,62 ms. Avec l’ordre inversé à chaque passage, la médiane atteint 1,30 ms et le 95e centile 1,92 ms. Les charges concurrentes rendent les centiles variables. Ces mesures excluent la simulation, le chargement du terrain et le dessin GPU.
