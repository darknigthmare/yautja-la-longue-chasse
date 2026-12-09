# Molosses — mouvement et poses V4

## Problèmes corrigés

Le renderer V1 alternait les deux dessins de marche avec `state.elapsed * 8`.
Le temps écoulé choisissait donc une pose même quand le corps était bloqué par
la géométrie ou la laisse. Chaque dessin était aussi ramené indépendamment à
54 unités de hauteur visible : un dessin plus bas grossissait par rapport au
repos. Le pivot du manifeste générique était le centre de la boîte alpha ; il
ne représentait pas un contact des pieds au sol.

`huntHoundMotionV4.ts` suit maintenant les positions finales du corps. Le
renderer conserve une échelle commune à chaque identité et accepte une
inscription mesurée du sol et du collier pour chaque nouveau dessin. Les
images 2010 et 2018 restent deux familles distinctes, sans emprunt de corps.

## Mouvement réel et priorité des poses

`stepHuntHoundMotionV4(previous, sample)` reçoit l'identité individuelle, la
position finale, le pas de simulation et l'état de mort/incapacité. L'appel
doit se faire après le déplacement, les contraintes de laisse et les dégâts.
L'état retourné contient la distance parcourue, la vitesse mesurée et le
dernier état de mouvement. C'est un état de présentation éphémère, à recréer
au début d'une chasse ou d'une scène restaurée.

Une pose de marche correspond à 36 unités parcourues ; les deux dessins
forment un cycle de 72 unités. La direction peut changer sans annuler le
chemin parcouru. Une position immobile n'avance aucune pose. La vitesse
minimale est de 4 unités/seconde pour ignorer les corrections infimes. Un
placement discontinu, un pas supérieur à 0,25 seconde ou un déplacement
impliquant plus de 480 unités/seconde rebascule sur une origine propre, sans
compter ce déplacement comme une marche. Ces valeurs sont des réglages de
présentation, sans effet sur la vitesse du gameplay.

La pause garde la distance et la pose en cours. Un décès reste terminal dans
ce même état individuel, même si un appel tardif fournit encore un indicateur
vivant. Une nouvelle identité individuelle réinitialise cet état. La blessure
seule ne constitue pas une incapacité : le rappel d'un animal blessé peut
encore produire une marche.

`huntHoundPoseV4` applique cette priorité : mort, incapacité explicite,
morsure, déplacement réel, pistage immobile, alerte, repos. Les états de piste
`seeking`, `following` et `sniffing` utilisent le museau au sol quand le corps
est arrêté. Pendant la progression réelle, les dessins de marche restent
utilisés. `lost` et `blocked` utilisent l'alerte à l'arrêt.

## Contrat des dessins

Les suffixes sont identiques dans les familles `tracker-hound-2010` et
`assassin-hound-2018`. La seconde reste liée à l'identité de compagnon
historique `user-preddog-2018`.

| Suffixe | État visuel | Règle de disponibilité |
| --- | --- | --- |
| `idle-right` | Repos | Repli dans la même famille. |
| `stride-a-right`, `stride-b-right` | Déplacement | Les deux vrais dessins doivent être disponibles et la distance explicite doit être fournie. |
| `bite-right` | Morsure | Dessin dédié, sinon repos. |
| `sniff-right` | Pistage immobile | Dessin dédié, sinon repos. |
| `alert-right` | Recherche perdue ou bloquée | Dessin dédié, sinon repos. |
| `down-right` | Incapacité ou décès | Dessin statique dédié ; aucune reprise de la marche. |

Le tableau décrit le contrat. Les images effectivement produites sont
énumérées dans `huntSupportArtV1.json` et
`hound-motion-art-provenance-v4.json`. Une entrée attendue dans le tableau
n'est pas une preuve de livraison. Chaque pose V4 est un PNG distinct ; le
miroir gauche reste une transformation d'affichage. Aucune interpolation,
déformation ou recoloration n'est comptée comme une image supplémentaire.

L'absence d'une pose `down` conserve la bascule historique du repos de la
même identité, explicitement un repli. Quand `down` est disponible, aucune
rotation de cadavre supplémentaire ne lui est appliquée. Une image absente
ne devient jamais une pose prise sur l'autre animal.

## Échelle et collier

L'état de dessin reçoit `gaitDistance`; `clockSeconds` est encore accepté
pour les anciens appels, mais n'a plus d'effet sur la marche. Sans distance
valide, une demande de marche reste au repos.

Les anciens dessins partagent l'échelle du repos de leur propre famille,
avec une correction du facteur de résolution de la toile. Les nouvelles
poses portent `houndFrameV4` :

```json
{
  "referenceHeight": 854,
  "groundPivot": { "x": 894, "y": 843 },
  "collar": { "x": 1260, "y": 510 }
}
```

Ces valeurs sont exprimées en pixels de l'image source. L'exemple correspond
au dessin 2010 en pistage intégré dans ce lot. L'échelle vaut
`54 / referenceHeight`. Le rectangle alpha est dessiné autour de
`groundPivot`; le socket du collier suit exactement la même échelle, le même
miroir et, pour le repli historique de décès seulement, la même rotation.
Les teintes personnalisées utilisent ce même placement, sans revenir à un
redimensionnement indépendant de la posture.

