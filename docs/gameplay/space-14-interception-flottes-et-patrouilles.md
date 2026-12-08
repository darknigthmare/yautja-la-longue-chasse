# SPACE-14 — Filature spatiale, interception prédictive et lecture de flotte

**Yautja — La Longue Chasse · PR #269 · continuation directe de « Améliorer carte spatiale 2 ».**

Statut : code, interface et tests ajoutés. Pas de propriété de vaisseau, récompense ou combat inventés. Le résultat CI doit être vérifié sur un commit réellement exécuté avant de parler de validation. PR non fusionnée et non déployée.

## Problème de gameplay

Avant ce chantier, les patrouilles mobiles des systèmes enregistrés changeaient de position quand le joueur avançait une fenêtre de veille V3. Il pouvait les identifier, contacter et relever trois positions successives, mais le jeu n'exploitait pas vraiment ces relevés pour sa navigation. L'approche de contact allait seulement vers la position actuelle.

SPACE-14 ajoute une **interception à destination calculée**, conditionnée à de véritables observations du carnet de patrouille existant. Ce n'est pas une simulation autonome et permanente de toute la guerre spatiale : la progression reste déterministe par fenêtre de veille, avec le même propriétaire de sauvegarde V159.

## Réalisation

Le modèle pur `spaceFleetInterceptionV14.ts` emploie la position d'ancrage et le mouvement déterministe **patrolContactPositionV3**, le contexte de la campagne (propriétaire, système et année réellement confirmée) et les reports validés par **readSpaceTrafficJournalV3**.

Il distingue quatre états : **non identifié**, **identifié**, **en cours de filature**, **route reconstituée**. Avant au moins un vrai relèvement après l'identification, la position future n'est pas exposée. Après un relèvement, le modèle prédit la position **de la prochaine fenêtre de veille**, son cap et sa distance réelle en unités de navigation. Il indique également le nombre d'échos voisins, sans déduire une alliance ou une formation certaine simplement de leur proximité.

Dans `GalaxyMapPanel.tsx`, le dossier du contact affiche ces données et un bouton **Tracer une interception prédite**. Le bouton pilote uniquement `traceFlightTarget` et l'autopilote **galaxyFlight** déjà présents, vers la coordonnée physique déduite des vrais contacts. Le point prévu apparaît comme un fantôme discret sur la carte ; quand la veille évolue, le contact courant est retrouvé par le même ID. Le joueur doit toujours rejoindre le contact à portée réelle pour le prochain relèvement. Les trois observations distinctes demeurent nécessaires pour clôturer une filature.

Les règles du contact ne sont jamais changées :

- Les chasseurs Yautja indépendants ne deviennent pas des compagnons ou clans alliés.
- Les **Clan Ships** restent sous autorité de leur clan, sans autorisation d'accostage implicite.
- Une signature renégate n'est pas automatiquement condamnée comme Bad Blood ; un Enforcer exige un véritable mandat.
- Les cargos civils et militaires humains ne reçoivent pas de droit d'assaut à partir de la seule carte.
- Les signatures anciennes de type Engineer restent **inconnues et non interceptables** sans contexte validé par le gameplay et la chronologie.

## Unités et logique de mobilité

Le calcul applique l'aspect de la carte (pour conserver une même unité de proximité en pilotage) et le tick du carnet V3, sans `Date`, sans aléa client et sans deuxième journal. Les labels de cap, de distance et de rendez-vous servent au pilotage. La prédiction n'est pas une IA adverse qui s'arrête pour se rendre, ni une interception cinématique de coque déjà implémentée.

## Tests et recette

- `tests/space-fleet-interception-v14.test.mjs` vérifie la confidentialité de la position future avant filature, les véritables relevés V3 à trois fenêtres distinctes, la position prédite de l'étape suivante, l'absence de doublons et de contacts hors système, les restrictions temporelles USCM/civils, et le raccord de l'autopilote.
- `npm run test:space-map:v14` rassemble les nouvelles vérifications et les tests existants de patrouille, de balayage, de radar, d'archives et de chasse.
- `.github/workflows/space-map-v4.yml` a été élargi au lot V14 et contient désormais le dossier `scripts/`, nécessaire au `next.config.ts` lors de `next typegen`. Sa validation doit être relue dans les journaux Actions : aucun test ou build n'est présumé vert avant résultat.
- Recette PC/mobile/manette : identifier une patrouille, avancer la veille, suivre en étant à portée, confirmer le premier relèvement, demander l'interception, piloter vers le point fantôme, avancer la veille, récupérer les deux autres observations. Confirmer l'absence de prime, de titre Bad Blood automatique ou d'attaque sur un cargo civil.

## Ce qui reste à produire et ne doit pas être confondu avec SPACE-14

1. IA de **flottes en combat autonome** : formation tactique, infanterie embarquée, chasseurs d'escorte, tactiques de flanc, répartition de dégâts et objectifs de ClanWars interstellaire.
2. Réelle **capture/interception armée** du vaisseau à l'écran avec réacteur, boucliers, dégâts, armes, carburant, détection et désengagement, avec droits de clan et histoire.
3. Rencontre USCM d'époque, **marines et synthétiques 1:1**, vraies coques humaines et leurs intérieurs sans utiliser des personnages historiques morts ou non contemporains.
4. Formations de Clan Ships disposant d'unités réellement possédées et enregistrées, équipages loyaux et ordres donnés depuis le pont du navire de clan.
5. 30 mondes de ClanWars explicitement reliés à de vraies coordonnées de planète uniquement lorsque la bible autorise un tel pont, sans inventer des positions pour remplir la carte.
6. Cinématiques et sprites spatiaux UHD distincts par type de coque, vaisseaux Engineer rarissimes réellement validés, et personnages/espèces de trophées complets.

**Limite de fidélité :** le modèle d'interception est un système original de navigation déterministe et ne prétend pas simuler le vol astronomique réel ni reproduire un plan de film en 1:1.