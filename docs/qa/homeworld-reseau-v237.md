# Recette — Réseau de traversée V237

Date : 4 décembre 2026. Base de travail : candidat V236 `db99136`.

**État : candidat contrôlé et documentation figée.** La dernière exécution
combinée a réussi **77 tests sur 77**, sans échec, annulation ni test ignoré,
en **48,890 secondes**. Les lignes détaillées ci-dessous décrivent des
sous-ensembles qui se recoupent ; elles ne s'ajoutent pas à ce total final unique.

Le [cadrage et les règles V237](../homeworld-reseau-v237.md) constituent la
spécification de cette évolution. La présente fiche distingue les preuves de
simulation, de rendu enregistré et de manipulation réelle dans le navigateur.

## Résultats confirmés

| Contrôle | Résultat observé | Portée et limite |
| --- | --- | --- |
| Exécution finale combinée | 77/77, aucun échec, annulé ou ignoré, 48,890 s | [Journal final](homeworld-v237/regression-final.log), après les derniers correctifs et le rendu stabilisé |
| Réseau V237 + navigation V237 + navigation historique V236 | 16/16, sans échec ni test ignoré, 7,266 s | Dix nouveaux tests et six tests V236 ; contrôle physique fin des parcours |
| Compatibilité et simulation V237 | 7/7 | Rejeu historique, versions, relevés, refus de mode, terrain naturel et interactions |
| Rendu V237 + projection des rampes V232 | 11/11 | Huit tests V237 et trois V232 après retouche finale ; commandes Canvas et géométrie, pas comparaison de pixels |
| TypeScript strict ciblé final | 12 cibles, 735 dépendances réelles résolues, aucun diagnostic | Empreintes mises à jour après les dernières retouches ; corps des cibles contrôlés, dépendances résolues mais non vérifiées globalement |
| Parcours natifs dans le navigateur | Six observations ciblées et quatre vues finales à 1 363 × 936 | Scène native dans la fixture isolée ; quatre captures sur le rendu final et une capture de refus issue de la première passe |

Le contrôle TypeScript ciblé comprend les modules de réseau et de
guidage, la scène, le renderer, la projection des rampes, la simulation, le
garage, le checkpoint, les interactions d'exploration, les mises à jour et les
scènes de développement concernées. Il n'atteste pas un contrôle de tous les
corps de dépendances ni un build de production de l'application.
Le [rapport TypeScript final](homeworld-v237/typecheck-final.json) conserve les
cibles et leurs empreintes.

## Réseau : topologie et physique

