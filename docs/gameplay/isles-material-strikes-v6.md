# The Isles — morsures et frappes matérielles sur le biomask (V6)

## Contrat

Un adversaire ou un soutien qui exécute déjà une attaque peut rencontrer la
pièce locale déposée avant son corps cible. Cette interception remplace le dommage
destiné à ce corps. Elle conserve le montant, la cadence, la perception et le
tirage de précision de l'action d'origine. Elle ne crée aucune nouvelle cible
pour l'IA et ne commande aucun inventaire distant.

`islesMaterialStrikeV6.interceptIslesMaterialStrikeV6` effectue le contact. Les
producteurs gardent la décision d'attaquer. L'hôte propriétaire applique le
résultat au cycle de vie du masque et à sa motion locale. Les interfaces ajoutées
sont des callbacks ou événements de simulation ; les schémas réseau et de
sauvegarde restent ceux du projet.

## Actions raccordées

| Producteur | Action réelle | Portée et cadence conservées | Sortie matérielle |
| --- | --- | --- | --- |
| Free | Morsure des animaux, y compris le légendaire | Distance au sol `< 1,6 m`, garde verticale existante, délai `1,2 s` | `damageGroundBiomaskV6(amount, contact)` |
| Reverse | Morsure de la faune contre le chasseur, un compagnon ou un humain actif | Distance `< 1,4 m`, `wildlife.attackSeconds` | Même callback |
| Reverse | Frappe du duelliste réellement engagé | Distance `< 2 m`, `duel.humanStrikeSeconds` | Même callback |
| Population vivante | Chien ou type `melee` déjà en combat | `type.range`, portée verticale, `fireSeconds` et unique tirage de précision existants | Événement `shot` avec `groundHitV6`, `hit: false`, `damage: 0` |
| Faune vivante | Morsure contre le chasseur ou son compagnon visible | `contactMeters` ou portée du comportement, `reachHeight`, `attackSeconds` | Événement distinct `ground-hit` |
| Soutien chien | Événement natif `bite` d'un ordre d'attaque ou d'une signature | `HOUND_FIELD_V147.biteDistance / 40`, cadence et dégâts du contrôleur natif | `groundBiomaskHitsV6` |
| Soutien compagnon | Frappe contre une menace vivante et observée | `108 / 40 m`, `EXPEDITION_MEMBER_ATTACK` | Même tableau |

Les chemins qui choisissaient un compagnon continuent à le choisir selon leur
règle native de distance, visibilité et santé. Le masque ne devient jamais un
compagnon, une proie, un humain, une tête ou une cible de trophée.

L'interception précède le callback de santé dans Free et Reverse. Dans les
producteurs à événements, aucun événement de dommage corporel n'accompagne le
contact matériel. L'hôte peut donc consommer les impacts de coque sans passer
par ses fonctions d'honneur, de trophée, de mort ou de riposte.

Le chien conserve le caractère unique de sa signature et son délai après un
contact avec la coque. Ce contact ne crédite pas `ordersCompleted` : l'action
sur la proie n'a pas réussi. L'absence de `hits` corporels empêche également de
déclencher la riposte de la proie via `resolveIslesSupportHitV268`.

## Géométrie locale de l'action

Ces contrôleurs historiques n'exposent pas de squelette d'arme ou de mâchoire.
V6 définit donc deux enveloppes de jeu explicites en mètres, attachées aux
positions physiques courantes de l'attaquant et du destinataire :

| Profil | Départ au-dessus des pieds de l'attaquant | Visée au-dessus des pieds de la cible | Rayon balayé |
| --- | --- | --- | --- |
| `bite` | `0,35 m` | `0,18 m` | `0,10 m` |
| `melee` | `0,85 m` | `0,12 m` | `0,10 m` |

Une morsure suit une trajectoire basse. Une frappe descend de la main vers le
bas de la cible. La direction vient de l'action exécutée entre ces deux positions,
et sa longueur maximale vient de la portée de son producteur. Aucun cercle
autour du masque ni volume de bruit ne peut produire un contact.

Le balayage sphérique utilise `sweepIslesGroundMaskV5` et la surface alpha réelle
de la pièce. Les coins restent arrondis par le rayon de l'action. Le contact
contient la normale géométrique native : une arrivée par le dessus peut avoir
une normale `(0,1,0)`, donc aucune direction horizontale opposée à cette normale.

