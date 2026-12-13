# Isles V284 — brûlures et saignements natifs

## Portée

Le module `app/game/isles/islesWeaponStatusesV284.ts` conserve les effets d'une
expédition dans une table locale, indépendante du profil de campagne. Il reprend
directement `applyWeaponBurnV275` / `tickWeaponBurnV275` et
`applyWeaponBleed` / `tickWeaponBleed` ; aucun profil, prix, licence, dégât,
intervalle ou nombre de piles n'est redéfini dans l'adaptateur Isles.

La scène reste propriétaire des contacts et des dégâts réels. Elle installe un
effet seulement après avoir lu une baisse de santé autorisée, sur une cible
survivante. Les pulses retournés doivent passer par le même propriétaire de
dégâts : résistances, duel, mort, honneur, trophée et limites d'un boss restent
ainsi dans leurs systèmes existants. Un reçu portant seulement sur une pièce
d'armure d'un boss ne confirme pas une blessure au corps.

## Contrat de raccordement

1. `createIslesWeaponStatusesV284()` crée la table de l'expédition.
2. Après un contact direct réellement appliqué,
   `confirmIslesWeaponStatusContactV284(state, contact)` reçoit `targetId`,
   `weaponId`, le `modelId` figé au contact, `contact` (`blade`, `projectile`,
   `throw` ou `status`), `healthBefore`, `healthAfter`, et éventuellement
   `source`, `statusPulse`, `immersed`, `identity`.
3. `stepIslesWeaponStatusesV284(state, {dt, paused?, stopped?, targets})`
   retourne des intentions de dégâts attribuées : `targetId`, `identity`,
   `amount`, `weapon`, `weaponModelId`, `melee`, `source: "hunter"`,
   `contact: "status"`, `statusPulse: true`, `status` et nombre de `pulses`.
   `restrain` et `pull` valent zéro. Les cibles fournissent `id`, `health` et
   éventuellement `dead`, `active`, `immersed`, `identity`.
4. `islesWeaponStatusViewsV284(state, currentTargets?)` fournit des copies
   indépendantes des états natifs pour le rendu et la vision thermique. Cette
   lecture ne consomme aucun pulse et ne fait avancer aucune horloge.
5. `clearIslesWeaponStatusesV284(state)` vide la table au départ de la scène.

Une identité facultative distingue les incarnations d'un identifiant réutilisé.
Si elle est fournie à la pose, elle doit l'être dans les cibles de chaque pas.
Les pulses la conservent. La scène doit vérifier cette identité avant de livrer
une intention différée à son propriétaire de dégâts.

Une attaque bloquée, immunisée, non appliquée, mortelle, venant d'un compagnon
ou d'un molosse, une projection, ou un pulse de statut n'installe ni ne
rafraîchit l'effet. Le modèle n'est jamais relu dans l'arme actuellement équipée.
Les saignements sont traités avant les brûlures, comme dans la chasse native.

`paused`, `stopped`, une cible inactive et les pas non valides n'accumulent pas
de temps à rattraper. Mort, retrait ou changement d'identité retirent l'effet,
y compris dans une réconciliation à `dt: 0`. L'immersion réelle fournie par la
scène appelle l'extinction native ; un simple pied sur une tuile humide ne
suffit pas. L'eau ne guérit pas un saignement. Les nouveaux contacts respectent
les horloges et plafonds de piles des helpers existants.

## Vérifications enregistrées

| Reçu | Résultat et portée |
| --- | --- |
| `behavior-first.log` / `.json` | Première passe des 16 cas comportementaux : 16 réussites. |
| `behavior-final.log` / `.json` | 16/16 après transport de l'identité dans les pulses et protection contre un reçu mortel périmé ; aucun des six fichiers sources suivis n'a changé pendant la preuve. |
| `lint.log` / `.json` | ESLint sur le nouveau module et son test : code de sortie 0. |
| `types-targeted.log` / `.json` | Tentative de contrôle TypeScript du module avec ses types réellement importés, interrompue par SIGKILL (`-9`) sans diagnostic. Contrôle incomplet, aucune réussite de typage revendiquée. |

Commande comportementale :

```sh
node --test tests/isles-weapon-statuses-v284.test.mjs
```

Les cas exécutent les vrais modules, les profils d'armes et les règles de boss.
Ils vérifient les trois contacts natifs concernés (City, Father et Samurai),
les refus, l'expiration sur pas fins et grossiers, la pause, les piles, les
changements d'arme, la coexistence, le refus d'auto-réapplication, l'immersion,
la mort, le retrait, les identités réutilisées, les copies de vue, et
l'indépendance des expéditions. Les derniers scénarios passent par
`stepIslesBossV1` : pièce seule, maintien de santé, index des reçus et mort
native de Kost causée par un pulse confirmé, sans récompense dupliquée.

