# La garde des postes villageois

Dans les dix villages, chaque panneau d’activité indique le membre de la garde de service, son clan et le geste attendu. Les trois marques se remplissent avec les gestes réussis. Une erreur laisse la consigne à l’écran. Au dernier geste, le texte de fin et la destination prennent le relais.

| Activité du village | Rôle du groupe local dans le catalogue V85 | Destination après le troisième geste |
| --- | --- | --- |
| Tri des charges | `escorte` | Maison commune |
| Réglage | `garde-des-ateliers` | Forge |
| Observation | `patrouilleur` | Clinique |
| Préparation | `garde-des-reserves` | Poste extérieur |

## Essai à pied

1. Dans `ash-marches`, ouvrir **Chemins du village** et choisir **Tri des charges cendrées**. Suivre le tracé à pied jusqu’à la table et choisir **Participer**.
2. Repérer l’**Escorte des Porte-Cendres** des **Maisons des Braises** et la consigne 1/3. Essayer d’abord **Coffret scellé**. Le compteur doit rester à zéro geste réussi.
3. Choisir **Charge fragile**, puis **Charge intacte** et **Coffret scellé**. Les trois marques se remplissent dans cet ordre. Choisir **Voir le chemin** et vérifier le tracé vers la maison commune.
4. Essayer le réglage dans ce village puis dans un autre. Le rôle reste celui de la garde des ateliers, le portrait et le clan doivent changer. En cas d’échec de chargement du PNG, le nom, les consignes et les choix restent utilisables.
5. Contrôler le défilement du panneau sur écran étroit et la navigation entre les boutons. La présence d’un spécialiste du poste conserve ses propres paroles.

## Sources et limites

Le catalogue `app/game/data/homeworldVillageDutyV87.json` relie 40 identités distinctes du lot `guards-v4` de `app/game/data/recentSpriteLibraryV85.json` aux clans de V115. Les fichiers proviennent de `YAUTJA_CLANS_V4_100_GARDES.zip` et sont déjà dans le dépôt à la révision `dbc52b7e58f76213b06b17d4a7d3494953915f2c`. Le jeu charge uniquement le portrait du panneau ouvert. Chaque PNG est une pose statique de 1 024 × 1 536 pixels. Les empreintes SHA-256, tailles et en-têtes des 40 fichiers ont été vérifiés à cette révision.

Les attributions de service sont propres au jeu. Cette présentation ne certifie aucune fidélité artistique 1:1. Elle conserve les identités des habitants et des guetteurs, leurs déplacements et les dialogues de spécialistes. Elle ne modifie ni sauvegarde, ni preuve de terrain, ni récompense.

## Contrôles automatisés

Sur une copie du dépôt avec les PNG et les dépendances disponibles, exécuter

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-village-duty-v87.test.mjs tests/homeworld-village-activities-v70.test.mjs tests/homeworld-regional-watch-v86.test.mjs
```

Le test V87 vérifie les fichiers, l’association clan et poste, le rendu React des quatre états et le refus des identités incohérentes. Le parcours physique est contrôlé séparément par V70. Le rendu serveur ne mesure ni les pixels à l’écran ni le comportement des périphériques.
