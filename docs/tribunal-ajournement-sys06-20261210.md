# SYS-06 — Ajournement de l’audience, 10 décembre 2026

## Source et portée

Base de travail : `d9338db893c5ac937aed83f5053fc651f95e2572`, branche de qualification de la reprise GitHub.
Le [dossier SYS-06 R1](campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md)
demande, dans **SYS06-R1-07**, que quitter ou ajourner ne prononce aucun verdict.
L’audience existante est consommée par le panneau du dossier de justice dans GameClient.

À cette base, l’exil distinct de Bad Blood, la récidive établie, le gel du rang,
l’épreuve de réparation liée au départ et la conservation des sanctions sont déjà
implémentés. Les photographies documentaires du 8 décembre ne suffisent donc pas
à qualifier ces éléments de « non commencés ». En revanche, aucun ajournement
explicite du procès n’existait : une audience ouverte devait aller jusqu’au verdict.

Ce lot livre cette action dans le panneau actuel. **SYS06-R1-07 reste partiel** :
l’audience dans un lieu réel, le déplacement des témoins, l’escorte et les quatre
parcours originaux ne sont pas produits ici. Les autres exigences SYS-06 ne sont
pas clôturées. Le registre historique R7 garde sa photographie d’origine.

## Comportement

- « Ajourner l’audience » est disponible avant le verdict, aux quatre étapes.
- Le même procès conserve sa juridiction, son juge, son ouverture, son étape,
  les pièces déjà présentées et les témoins déjà entendus.
- Le panneau ajourné permet de reprendre cette audience. Il ne présente aucune
  commande pour entendre un verdict pendant l’ajournement.
- Ajournement et reprise ne créent ni verdict, ni perte d’honneur, ni gel,
  ni réparation, ni exil, ni seconde chance consommée.
- La reprise ramène à l’étape conservée. Le verdict ultérieur utilise les mêmes
  pièces et témoignages, avec le barème déjà en vigueur.
- Le panneau attend l’accusé d’écriture. Un refus garde l’affichage et la
  sauvegarde à l’état précédent et annonce « Enregistrement non confirmé ».

La date d’ajournement appartient à l’horloge de campagne déjà passée à l’action.
Aucun délai réel, sanction pour attente ou transmission de preuve n’est ajouté.

## Contrats de sauvegarde

Le tribunal passe en **version 3** pour qu’un lecteur antérieur refuse ce nouvel
état au lieu d’en retirer silencieusement l’ajournement. Les archives 1 et 2 restent
lisibles : sans ajournement enregistré, leur audience reste active à son étape.

Le normaliseur conserve une date valide postérieure ou égale à l’ouverture.
Une date endommagée, antérieure à l’ouverture ou une audience ajournée sans affaire
valide est refusée, sans effacement de l’archive. La reprise refuse une date
antérieure à l’ajournement.

Chaque ajournement et reprise avance une révision monotone conservée dans
l’audience : impaire pendant l’ajournement, paire après la reprise. Cette marque
distingue la reprise volontaire d’un instantané antérieur à la pause ; elle est
un entier sûr borné, validé au chargement.

La transaction existante de campagne vérifie l’ajournement et la reprise en
rejouant l’action correspondante depuis l’état durable, révision comprise. Un ancien instantané ne
peut pas continuer l’audience ajournée, retirer ses pièces, supprimer son audience
ou prononcer son verdict. Les dossiers et sanctions ont leurs propriétaires
existants ; aucun second stockage n’est créé.

## Fichiers et vérification

- `app/game/systems/honorTribunalV147.ts` : actions, état, dates et migration.
- `app/game/systems/tribunalReparationSaveV147.ts` : contrôle de la transition durable.
- `app/game/HonorTribunalPanelV147.tsx` : commandes et affichage.
- `tests/tribunal-adjournment-v147.test.mjs` : quatre étapes, audition conservée,
  verdict unique, archives 1/2, dates invalides, état périmé, refus et reprise d’écriture.
- `tests/honor-tribunal-v147.test.mjs` : attente de version courante dans la migration historique.
- `scripts/qa-tribunal-adjournment-v147.mjs` : recette du vrai panneau, réducteurs et
  localStorage dans le harnais existant, clavier, rechargement et deux largeurs.

Commandes prévues :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/tribunal-adjournment-v147.test.mjs tests/honor-tribunal-v147.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/tribunal-reparation-save.test.mjs tests/tribunal-reparation-hunt-v147.test.mjs tests/hunt-code-tribunal-v1.test.mjs tests/earth-hunt-tribunal.test.mjs tests/reserve-tribunal-culture-v19.test.mjs
node scripts/qa-tribunal-adjournment-v147.mjs
npx eslint app/game/systems/honorTribunalV147.ts app/game/systems/tribunalReparationSaveV147.ts app/game/HonorTribunalPanelV147.tsx --max-warnings=0
```

**Vérifications exécutées le 10 décembre 2026 :** 34/34 tests ciblés et de régression
tribunal réussis ; 51/51 contrôles supplémentaires de réparation, campagne, chasse
et Réserve réussis ; lint des trois modules sans avertissement ; recette navigateur
8/8 (quatre étapes, largeurs 1 200 et 390 px), avec rechargement, reprise clavier
et refus d’écriture à l’ajournement comme à la reprise. Aucun débordement ni
message d’erreur de page/HTTP dans ces parcours. Les huit captures et les empreintes
des sources se trouvent dans [le reçu navigateur](qa/tribunal-adjournment-20261210/verification.json).
Les commandes, sorties et codes de sortie sont conservés dans
`outputs/qa-bible-continuation-20261210/tribunal-{tests,lint,browser}.*`
et `tribunal-reparation-regression.*`. Les trois anciennes attentes de version des
tests de réparation utilisent désormais la version courante et sa suivante ;
les vérifications de conduite, de retour réel et de sanction restent conservées.
La recette prépare un dossier dans le vrai panneau ; elle ne constitue pas un
parcours complet de GameClient, une audience physique dans la cité ou une
qualification manette/tactile. Les captures n’ont pas encore été relues visuellement
dans ce lot et ne constituent aucune validation artistique.

## Relecture culturelle

Références : [culture](campagne/culture-yautja/README.md) et
[fiche de relecture](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).
Le tribunal et cette procédure appartiennent au clan jouable de la campagne.
Le juge ne sait rien de plus après un ajournement ; les éléments entendus restent
au dossier. L’action lisible est la suspension, puis la reprise volontaire du même
entretien. La conséquence est l’absence de verdict implicite. Aucune pratique
universelle yautja ni fidélité artistique 1:1 n’est revendiquée.

La méthode de [sauvegarde épinglée](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/save-systems/SKILL.md)
est appliquée aux propriétaires TypeScript/localStorage existants ; le projet
conserve son moteur et ses dépendances.
