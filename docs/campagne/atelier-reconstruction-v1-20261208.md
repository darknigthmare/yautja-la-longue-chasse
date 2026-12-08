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

Le branchement courant produit un traumatisme général du tronc lors d'une défaite
après le second souffle. Le modèle prend en charge les membres défectueux, perdus
et les prothèses endommagées ; ces états sont traitables et testés. **Aucun ennemi
ni danger actuel n'émet encore une preuve anatomique de section de membre.**
L'option à risque autorise ce type d'événement explicite ; elle ne fabrique pas
une amputation à partir d'un coup ordinaire ou de la seule barre de santé.
Un prochain danger scénarisé devra émettre cette preuve avant qu'une perte de
membre due au combat soit atteignable dans le parcours courant.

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