La garde du corps est volontairement conservatrice : le contact matériel doit
être strictement antérieur à la distance jusqu'au point visé, diminuée du rayon
du corps et de celui du balayage. Le rayon du corps vaut `0,30 m` par défaut ;
les soutiens transmettent le rayon réel déjà fourni par leur cible. Une égalité,
un chevauchement initial ou un masque derrière le destinataire laisse la priorité
au corps. Cette garde est celle du destinataire choisi, pas une reconstruction des
corps de tous les acteurs de la scène.

L'altitude des pieds vient du terrain courant pour les acteurs Free/Reverse,
et des coordonnées courantes pour People, Fauna et Support. Un masque latéralement
hors trajectoire, trop haut ou hors portée ne reçoit rien. La traversée des
colonnes du monde utilise `islesShotLineClearV3`, avec les réglages de végétation
du producteur lorsqu'ils existent. Les soutiens utilisent leur adaptateur natif
`clear`. Un couvert devant la coque interdit son dommage matériel.

La convention ne prétend pas reproduire une mâchoire ou une animation de combat
cinématographique en 3D. Aucune nouvelle texture, animation, prise sonore ou
correspondance artistique 1:1 n'est revendiquée par ce changement.

## Lecture de la surface au moment de l'action

Free et Reverse réutilisent leur getter `groundBiomaskV5()`. People, Fauna et
Support acceptent `groundBiomaskV6?: () => IslesGroundMaskSurfaceV5 | null`.
Chaque action appelle le getter après ses gardes et sa cadence. Cela permet à
l'hôte de reconstruire la surface depuis la position, la pose et l'alpha courants.

People garde `groundBiomaskV5` pour ses anciens appelants. Dès qu'un getter V6
existe, son résultat fait autorité, y compris `null` : une ancienne copie V5 ne
ressuscite pas une pièce ramassée, éloignée ou supprimée. Le même getter sert à
ses tirs V3. Reverse le transmet à sa sous-simulation de population urbaine.

Le payload partagé est :

```ts
interface IslesGroundMaterialHitV6 {
  amount: number;
  kind: "bite" | "melee";
  sourceId: string;
  contact: IslesGroundMaterialContactV6;
}
```

`contact` conserve les champs V5 de propriétaire, session, identité, monde,
position de dépôt, point, normale, temps et distance. Il ajoute le type d'action,
l'identifiant de source, l'origine, la direction et la portée. L'hôte traite
`groundHitV6`, `event.hit` de `ground-hit` et `groundBiomaskHitsV6` via sa même
validation de pièce locale courante.

## Limites explicites

- La prédation entre deux animaux du monde vivant est encore une transition
  instantanée vers « proie tuée » sans attaque cadencée ni dommage matériel
  défini. Elle n'est pas assimilée à la morsure contre un acteur.
- Le rayon d'un piège Reverse est son déclencheur. Il ne suffit pas à définir
  un volume destructeur qui frappe le masque.
- L'autodestruction Reverse possède un rayon horizontal qui tue des humains
  avant la fin de partie. Sa hauteur et sa résolution matérielle avant cette
  transition terminale restent non définies ; V6 n'en dérive pas une sphère 3D.
- Les tirs contre des compagnons gardent leur contrat antérieur. Les nouveaux
  raccords matériels de cette tranche concernent leurs morsures et frappes.
- La vérification décrite ici porte sur la simulation exécutée et ses contrats.
  Elle ne remplace pas une observation visuelle du masque dans le moteur rendu.

## Vérification

`tests/isles-material-strike-v6.test.mjs` exerce 21 scénarios sur les vrais
producteurs et le résolveur : contact avant le corps, égalité, portée, altitude,
couvert réellement traversé, morsures Free/Reverse, duel, chien et bûcheron
People, faune, cibles compagnons, impacts des soutiens, signature sans crédit,
cadences, raté de précision, surface supprimée, pause et verrouillage des soutiens.
Le légendaire Free est créé par le peuplement natif d'une nuit sans lune avant
son placement dans la scène de contact contrôlée.

Les tests V3 de tir et les tests V268 de soutien couvrent en complément le
comportement antérieur sans surface déposée. Les traces exécutées sont dans
`production/biomask-lifecycle-v6/attacks/`. La preuve V5 historique reste intacte ;
les résultats V6 ne sont pas substitués à ses captures ou reçus antérieurs.
