# V243 — Pistes, relevés et engagements régionaux

## Portée

Cette livraison ajoute **30 sites examinables, 30 fragments de carnet et 10
engagements régionaux** dans les dix territoires extérieurs Élite V242. Leurs
quarante étapes combinent trois relevés et une chasse, selon quatre ordres
réellement différents. Elle ne modifie ni les dimensions, ni les obstacles,
ni les dix voies de chaque territoire. Les textes sont des créations du jeu
fondées sur les clans V68 et la faune V242, sans attribution à un film.

L’activation est explicite : `huntContentVersion: 243`. La simulation de chasse
garde sa version 242 et reçoit séparément son option régionale 243. Les sorties
et enregistrements historiques restent sous leur contrat initial.

## Les dix engagements

Les unités d’honneur et de marques sont délivrées au retour sûr. Les matériaux
sont ceux du catalogue régional V242, remis avec le rapport ; aucun vestige de
sépulture n’est prélevé et aucun enclos de la Réserve n’est ouvert.

| Région | Engagement | Ordre effectif | Honneur / marques | Matériau remis |
| --- | --- | --- | --- | --- |
| Marches de Cendre | Lire la chasse dans les cendres | Cendres sous la pierre → Balise du souffle chaud → Brise-Basalte → Mémoire du Brise-Basalte | 30 / 20 | 2 plaques de basalte vivant |
| Désert de Verre | Les trois traces du verre | Sillage sous la dune → Éclats tournés vers le vent → Creux du passage enfoui → deux fouisseurs de la patrouille désignée | 22 / 14 | 2 écailles vitrifiées |
| Jungle des Piliers | Sous les piliers silencieux | Griffes dans la racine → Appuis du chasseur couronné → Griffe des Piliers → Stèle du passage vert | 30 / 20 | 2 tendons de traqueur |
| Marais Luminescents | Marcher entre les eaux calmes | Racine des premiers reflets → approche à pied / Vasque des lueurs basses → deux prédateurs désignés → Borne de la rive sûre | 22 / 14 | 2 plaques bioluminescentes |
| Chaîne des Orages | Les échos des trois vents | Encoche du premier vent → Pierre des plumes brisées → Balise du dernier écho → deux prédateurs désignés | 22 / 14 | 2 crêtes conductrices |
| Côte des Léviathans | Le retour de la marée | Laisse sous les fanons → approche à pied / Cuvette de la basse eau → deux prédateurs désignés → Marque du retour au rivage | 22 / 14 | 2 carapaces du rivage |
| Grottes Thermiques, extérieur Élite | La mesure de la roche chaude | Ordre gravé des artisans → Gueule des Forges Basses → Régulateur des fumerolles → Table des souffles mesurés | 30 / 20 | 2 plaques thermorésistantes |
| Couronne Froide | La piste sous le dernier givre | Empreinte sous la congère → Échine de neige tassée → Pierre du souffle conservé → deux prédateurs désignés | 22 / 14 | 2 fourrures isolantes |
| Ruines de la Première Cité | Le registre du colosse | Sceau des conservateurs → Colosse des Colonnes → Dispositif du colosse arrêté → Registre des pierres muettes | 42 / 28 | 3 crêtes minéralisées |
| Réserve Interdite | Les bornes du confinement | Borne du seuil observé → approche à pied / Lecture des balises basses → deux prédateurs désignés → Sceau extérieur intact | 22 / 14 | 2 plaques de prédateur confiné |

Dans les Ruines, le Colosse est bien le **géant automate** existant. Le Serpent
des Soubassements demeure une proie organique et sa mort ne valide pas cette
étape. Dans les Grottes Thermiques, le mécanisme est examiné après avoir
sécurisé le territoire d’une proie organique ; cette proie n’est pas transformée
en automate par le texte du contrat.

## Examen et interruption

À moins de 240 unités, le site fournit une invite contextuelle. L’examen devient
possible à 92 unités au plus, à pied, vivant et immobile, avec une vitesse
absolue inférieure à 3 u/s et un accès physique libre. Il exige **E maintenu
pendant 90 pas de simulation**, soit 1,5 seconde à 60 Hz. Le bouton du HUD
transmet le même état maintenu ; aucun minuteur de présentation ne valide
l’action.

Relâcher E, déplacer le personnage de plus de deux unités, subir une baisse de
santé, attaquer, esquiver, changer de mobilité, changer de scène ou interrompre
la continuité des pas annule le relevé en cours. Les menaces de chasse et les
dangers annoncés ou actifs transmis par la scène bloquent aussi l’examen,
y compris un effet régional encore présent après la mort de sa source.

Le relevé terminé affiche son fragment et attend que E soit relâché avant une
nouvelle action. Revenir à un site déjà relevé permet de relire immédiatement
son fragment ; cette relecture n’ajoute ni progression ni récompense. L’action
retourne `consumed`, afin que le même E ne valide pas un portail ou un usage V241.

Les trois engagements d’approche sûre exigent **240 unités de marche continue**
avant le deuxième site. La mesure commence à nouveau après le premier relevé
et revient à zéro sur transport, dégâts, danger, menace, changement de scène,
discontinuité ou déplacement instantané supérieur ou égal à 300 unités. Elle
s’appuie sur les positions successives de la simulation et plafonne à 240.

## Ordre des preuves et retour

