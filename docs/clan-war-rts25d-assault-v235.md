# Guerre des clans — assaut, logistique RTS et sprites indépendants V235

Cette vague prolonge V234 sur `feat/clan-war-rts25d-assault-art`, dans la PR #254.
Elle concerne les deux modes jouables et leurs ressources artistiques. Les
opérations demeurent des exercices distincts de la campagne persistante et de
ses conquêtes. Les prix et effectifs W3 sont lus dans la Bible du projet ; les
durées tactiques et capacités ajoutées sont des choix d'équilibrage du jeu.

## RTS 2,5D : une logistique qui se joue sur le terrain

Les 24 mandats conservent leurs objectifs, traversées, escortes et conditions
d'extraction. Chaque terrain reçoit un dépôt et deux caches à des positions
physiquement accessibles. Les réserves proviennent du ravitaillement initial,
sans ajouter de monnaie au mandat.

| Mandats | Réserve totale | Disponible au départ | Deux caches |
| --- | ---: | ---: | ---: |
| RTS01–08 | 48 RAV | 32 RAV | 8 + 8 RAV |
| RTS09–20 | 60 RAV | 40 RAV | 10 + 10 RAV |
| RTS21–24 | 72 RAV | 48 RAV | 12 + 12 RAV |

Une équipe assignée doit tenir un poste pendant six secondes sans adversaire
dans son périmètre. Un adversaire peut reprendre un poste abandonné. Les
porteurs font réellement le trajet cache–dépôt : U19 porte six RAV, les autres
combattants deux. Le crédit intervient à la livraison. Un porteur tombé laisse
une cargaison récupérable à sa position, conservée dans la sauvegarde.

Les renforts utilisent le prix, les PC et l'effectif de leur profil W3. Leur
arrivée prend `delayTurns × 3` secondes. Les PC sont réservés pendant l'attente ;
le dépôt doit être contrôlé, dégagé et disposer d'un emplacement libre. Une
annulation rembourse une seule fois. La destruction complète d'une escouade
libère son coût de commandement ; une perte partielle ne le divise pas.

Un soigneur U18 présent au dépôt peut installer le poste W3-S11 pour 14 RAV.
Le chantier conserve sa progression lorsqu'il est interrompu. Il fournit trois
traitements, chacun consommant deux RAV, prenant six secondes et restaurant au
plus six PV. Un patient mort ne revient pas en jeu. Capture, collecte,
livraison et soins exigent un accès praticable dans le périmètre : une paroi
ne peut pas servir de raccourci logistique.

La navigation contourne maintenant les alliés stationnaires serrés. Ces
obstacles temporaires ne modifient pas le terrain source. L'affichage ajoute
les postes à la profondeur du monde et à la minicarte, les cargaisons portées,
les chantiers et les effets issus des reçus de combat et de soin. Le brouillard
exploré est adouci pour ne pas dessiner sa résolution interne.

La route `/clan-war/rts` utilise toute la hauteur du navigateur. Le panneau
Logistique affiche les postes connus, les renforts, les tâches et le registre
du mandat. Les stocks, réservations et effectifs du HUD viennent du moteur.
Les sols de corniche, basalte, glace et coque utilisent des matières distinctes.

### Commandes principales

| Commande | Fonction |
| --- | --- |
| Clic / rectangle | Sélectionner des combattants |
| Clic droit | Donner une destination ou une cible |
| Maj + ordre | Enchaîner les destinations |
| A / E / H / X | Progression offensive / objectif / tenir / arrêter |
| L | Ouvrir ou fermer la logistique |
| F / C | Localiser l'objectif / sélectionner le combattant suivant |
| Flèches, ZQSD, molette | Caméra et zoom |
| Ctrl + chiffre | Affecter un groupe |
| Espace | Pause tactique |
| Tab | Parcourir les contrôles accessibles |

Les sauvegardes V235 utilisent `yautja.clan-war.rts25d.v235`. La clé V234 est
relue seulement si la nouvelle est absente. La migration conserve les RAV
historiques et initialise les nouvelles caches vides. Une sauvegarde V235
corrompue est refusée ; elle ne provoque pas de retour silencieux vers V234.

## Assaut latéral : préparation, ordres et renforts

La préparation et la reprise commencent en pause. Le joueur peut avancer un
échange réel avec le bouton dédié ou N, puis reprendre avec Espace. Le stage
affiche le bastion à abattre, les 95 échanges disponibles, les vagues réellement
financées et la prochaine arrivée. Une formation se sélectionne sur la scène
ou dans le dock de commandement.

La file de renforts conserve son ordre et attend les AP ainsi qu'une entrée
libre. Le paiement a lieu à l'admission, jamais à la simple mise en file. La
suppression d'un ordre non admis ne crée donc aucun remboursement. Les
déploiements manuels suivent la même contrainte d'espace.

Camouflage, tenue de ligne, posture défensive, feu concentré, recul et
extraction sont disponibles depuis le dock. Leurs états et motifs de refus
proviennent des véritables commandes. Le rappel général conserve désormais
les blessures des formations tombées ; les réserves non engagées ne gagnent
pas artificiellement d'expérience.

