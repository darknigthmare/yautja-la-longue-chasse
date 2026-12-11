# Publication V274 postérieure à l’admission

L’admission précédente est conservée à l’identique dans le commit distant `cdeaa9d98fd3a181284c8c59ecbddc65eb8c31b4` (équivalent local `7451aeffd78e9b877c752a1e8fe374b5af91ead9`). Elle porte sur le candidat officiel de `1e3f1ed4c25e6006af1d6437fb15a64265ee9ed1`.

La tête publiée ensuite par la PR 267, `089f652b295b6d31a51a6a0d1b3d8297b5ba5ec7`, ajoute 149 fichiers : 139 preuves de production, un bilan, huit scripts et une fixture. Aucun fichier existant du candidat n’est modifié par ce transfert. Les 5 958 entrées admises conservent exactement leurs blobs, modes et types Git ; aucun des nouveaux chemins ne fait partie du contrat V113 déclaré. `publication-scope.json` conserve le contrôle de cette jonction.

## Vérification historique et version actuelle

Le premier contrôle local a correctement révélé que les sources mesurées historiquement ne correspondent plus toutes au checkout consolidé. Le journal de ce premier essai reste dans `initial-verifier-tests.log` : 7 tests réussis, un échec. Aucune source du jeu n’a été restaurée en arrière pour faire passer ce contrôle.

Le vérificateur reçoit une option historique explicite, limitée à la lecture. Elle contrôle les sources suivies contre les blobs Git d’un SHA complet et conserve le contrôle direct des 14 dépendances installées. L’ensemble du graphe a été établi : 733 chemins suivis et 14 dépendances. Les captures, manifestes, anciens résultats et inventaires de preuves ne sont pas réécrits.

Les témoins requis sont :

- `089f652b295b6d31a51a6a0d1b3d8297b5ba5ec7`, arbre publié des sources après changement et des archives d’enregistreurs ;
- `e3fddfa5e80f36f524ae4f5644e6556c0421c7d9`, témoin publié des octets de la scène avant changement.

Le commit préparatoire `140c0a8873b95b6241c02d0fb33c09c3d48b7599` reste l’identité d’origine mentionnée dans les rapports. Les témoins publiés attestent des octets ; ils ne sont pas présentés comme des commits sur lesquels les captures auraient été exécutées. Dans un clone partiel, les commits et blobs requis doivent être disponibles : leur absence produit un échec, jamais une omission silencieuse.

```sh
node scripts/verify-continuity-evidence-v274.mjs --check-only --historical-source=089f652b295b6d31a51a6a0d1b3d8297b5ba5ec7
```

La vérification historique donne une intégrité des preuves valide et une couverture **partielle, 9 portes sur 11**, avec un code de sortie **2**. Elle signale séparément les sources actuelles en dérive et garde `currentRuntimeQualified: false`. Les contrôles complets `receiver13` et `multiclient21` restent en échec historique, avec nettoyage de ressources non établi lorsque l’exécution a été interrompue. Aucun gain matériel de FPS ni approbation artistique 1:1 n’est déduit.

Sans option historique, le mode reste strict sur les sources courantes et refuse ces anciennes preuves lorsqu’elles divergent. Le mode historique interdit toute écriture ; les tests vérifient aussi le refus d’un mauvais arbre, d’un SHA incomplet ou indisponible et d’une demande de réécriture.

Les contrôles complets de la PR et du déploiement restent distincts de cette vérification documentaire. Les journaux, empreintes des scripts et contrôles ciblés finaux sont joints dans ce dossier.