Une prise ne compte que lorsque les relevés préalables sont déjà accomplis.
Le module consomme les nouveaux identifiants de mort du combat, vérifie le rôle,
l’encounter exact, la région, les points de vie et l’état `down`. Une patrouille
requiert deux individus distincts ; les autres patrouilles ne valident pas
l’engagement. Les prises déjà observées ne sont jamais recréditées après coup.

Le carnet expose la destination précise de la chasse, avec le nom du territoire
de patrouille ou de la grande proie. Il rappelle la règle chronologique. Si la
proie est déjà abattue et qu’il ne reste pas assez de cibles pour finir l’étape,
il demande de rapporter les relevés conservés puis de revenir pour une nouvelle
chasse. Le retour physique sûr conserve les étapes partielles, ce qui évite de
refaire les observations à la sortie suivante.

Le registre appartient au propriétaire de campagne. La normalisation refuse les
identifiants inconnus, doublons, prérequis absents, engagements incohérents,
propriétaires étrangers et champs inattendus. Le règlement refuse également
un instantané de départ revendiquant une progression absente du registre.
L’adaptateur de campagne racine fournit l’état issu de la relecture des commandes.

Les récompenses ne sont versées qu’une fois par engagement après un retour avec
une santé positive. Une défaite ou un secours ne consigne pas les nouvelles
étapes. Le numéro de sortie est tout de même enregistré pour interdire de
représenter ensuite le même résultat comme un retour réussi. Le registre de
sorties reste borné à 200 entrées et les dix engagements restent dédupliqués.

## Placement et parcours

Chaque premier indice est à 480 unités le long de la voie d’arrivée, avant les
patrouilles. Les autres sites suivent les voies existantes et alternent relevés
et rencontres. Le placement déterministe n’ajuste une origine que de 120 unités
au maximum, dans son approche écrite. Il réserve au moins 220 unités autour des
haltes, portails et relevés V242, afin de séparer leurs commandes E.

Les 30 sites sont contrôlés par les collisions réelles, les permissions piétonnes
et les dégâts du terrain. Les 60 trajets départ ↔ site sont calculés par la
navigation Élite et vérifiés dans les deux sens. Aucun nouveau collider n’est
introduit par les petits assemblages de présentation.

| Circuit complet, dans l’ordre du contrat, avec retour | Distance calculée en unités |
| --- | ---: |
| Marches de Cendre | 29 664 |
| Désert de Verre | 18 026 |
| Jungle des Piliers | 29 781 |
| Marais Luminescents | 18 340 |
| Chaîne des Orages | 22 124 |
| Côte des Léviathans | 19 616 |
| Grottes Thermiques | 25 523 |
| Couronne Froide | 22 152 |
| Ruines de la Première Cité | 96 372 |
| Réserve Interdite | 21 292 |

À la vitesse piétonne nominale de 130 u/s, le plus long circuit représente
environ 12 min 21 s de marche. Ce calcul exclut les combats, les arrêts,
l’accélération et le trajet extérieur jusqu’au seuil Élite ; il établit que le
placement local ne consomme pas à lui seul la sortie de 30 minutes. Il ne
remplace pas une mesure de parcours utilisateur.

## Contrats de code

Module : `app/game/systems/homeworldHuntDiscoveryV243.ts`.

- `huntDiscoverySitesV243(zoneId?)`, `huntDiscoverySiteV243(id)` et
  `huntDiscoveryContractsV243()` fournissent le catalogue immuable.
- `createHuntContentV243(setup)` conserve l’instantané initial dans `content.setup`.
- `huntContentInteractionV243(content, context)` et les deux helpers de vues
  donnent les états du HUD et du carnet sans modifier la simulation.
- `stepHuntContentV243(content, context)` retourne `{content, consumed, events}`.
- `validHuntContentSetupV243`, `normalizeHuntContentCampaignV243` et
  `huntContentSetupFromCampaignV243` cadrent le départ et le registre.
- `settleHuntContentV243(previous, owner, runId, content, {health, returned})`
  retourne le registre et les deltas à intégrer dans la transaction existante.

Les identifiants sont stables : `discovery-<region>`, trois étapes
`discovery-<region>-site-1/2/3` et `discovery-<region>-hunt`. Les quatre rôles
visuels sont `tracks`, `survey`, `mechanism` et `cache`. Chaque site possède
un fragment inédit révélé après son examen.

## Vérification de ce lot

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-hunt-discovery-v243.test.mjs
node_modules/.bin/eslint app/game/systems/homeworldHuntDiscoveryV243.ts tests/homeworld-hunt-discovery-v243.test.mjs
```

Les **14 tests** couvrent les placements aller/retour, les dix séquences, la
chronologie des prises, les interruptions, la marche sûre, les dangers résiduels
issus du créateur réel, le géant automate, la relecture, la sérialisation en
milieu d’examen et les règlements. Les morts sont des reçus construits selon le
contrat du moteur de combat dans cette suite unitaire ; les attaques natives,
le départ Garage, le retour clan et le replay complet sont vérifiés dans les
suites d’intégration V243 séparées. Cette note n’atteste ni une revue artistique
humaine ni une mesure de performance navigateur.

Référence de méthode : guide local `docs/GAMEDEV_AGENT_GUIDE.md` et référence
`level-design` épinglée au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, lue par le connecteur GitHub après
l’indisponibilité de la lecture Web directe.