`huntHoundCollarMetadataOffsetV4(catalogueId, state)` fournit le socket sans
consulter le chargement asynchrone des images. La simulation physique et le
dessin de chaîne doivent utiliser cette même fonction : l'arrivée tardive
d'un PNG ne déplace pas l'extrémité de la laisse. Le corps peut encore afficher
temporairement le repos tant que son nouveau PNG charge. Le helper avec
banque `huntHoundCollarOffsetV4` reste disponible pour examiner la géométrie
du bitmap effectivement prêt, mais ne doit pas décider la physique.

L'angle facultatif `houndFrameV4.collarRotation` oriente la bande de collier
autour de son anneau, sans déplacer l'attache physique. Les deux poses au sol
utilisent `-0.18` radian dans leur vue native droite. Le réglage historique
`-0.95` reste utilisé dans les autres cas et chez les compagnons originaux.
Le helper `huntHoundCollarRotationV4` applique le miroir ; son résultat est le
sixième argument facultatif de `drawHoundLeashV1`. Le contrôle visuel a révélé
que l'ancien angle faisait descendre la bande sous le sol dans la nouvelle
posture couchée. Le réglage plus horizontal corrige ce placement.

Les bornes alpha sont mesurées à un seuil supérieur à 8. Les contacts au sol
proviennent des pixels visibles ; les sockets de cou sont des placements
de travail inspectés dans l'image. Le statut reste
`generated-unvalidated` : ces mesures techniques ne valent pas validation
artistique ni certification canonique 1:1.

## Import et vérification

`scripts/import-hound-motion-art-v4.mjs` lit les PNG générés, mesure leurs
dimensions et bornes, puis copie les octets tels quels. Il ne réalise aucun
traitement raster. Il préserve toutes les autres entrées du manifeste et
consigne l'empreinte du repos de la même identité utilisé comme référence.
Les prompts reçus sont copiés dans la provenance, sans les reconstituer.

Les tests ciblés de `hunt-hound-motion-v4.test.mjs` couvrent un même parcours
à 15, 30, 60 et 144 Hz, les blocages, les pauses, les changements de direction,
les placements, les données invalides, la mort terminale et la priorité des
poses. `hunt-hound-art-v1.test.mjs` utilise des métadonnées synthétiques pour
vérifier le repli, l'isolation des identités, le dimensionnement, les sockets,
les teintes et une résolution de source doublée. Ces tests de logique ne
prouvent pas la qualité de l'image ni le raccordement final dans le canvas.

Le guide local de développement et la documentation locale Next ont été lus.
Les références externes épinglées `custom-engines` et `create-game-assets`
étaient indisponibles via l'outil de consultation pendant ce travail ; elles
ne sont donc pas présentées comme lues.

### Résultats du contrôle du 8 décembre 2026

Les six dessins V4 sont livrés en PNG séparés de 1774 × 887 pixels. Les
empreintes correspondent aux sources générées copiées sans modification.
Leurs rectangles alpha à seuil 8 ne touchent aucun bord de la toile. Les six
prompts et leurs références exactes sont conservés dans
`hound-motion-imagegen-requests-v4.json`, avec un registre d'intégration dans
`hound-motion-art-provenance-v4.json`.

La fixture `scripts/qa-hound-motion-v4.mjs` a réussi dans Chromium avec
32 dessins natifs, 11 actions sur les boutons et 17 PNG vérifiés. Elle
présente les deux animaux dans huit états et dans les deux directions. Le
parcours clique effectivement marche A, marche B, pistage immobile, piste
bloquée, miroir, incapacité, mort, reprise tardive d'ordre et nouveau scénario.
Le rappel d'un ordre vivant après la mort conserve la pose au sol et la même
distance parcourue. À chaque action, le socket affiché et l'extrémité physique
de la chaîne sont égaux, avec 24 maillons et aucune ressource manquante.

Les captures `hound-motion-v4-native.png`, `hound-motion-v4-down.png`,
`hound-motion-v4-down-left.png` et `hound-motion-v4-alert-left.png` ont été
inspectées. Les pieds restent au sol, les postures basses gardent leur taille
anatomique et les bandes de collier des poses couchées restent au-dessus du
sol dans les deux directions. Les franges de couleur visibles dans l'aperçu
brut de l'alerte 2010 ne deviennent pas des bandes vives dans ce compositing
à l'échelle de jeu sur les fonds clair et sombre. Une partie des pixels
colorés diagnostiqués avait un alpha de 1/255 ; aucun pixel n'a été retouché.

Le rapport machine est `hound-motion-v4-browser-qa.json`. Il s'agit du
renderer et de la chaîne réels dans une fixture isolée ; ces résultats ne
prouvent pas le parcours de chasse complet, le framerate d'une campagne ou
la fidélité artistique et canonique des modèles.
