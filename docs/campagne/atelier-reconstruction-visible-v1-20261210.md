# Reconstruction visible — reprise qualifiée du 10 décembre 2026

> Complément ultérieur : [l’absence du bras avant soin](atelier-absence-bras-v1-20261210.md) est corrigée et qualifiée séparément sur `ebc1d32e4` (21 contrôles). Le présent document conserve la portée et les limites de son ancienne tête `9201f34e8`.

## Résultat

Le parcours **coup natif → retour de chasse → marche jusqu'à l'infirmerie →
reconstruction gratuite → rechargement du document → déplacement** a été
rejoué sur le commit propre `9201f34e80c7db2ff67b8a390aff9a5b783bdf0a`.
Les **15 contrôles passent**, avec **zéro ressource absente**, **zéro exception
navigateur** et **quatre captures ouvertes et inspectées**.

Le bras mécanique droit se voit dans le panneau médical réel, puis sur l'acteur
jouable du vaisseau après rechargement. Ses trois segments remplacent leurs
homologues biologiques ; le bras opposé et les résidents du vaisseau conservent
leur propre anatomie. Le dossier garde une seule blessure de cette rencontre
et le reçu de reconstruction gratuite. L'honneur, le rang et les marques restent
identiques avant et après le soin.

Cette preuve appartient à la branche clinique récupérée. Elle ne qualifie pas
automatiquement une future composition avec les autres PR ni un déploiement.
Le [reçu de reprise](../../production/player-prosthetics-visual-v1/resume-20261210/verification.json)
regroupe commandes, résultats, empreintes et limites.

## Point de reprise et changement supplémentaire

Le commit `1c8ae9f50` conserve les 119 fichiers locaux de la conversation
précédente : raccordements cliniques, calibration des biomasks et preuves
historiques. Les empreintes des **2 598 entrées applicatives et de contenu** de
la chaîne clinique retrouvée correspondent à celles du nouveau passage. Les
anciens rapports restent inchangés et conservent leur état de travail initial.

Un défaut de qualification a été corrigé :
`tests/user-hunter-variants.test.mjs` extrait plusieurs fonctions natives de
`HuntCanvas`, mais son bundle n'exportait pas leurs nouvelles dépendances
cliniques. Le commit `9201f34e8` exporte le **vrai module**
`playerProstheticsVisualV1`. Les assertions de chargement, de rendu incomplet et
de conservation de l'apparence demeurent en place ; aucun comportement de
remplacement fictif n'a été ajouté au test.

## Chaîne réellement exécutée

L'initialisation déclarée place une campagne devant un coup télégraphié du
Gardien des ruines : risque sévère sélectionné, huit points de vie, un médicomp,
zéro marque et aucune blessure préalable. Les événements suivants sont produits
par les composants, entrées et transactions du jeu. Aucun résultat de soin,
traumatisme ou état final n'est injecté après cette initialisation.

| Étape | Observation vérifiée |
| --- | --- |
| Impact du Gardien | Contact natif, Second Wind consommé, bras droit perdu dans le dossier. |
| Retour de chasse | Une tentative et un traumatisme réglés dans la même sauvegarde ; sidecar clos. |
| Accès au soin | Marche réelle, passages de portes confirmés et arrivée au poste physique de la baie médicale. |
| Reconstruction | Pose possible avec zéro marque, sans sanction culturelle médicale ; la perte du membre naturel demeure enregistrée. |
| Apparence au poste | Trois segments mécaniques chargés et visibles, sans double bras biologique. |
| Rechargement complet | Même dossier, même reçu et même bras visible sur le personnage jouable ; les résidents n'héritent pas de ce dossier. |
| Reprise | La commande clavier déplace effectivement le chasseur après le rechargement. |

Le [rapport brut](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/report.json)
porte le SHA-256
`78aead11217131d4e14b259c3396a8052567f14a5da2ddef6d58daa305252948`.
Le [lien aux sources compilées](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/source-binding.json)
porte le SHA-256
`81aea61b147edf231ffb524e59331242133d2f00fa4243b954dc45a4230eeaf0`.
Le rapport enregistre `workingTreeAtStart: ""`.

### Captures inspectées

