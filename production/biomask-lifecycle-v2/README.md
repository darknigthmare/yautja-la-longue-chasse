# Biomask V2 — preuves de livraison

Cette livraison prolonge le cycle physique V1 de la PR 319 : état du masque
conservé entre les sorties de campagne, atelier payé avec les marques de clan,
et cycle physique intégré à The Isles. Le [rapport global](verification.json)
enregistre les sources, commandes, journaux et limites de vérification.

## Fonctionnement livré

- La sortie principale fige le masque réellement choisi et conserve ses
  dommages, sa perte ou sa récupération au retour et à la reprise.
- L’armurerie du vaisseau et la forge du monde natal proposent un diagnostic,
  un devis et une intervention conditionnée par la présence au service.
  Le débit et le changement de pièce sont confirmés ensemble.
- Les profils existants ne sont migrés que lorsque le nouveau champ est absent.
  Une valeur illisible ou future reste protégée ; elle ne devient pas un masque
  neuf. Les erreurs de confirmation d’écriture bloquent l’opération concernée.
- The Isles reprend les phases du geste, les sons associés, les coupures de
  capteurs, la vision native, la pièce fixe au sol et sa récupération.
- Une tentative de récupération impossible dans la chasse principale laisse
  les objectifs et l’extraction recevoir l’interaction.

## Tests et contrôles

La passe étendue sur 24 fichiers a obtenu **239 réussites sur 240 cas**. L’échec
restant provenait d’une fixture AST qui ne fournissait pas `ui` au calcul
réel du HUD, devenu dépendant de l’objet physique. La fixture a été corrigée,
une assertion de masque physiquement absent ajoutée, et les **quatre tests de
ce fichier ont ensuite réussi**.

La dernière relecture a également corrigé le nettoyage d’une ancienne sortie
déjà réglée lorsqu’un vieux checkpoint existe encore. Les tests host finaux
et les 14 tests utilisant les fonctions réelles de chasse et le bridge sont
consignés séparément. Leurs totaux exacts figurent dans le rapport global.
Cette présentation ne transforme pas les exécutions successives en une seule
passe complète fictive.

ESLint a passé les fichiers modifiés hors `GameClient`, puis le correctif
legacy final. Pour `GameClient`, le contrôle des règles de hooks et de leurs
dépendances passe ; l’analyse complète Next/React a atteint la limite mémoire.

Le contrôle TypeScript du graphe runtime, comprenant les vrais modules de
chasse, Isles, atelier et leurs dépendances, passe. Un contrôle strict séparé
couvre le bridge après son dernier correctif. Le graphe campagne complet
incluant `GameClient` avait passé une première fois ; ses nouvelles exécutions
finales ont été arrêtées faute de mémoire. Aucun build Next complet n’est
déclaré validé.

## Preuves navigateur actuelles

| Périmètre | Contrôles | Captures | Sources suivies |
| --- | ---: | ---: | ---: |
| Atelier de production et vrais modèles de sauvegarde | 25 | 9 | 727 |
| Composant de production The Isles sur l’île de test | 4 | 3 | 970 |

Les sources de ces deux passes concordent avec les fichiers livrés. Le rapport
atelier vérifie quatre images originales ; celui d’Isles vérifie 62 ressources
graphiques et 29 ressources audio du dépôt. Ces passes ne contiennent pas
d’erreur JavaScript ni de ressource requise manquante.

- [Rapport atelier](workshop-browser/verification.json).
- [Devis de réparation](workshop-browser/02-confirmable-repair.png).
- [Interface mobile](workshop-browser/09-mobile-workshop.png).
- [Rapport The Isles](isles/gameplay/verification.json).
- [Masque au sol et vision native](isles/gameplay/02-native-mask-ground.png).

La passe complémentaire `isles/legacy-vision` est historique : elle précède
le passage du pool natif de neuf à dix places. Ses cinq contrôles ne sont pas
ajoutés aux 29 contrôles actuels.

## Échecs antérieurs conservés

Quatre assertions d’identité d’arme de `isles-parity-v268` échouent de manière
identique avant et après cette évolution : `wrist-gauntlet`, `wrist-shield`,
`articulated-arm` et `recon-drone`. Les deux journaux, le harness épinglé et les
empreintes sont conservés dans le [dossier de comparaison](isles/known-baseline/README.md).
Leur statut est `MATCHED_KNOWN_FAILURES`, pas une réussite de ces tests.

## Limites du périmètre

La continuité de campagne V2 couvre le trajet principal briefing → arrivée →
chasse → retour. Les hôtes de chasse spécialisés conservent le cycle physique
V1 tant qu’ils ne transportent pas le contrat V2. Isles utilise un registre
indépendant : sauvegarde durable en chasse libre et archipel, état de session
pour l’île de test et la chasse inversée.

Les attaques ordinaires d’Isles ne fournissent pas encore un impact localisé
sur la tête. Le test de casse y utilise l’adaptateur réel et un contact injecté
uniquement pour la QA. Le réseau transmet la présence physique de la coque,
mais pas encore toute l’opération, les dégâts et l’objet au sol.

Les animations procédurales, sons synthétiques, durées et coûts sont des
adaptations pour ce jeu. Les sources graphiques existantes sont utilisées,
sans annoncer une reproduction cinématographique et sonore 1:1, une nouvelle
animation d’artisan ou une revue de toutes les anatomies dans chaque mode.

## Documentation et reproduction

- [Campagne et atelier](../../docs/gameplay/biomask-campaign-workshop-v2.md).
- [The Isles](../../docs/gameplay/isles-biomask-lifecycle-v1.md).
- [Cycle physique V1 et références](../../docs/gameplay/biomask-lifecycle-v1.md).

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/biomask-campaign-host-v2.test.mjs tests/biomask-campaign-hunt-v2.test.mjs
node scripts/qa-biomask-workshop-v2.mjs
node scripts/qa-isles-biomask-lifecycle-v1.mjs
node --max-old-space-size=3000 node_modules/typescript/bin/tsc --noEmit -p tsconfig.biomask-runtime-v2.json
node --max-old-space-size=1200 scripts/lint-biomask-host-hooks-v2.mjs
```

Le rapport JSON conserve également la liste exacte des 24 fichiers de la
passe étendue. Les scripts navigateur nécessitent Chromium et les ressources
originales disponibles dans Git. Leurs fixtures ne certifient pas un parcours
de campagne entier, l’hydratation Next en production ou le multijoueur.