Ces contrôles établissent le comportement du module et le contrat des reçus
boss. Ils ne constituent pas une preuve visuelle, une mesure de performance,
une validation artistique PHG, ni une recette complète des raccords de scène.
Les preuves navigateur et les contrôles d'intégration V284 sont conservés dans
leurs propres dossiers de production.

## Revue d'intégration : hauteur réelle des éclaireurs

La revue du raccord de scène a trouvé une collision de conventions : abaisser
`drone.y` d'un mètre pour compenser le point visé au-dessus des pieds transformait
aussi sa hauteur physique aux yeux des propriétaires IA. Le vrai jaguar de la
chasse inversée pouvait ainsi mordre un éclaireur placé à 3,15 m, car il recevait
une cible artificiellement ramenée à 2,15 m.

Le contrat ajoute `aimHeight?: number` à `IslesCompanionTargetV268`. Son absence
garde le point visé historique à un mètre au-dessus des pieds dans le sélecteur.
Un éclaireur transmet son véritable `y` et `aimHeight: 0`. La seconde perception
des habitants (`islesPeopleV1`) respecte cet offset ; sans offset, elle garde
son propre `targetHeight` historique de 1,2 m. Les compagnons existants doivent
donc laisser ce champ absent. Les gardes verticales free/reverse/fauna n'ont
besoin d'aucune modification et conservent leurs valeurs natives.

`tests/isles-recon-target-height-v284.test.mjs` exerce le sélecteur avec la vraie
carte, un mur qui cache le centre mais pas un faux point plus haut, les morsures
et les armes à feu des vrais owners free/reverse, le prédateur et le chien de
garde du monde vivant, ainsi que l'ancien raccord qui reproduit la morsure
indue. Une cible basse reste atteignable et un éclaireur haut reste vulnérable
aux armes à feu.

| Reçu | Résultat et portée |
| --- | --- |
| `recon-height-before.log` / `.json` | Premier essai : deux régressions attendues et une erreur de fixture (la création d'un légendaire attend des multiplicateurs, pas des valeurs absolues). Ce dernier échec n'est pas attribué au jeu. |
| `recon-height-before-corrected-fixture.log` / `.json` | Multiplicateurs de fixture corrigés sans édition de production : 7 contrôles verts, 2 régressions rouges. |
| `recon-height-before-native-validation.log` / `.json` | Version finale du test avant édition de production : 7 contrôles verts, 2 régressions rouges. |
| `recon-height-after.log` / `.json` | 26/26 : les 9 nouveaux cas et 17 régressions compagnons natives, aucun des six fichiers suivis modifié pendant la preuve. |
| `recon-height-lint.json` | Premier reçu d'ESLint incomplet après ENOSPC ; code de sortie non capturé, aucune réussite déduite d'un journal vide. |
| `recon-height-lint-retry-interrupted.json` | Seconde invocation ESLint : exit137 sans sortie ; analyse statique du lot altitude interrompue, pas de nouveau contrôle lancé ensuite. |

Commande des 26 cas :

```sh
node --test --test-concurrency=1 tests/isles-recon-target-height-v284.test.mjs tests/isles-companion-threats-v268.test.mjs tests/isles-companion-world-targets-v268.test.mjs
```

La limite d'analyse statique ci-dessus concerne ce supplément d'altitude. Le
reçu ESLint initial du module de statuts et de son test reste distinct et vert.

## Reprise après interruption de l'environnement

La première tentative d'écrire ce supplément et de qualifier les reçus de lint
a été rejetée avant création du processus, pendant la déconnexion du serveur
d'exécution. Ces textes et qualifications ont été écrits après rétablissement,
sans relancer les contrôles et sans créer de résultat navigateur ou de mesure
de mémoire pour une exécution dont les fichiers temporaires ont été perdus.

Pendant l'indisponibilité, quatre objets blob ont été conservés par l'API GitHub,
sans commit ni modification de référence. Le module de statuts était vérifiable
contre son SHA256 final déjà relu ; le test d'altitude et les deux owners ont été
reconstitués à partir des patches exacts et de la base publiée. Après reprise,
la lecture du reçu original `recon-height-after.json` a confirmé leurs trois
SHA256. Le test original de statuts est revenu avec l'environnement : aucun
test de remplacement ne lui a été substitué. Voir `recovered-blobs.json`.