- [Blessure jouée et chasse en pause](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/01-played-injury-paused.png) : décor de la rencontre présent ; le panneau de pause masque une partie de la scène, donc cette image n'atteste pas seule l'anatomie.
- [Retour et orientation vers les soins](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/02-native-return.png) : le bilan nomme la perte du bras droit et la reconstruction prise en charge.
- [Reconstruction au poste physique](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/03-reconstructed-at-physical-station.png) : le bras mécanique droit apparaît sur le côté gauche de l'écran ; le diagnostic indique la fonction restaurée.
- [Acteur après rechargement](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-02/04-visible-reconstruction-after-reload.png) : même bras mécanique sur le pont, équipement conservé, aucune icône d'image cassée observée.

Cette inspection vérifie le raccord technique. Elle ne confère pas une
validation artistique humaine ni le statut `validated`.

## Contrôles de code

| Contrôle | Source et résultat | Limite |
| --- | --- | --- |
| Prothèses, combat anatomique, sauvegarde, retour, rig et traversée | `1c8ae9f50` : **82 tests réussis**, aucun échec. | Exécution locale, distincte du futur arbre intégré. |
| Variantes utilisateur après correction du bundle de test | `9201f34e8` propre : **30 tests réussis**, aucun échec ; [journal brut](../../production/player-prosthetics-visual-v1/resume-20261210/user-hunter-variants.txt). | Le test utilise ses variantes synthétiques déclarées ; la prothèse réelle est qualifiée par la chaîne native séparée. |
| ESLint ciblé | Module et panneau cliniques, deux recettes, deux tests : réussi. | Une tentative plus large incluant les grands hôtes a épuisé le heap Node d'environ 2 Go et n'est pas déclarée réussie. |
| Parcours natif | `9201f34e8` propre : **15/15**, 0 ressource absente, 0 exception. | Un checkpoint déclaré ; pas une campagne entière ni un build Next. |

La première tentative neuve s'est arrêtée sur le chargement différé du
GameClient, après 45 secondes d'attente du bouton de reprise. Son
[rapport d'échec](../../production/player-prosthetics-visual-v1/resume-20261210/native-clinical-01/report.json)
est conservé. La tentative suivante utilise `GIT_NO_LAZY_FETCH=1`, réglage local
déjà employé dans la recette historique, sans modifier l'application ni les
délais. Aucun diagnostic d'exception applicative n'a été établi sur la tentative
interrompue.

## Règles cliniques et culturelles conservées

Les soins essentiels, la réparation et la reconstruction médicalement
nécessaire restent gratuits. La transformation volontaire exige une présence
physique dans l'atelier complet du clan, un consentement explicite et le prix
annoncé : 40 marques pour un bras ou une jambe, 30 pour un œil. La défiance
traditionaliste locale demeure de −4 par emplacement, une seule fois, sauf
pour le personnage déjà Bad Blood. Ni rang ni honneur global ne sont retirés.

Cette défiance est une coutume originale du clan, décrite dans la
[règle clinique existante](atelier-reconstruction-v1-20261208.md), sans prétendre
que toute prothèse volontaire serait interdite dans la franchise. Les modes
assisté et standard ainsi que les protections des séquences de jeunesse
conservent leurs règles. Ce raccord de rendu n'ajoute ni arme, ni bonus de
dégâts, ni capacité, ni nouveau malus.

## Limites encore ouvertes

Les pièces de bras réemploient les six PNG de la référence utilisateur
`ref12-crowned-cyber-hunter`. Il s'agit d'une adaptation originale du clan,
`generated-unvalidated`, sans reproduction Bionic ou Jotun certifiée 1:1.

Le système graphique de cette tranche couvre les bras reconstruits. Il ne
dessine pas encore l'absence ou le moignon avant le soin, ni une reconstruction
des jambes ou des yeux, ni un état graphique propre à une prothèse endommagée.
Les autres hôtes non raccordés restent inventoriés dans le
[suivi du rendu](../../production/player-prosthetics-visual-v1/README.md).

Le host de vérification exécute le vrai GameClient et React de production avec
le CSS PostCSS original, dans un bundle esbuild. Le routage, le rendu serveur,
l'hydratation Next, la compilation de production et le déploiement restent des
vérifications séparées. La future fusion doit repasser ses contrôles sur son
propre commit.
