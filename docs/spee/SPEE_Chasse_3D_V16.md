# SPEE V1.6 — Chasse terrestre 3D

Statut : spécification candidate, non implémentée. Références prioritaires PHG, AVP 2010, Concrete Jungle et films selon continuité. Relevés image par image à réaliser sur captures autorisées ; aucune fidélité 1:1 certifiée.

## Boucle jouable
Sélection du contrat fictif, équipement au vaisseau, insertion, reconnaissance, exploration, rencontre avec la faune ou adversaires fictifs, objectif, retour physique, bilan et sauvegarde. Les récompenses restent sous autorité du système de campagne existant. Exploration libre sans obligation de combat. Les lieux réels servent de décor géographique ; missions hostiles et intérieurs sensibles sont fictifs.

## Contrôleur et animation
Capsule de collision par morphologie, dimensions en mètres, vitesse relative au sol, gravité locale, état grounded/airborne/swimming/climbing/mounted/seated. Les animations utilisent des marqueurs de contact pieds/mains et d'équipement ; la physique reste autoritaire. Predkour : graphe de branches généré à partir de sockets validés, arcs compatibles avec le gabarit, sortie sûre si branche indisponible. Escalade et bonds utilisent des volumes de réception vérifiés. Pas de téléportation silencieuse. Les mouvements PHG doivent être mesurés sur une version identifiée avant réglage définitif.

## Perspectives
TPS épaule réglable, caméra FPS avec bras dédiés, caméra cinématique et retour 2D via adaptateur. Même identité, inventaire et état physique ; pas de duplication des objets. Collision caméra et réduction des effets de mouvement réglables. La vue FPS ne doit pas montrer l'intérieur du crâne ou du masque. Les animations d'équipement doivent conserver les points d'attache entre vues.

## Équipements
Biomask : porté, retiré, déposé, endommagé, récupéré ; changement de vision et son de déconnexion selon référence. Camouflage : état, énergie, distorsion et interaction avec environnement, sans invisibilité absolue supposée. Plasmacaster : articulation, canon et orientation cohérents avec le modèle ; effets et statistiques issus du registre existant. Wristblades, combistick, disque, medicomp et accessoires : états équipé/rangé/déposé, animations propres et variantes compatibles. Les capacités et chiffres ne sont pas déclarés canoniques sans preuve. Les prothèses modifient les animations selon compatibilité, sans effacer les blessures existantes.

## Progression et compagnons
Honneur évalué par règles de continuité et événements de mission fictifs ; pas de récompense automatique pour toute élimination. Compagnons et acolytes gardent identité, santé, loyauté et emplacement. Extraction : vérifier disponibilité du vaisseau, état du joueur et des compagnons, transférer atomiquement les objets et le résultat ; reprise idempotente après interruption.

## Contrat candidat TypeScript
```ts
type HuntLocomotion = 'grounded'|'airborne'|'swimming'|'climbing'|'mounted'|'seated';
interface HuntAvatarState { actorId: string; morphologyId: string; locomotion: HuntLocomotion; equipmentIds: readonly string[]; maskState: 'worn'|'removed'|'dropped'|'damaged'; camera: 'fps'|'tps'; revision: number; }
```
Ce contrat ne remplace pas les types existants ; adapter après audit. Les positions et vitesses utilisent Pose de V1.2. L'état du masque devra être séparé en état physique et état de port si les deux peuvent coexister.

## Recettes de production
| ID | Travail | Acceptation |
|---|---|---|
| HUNT-01 | Audit contrôleurs et kits | Inventaire des fichiers, IDs et tests existants |
| HUNT-02 | Locomotion | Aucun passage à travers terrain chargé, deux gabarits testés |
| HUNT-03 | Predkour | Parcours arbre-sol-arbre sans perte de contrôle |
| HUNT-04 | Escalade et bonds | Contacts et réceptions cohérents |
| HUNT-05 | FPS/TPS | Même inventaire et pose logique après bascule |
| HUNT-06 | Biomask | Retrait, dépôt, récupération et dommage persistants |
| HUNT-07 | Camouflage | Effets et énergie synchronisés |
| HUNT-08 | Équipements | Attaches et animations vérifiées par gabarit |
| HUNT-09 | Blessures et medicomp | État conservé après changement de vue |
| HUNT-10 | Compagnons | Identités et états conservés à l'extraction |
| HUNT-11 | Honneur | Résultat idempotent et règles de continuité |
| HUNT-12 | Extraction | Reprise après interruption sans duplication |
| HUNT-13 | QA | Captures 16:9, mesures de performance, tests de régression |

## Prototype
Zone côtière fictive de The Isles, Jungle Hunter puis Super Predator, arbre compatible, bâtiment fictif, vaisseau et compagnon. Déployer, parcourir, changer de caméra, manipuler le masque, accomplir un objectif fictif, extraire, recharger. Captures face/profil/dos/FPS et vidéo continue. Aucun résultat de test disponible à ce stade.