Les poussières, tirs, impacts et extractions consomment les reçus de mouvement
et de combat. Un tir simultané à la mort du tireur reste visible. Aucun soin
n'est simulé dans l'assaut pour justifier l'effet de soin du RTS. La scène
conserve sa voie physique 1D ; les plans de décor apportent de la profondeur
sans constituer de nouvelles collisions.

Le plein écran natif est proposé. Si l'intégration du navigateur le refuse,
une vue agrandie dans la page garde les commandes accessibles. Échap revient
à la vue embarquée avec restauration du focus.

## 230 PNG runtime indépendants

Les fichiers sont sous `public/game/clan-war/v235/`. Le répertoire
`art-source/clan-war-v235/` conserve 16 PNG originaux, les prompts, scripts de
découpe, rectangles, pivots, empreintes et audits. Ces sources incluent les
reprises écartées du runtime et ne gonflent pas le compte des sprites utilisables.

| Contenu | Nouvelles images générées | Images existantes extraites | Total |
| --- | ---: | ---: | ---: |
| Poses d'unités | 64 | 92 | 156 |
| VFX : huit séquences de quatre images | 32 | 0 | 32 |
| Décors de biome | 8 | 0 | 8 |
| Accessoires de terrain | 0 | 12 | 12 |
| Structures W3 | 0 | 18 | 18 |
| Matières de sol opaques | 4 | 0 | 4 |
| **Total** | **108** | **122** | **230** |

Les 92 poses extraites regroupent 60 vues natives, soit les 30 rôles dans les
deux sens, et les 32 poses animées V234 de U07/U14. Les nouvelles séquences
concernent U02, U05, U09 et U20. Six rôles disposent ainsi de séquences courtes ;
les 24 autres restent des poses fixes. Le lancer U09 vers la gauche est la
seule nouvelle attaque animée de ce lot. Les inspections, gardes et travaux
d'outil ne sont pas déclarés attaques.

Le resolver conserve la famille visuelle d'une orientation lorsque l'action
demandée manque. U09 gauche, sans cycle de garde, maintient une vraie frame
immobile au lieu de marcher sur place. Les deux orientations ne proviennent
jamais d'un miroir automatique. Le render utilise les pivots locaux propres
à chaque image indépendante.

Les huit effets sont `plasma-shot`, `plasma-muzzle`, `plasma-impact`,
`dust-step`, `sparks-impact`, `heal-pulse`, `shield-hit` et `extraction-ring`.
Ce sont des effets originaux du jeu ; leurs noms ne certifient pas des
technologies canoniques. Les décors ajoutés comprennent roche volcanique,
roche gelée, arbre, arche, eau, fissure de lave, champignons et fougère.

### Atelier de consultation

`/clan-war/atelier` présente les 30 rôles, les effets et les 42 décors,
structures et matières. Il permet de choisir le mouvement demandé, vérifier
les deux orientations, figer les poses, changer le fond et télécharger
chaque PNG. Les étiquettes indiquent la pose effectivement disponible.

`runtime-inventory.json` décrit chaque rôle, les actions disponibles et tous
les chemins. Les opérations de découpe ne redimensionnent, recolorent,
retournent ou redessinent aucun pixel. Les échantillons RGBA ou RGB extraits
correspondent aux rectangles sources. Cette propriété **ne constitue pas une
certification artistique 1:1**. `humanArtValidated` et `canonCertified`
restent à `false` ; les raccords des matières de sol ne sont pas certifiés.

## Vérification

- 85 tests réussis : 60 sur l'assaut et ses régressions, 22 sur le RTS et sa
  logistique, trois sur la résolution et les fichiers artistiques.
- Le contrôle TypeScript global a réussi sans diagnostic, avec une limite
  mémoire V8 de 5120 Mo. Les contrôles ciblés des deux interfaces réussissent.
- Le build Next complet, incluant webpack, TypeScript, génération de pages
  et traces, a réussi. `/clan-war/rts` et `/clan-war/atelier` sont des routes
  dynamiques rendues à la demande.
- Dans le navigateur de prévisualisation : recrutement de U18 pour 10 RAV et
  deux PC, arrivée effective d'un neuvième combattant, restauration en pause
  d'un renfort en route, construction débitée de 14 RAV, reconnaissance d'une
  cache et ordre de capture observés.
- Dans l'assaut : U02 déployé, U05 mis en file, pause et avance échange par
  échange vérifiées ; le coût de 16 AP apparaît à l'admission de U05.

Les tests de logistique isolent certaines transitions du combat. Ils ne
certifient pas l'équilibrage intégral des 24 batailles ni une performance
mobile mesurée. Les animations à huit directions, les blessures/chutes de
tous les rôles et une économie complète de base restent à produire.

La livraison dans la PR ne signifie pas que la branche de production est
fusionnée ou que le déploiement distant a terminé.
