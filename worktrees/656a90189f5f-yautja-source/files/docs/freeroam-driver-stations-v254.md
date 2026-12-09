# V254 — postes séparés et harnais du Canopy

## Point de départ et contrats

La continuation part de `f42716b0187e5d555828020953809e407c070e6e` (V253).
Le [bilan V253](freeroam-driver-stations-v253.md) conservait quatre transports sans poste de conduite
identifiable et signalait que le Canopy présentait une nacelle rigide à la place du harnais attendu.
Les cinq PNG d’origine ont été ouverts séparément et leurs SHA-256 vérifiés avant la rédaction
des [briefs d’édition](../production/freeroam-continuation-v254/driver-stations/art-edit-briefs.json).

Les fichiers autoritaires de la bible sont
[11–20](../app/game/systems/mobility/catalogue-source/11-20.json) et
[21–30](../app/game/systems/mobility/catalogue-source/21-30.json).

| Transport | Équipage conservé | Espace distinct requis |
|---|---|---|
| Skiff de déploiement | 1 pilote et 6 chasseurs | Septième poste de pilotage devant les six places de passagers ; allée et accès arrière. |
| Grand Trophy Hauler | 1 pilote et 2 opérateurs | Poste de conduite sur le nez, hors volume suspendu ; deux espaces de treuil et plateforme de charge. |
| Forge mobile de clan | 1 conducteur et 2 artisans | Pod frontal isolé de l’atelier ; dégagement du bras articulé, deux postes de travail. |
| Sled du voleur de trophées | 1 pilote | Poste bas devant la cage, entre les racines des deux pinces, hors espace de cargaison. |
| Canopy Glider | 1 pilote | Harnais assis suspendu sous les racines des deux ailes, prises et étriers reliés. |

Ces espaces décrivent la composition du dessin. Ils n’ajoutent aucun équipier simulé, état de passager,
itinéraire cinématique, capacité de transport active ni droit de possession. Les règles de conduite,
collisions, acquisition et sauvegarde restent celles du catalogue et de leurs systèmes existants.

## Révisions des images

Chaque révision est une édition générée d’un PNG identifié, enregistrée à un nouveau chemin. Les sources
d’origine, leurs ID et leurs octets restent conservés. Une image générée garde l’état
`generated-unvalidated` ; une inspection technique ou une composition Canvas ne constitue pas la
validation humaine réservée par le contrat artistique du projet.

Les cinq cadres retenus sont des PNG transparents de 1536 × 1024, une seule machine entière par image,
avec la même vue gauche, le même éclairage et les mêmes matériaux. Une révision n’est raccordée
qu’après inspection de ses pixels réels : bassin, deux prises, deux appuis de pieds et surfaces proches.
Les coordonnées des briefs sont intentionnellement absentes : les points du manifeste ont été mesurés
sur les sorties réellement obtenues. L’[inspection des sources](../production/freeroam-continuation-v254/driver-stations/source-layout-review.json)
distingue le rôle et la capacité visibles des tests géométriques.

### Ajustements physiques après la première génération

Les premiers postes donnaient des commandes identifiables, mais trois cas exigeaient une seconde
édition de leur géométrie. Leurs premières images et leurs SHA restent conservés séparément ; les
chemins actifs des secondes éditions portent le suffixe `__controls-r2.png`.

| Transport | Écart initial maximal, zoom 1 | Modification réelle de l’image | Résultat aux mêmes dimensions de rendu |
|---|---|---|---|
| Hauler | Pied à 11,267037 px | Deux pédales rapprochées sur des rails de plancher visibles. | Pieds à l’arrondi numérique ; mains jusqu’à 2,639091 px. |
| Sled du voleur | Main à 8,763229 px | Extrémités des deux leviers coudées vers l’intérieur. | Mains jusqu’à 5,573941 px ; pieds à l’arrondi numérique. |
| Canopy | Pied à 3,353732 px | Sangles des étriers raccourcies et poignée gauche rapprochée. | Pieds à l’arrondi numérique ; mains jusqu’à 0,681764 px. |

