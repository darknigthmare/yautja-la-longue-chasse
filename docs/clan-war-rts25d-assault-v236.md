# Guerre des clans — positions d’assaut, tactique RTS et sprites V236

Cette livraison poursuit [V235](clan-war-rts25d-assault-v235.md) dans la même
[PR #254](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/254), sur
`feat/clan-war-rts25d-assault-art`. Elle part du commit
`063f4ae8b42c35e2388f4cdc2cd48e479b14c067`. Les deux modes et l’atelier emploient
les fichiers indépendants du registre artistique commun.

## RTS 2,5D : ordres persistants et ouvrages physiques

Le terrain reste continu : la sélection, les destinations, les formations,
les trajectoires et les empreintes des ouvrages utilisent les coordonnées du
monde. La discrétisation interne du cheminement et du brouillard n’est pas une
grille de cases sur laquelle le joueur déplace ses unités.

### Patrouiller, orienter, défendre

Le panneau **Tactique** permet de tracer une patrouille en deux points,
d’orienter une formation par glissement et d’affecter une position défensive.
Le moteur accepte des patrouilles de deux à six points ; l’interface de cette
livraison expose le trajet aller-retour à deux points. Les formations ligne,
coin et colonne donnent à chaque combattant une destination propre. La ronde
reprend après un contact. Une garde possède un secteur et revient à son poste.
Un ordre individuel explicite retire l’unité concernée de son ordre collectif.

Les règles d’engagement **Défensive**, **Offensive** et **Cessez-le-feu**
contrôlent la réaction automatique. Une cible ordonnée explicitement reste
prioritaire sur le cessez-le-feu. Les ennemis distinguent gardes et raiders,
réagissent aux postes observés, peuvent viser un porteur visible et se replier
lorsqu’ils sont blessés. Ils ne reçoivent ni soins ni renforts gratuits.

Les repères de patrouille, les emplacements individuels, le front défensif et
la zone de couverture sont projetés sur le terrain. Le placement d’un ouvrage
montre son empreinte, son accès et le motif d’un refus. Le contrôle coûteux du
fantôme est limité à une vérification toutes les 125 ms ; la commande valide
toujours l’emplacement exact avant de dépenser le ravitaillement.

### Trois ouvrages, avec pièces à transporter

| Ouvrage | Coût W3 | Opérateur W3 | Effet tactique implémenté |
| --- | ---: | --- | --- |
| W3-S01 — Poste de veille | 6 RAV | U02 | Vision augmentée de 150 unités de monde ; terrain surélevé requis |
| W3-S06 — Plateforme de tir | 10 RAV | U13 | Couverture directionnelle absorbant un point de dégâts |
| W3-S07 — Seuil renforcé | 12 RAV | U07 | Défense frontale augmentée de 15 % |

Le prix, l’entretien et le spécialiste viennent des lignes W3 du projet. Les
six secondes de chantier correspondent à `buildTurns × 3`. Géométrie, PV,
portées, angles, conversion en secondes et durée d’entretien sont des règles
d’équilibrage ajoutées au jeu ; elles ne sont pas présentées comme des faits
canoniques de la franchise.

Le paiement réserve un kit au dépôt. Le spécialiste doit le prendre, le porter
jusqu’au site puis travailler sur place. Un porteur tombé laisse le kit au
sol ; un autre spécialiste peut reprendre la tâche. Une annulation rembourse
une seule fois un kit encore au dépôt. Le kit déjà sorti reste une dépense.
Les chantiers et ouvrages achevés constituent des obstacles physiques ; les
accès réservés aux objectifs, postes et itinéraires sont protégés lors du
placement. Le mandat limite à quatre les ouvrages non annulés ou détruits.

Un ouvrage achevé exige son opérateur présent, une ligne d’accès dégagée, une
position non contestée et une période d’entretien payée pour fournir son
effet. Chaque période coûte un RAV et dure douze secondes d’activité simulée.
Les règles, le panneau et les indications de couverture utilisent le même
prédicat d’activité. L’extension de vision du poste de veille est aussi lue
par le rendu du brouillard. Une structure abandonnée ne continue donc pas à
afficher une protection active simplement parce que l’entretien a été payé.

Les réserves du mandat restent finies. Construction et entretien rejoignent
le registre comptable V235 ; les caches, les renforts et les soins conservent
leurs règles. Ce système n’ajoute pas encore une économie complète de base,
des chaînes de production ou un arbre technologique.

### Commandes et sauvegarde

| Commande | Fonction ajoutée |
| --- | --- |
| T ou B | Ouvrir le panneau Tactique |
| P puis deux clics | Définir la patrouille |
| G puis clic et glissement | Définir une garde orientée |
| Déployer en formation, puis glisser | Positionner et orienter le détachement |
| Placer l’ouvrage, puis clic | Valider une implantation et réserver son kit |
| R / Maj + R | Tourner l’orientation prévue de 45° |
| Échap ou clic droit pendant le placement | Annuler l’ordre en préparation |
| Espace | Suspendre ou reprendre la simulation |

Les autres commandes V235 restent disponibles. La nouvelle clé est
`yautja.clan-war.rts25d.v236`. V235, puis V234, sont lues seulement si la clé
plus récente est absente. La migration n’ajoute pas de réserve de RAV. Les
patrouilles, orientations, règles d’engagement, kits, chantiers et entretiens
sont sérialisés. Les coûts sont recalculés à partir des sources, et les
géométries, horloges, opérateurs et états incompatibles sont refusés.
Le chargement neutralise le mode d’attaque précédemment armé. Le fantôme de
construction invalide aussi ses contrôles après une annulation pendant la
pause, même lorsque le temps et le stock de RAV ne changent pas.

## Assaut latéral : terrain utile et décisions de formation

Les nouveaux mandats reçoivent trois positions liées au territoire :
**Approche**, **Seuil central** et **Redoute**. Leur position et l’intégrité
initiale des abris sont déterministes. Les tirs érodent réellement les
couverts, qui absorbent au plus deux points par frappe ; le corps à corps les
contourne. Le passage central ralentit le segment de déplacement qui le
traverse.

La formation sélectionnée peut rejoindre une position, tenir sur place,
reprendre la poussée vers le bastion ou se replier vers l’extraction. Chaque
réorientation coûte quatre AP, sauf le repli continu qui en coûte huit. Un
ordre déjà actif n’est pas refacturé. Le trajet vers un couvert et le repli se
font réellement sans tirer ; l’occupation et les formations présentes
contraignent les déplacements. Atteindre la zone d’extraction ne déclenche
pas une extraction automatique.

| Rôle | Compétence | Coût et conséquence |
| --- | --- | --- |
| U07 | Verrou de passage | 18 AP, au seuil central ; trois échanges de tenue, absorption frontale et approche adverse ralentie |
| U14 | Tir de rupture | 24 AP ; frappe réelle, six points de couvert brisés, puis deux échanges sans tirer pour refroidir |
| U15 | Filet d’arrêt | 18 AP ; cible visible immobilisée deux échanges, avec sa capacité de tir conservée |

Ces compétences ont un usage par formation et par mandat. Le tir de rupture
remplace le feu concentré pour U14. Les conditions, coûts et refus affichés
viennent des commandes du moteur. L’IA adverse choisit entre progresser,
occuper un couvert, tirer et se replier à partir de la situation visible et de
ses blessures. Les intentions d’un échange sont prises sur son état initial,
afin que l’ordre de résolution des tirs ne supprime pas une riposte simultanée.

Les marqueurs de terrain montrent l’intégrité des abris ; le dock affiche
l’ordre et la compétence du rôle. Les effets de rupture, absorption et filet
consomment les événements effectivement produits. L’intégrité peut changer
plusieurs fois pendant la résolution, mais aucun simple changement visuel ne
crée des dégâts. Les blessures et pertes continuent à alimenter le résultat
de l’opération sans fabriquer des gains de campagne.

Les anciens mandats déjà actifs conservent leur déroulement V235 ; l’extension
est initialisée sur les nouveaux mandats. La lecture d’une nouvelle sauvegarde
avec un ancien bundle n’est pas garantie. La scène conserve une voie physique
latérale 1D ; ses plans de décor apportent de la profondeur visuelle.

## Ressources indépendantes et couverture artistique

Le bilan exact est généré dans
[`runtime-inventory.json`](../art-source/clan-war-v236/runtime-inventory.json)
par `node art-source/clan-war-v236/build-runtime-inventory.mjs`. Il liste les
fichiers du runtime, leurs empreintes, les sources et les actions que le
resolver emploie réellement. Les sources originales et les essais écartés
ne gonflent pas le compte des sprites utilisables.

| Famille | Ajout V236 | Cumul V235 + V236 |
| --- | ---: | ---: |
| Poses latérales d’unités | 184 | 340 |
| Vues RTS fixes sous huit angles | 24 | 24 |
| Images d’effets | 16 | 48 |
| Décors, états de structures et matières | 6 | 48 |
| **PNG runtime indépendants** | **230** | **460** |

Les 184 nouvelles poses couvrent 23 rôles, avec quatre images de marche par
orientation. Avec les six rôles animés précédemment, **29 rôles sur 30 ont une
marche bidirectionnelle**. Le pack cumulé comprend douze effets. Cette vague
conserve trente PNG sources, dont les deux essais remplacés de U15 et U30 ;
ils sont distincts des 230 PNG de jeu ajoutés.

Les nouvelles marches sont dessinées séparément dans les deux orientations,
avec quatre poses par côté. Le lance-filet de U15 a nécessité une correction
ciblée pour conserver le bon bras ; le premier essai est conservé comme
source écartée. Les 24 vues RTS de U02/U07/U14 sont huit angles **fixes** par
rôle, utilisés à l’arrêt. Les mouvements et attaques gardent leurs véritables
séquences latérales ; ces vues ne sont pas comptées comme huit directions
animées.

Les quatre nouvelles séquences sont `construction-dust`, `cover-break`,
`brace-impact` et `net-snare`, chacune en quatre images. Les trois ouvrages
reçoivent chacun un état achevé et un état détruit. Les poussières de chantier
suivent une progression réelle et les ruptures une transition effective vers
la destruction. Une reprise ne rejoue pas les anciennes destructions.

L’atelier `/clan-war/atelier` ajoute les onglets **Vues RTS** et **Couverture**.
Ce dernier affiche pour chaque rôle la marche et l’attaque dans chaque sens,
ainsi que les angles fixes disponibles. Une pose fixe de secours ne valide
jamais une animation manquante. Chaque image reste téléchargeable séparément.

Les extractions sont des rectangles exacts des originaux RGBA, sans miroir,
redimensionnement, recoloration ou dessin supplémentaire. Les pivots, tailles,
rectangles sources, empreintes et contrôles d’alpha sont conservés dans
`art-source/clan-war-v236/`. Les séparations de cellules peuvent être ajustées
dans les zones transparentes pour conserver un pied ou un équipement qui
dépasse la grille nominale. L’égalité des pixels valide la découpe ; elle ne
certifie pas une fidélité artistique ou canonique 1:1. Les champs
`humanArtValidated` et `canonCertified` restent à `false`.

Les marches courtes doivent encore recevoir une revue humaine des raccords,
des appuis et des proportions en jeu. U01 conserve ses poses natives. La
plupart des cycles d’attaque, les cycles complets de blessure et de chute,
ainsi que les marches et attaques sous huit angles restent à produire.

## Vérification et limites de livraison

- **110 tests réussis, zéro échec et zéro test ignoré**, en 35,1 secondes :
  73 assaut/régressions, 30 RTS/logistique/tactique et sept ressources
  artistiques. Le contrôle final exige les 23 nouveaux rôles, 184 poses,
  230 nouveaux PNG et 460 fichiers runtime cumulés ; il compare les découpes
  aux pixels des sources, puis le registre à l’inventaire réel.
- **TypeScript strict ciblé réussi** sur les interfaces RTS, Tactique, Atelier,
  Assaut et leurs imports, sans diagnostic, avec une limite mémoire de 2048 Mo.
  Les deux moteurs ont également passé leurs contrôles ciblés indépendants.
- ESLint ciblé du moteur RTS : zéro erreur, zéro avertissement. L’interface
  commune conserve quatre avertissements `no-img-element` pour ses PNG natifs,
  avec zéro erreur. Les images du catalogue restent affichées sans optimisation
  qui modifierait leurs pixels.
- Le bundle de prévisualisation des trois scènes a été reconstruit avec les
  fichiers définitifs. La configuration Next et les dépendances n’ont pas été
  modifiées.
- **Le build Next complet local n’a pas abouti** : les deux essais, avec des
  limites V8 de 5120 puis 3072 Mo, ont été interrompus par `SIGKILL` pendant
  webpack, sans diagnostic TypeScript ou de compilation. Le contrôle
  TypeScript global séparé s’est aussi arrêté avec le code 137 et un journal
  vide. Aucun de ces contrôles n’est déclaré réussi et aucune vérification
  n’a été désactivée. Le résultat du déploiement distant doit être lu sur le
  commit publié dans la PR.

Un [passage instrumenté du moteur seul](../art-source/clan-war-v236/engine-benchmark.json)
sur RTS01 a conservé huit alliés, six ennemis et le terrain réel pendant 900
pas de 1/30 s. Quatre alliés patrouillaient et quatre tenaient une garde :
temps moyen de 0,360 ms par pas, p95 de 1,273 ms, maximum de 3,396 ms et dix
changements de repère. Ce passage Node de trente secondes simulées ne mesure
ni le rendu, ni React, ni le décodage des sprites, ni les FPS ; il n’explique
pas la cause de l’arrêt du navigateur.

Les commandes, résultats et limites sont conservés dans
[`validation.json`](../art-source/clan-war-v236/validation.json), avec les
journaux des tests et des tentatives de build.

Le parcours navigateur observé a confirmé la préparation d’une patrouille en
deux points, son ordre actif dans le panneau, l’acceptation du cessez-le-feu
et les restrictions d’opérateur des ouvrages. Le navigateur a ensuite signalé
un arrêt de son moteur de rendu, puis des délais de protocole ; les autres
parcours V236 n’ont pas pu être terminés dans cette session. Les preuves
automatiques de construction, de sauvegarde et de combat restent distinctes
de cette vérification visuelle partielle. Aucune mesure de fluidité mobile ou
certification d’équilibrage des 24 batailles n’est annoncée.

Les références externes épinglées par `GAMEDEV_AGENT_GUIDE.md` ont été
demandées, mais leur contenu n’était pas accessible pendant cette session.
L’implémentation repose sur les sources locales du projet et les contrats de
V234/V235. Aucune dépendance n’a été migrée. Une livraison sur la PR ne signifie
ni fusion dans la branche de production, ni succès automatique du déploiement
distant.