Commande réellement exécutée avec la navigation :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-road-network-v237.test.mjs tests/homeworld-navigation-v237.test.mjs tests/homeworld-navigation-v236.test.mjs
```

Les cinq tests de réseau utilisent le catalogue et les fonctions de collision
de production. Ils établissent les points suivants :

1. Chaque itinéraire possède une région connue, des coordonnées valides et un
   libellé distinct. Les vingt approches des anciens POI sont reliées à leur vraie
   région, y compris les deux POI du désert. Les dix boucles sont fermées et
   passent par les six approches de leur région. Les trois nouvelles liaisons
   latérales évitent la capitale.
2. Les segments des voies communes construites sont parcourables dans les deux
   sens pour les trois modes. Les carrefours avec les branches exclusives restent
   communs lorsqu'ils sont réellement couverts par la chaussée.
3. Les vingt passages exclusifs sont praticables pour leur mode autorisé. Leur
   milieu est hors des voies communes et refuse les autres modes. Un déplacement
   de 480 unités entre deux positions libres, passant au travers de la bande,
   est refusé : le contrôle ne se limite pas à la position finale.
4. Les treize corridors sans trace sont relus tous les quatre unités contre la
   collision V231 d'origine, dans les deux sens, sans dégât du sol. Leurs données
   interdisent tout nouvel aménagement invisible. Les trois approches élevées du
   désert restent également sans trace.
5. Un aménagement visible peut rendre praticable une emprise auparavant bloquée
   et retirer un obstacle déterministe. Le même dégagement est utilisé par le
   rendu. Un danger situé hors des emprises construites conserve ses dégâts ;
   les données historiques des routes et du terrain restent inchangées.

Le catalogue inspecté contient 162 itinéraires : 129 communs, dix à pied,
dix réservés aux montures et treize sans trace. Les 123 itinéraires construits
comprennent les voies communes aménagées et les vingt raccourcis. Ce nombre
est distinct du total des tracés de carte.

## Navigation : parcours et refus

Les cinq tests du planner V237 couvrent :

- **180 itinéraires**, soit les soixante sites depuis leur porte régionale pour
  chacun des trois modes. Chaque trajet est relu tous les quatre unités avec la
  physique active et le contrôle de dégâts du sol. Le point d'arrivée, le rayon
  de l'acteur, les métadonnées d'accès et la longueur réelle sont vérifiés.
- Les vingt raccourcis réellement sélectionnés par leur mode. Leur alternative
  commune pour véhicule reste accessible et plus longue. Le ciblage du milieu
  du passage par un mode incompatible renvoie `denied`, un message explicite,
  aucun prochain point et aucune fausse ligne praticable.
- Les trajets entre Première Cité, Jungle des Piliers et Désert de Verre dans
  les trois modes, puis dans le sens inverse, sans détour imposé par la capitale.
- Le suivi d'un parcours, l'arrivée, l'écart de trajectoire, l'absence de mutation
  du parcours accepté et la stabilité du résultat avec les caches déjà remplis.
- Les coordonnées invalides, les modes inconnus, les destinations dangereuses
  et un point réellement hors réseau : aucun itinéraire non contrôlé n'est créé.

Le graphe obtenu possède 468 nœuds et 668 arêtes. Les profils de dégagement
restent bornés aux combinaisons de modes et de rayons prises en charge. Ces
contrôles ne mesurent pas les images par seconde du navigateur et ne simulent
pas l'évitement d'un ennemi mobile.

## Compatibilité, relevé et mouvement réel

Suite dédiée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-road-network-compat-v237.test.mjs
```

Les sept cas exécutent les fonctions de production :

1. Quatre rejeux historiques, avec véhicule, monture, marche à pied et compagnons,
   conservent les empreintes calculées avant V237 sur `db99136`. Aucun champ de
   réseau ou de refus n'est ajouté aux états historiques.
2. Le validateur accepte les anciens formats et le champ additionnel 237 avec
   le monde 231. Les versions inconnues et les combinaisons invalides sont refusées.
3. Un ancien relevé peut être relu, repris et réglé sans migration de sa géométrie.
   Le remplacement de sa version au milieu de l'historique est refusé et son
   contenu confirmé reste présent.
4. Un nouveau relevé conserve sa version après écriture, relecture, reprise et
   poursuite des commandes. Le retour règle la même sortie une seule fois après
   sérialisation de la campagne. Un relevé de version future reste protégé.
5. Un pas de simulation volontairement rapide ne franchit pas un passage interdit.
   Le joueur reste à sa position, sa vitesse s'arrête et l'explication apparaît.
   Il n'y a pas de choc supplémentaire, de perte de condition liée à l'impact
   ou de répétition continue de l'événement. Le mode autorisé avance réellement.
6. Un corridor désertique sans trace conserve le terrain et l'exposition à la
   tempête de verre ; il n'obtient pas le bénéfice d'une chaussée invisible.
7. Les invites, les interactions de sites et les approches élevées utilisent le
   même échantillonneur actif. Une halte sur un sol signalé dangereux n'accorde
   pas son repos.

Ces résultats n'ajoutent pas de changement de véhicule ou de monture pendant une
sortie. Le mode enregistré au départ demeure celui du rejeu et du guidage.

## Rendu : preuve enregistrée et inspection attendue