Les largeurs restent **280 / 310 / 280 / 260 / 220** pour Skiff, Hauler, Forge, Sled et Canopy.
Aucun véhicule n’a été réduit pour réussir ces contacts. Les morphologies et longueurs des membres
restent celles du personnage ; les modifications portent sur les commandes et les appuis du dessin.
Le [premier relevé](../production/freeroam-continuation-v254/driver-stations/first-contact-probe.json) et le
[relevé des secondes éditions](../production/freeroam-continuation-v254/driver-stations/controls-r2-contact-probe.json)
conservent les écarts observés.

Les cinq images ont de vrais pixels alpha 0. Elles ne sont pas déclarées entièrement opaques à
l’intérieur : la matière est principalement en alpha 252–253. Les échantillons de fond brun testés
sont transparents ; le RGB de ce fond existe encore dans ces pixels invisibles. Le sommet du mât
du Hauler conserve des pixels partiels près du bord supérieur, avec le premier pixel d’alpha supérieur
à 128 à la ligne 8. Les métriques sont enregistrées dans les rapports
[premières éditions](../production/freeroam-continuation-v254/driver-stations/generated-sources.json) et
[commandes rapprochées](../production/freeroam-continuation-v254/driver-stations/generated-sources-controls-r2.json).

La révision du Canopy représente un harnais assis suspendu, ailes déployées. Elle ne constitue pas
une animation de vol, de décrochage, d’atterrissage, de repli dorsal ou un nouveau système aérien.
Les largeurs de rendu choisies servent la composition de la scène ; les dimensions physiques de la
bible ne sont pas déclarées certifiées par une mise à l’échelle de sprite.

## Intégration de présentation

Le [manifeste V254](../app/game/data/homeworldTraversalProfilesV254.json) porte les chemins versionnés,
la provenance et les coordonnées relevées. Le helper
[homeworldTraversalStationsV254.ts](../app/game/homeworldTraversalStationsV254.ts) normalise ces points
et les adapte aux contrats de profil V252 et de couches V253.

La résolution V254 précède les anciens profils pour les seuls modèles concernés. Le même profil sert
au transport conduit et au transport garé. Le personnage reste le corps modulaire sélectionné,
raccordé par le solveur existant ; ses segments ne sont pas étirés pour atteindre un support.
L’écart entre prise source et main atteinte reste mesuré, même lorsqu’une petite liaison de commande
le rend visible dans la composition.

Les dossiers et supports passent derrière les deux côtés du corps, puis les régions proches exactes
du PNG repassent devant lui. Le verre de l’Orb, le rôle d’autorité du Chariot et les cabines fermées
conservent leurs couches et leurs politiques antérieures.

## Vérification de code et portée

La suite [homeworld-traversal-profiles-v254.test.mjs](../tests/homeworld-traversal-profiles-v254.test.mjs)
contrôle les cinq sources nouvelles et leurs cinq originales, les capacités et politiques du catalogue,
les deux orientations, toutes les apparences enregistrées, trois vitesses, la conservation des longueurs
et les contacts. Une reprise d’avant-plan ne doit pas traverser le centre du visage. La fonction de
rendu de production est également exécutée avec un contexte contrôlé pour l’ordre des passes,
l’alpha, la restauration du contexte et l’absence de personnage fantôme au parcage.

Le [rapport unitaire final](../production/freeroam-continuation-v254/driver-stations/unit-report.json)
et son [journal](../production/freeroam-continuation-v254/driver-stations/unit-v254.log) enregistrent
**10 tests réussis**, aucun échec ni test ignoré, avec les sources inchangées pendant la commande.
Les suites couvrent 5 226 configurations V252, 1 206 pour les modèles V253 actifs et **2 010 V254** :
cinq nouveaux raccords × 67 apparences × deux sens × trois vitesses.

