# Réconciliation du registre V180 et des autorités de corps V264

## Résultat et portée

Le registre courant retrouve ses **408 références exactes** dans le CSV ; les **58 tests ciblés passent**. La construction de l’arsenal reconnaît désormais explicitement la nouvelle tête Spiked Tail V264 et la registration Upgraded, en conservant la comparaison intégrale des variantes installées et de leurs sources. Les **15 tests de cette composition** et le **contrat d’entrées CI V264 (1 test sélectionné)** passent.

Cette preuve est locale et ciblée. Le contrôle complet `build-produced-arsenal-manifest.py --check` doit encore passer dans le checkout complet de la CI : notre copie locale s’arrête sur l’absence de `production/arsenal-lot07/inventory.json`. Elle ne permet pas de qualifier l’ensemble de l’arsenal. Aucun parcours navigateur, aucune capture et aucune validation artistique nouvelle ne sont revendiqués ici.

Source de diagnostic : référence Git locale immuable `cf202427f6eda7e21162af6866d1446be75f22e0`. Ce SHA n’est pas présenté comme un commit publié. Les échecs distants observés appartiennent au checkpoint publié `34b285db7748852b9740763ecfffce6175c590b1` : registre, run `48796811609`, job `150024022886` ; arsenal, run `48796812201`, job `150024028320`.

## Registre : correction de la désynchronisation réelle

Le CSV contenait 407 références alors que le registre en contenait 408. La seule identité absente était `city-neca-short-mount-study-v261-reference`. Les 407 lignes historiques restent un préfixe identique octet pour octet ; leurs champs ne sont pas réécrits. L’ensemble des identités, emplacements, libellés, médias, titres de source, URL, niveaux de source, continuités et références morphologiques a été comparé au registre.

La ligne ajoutée décrit l’étude NECA du canon à support court. Elle conserve `reference-a-illustrer`, `licensed-figure`, `visual_certified_1to1=false` et `needs_new_art=true`. L’image produite reste `generated-unvalidated` / `not-certified-1-to-1`. Elle reste distincte du canon HCG historique et ne confère aucun équipement de combat, personnage ou espèce supplémentaire.

Le test V186 vérifie maintenant les 408 identités actuelles et la cohorte historique de 407 après exclusion de cette identité précise. Il conserve les contrôles de doublons, d’éditions, de sources, de pièces et l’égalité exacte des identités du CSV. Le backlog historique des 260 tâches d’angles et les classeurs historiques ne sont pas réécrits.

Le premier essai local avait également révélé l’absence matérielle du PNG Viper dans le sparse checkout. Le fichier existant a été restitué à partir de ses octets exacts (blob Git `41e2313a705b336391256f3e188794838f3e44e4`, SHA-256 `ba40599969dc0d9710585a428d764a8d37437dd393303bccad63f7016853a2b0`). Après cette restitution, le même lot de neuf fichiers de tests donne 58 succès, zéro échec et zéro test ignoré. Ce n’est pas une modification graphique.

## V264 : composition explicite de deux autorités

L’échec de l’arsenal concernait une divergence réelle entre le compiled Spiked Tail historique et le catalogue installé. Il ne provenait pas des palettes. Revenir à l’ancienne tête aurait supprimé une évolution déjà intégrée ; ignorer `fidelityNote` aurait affaibli la provenance.

Le nouveau manifeste `production/workshop-v264/installed-body-composition-v1.json` déclare deux compositions bornées :

| Identité | Autorité préservée | Composition vérifiée |
| --- | --- | --- |
| `observations-spiked-tail` | Compiled historique, avec son empreinte exacte | Reçu natif de génération de la tête V264, nouveau chemin de tête et suffixe explicite de la note de fidélité ; tous les autres champs et toutes les pièces restent égaux à la source. |
| `observations-upgraded` | Registration V264 de quinze fenêtres et reçu du master natif | Quinze pièces corporelles plus les predlocks détachables, seize placements explicites, échelles et origine commune des fenêtres conservées. |

Le constructeur exige les empreintes des quatre JSON sources avant de les lire. Il compare ensuite **tout** l’objet variante, y compris `fidelityNote` et les points d’attache, ainsi que l’ensemble exact des pièces de ces deux corps. La couverture finale de toutes les identités compilées reste obligatoire dans le constructeur. Une identité future sans source déclarée n’est pas admise.

Les 19 chemins PNG nécessaires sont vérifiés par empreinte, dimensions, décodage, pixels visibles et transparents. Les deux copies du master Upgraded conservent les mêmes octets. Les compiled historiques, `app/game/data/userHunterVariants.json` et les images n’ont pas été modifiés. Les deux compositions n’ajoutent aucune arme.

Les tests négatifs couvrent notamment source absente, octets historiques modifiés, empreinte erronée, schéma futur, identité étrangère, retour à l’ancienne tête, note de fidélité ou pivot changé, pièce dupliquée, proportions modifiées, PNG altéré ou absent et identité installée future sans compiled. La fixture positive vérifie aussi l’absence de réécriture des sources.

## Raccord CI et résultats conservés

Le workflow arsenal conserve ses étapes précédentes. Ses deux filtres de chemins et son sparse checkout incluent désormais les quatre JSON V264, la tête Spiked Tail, les pièces et le master Upgraded, ainsi que le test Python. Ce test est exécuté avant le contrôle global de fraîcheur du manifeste. Le nouveau contrat Node lit ces autorités pour vérifier que chaque entrée réellement consommée est couverte.

| Contrôle exécuté | Résultat local | Preuve conservée |
| --- | --- | --- |
| Neuf suites du registre V180–V186 | 58/58, zéro échec/ignoré | `evidence-v180-v264/v180-registry-58.tap` |
| Composition et refus V264 | 15/15 | `evidence-v180-v264/v264-body-composition-15.log` |
| Entrées de CI V264, sélection par nom | 1/1 | `evidence-v180-v264/v264-ci-inputs-1.log` |
| Arsenal complet `--check` | Bloqué avant admission : inventaire historique absent du checkout local | Limite et commande dans le reçu JSON |

Les commandes exactes, empreintes des sources et images, empreintes des journaux, fichiers modifiés et entrées d’inventaire nécessaires sont dans `V180_V264_RECONCILIATION.json`. Les journaux n’attestent pas le commit final publié : leurs empreintes fixent les entrées effectivement contrôlées. Après ces exécutions, plusieurs fichiers historiques et PNG ont été retirés du checkout sparse partagé ; le reçu distingue leurs vérifications effectivement faites pendant les tests des seules ressources encore présentes lors de la remise. Aucun nouveau résultat global n’est déduit de cet état partiel.

La PR329 compose d’autres catalogues actifs sous forme de sidecars. Leur contrôle et leur couverture pigmentaire restent un travail distinct ; le contrat V264 porte sur le catalogue brut historique et ses deux évolutions explicitement enregistrées. Les créations concernées restent des adaptations générées à relire artistiquement, sans homologation 1:1.
