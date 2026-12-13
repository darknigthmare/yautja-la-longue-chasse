# V281 — Occlusion des vocalisations distantes

Le mode The Isles interroge désormais les colonnes du monde courant entre les deux chasseurs. Une paroi atténue et assourdit la voix ; la végétation applique un filtrage plus léger. Le changement de trajet conserve le même reçu vocal, les sources et la phase faciale. Le filtre propre au biomask reste indépendant.

## Résultats

- **54/54** contrôles audio, réception, déclenchement et visage réussis ; le journal final est `audio-targeted-final.log`.
- **ESLint réussi**, zéro diagnostic source. Le wrapper npm signale uniquement sa configuration `http-proxy` existante.
- **TypeScript strict ciblé réussi** sur trois modules, graphe de 1 734 fichiers ; reçu dans `../qualification/audio-typescript-targeted.json`.
- Le défaut antérieur est reproduit dans `audio-baseline.log` : devant et derrière une paroi, le dispatcher de `1b909364` conservait exactement le même gain et ne transmettait aucun filtre d'obstruction.
- La preuve navigateur native `native-occlusion.json`, produite par le responsable de l'intégration, est conservée à l'identique ; son périmètre et ses empreintes sont ceux de ce reçu.

## Typage et tentatives antérieures

Le premier programme isolé omettait les déclarations CSS de Next et a relevé 21 diagnostics de déclaration. Le second contrôle de tout le graphe a été interrompu avec le **code 137** avant résultat complet. Ces deux tentatives restent dans `attempts/`. Le succès final appartient au checker strict ciblé existant, utilisant les vraies déclarations Next ; il ne constitue pas un succès de compilation globale.

Deux attentes de fixtures initiales ont également été corrigées : la première pente passait déjà au-dessus du mur, et un contact de longueur nulle avec une frontière peut ne lire aucune colonne. Le journal de cette tentative reste distinct du succès final.

## Revue indépendante du gameplay

`../qualification/independent-gameplay-review-v281.json` examine la réconciliation des sources mimicry et la récupération du capteur. Un probe de la vraie fonction `updateRegularEnemy` constate une acquisition acoustique, puis la conservation de la même position connue après neutralisation et reprise, avec décroissance normale de la suspicion. Les bruits legacy et les identités payées restent préservés. Le probe original conserve ses chemins d'exécution historiques ; la régression native maintenue est `tests/phg-device-lifecycle-native-v281.test.mjs`.

## Limites

Les gains, fréquences et la hauteur commune de 1,6 m sont des conventions du jeu. Le tracé respecte la géométrie en colonnes existante ; il ne prétend pas simuler diffraction ou réverbération. Aucun nouveau son de film, morphotype vocal ou sprite n'a été ajouté. Les nombres de tests recouvrent en partie ceux des suites générales et ne sont pas cumulables.

Le registre `../qualification/audio-and-gameplay-review-v281.json` associe les résultats aux empreintes finales des quatre fichiers audio et aux octets des preuves conservées.