Pour V254, les pieds ont un écart maximal de `4,0194366942304644e-14` px au zoom 1, et le bassin reste
sur le support relevé. L’écart maximal des mains est **5,573940852717458 px** : Sled du voleur,
`ref10-heavy-cannon-statue`, direction droite (`heading = 0`), vitesse 200, phase de distance 137,
main arrière. Ce nombre reste un écart explicite, et ne constitue pas une adhérence parfaite.
Les longueurs des segments restent inchangées et aucune région proche retenue ne traverse le centre
du visage dans ces configurations. Les cinq PNG d’origine, les cinq sources actives et les trois
premières générations remplacées sont contrôlés par leur SHA-256.

Les tests V252/V253 ont été adaptés pour consulter la révision active quand elle existe, tout en
conservant les contrôles d’octets, de rôle et les raisons historiques de leurs anciens manifests.
Les anciens reçus de test ne sont pas réécrits.

## Recette Canvas

La recette [qa-traversal-profiles-v254.mjs](../scripts/qa-traversal-profiles-v254.mjs) couvre :

- 50 compositions Canvas réelles : cinq transports, cinq apparences et deux sens ;
- 12 détails agrandis des contacts, dont le cas maximal Sled / ref10 dans les deux sens, montrant
  les prises source et les contacts réellement atteints ;
- 18 comparaisons pixel contre le renderer V253 sur neuf transports antérieurs, en partageant le
  même code d’avatar courant pour isoler cette modification de composition ;
- empreintes des sources avant et après capture, erreurs de ressources et erreurs JavaScript.

Les apparences de cette recette sont Classic, Super, Young, Spiked Tail et Feral avec son backpack.
Les neuf témoins sont Sand Skimmer, Clan Hoverbike, Scout Grav-Sled, Trophy Carrier, Burrower,
Escape Orb, Chariot de l’Arbitre, War Skiff et Tracker Drone. Les sept témoins habités doivent
charger un nombre strictement positif de calques ; la cabine fermée et le drone doivent en garder zéro.
Une égalité de deux rendus vides ne vaut pas contrôle d’un poste habité.

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-profiles-v252.test.mjs \
  tests/homeworld-traversal-profiles-v253.test.mjs \
  tests/homeworld-traversal-profiles-v254.test.mjs

CHROMIUM_PATH=/path/to/chromium node scripts/qa-traversal-profiles-v254.mjs
```

Les rapports V253 ne sont pas réécrits. Les futurs reçus V254 doivent distinguer les contrôles de code,
les résultats Canvas et l’inspection de composition ; aucune de ces étapes ne certifie à elle seule
une fidélité 1:1, toutes les combinaisons d’équipement, le jeu complet ou ses performances globales.

Le [contrôle de disponibilité](../production/freeroam-continuation-v254/driver-stations/fixture-cache-report.json)
examine les URLs issues du sélecteur réel des calques : 226 chemins, dont cinq nouveaux fichiers locaux,
221 chemins suivis et 186 blobs distincts. Aucun blob manquant n’a nécessité de récupération à cette étape.

Une revue provisoire a conservé ses captures et son résultat d’échec : `userHunterVariants.ts` avait
changé pendant sa capture. Elle ne sert pas de reçu final et ses écarts sur les premières commandes
ne sont pas rebaptisés conformes. La recette normale vérifie aussi le gel des helpers d’équipement V254
effectivement importés, en plus du renderer, des données de contact et du solveur.

Le cumul comprend désormais **23 profils de véhicule et un profil Ice Fang**. Avec le Sand Skimmer
natif, **24 véhicules** possèdent un raccord dédié. Sur les 34 machines, les autres catégories restent
sept cabines à occupant caché, un drone sans pilote et deux sources exclues. Les quatre postes ouverts
par V253 ont chacun une composition dédiée, et le Canopy utilise maintenant le harnais suspendu.
