# Atelier de reconstruction et blessures persistantes — 8 décembre 2026

## But

Donner aux prothèses un service physique et une raison dans la vie du chasseur :
revenir d'une chasse difficile, faire examiner une blessure, choisir un traitement
naturel ou une reconstruction mécanique, puis repartir sans perte de progression.

Cette livraison ne déclare aucun nouveau sprite fidèle à 1:1. Les références
`Bionic` et `Jotun` sont déjà recensées dans `phgCustomizationReferencesV177.ts` ;
leurs pièces modulaires restent à produire et à valider visuellement. Les modèles
fonctionnels ci-dessous sont des créations du jeu inspirées de cette technologie,
pas des reproductions certifiées des membres de ces personnages.

## Références et limites du lore

- [IllFonic — Bionic DLC](https://predator.illfonic.com/) : les prothèses
  cybernétiques permettent à certains chasseurs de revenir après de graves blessures.
- [IllFonic — patch 2.42](https://forum.predator.illfonic.com/t/patch-notes-2-42/28894) :
  Bionic est présenté comme un survivant retournant à la chasse.
- [NECA — Stone Heart](https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator) :
  un guerrier auparavant honorable subit des augmentations et un conditionnement
  forcés après sa capture. La victime ne choisit pas sa transformation.

Ces sources ne prouvent pas que toute augmentation volontaire est interdite par
une loi universelle Yautja. La défiance des traditionalistes est donc une **coutume
de clan créée pour le jeu**. Une greffe ne déclare jamais automatiquement un Bad Blood.
Le statut Bad Blood déjà établi dispense de cette sanction culturelle particulière.

## Le lieu

| Lieu existant | Présence requise | Services |
| --- | --- | --- |
| `clan-lodge`, chambre des soins | Intérieur visité, point `medbay-service`, à portée d'interaction | Diagnostic, stabilisation, restauration naturelle, réparation, reconstruction médicale, pose volontaire |
| Vaisseau personnel, `medbay` | Présence au poste de traitement | Diagnostic, stabilisation, restauration, réparation et reconstruction médicale standard |
| Menu, carte ou aperçu distant | Aucune présence physique | Lecture seulement ; interventions refusées |

La chambre de reconstruction utilise le service et le mobilier existants. La
table de soins est déjà `treatment-couch` dans `homeworldFunctionalInteriorsV72.ts`.
La pose volontaire demande l'atelier complet du clan. Le diagnostic et les soins
essentiels ne coûtent rien. Aucun délai en temps réel n'est ajouté.

## Règles jouables

Sept emplacements sont suivis : bras gauche/droit, jambe gauche/droite, œil
gauche/droit et tronc. Le tronc permet de consigner une incapacité générale après
une défaite grave sans prétendre qu'un bras a été coupé alors que le moteur ne
possède aucune preuve anatomique de ce fait.

Les états naturels sont `sound`, `injured`, `disabled`, `missing`. La prothèse
porte séparément son modèle, son motif et son éventuelle détérioration. Un membre
naturel perdu reste perdu dans le dossier après l'installation ; sa fonction est
rétablie par la prothèse. Déséquiper une pièce ne doit pas faire repousser le membre.

| Intervention | Prix | Honneur global | Conséquence locale |
| --- | --- | --- | --- |
| Stabiliser une blessure | 0 | 0 | 0 |
| Restaurer un membre blessé/défectueux | 0 | 0 | 0 |
| Réparer une prothèse | 0 | 0 | 0 |
| Poser une prothèse médicalement nécessaire | 0 | 0 | 0 |
| Remplacer volontairement un bras ou une jambe saine | 40 marques | 0 | −4 de relation traditionaliste, une seule fois par emplacement |
| Remplacer volontairement un œil sain | 30 marques | 0 | Même règle locale |
| Même transformation pour un Bad Blood | Prix volontaire normal | 0 | 0 |

Le rang acquis est conservé. Le devis précède l'intervention volontaire et demande
un choix explicite. La réparation d'une prothèse volontaire conserve son origine
mais ne répète ni son prix de pose, ni la conséquence culturelle. Les modèles
restaurent les fonctions ordinaires : aucune arme, vision, compétence ou promotion
non possédée n'est accordée par la reconstruction.

### Gravité et récupération

- **Assisté** : historique persistant, sans ralentissement de déplacement.
- **Standard**, réglage initial : une seule séquelle mécanique active ; vitesse
  de chasse au minimum à 94 %, puis 97 % après stabilisation ; aucune amputation.
- **Chasses à risque**, choix volontaire : une perte de membre peut être consignée
  si un événement grave identifié la rapporte ; reconstruction essentielle gratuite.

Les effets ne s'empilent pas à chaque blessure. Toutes les actions essentielles,
la marche et l'accès au soin restent possibles. Le mode assisté peut être choisi
au poste de soins et conserve l'historique existant.

Une défaite après consommation du second souffle est un événement d'incapacité
grave vérifiable. Le raccord `playerTraumaFromFailedHuntV1` produit seulement un
traumatisme général du tronc, une fois par rencontre. Une perte de membre demande
une autre preuve explicite (`boss-finisher` ou `severe-hazard`) et le mode à risque.
Un coup ordinaire, un abandon, une victoire ou une séance protégée ne déclenchent
aucune blessure permanente via ce raccord.

## Persistance et sécurité des transactions

`PlayerProstheticsStateV1` est un champ additif `save.prostheticsV1`, lié au
`createdAt` du propriétaire. Une vieille sauvegarde garde son champ absent ou `null` : aucune blessure,
prothèse, dette ou sanction rétrospective n'est inventée.

Le dossier contient une révision, les sept états anatomiques, les traumatismes,
les interventions, les emplacements transformés volontairement et la relation
traditionaliste locale. Le normaliseur contrôle propriétaire, version, nombres
finis, membres compatibles, identités uniques et cohérence des conséquences avec
les reçus. Une version future ou un dossier malformé refuse l'écriture ; la couche
de sauvegarde conserve les données brutes récupérables au lieu de les vider.

Chaque commande porte une identité et la révision relue par le joueur. Une commande
déjà inscrite ne prélève rien. Une commande périmée ou la réutilisation de son
identité pour une autre opération est refusée. La couche campagne enregistre
**le dossier et les marques dans la même sauvegarde**, puis seulement affiche la
réussite. Le writer refuse aussi un nouveau reçu dont le prix ne correspond pas
exactement au débit du solde, ou un dossier qui efface ou recule l'historique. En cas d'échec de stockage, elle garde le dossier et le solde antérieurs.

## Raccords réalisés

| Propriétaire | Raccord effectif |
| --- | --- |
| `types.ts` et `save.ts` | Champ additif, contrôle du dossier à l'import, conservation brute d'une version future, garde de succession et débit atomique avec les reçus |
| `GameClient.tsx` | Panneau de reconstruction dans les soins Homeworld/pont physique ; callback relisant le propriétaire, le statut Bad Blood et la présence ; résultat annoncé après écriture confirmée |
| `HomeworldHub.tsx` | Enregistrement de la position réelle avant l'ouverture du service `medbay-service` |
| `playerProstheticsAccessV1.ts` | Résolution du checkpoint réel, étage/seuil/intérieur praticables et portée du point ; aucun droit d'opérer par simple ouverture du menu |
| `ShipInterior25D.tsx` | Observateur de la position native relu pour chaque intervention ; conserve l'observation lorsque le panneau suspend le déplacement |
| Clôture de chasse campagne | Résultat comptabilisé + identité `runId` et numéro de tentative du bail actif ; traumatisme enregistré dans la même transaction que le résultat |
| `HuntCanvas.tsx` | Facteur gelé au départ et à la reprise, appliqué une fois à la vitesse cible fraîche ; pas de réduction répétée de la vitesse déjà réduite, pas de frein au déplacement dans le hub ni à l'esquive |

Le tutoriel, la première chasse guidée et la jeunesse supervisée ne produisent
pas de blessure persistante. Les autres hôtes de combat ne reçoivent pas de
pénalité médicale par défaut.

### Limites fonctionnelles explicites

Le retour après échec et second souffle conserve son traumatisme général du tronc.
La reprise ajoute un seul événement anatomique joué dans la chasse native : le
coup `guardian-blade` du Gardien des ruines vise explicitement le **bras droit**.
Cette cible est une chorégraphie originale du jeu, pas une déduction aléatoire du
côté du personnage ni une prétention de canon. Le coup est annoncé pendant au
moins **0,9 seconde** ; la parade et l'esquive restent utilisables.

La conséquence anatomique ne se produit que si ce coup atteint réellement le
joueur, sans invulnérabilité, sans parade et sans absorption par le bouclier, et
provoque l'utilisation effective d'un médicomp par **Second Wind**. Un coup non
fatal, un autre mouvement, une attaque dans le vide, une barrière entre les deux
acteurs ou une séance protégée ne crée aucune section de membre. Même une
absorption partielle du bouclier exclut cette conséquence ciblée.

- En **Standard** ou **Assisté**, le bras est blessé mais jamais amputé.
- En **Chasses à risque**, choix enregistré avant le départ, l'événement peut
  consigner la perte du bras droit. La reconstruction médicale reste gratuite.
- Si ce bras porte déjà une prothèse, l'événement endommage cette prothèse ; il ne
  prétend pas sectionner de nouveau le membre naturel déjà perdu.

L'impact garde mission, attaque, membre, tentative, réglage, santé avant coup,
dégâts effectivement reçus et instant de simulation. Il suit le checkpoint et
le rechargement, puis le bilan de victoire, défaite ou retrait. Un retry ne
supprime pas cette trace et n'accorde pas un second Second Wind dans la même
tentative. Une seule entrée médicale est réglée pour la rencontre : l'entrée
précise du bras a priorité sur le traumatisme général du tronc. Un nouveau coup
ultérieur ne transforme jamais un membre déjà perdu en tissu naturel réparable.

La campagne continue à conserver marche et actions essentielles. Ce lot ne
produit ni nouvelle animation de section ni pièce mécanique validée. Les autres
attaques, dangers, Réserves V1/V2 et hôtes de combat n'acquièrent pas ce raccord
par leur simple utilisation du modèle médical.

Le rang et l'honneur acquis ne sont jamais diminués par ce service. La défiance
traditionaliste est conservée et affichée dans ce dossier local ; elle ne bloque
ni l'accès aux soins ni une quête. Les pièces visuelles modulaires ne sont pas
encore produites : la silhouette du personnage reste celle de son apparence
réelle, sans faire passer le corps entier de Bionic pour une greffe d'un seul bras.

## Vérification réalisée

Base isolée : `92e32cb44`. Les trois fichiers de séparation de l'écologie des
abordages du correctif `d88143695` ont été repris pour valider la campagne ; le
cycle d'import préexistant empêchait autrement le chargement du writer. Ils ne
font pas partie du commit médical et sont déjà intégrés sur la branche principale
de travail.

Commande :

```sh
node --test tests/player-prosthetics-v1.test.mjs tests/player-prosthetics-campaign-v1.test.mjs
```

Résultat : **21 tests comportementaux réussis**. Ils vérifient les sauvegardes
anciennes/futures/invalides, la géométrie native et le propriétaire du lieu,
le prix et le dossier dans une écriture durable, le refus d'un historique perdu,
les échecs de stockage, les commandes répétées/périmées, la conservation de
l'intention du réglage, les soins gratuits, l'exception Bad Blood, les réparations,
la reconstruction d'un membre perdu, le bail de chasse et la vitesse bornée.

TypeScript strict ciblé sur le module et le panneau : réussi. ESLint sur les
deux nouveaux modules et le panneau : réussi. Les gros contrôles globaux ont été
interrompus par la mémoire de l'environnement (OOM avec le heap par défaut,
processus tués avec le heap augmenté) ; ils ne sont pas déclarés réussis et sont
réservés à la branche réunissant toutes les PR.

### Navigateur

Le véritable menu `GameClient` a été chargé sur le serveur de développement Vite
sans exception JavaScript. Le parcours de traitement complet **n'a pas pu être
certifié** : Chromium a fermé la cible à l'injection du premier état d'essai,
puis une nouvelle tentative a échoué sur un cache Vite sans espace disque.
Les serveurs de test ont été fermés.

`scripts/qa-player-prosthetics-v1.mjs` prépare un scénario reproductible sur le
véritable `GameClient` : campagne initiale déclarée avec blessure, déplacement
natif jusqu'à l'infirmerie, soin gratuit, contrôle du débit et rechargement. Le
script place son cache dans son répertoire de résultats et n'injecte désormais
que le JSON initial ; il peut être relancé sur un environnement disposant du
navigateur et des ressources du jeu. Ce script préparé ne vaut pas résultat PASS.
Aucun de ces contrôles ne constitue une validation artistique 1:1.

Les références amont `save-systems` et `custom-engines` du manifeste gamedev n'ont
pas pu être récupérées pendant cette tranche. Le guide de projet et la documentation
Next 16.3.5 du paquet local ont été lus ; aucune dépendance n'a été changée.


## Reprise : observation native et contrôle de non-régression

Le module `playerProstheticsCombatV1.ts` lie le coup ciblé au domaine médical.
`HuntCanvas.tsx` enregistre l'événement après l'absorption, la parade et la
consommation réelle du médicomp. `GameClient.tsx` fournit les règles gelées de la
campagne et clôture le dossier avec le même bail de chasse.

`tests/player-prosthetics-native-combat-v1.test.mjs` exécute la fermeture native
du moteur sur des rencontres initiales déclarées : attaque, dégât, Second Wind,
checkpoint, reprise, bilan, règlement, writer, relecture et reconstruction. Ce
sont des tests du moteur, pas des captures d'une campagne complète jouée. Les
recettes historiques ci-dessus restent des relevés de leurs bases originales.

Le script navigateur accepte désormais `YAUTJA_PROSTHETICS_QA_RUNTIME=bundle`
pour servir le véritable GameClient compilé avec esbuild et le CSS original.
Ce chemin évite le graphe complet de modules Vite lors d'un rechargement ; il ne
qualifie pas le build Next de production, le routage serveur ou l'hydratation.
La seconde campagne déclarée commence à l'entrée de la Maison des soins, puis
le script marche avec les commandes réelles jusqu'au soigneur, traite, pose une
prothèse volontaire, quitte le poste et recharge. Aucun état de composant ni
callback d'opération n'est injecté pendant le parcours.

Les guides `save-systems` et `custom-engines` épinglés ont été retrouvés et lus
pour cette reprise. Les dépendances du projet sont conservées. Les résultats
de cette reprise seront consignés séparément de la preuve navigateur initiale,
qui a échoué et n'est pas réécrite en réussite.

### Résultat de la reprise du 8 décembre 2026

Sur la base intégrée `47f5dbfd9`, les **28 tests médicaux** sont réussis après
la fusion V270 : **7 groupes natifs** du nouveau raccord et **21 contrôles
médicaux existants**, inclus dans la suite intégrée. Le contrôle TypeScript
strict ciblé sur `playerProstheticsV1.ts` et `playerProstheticsCombatV1.ts` est
réussi ; ESLint sur les modules et scripts médicaux modifiés est réussi.

Le navigateur a validé **10 contrôles sur les composants originaux**, dans
`scripts/qa-player-prosthetics-panel-v1.mjs`. La recette compose le véritable
panneau React, les vérifications de proximité natives du navire et du clan, la
transaction médicale et le writer de campagne. Elle observe la reconstruction
gratuite d'un bras manquant, le soin du tronc, la transformation volontaire au
clan, le refus de cette transformation à bord même après consentement, le refus
à distance et la persistance après rechargement complet du navigateur. Le bras
naturel demeure manquant sous sa prothèse ; les deux traumatismes restent dans
l'historique ; les marques passent de 80 à 40 uniquement lors du choix volontaire.
Le rang et l'honneur acquis restent inchangés ; la défiance locale vaut −4.

Les positions et blessures de cette recette sont des **fixtures déclarées**.
Elle ne certifie pas un trajet joué du GameClient jusqu'à la Maison des soins,
les gardes du propriétaire de scène, le routage Next ou les workers de navigation.
Le script du GameClient complet a été conservé et étendu pour ce trajet et son
rechargement, mais sa compilation minifiée a été interrompue avec le code 137,
y compris sans la grosse suite de tests concurrente. Le chemin Vite a également
rencontré une fermeture de cible navigateur. Ces essais ne sont pas déclarés
réussis. La preuve historique reste inchangée.

Preuves distinctes, liées aux empreintes des fichiers réellement exécutés :

- `docs/audit-global-20261208/ATELIER_COMPOSANTS_REPRISE_20261208.json` : résultat,
  périmètre, limites et empreintes des sources ;
- `docs/audit-global-20261208/ATELIER_COMPOSANTS_REPRISE_20261208.png` : capture
  inspectée du panneau après les interventions.

La parité médicale des hôtes Réserve V1/V2, les autres événements anatomiques
authored et les visuels de perte de membre/prothèse restent ouverts. La capture
de ce panneau ne certifie pas la fidélité artistique 1:1 de ces visuels.

## Reprise du 9 décembre 2026 : consentement attaché au devis

Le panneau conservait l'accord volontaire avec le seul identifiant du membre.
Un changement de chasseur, de dossier ou de conséquence traditionaliste pendant
la consultation pouvait donc garder la case cochée pour un autre devis. La
commande employait alors la révision courante, sans prouver que ce nouveau
diagnostic avait été accepté.

L'accord désigne maintenant le propriétaire, la révision du dossier, le membre,
le modèle, le motif, le prix et la conséquence locale effectivement présentés.
Le panneau décoche l'accord et bloque la pose lorsque ces données diffèrent ;
le domaine médical refuse aussi une commande portant un devis périmé, même si
son numéro de révision a été remis à jour par l'appelant. Un simple rafraîchissement
sans changement du devis conserve l'accord. Les gardes de présence et d'écriture
atomique restent appliquées. Cette identité de devis est éphémère : le format des
sauvegardes et les reçus historiques ne changent pas.

Les soins, les réparations et la reconstruction après modification forcée ne
deviennent pas des transformations volontaires. Les tests vérifient leur coût
nul et l'absence de sanction traditionaliste dans les trois modes de récupération.
La défiance locale demeure distincte de l'honneur et du rang ; aucune intervention
ne provoque à elle seule une déclaration Bad Blood. Cette distinction conserve
les sources et la coutume originale du clan définies plus haut.

### Vérifications de cette reprise

- **31 tests ciblés réussis** : `node --experimental-strip-types --test --test-concurrency=1 tests/player-prosthetics-v1.test.mjs tests/player-prosthetics-browser-reload-v1.test.mjs tests/player-prosthetics-campaign-v1.test.mjs`.
  Les nouveaux cas rejettent un accord appartenant à un autre chasseur, une
  révision précédente, un autre membre ou modèle, ou une exemption Bad Blood
  devenue inapplicable, sans paiement ni mutation du dossier.
- **15 contrôles navigateur réussis** avec
  `CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-player-prosthetics-panel-v1.mjs`.
  Cinq contrôles supplémentaires changent réellement les propriétés du panneau
  resté monté, puis vérifient les sauvegardes produites par le writer de campagne.
  Le nouveau consentement entraîne exactement une pose, un paiement et la
  conséquence annoncée pour le chasseur courant.
- ESLint ciblé sur les deux modules, les trois tests et le script de recette :
  réussi. TypeScript strict ciblé sur `playerProstheticsV1.ts` et
  `playerProstheticsCombatV1.ts` : réussi.
- [Rapport navigateur et empreintes des sources](atelier-reconstruction-preuves-20261209/consentement.json)
  et [capture inspectée du devis devenu périmé](atelier-reconstruction-preuves-20261209/consentement.png).

Les changements de statut, de dossier et de chasseur sont des fixtures déclarées
du script de recette. Les contrôles exercent les composants et transactions
réels ; ils ne constituent pas une navigation complète jouée dans le GameClient,
un build Next de production ni une validation artistique de prothèses 1:1.
Les consignes locales gamedev/culture et la documentation Next installée ont été
lues. Les références externes `save-systems` et `custom-engines` du manifeste
n'étaient pas disponibles dans cet environnement et leurs URL n'ont pas pu être
ouvertes lors de cette reprise ; aucun guide récupéré dans une autre session
n'est présenté ici comme relu.
