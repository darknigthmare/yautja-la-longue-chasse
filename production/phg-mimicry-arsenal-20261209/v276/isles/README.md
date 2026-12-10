# The Isles V276 — uploads natifs avant les passes 3D

## Résultat et périmètre

Le rendu regroupe désormais les transferts des textures des chasseurs visibles
avant les passes de décor, d’ombres et de réfraction. La comparaison WebGL réelle
conserve **15/15 images RGBA identiques**, le même nombre de passes et les mêmes
transferts : **28 corps et 12 optiques** sur les états comparés. La perte puis la
restauration du contexte est également vérifiée, avec la même image récupérée.

**Les gates complets V274 `receiver13` et `multiclient21` restent ouverts.** Ce lot
ne démontre pas une réduction de la latence réseau et ne constitue pas une
validation du jeu multijoueur complet. Les limites restent exactement **250 ms**
pour le démarrage vocal, **750 ms** pour la pose et **560 ms** pour le flash.

Référence propre de départ : `b365b59cfc6bc5b2a423d6acf3612ae5c9d09800`.
Le bilan lisible par machine est dans [validation.json](validation.json).

## Diagnostic fondé sur les preuves existantes

L’examen du trajet réseau confirme que la réception V272 rafraîchit déjà le
contrôleur audio directement dans le callback du transport. Aucun prochain rendu
n’est attendu volontairement pour démarrer la voix.

La preuve V274 du contrôle vocal en échec mesure un âge vocal de **517,2 ms** à
l’admission, puis seulement **0,6 ms** entre l’entrée du callback et le
rafraîchissement audio. Celle du second flash camouflé mesure un âge de **611,5 ms**
à la réception. Le refus et la consommation de ces événements expirés sont donc
corrects ; ils ne doivent pas être rejoués plus tard.

Le profil Three V274 de six images visibles localise **1093,4 ms cumulées** dans
les appels `texSubImage2D` des corps natifs, soit environ **182,2 ms par image**.
Ces appels ont lieu dans la passe transparente, après les commandes de rendu du
décor et des ombres. Le profil établit l’occupation synchrone de ces appels ; il
n’isole pas le temps GPU. L’hypothèse traitée ici est qu’un transfert de canvas
intercalé entre les dessins peut attendre des travaux GPU précédents.

Les chemins, empreintes Git et extraits pertinents des rapports publiés sont
conservés dans [prior-v274-findings.json](prior-v274-findings.json). Ces extraits
sont des analyses de preuves historiques, pas de nouvelles exécutions.

## Modification de production

`app/game/isles/islesSceneV1.ts` prépare les matrices de caméra, applique le même
filtrage de visibilité, de couches et de frustum que le rendu natif, puis appelle
`renderer.initTexture` pour les corps et les optiques effectivement échantillonnés.
Les textures hors champ restent marquées pour mise à jour et sont transférées
avec leur image actuelle lorsqu’elles redeviennent visibles. Aucune animation,
image intermédiaire, résolution ou passe 3D n’est supprimée.

La précharge est suspendue lorsque le contexte WebGL est perdu. Les ressources
continuent d’appartenir aux mêmes scopes de scène ; aucune texture, copie de
canvas, boucle d’animation ou instance audio supplémentaire n’est créée.

## Validation ciblée

Le script `scripts/qa-isles-texture-upload-order-v276.mjs` compare la scène de
production du commit de départ à la scène modifiée, avec le vrai moteur Three et
un vrai contexte WebGL2. Les deux chasseurs utilisent des motifs géométriques
explicitement déclarés. La petite carte et ces motifs isolent le transfert des
textures ; ils ne remplacent pas une recette avec les illustrations natives et
la carte complète.

La comparaison couvre les visions normale, thermique, électrique et technologique,
le camouflage partiel et complet, le déplacement, l’extinction et le retour des
optiques, la sortie du frustum, le masquage et le retour du pair. Elle vérifie :

- 15 paires d’images RGBA strictement identiques ;
- mêmes appels des peintres natifs et mêmes admissions de textures ;
- tous les transferts natifs avant les passes 3D dans la version modifiée ;
- aucun transfert pendant la perte du contexte, puis quatre à la restauration ;
- même framebuffer après restauration et libération de toutes les ressources.

Le rapport faisant foi pour les dernières sources est
[texture-order-webgl-final/verification.json](texture-order-webgl-final/verification.json).
Le contrôle des empreintes après exécution n’a détecté aucun changement des
sources de cette fixture.

Deux fenêtres de mesure courtes sont également conservées : deux images de
préchauffage puis six images mesurées par état, sans lecture de pixels ni capture
pendant la fenêtre. Voici les médianes de durée CPU de l’appel de rendu :

| Exécution | État | Avant | Après |
| --- | --- | ---: | ---: |
| Première mesure ciblée | Visible | 2,05 ms | 0,95 ms |
| Première mesure ciblée | Camouflé avec optiques | 2,75 ms | 1,65 ms |
| Dernière validation | Visible | 0,85 ms | 0,85 ms |
| Dernière validation | Camouflé avec optiques | 5,60 ms | 1,40 ms |

La variation entre exécutions est conservée. Ces petits échantillons, exécutés
dans l’ordre avant puis après, ne prouvent ni un gain constant, ni un taux
d’images par seconde sur matériel joueur, ni le respect du délai vocal réseau.
L’amélioration établie est le regroupement des transferts sans altération des
pixels ou de leur admission.

Les tests Node ciblés ont produit 46 succès sur 47 à la première passe. Le seul
échec provenait du harness qui extrait `drawHunterLayered` sans lui fournir les
nouveaux helpers d’armes. Ce harness est maintenant raccordé aux vrais
`weaponModelChargeRatio` et `selectedProducedArsenal` ; ses **11/11 cas** passent,
assertions conservées. Les 47 cas distincts ont donc un résultat final positif
sur ces deux exécutions, sans prétendre avoir relancé le lot complet après la
correction. Les journaux initiaux et corrigés sont dans [checks](checks).

## Tentatives complètes et limites restantes

Trois tentatives du profil complet ont été conservées séparément. Les deux
premières expirent pendant l’installation de l’interface ; la troisième atteint
la scène puis l’onglet Chromium plante pendant l’attente du chasseur distant.
Toutes sont `DIAGNOSTIC_INCOMPLETE`, sans image de la fenêtre de mesure.
Le motif exact du crash n’est pas établi par ces journaux.

Le profileur V274 a reçu deux corrections d’installation : reconnaître le vrai
chemin du module Three quand `node_modules` est partagé par lien, et laisser
60 secondes aux actions de démarrage avant de rétablir les 15 secondes usuelles
une fois les deux chasseurs prêts. L’assertion des trois transformations
d’instrumentation est conservée. Ce délai de démarrage ne modifie aucun seuil
de fraîcheur du produit ni aucune fenêtre mesurée.

Une première demande de restauration WebGL dans la fixture légère expirait déjà
sur la baseline. Le banc rend maintenant la main au navigateur après l’événement
de perte avant de demander la restauration. Le journal de cette tentative est
conservé ; la relance finale passe pour les deux versions de la scène.

Le contrôle sémantique TypeScript global au lot est laissé au gate partagé du
parent. Ce sous-lot n’en revendique pas l’exécution. Aucun commit ni push n’a été
effectué par cet agent.