Commande signalée par le chantier de rendu :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-road-render-v237.test.mjs tests/homeworld-ramp-projection-v232.test.mjs
```

Le résultat final de cette suite dédiée est de onze tests réussis. L'enregistreur observe les
commandes Canvas et la géométrie projetée : préservation du rendu historique,
absence de peinture sur les corridors sans trace et leurs anciens accès de sites,
largeurs des différentes familles, styles de guidage, séparation des caches par
mode et version, marques de fermeture, repères d'entrée et altitude des rampes.
Le huitième test V237 confirme la réutilisation des textures après déplacement
de la caméra, sans repeindre leurs tuiles.

Les chaussées utilisent désormais un grain minéral opaque, des bordures
segmentées et des joints transversaux. Les sentiers et passages de monture
utilisent des rubans de terre et de roche irréguliers, sans marquage central.
Les largeurs et l'alignement physiques sont conservés. Les tuiles de 128 × 128
pixels sont mises en cache avec un maximum de 24 textures, soit environ 1,5 Mio
de pixels RGBA. Chaque segment de ruban possède au plus 192 subdivisions, et
une route dans une vue au plus 128 joints tracés. Les corridors sans trace sont
écartés avant toute création de peinture au sol.

Ces assertions ne remplacent pas une inspection d'image. La retouche finale
est gelée ; ses captures de navigateur sont présentées ci-dessous. Les bornes
de cache et de géométrie ne constituent pas une mesure de fréquence d'affichage.

## Recette du navigateur

La fixture de développement utilise la scène et le renderer de production avec
des départs contrôlés près des voies. Elle permet de vérifier rapidement les
trois modes sans prétendre avoir testé l'acquisition de chaque véhicule ou les
conditions de déblocage de toute la campagne.

### Observations confirmées

Les parcours suivants ont été manipulés dans le navigateur à une résolution
de **1 363 × 936**, avec la fixture native isolée. Les mesures de déplacement
proviennent de la première passe, avant la dernière retouche de matériau ; les
règles physiques sont identiques dans les vues finales :

| Parcours exécuté | Résultat observé |
| --- | --- |
| Entrée du chasseur dans un sentier à pied | Type `foot-trail` sous le joueur ; 665,9167 unités parcourues |
| Choix du milieu de la Corniche du givre avec le glisseur | Guidage `denied`, sans ligne praticable ni distance de parcours proposée |
| Tentative du glisseur sur le sentier réservé | Arrêt à 356,9075 unités parcourues ; texte de refus visible ; état de l'engin 100 |
| Monture dans son passage réservé | Type `mount-pass` ; guidage prêt et distance restante qui diminue pendant le déplacement |
| Corridor des Dunes vitrifiées | 135,625 unités parcourues ; type `unmarked` ; aucune chaussée sous l'acteur ; tempête conservée |
| Atlas du désert vers la Jungle des Piliers | Guidage prêt, 33 153 unités et huit points ; liaison latérale visible hors de la capitale |

Ces observations concernent ces départs et ces actions précis. Elles ne constituent
ni une mesure de fréquence d'affichage, ni une inspection de tous les secteurs.
Le rendu des surfaces a ensuite été retouché. Les captures à pied, en monture,
dans le désert et sur l'atlas montrent la version finale. La capture du refus
provient de la première passe et conserve le rendu précédent ; elle documente
le comportement observé, pas l'apparence définitive des surfaces.
Le [relevé normalisé du navigateur](homeworld-v237/browser-observations.json)
conserve la portée des essais et leurs valeurs.

Les quatre vues finales ont été réinitialisées sur leurs points d'inspection :
elles montrent le matériau final et ne réutilisent pas les distances de la première
passe comme s'il s'agissait du même instant.

| Vue finale | Valeurs et contenu observés |
| --- | --- |
| Chasseur au milieu de la Corniche du givre | Mode à pied et type `foot-trail`, départ d'inspection immobile |
| Monture au milieu de la Passe des neiges tassées | Mode monture et type `mount-pass`, départ d'inspection immobile |
| Dunes vitrifiées | Type `unmarked` sous l'acteur ; sept tracés dans la vue, six peints et un corridor sans trace ; 44 particules de tempête |
| Atlas depuis le point désertique réinitialisé | Guidage prêt vers la Jungle des Piliers, **33 289 unités et huit points** ; le trajet de 33 153 unités ci-dessus partait de la position atteinte après déplacement |

### Bilan des parcours

| Parcours | Observation à consigner | État |
| --- | --- | --- |
| Voie large, à pied puis véhicule et monture | Déplacement, largeur visible, jonction commune et indications du HUD | Physique couverte pour les trois modes ; captures de scène jointes, sans parcours navigateur exhaustif de toutes les voies |
| Sentier à pied | Passage réel du chasseur ; arrêt expliqué des autres modes | Marche et refus du glisseur observés ; autres refus couverts par les tests |
| Passage de monture | Passage réel de la monture ; arrêt expliqué du chasseur et du véhicule | Monte et progression du guidage observées ; refus couverts par les tests |
| Corridor désertique sans trace | Sol sans chaussée peinte, HUD naturel, pointillés de l'atlas conservés après sélection | Dunes vitrifiées parcourues ; absence de chaussée et tempête observées |
| Atlas et liste des passages | Noms distincts, modes annoncés, guidage accepté ou refus explicite, aucun déplacement automatique | Parcours désert–jungle observé ; capture de l'atlas final jointe |
| Ancienne sortie sans champ V237 | Indications et rendu historiques, reprise sans migration | Rejeux, relevés et commandes Canvas vérifiés ; pas de parcours navigateur V237 supplémentaire revendiqué |
| Sauvegarde, rechargement et reprise V237 | Version, mode, position et durée reconstruits sans changement de règles | Vérifié par la suite de compatibilité ; pas de nouveau scénario navigateur de reprise revendiqué ici |
| Écran étroit et commandes de reprise | Liste, légende et erreurs lisibles ; clavier et boutons utilisables | Pas de recette V237 sur écran étroit revendiquée ; fenêtre observée de 1 363 × 936 |

### Captures

Chasseur à pied dans un sentier réservé, avec le rendu final :

![Sentier à pied V237 dans la scène native](homeworld-v237/foot.jpg)

Monture sur son passage réservé, au point d'inspection du rendu final :

![Passage de monture V237 dans la scène native](homeworld-v237/mount.jpg)

Corridor naturel du désert, sans chaussée sous l'acteur, rendu final :

![Traversée désertique V237 sans trace au sol](homeworld-v237/desert.jpg)

Atlas final et liaison du désert vers la Jungle des Piliers :

![Atlas V237 et liaison latérale désert–jungle](homeworld-v237/atlas.jpg)

Refus du glisseur sur un sentier à pied, **première passe, avant la retouche des
surfaces** :

![Refus de passage du glisseur, capture de la première passe](homeworld-v237/refusal.jpg)

## Limites et publication

Le guidage est statique et ne prévoit pas les trajectoires des ennemis. Les
interactions, le combat et les risques météorologiques gardent leurs propres
règles. Le moteur refuse par précaution un déplacement arbitraire hors d'un même
corridor construit lorsque son contrôle dépasserait 1 024 échantillons de quatre
unités ; le déplacement ordinaire par pas de simulation est beaucoup plus court.

Le relevé actif reste local au navigateur selon le contrat V236. Les trente
minutes actives et les vingt mille segments restent les limites de chaque sortie.
Les routes nouvelles ne certifient pas un lieu canonique de film, une nouvelle
animation de monture ni une revue artistique humaine.

| Vérification ou publication | État |
| --- | --- |
| Exécution finale combinée et total distinct | 77/77, sans échec, annulé ou ignoré, en 48,890 s |
| Typage ciblé des sources définitives | 12 cibles, 735 dépendances résolues, aucun diagnostic ; empreintes actualisées |
| Contrôle TypeScript global de tous les corps de dépendances | Aucun résultat V237 établi dans cette fiche |
| Build complet de production | Aucun résultat V237 établi dans cette fiche |
| Captures et observations finales du navigateur | Quatre captures du rendu final ; refus conservé depuis la première passe et identifié comme tel |
| Commit, branche distante, PR, fusion ou déploiement V237 | Aucun résultat affirmé ici ; publication à consigner séparément |

Les preuves V236 restent rattachées à leurs sources historiques. Elles ne sont
pas réattribuées au nouveau réseau.
