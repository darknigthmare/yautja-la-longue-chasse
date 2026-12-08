# Abordage natif V14 : plan, soutiens et réserves — 8 décembre 2026

## Portée

Cette tranche raccorde les attaques d’abordage V14 au plan intérieur profond et
aux registres persistants de la volière, de la baie de reconnaissance et de la
mallette de Wolf. Les archives historiques V1/V2 et les premiers V3 sans contrat
terminent leur sortie historique ; une reprise ne leur attribue pas une nouvelle
réserve rétroactivement.

Deux incompatibilités ont été reproduites avec le vrai moteur :

- V14 reconstruisait le plan simple alors que le host ouvrait le plan profond.
  La même fabrique choisit désormais le plan dont l’empreinte est enregistrée.
  Un checkpoint valide ne peut changer de plan au milieu d’un abordage.
- `WEAPON_BY_ID` inclut les mécaniques préparées, dont la mine laser, alors que
  la sauvegarde construit ses améliorations depuis le catalogue équipé
  `WEAPONS`. Exiger une amélioration pour la mine absente faisait refuser tous
  les checkpoints. V14 suit maintenant le catalogue de sauvegarde et conserve
  le verrou des armes préparées.

## Contrats de campagne

`prepareBoardingSupportDepartureV14` ne produit qu’un brouillon. Afficher puis
quitter le briefing ne modifie aucun registre et ne réserve aucune dose.

Le premier checkpoint natif contient les contrats figés `supportSortieV2` et
`fieldSupplyFlightV3`. Le propriétaire appelle
`commitBoardingSupportCheckpointV14`, puis écrit son patch et
`spaceBoardingResumeV4` ensemble. Un refus d’écriture laisse la campagne intacte ;
le même départ propose les mêmes identités et réserves lorsqu’il est réessayé.

Les autosaves vérifient les contrats existants et enregistrent le vrai état de
l’éclaireur, sans redébiter le dépôt. La configuration figée reste celle de
l’abordage si l’équipement de campagne a changé après une suspension.

Le callback `onNativeResult(result, reports)` transmet les rapports du vrai
`MissionResult`. Le host les conserve pour réessayer une écriture refusée.
`settleBoardingSupportV14` restitue seulement les ressources attestées au même
moment que le journal spatial, le sort des acteurs et les marques de clan. Un
rapport absent ne restitue rien. Une dose consommée dans le dernier checkpoint
ne peut réapparaître dans le rapport final.

Ces raccords concernent les attaques disposant du propriétaire de checkpoint
V14. Les défenses historiques et les autres hosts de chasse ne sont pas déclarés
raccordés à ces contrats par cette preuve.

## Invariants natifs

- **Falconer** conserve dégâts et batterie au rappel, à la pause et à la reprise.
  Le portage ne le recharge pas.
- **Witch** peut remettre sa propre batterie à plein en déployant une unité
  réellement débitée. Déploiements + unités restantes est lié à la dotation
  figée, qui peut différer des deux unités historiques par défaut.
- **Éclaireur ailé original** récupère uniquement l’endurance réellement
  restaurée par le repos natif, attestée par le compteur additif
  `restedResourceV1`. Ce mécanisme de jeu ne revendique pas de capacité canonique.
- **Seringue et dissolvant** utilisent les validateurs natifs et les vraies
  charges d’arsenal. L’historique nettoyé ne peut disparaître ; une signature ne
  peut être renouvelée sans prélèvement. Le consommé se calcule depuis la
  dotation emportée, et non depuis la capacité maximale de l’emplacement.
- **Chien** : ce host n’admet actuellement aucun `houndV147`. Une forme JSON
  valide ne prouve ni propriété ni embarquement. L’injection d’un animal ou
  d’un marquage de chien est donc refusée.
- **Mine préparée** : la récupération native conserve au plus 64 reçus liés à
  la mine, son emplacement, au rectangle du joueur et aux couverts détruits à
  cet instant. Les objets imbriqués sont copiés. Le contrôle rejoue portée et
  occlusion sur la géométrie réelle, puis équilibre les lancers débités et les
  récupérations créditées.

Les archives sans compteur de repos ou journal de récupération restent
lisibles. Un format futur est distingué d’un contenu invalide.

## Statut de la mine laser

La mine de Wolf est toujours un contenu **préparé** : aucune entrée produite ni
aucun kit natif de corps et d’émetteurs ne permet de l’équiper et de tirer dans
la campagne. Cette intégration ne crée ni sprite ni substitut graphique et ne
contourne pas l’armurerie.

La preuve mine est une **fixture technique** : lancement par la physique réelle
sur le monde d’abordage réel, ancrage, récupération par
`recoverPlayerLaserMine`, sérialisation, décodeur puis reprise dans `HuntCanvas`.
Elle vérifie une seule charge rendue à son emplacement, la copie profonde, le
journal borné et les reçus incohérents. Une autre assertion confirme que cette
fixture n’est pas admise comme dotation V14 et que le tir reste bloqué sans art.
Aucun parcours utilisateur jouable de mine n’est revendiqué.

## Vérification réalisée

Le paquet ciblé suivant a terminé avec **102 tests réussis, zéro échec** :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/ship-boarding-native-resume-v14.test.mjs \
  tests/ship-boarding-native-supports-v14.test.mjs \
  tests/ship-boarding-native-resume-v13.test.mjs \
  tests/ship-boarding-resume-v4.test.mjs \
  tests/ship-boarding-layout-v14.test.mjs \
  tests/hunt-scout-v1.test.mjs \
  tests/weapon-model-laser-mine.test.mjs \
  tests/hunt-field-gadgets-native-v1.test.mjs
```

Les douze nouvelles régressions chargent le vrai moteur Canvas, ses constructeurs,
commandes, validateurs et décodeurs dans un même contexte. Les fixtures passent
par le déverrouillage natif puis `equipProducedArsenal` ; aucune fonction de
propriété n’est remplacée par une réponse positive.

La vérification sémantique stricte de sept points d’entrée, avec les options du
dépôt et leurs dépendances réelles, a terminé sans diagnostic :

```sh
node --max-old-space-size=2048 scripts/check-boarding-supports-v14-types.mjs \
  /tmp/yautja-v14-supports-types.json
```

Le rapport vérifie que les sept fichiers annoncés n’ont pas changé durant
l’analyse. Il ne constitue pas un `tsc` global. ESLint ciblé et
`git diff --check` complètent la vérification des fichiers modifiés.

Aucun parcours navigateur d’abordage avec ces contrats, aucune mesure de
performance et aucune validation artistique 1:1 n’ont été réalisés dans cette
tranche. Les validations de navigateur de l’atelier médical et des autres
surfaces sont consignées séparément.
