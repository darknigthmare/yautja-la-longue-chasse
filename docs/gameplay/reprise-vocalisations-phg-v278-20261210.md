# Vocalisations et PHG — reprise V278

10 décembre 2026. Base : `main`, commit
`c8345f74a01ef491f1145fd20d71f72c0cf04766`.
La continuation V277 de la PR #307 est déjà intégrée par la consolidation #311.
Ce lot poursuit les dispositifs physiques et leur voix dans cette base commune.

## Dispositifs touchés pendant leur déploiement

Le parcours natif `activateGearSlot` → `updateProjectiles` ignorait les leurres,
pièges de capture et détecteurs dont la phase était `flying`. Leur destruction
était testée dans le module de pièges, mais un véritable projectile ne pouvait
pas atteindre ce chemin pendant le vol.

Les trois types sont maintenant des cibles physiques dès leur lancement.
Le balayage prend aussi le rayon réel du projectile : auparavant, la valeur
fixe de trois pixels pouvait laisser un projectile large effleurer un appareil
sans contact. Les murs, couvertures, acteurs et dispositifs sont rencontrés
dans leur ordre réel sur la trajectoire.

Après destruction, l'appareil, son effet d'équipement et ses émissions audio en
attente sont retirés. Il ne peut plus s'armer, immobiliser une proie ou produire
une nouvelle détection après la reprise d'un checkpoint. La charge payée au
lancement reste dépensée. Une utilisation suivante paie sa propre charge et
respecte le délai normal de réutilisation.

Un Combistick qui frappe l'appareil reste un exemplaire physique récupérable.
Un Smart Disc déjà en retour se dépose si le dispositif interrompt son trajet,
puis se récupère une seule fois au bon emplacement d'arme. La protection de
lancement du tireur et les projectiles sans dégâts conservent leurs règles.

La [note officielle IllFonic 2.20 du 18 mai 2021](https://forum.predator.illfonic.com/t/patch-notes-2-20-hotfix/21626)
établit qu'un Bear Trap détruit pendant son déploiement ne doit plus capturer
un membre de la Fireteam. Les dimensions, trajectoires 2D et règles communes
aux trois dispositifs restent les adaptations de **La Longue Chasse**.

## Obstruction sonore pendant la lecture

V275 actualisait déjà la distance, le panoramique et le volume pendant la
lecture. Le filtrage des enregistrements restait lié à l'obstacle présent au
départ de la prise. V278 actualise également ce filtrage sur le canal possédé
par chaque dispositif.

Lorsqu'un corps portant le leurre bouge, que le chasseur franchit une paroi ou
qu'une couverture disparaît, le son devient étouffé ou retrouve sa clarté au
cours de la même lecture. La transition est lissée sur 30 ms. L'échantillon,
sa position temporelle et ses identifiants de lecture restent continus.

Le canal possède un seul filtre spatial réutilisé. La fréquence respecte la
limite du contexte audio. En passage dégagé, le filtre est contourné à cette
limite pour préserver la réponse originale, au lieu de cumuler deux filtres
passe-bas. Les appels historiques `setSpatial(gain, pan)` gardent leur routage
initial ; les filtres propres au masque et aux prises restent indépendants.

Le mécanisme s'applique aux captures Congo ainsi qu'aux clics et rugissements
Yautja émis par les pièges. Le changement de filtre ne crée pas de nouveau
canal et ne redémarre pas la prise. Pause, mort, page masquée, destruction de
l'émetteur et fermeture libèrent le canal avec son filtre. Une série déjà
consommée reste consommée.

## Vérification de cette version

Les preuves sont dans
`production/phg-mimicry-arsenal-20261210/v278/`.
Les empreintes avant et après les contrôles ciblés confirment les mêmes
octets pour les quatre fichiers de production modifiés.

| Contrôle | Résultat et portée |
| --- | --- |
| Huit nouvelles régressions de contact sur la base `c8345f74` | 8 échecs reproduits avant correction ; 8 réussites après correction |
| Groupe final collisions, dispositifs, Smart Disc, récupération et audio | **100/100**, aucun échec ni test ignoré, onze fichiers de tests |
| TypeScript strict ciblé | **Zéro diagnostic** sur `HuntCanvas` et les trois modules audio, avec les options du projet et un graphe de 1 107 fichiers |
| Graphe audio de production | Six nouveaux scénarios : déplacement, obstacles, sources vocales et enregistrées, isolation des canaux, libération, ancien routage et limites de fréquence |
| Rendu Web Audio réel | Quatre phases obstruction/libre/obstruction/libre sous Chromium 158, un seul démarrage du tampon, un seul filtre spatial réutilisé |
| Ressources du parcours navigateur natif | 241 fichiers existants, 43 156 132 octets, tous comparés aux blobs Git de la base avant l'exécution |
| Premier parcours navigateur natif | **4/16**, puis arrêt du renderer ; 182 ressources servies, zéro manque et aucune erreur JavaScript collectée avant l'arrêt |
| Second parcours navigateur natif, lancé seul | **8/16**, puis échec de la capture d'écran ; zéro ressource absente et aucune erreur JavaScript collectée avant l'arrêt |
| Lanceur PHG étendu local | Interrompu à 100 secondes sans résultat émis ; reçu conservé comme incomplet |

La mesure Web Audio utilise un signal de calibration à 250 et 6 000 Hz dans
`OfflineAudioContext`. Le rapport des amplitudes est de 0,014619 sous
obstruction, puis de 1,096095415607 en passage libre. Le chemin historique
donne 1,096095415509 : l'écart de 9,88 × 10⁻¹¹ vérifie le contournement du
nouveau filtre dans cette calibration. Ce contrôle ne qualifie pas le mixage
perceptif ou la fidélité acoustique à une scène de film.

Le premier essai sonore, avec deux filtres en passage dégagé, reste conservé
dans `audio/spatial-occlusion-browser-initial-double-filter.json`. Le résultat
final et ses empreintes sont dans `audio/spatial-occlusion-browser.json`.
La reproduction exécutable est `audio/verify-spatial-occlusion.mjs`.

La recette de pause monte le vrai `HuntCanvas`, son fournisseur audio et le
callback d'écriture du `GameClient`. Ses rencontres sont contrôlées ; elle
ne constitue pas un parcours de campagne. Les tentatives interrompues restent
distinctes des réussites. Les nouveaux tests sont raccordés au lanceur PHG et
au workflow existant ; les résultats CI sont attachés à leur commit réel.

## État artistique conservé

Les cinq illustrations V275 restent `generated-unvalidated` et
`not-certified-1-to-1`. Les correctifs physiques et sonores ne modifient pas
leur niveau de validation.

| Identité | Suite artistique encore nécessaire |
| --- | --- |
| `alpha-sickle-phg` | Confirmer les détails, les matériaux et la silhouette au-delà de l'icône de départ |
| `elder-sword-phg` | Inspecter une vue primaire lisible de la lame, de la poignée, de l'encoche et des gravures |
| `city-wrist-launcher-phg` | Inspecter le mécanisme ouvert et une séquence établissant l'origine du tir |
| `oni-chain-whip-phg` | Référencer l'extrémité et la chaîne déployée en plus du boîtier de poignet existant |
| `feral-crossbolt-gun-phg` | Revoir la silhouette et ses gestes portés dans les deux orientations |

Les références et limites Elder/Wrist Launcher restent détaillées dans
[l'audit artistique V276](phg-art-v276-20261209.md). La présence d'une entrée
dans le catalogue et la réussite des tests ne valent pas validation 1:1.
