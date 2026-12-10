# Recette navigateur — interception Enforcer V5

## Périmètre

Le harnais charge le véritable `EnforcerPursuitHuntV5`, le véritable
`HuntCanvas`, leurs styles de production et le writer de campagne. La
campagne d’entrée provient d’une agression et d’un meurtre réellement joués
dans le moteur Bad Blood V3, puis d’un mandat effectivement transmis.

L’hôte de cette recette accuse les écritures et conserve la campagne dans le
stockage du navigateur. Il ne remplace pas les tests de navigation et de
propriété de `GameClient`, exécutés séparément. Aucun dégât synthétique n’est
injecté pour obtenir la capture navigateur.

## Rapports et captures

| Preuve | Résultat et portée |
| --- | --- |
| `report.json` | Passe mécanique complète **passée** : entrée, déplacement clavier, pause, rechargement du même run, refus d’écriture terminale, réessai exact, reddition persistée et capture par l’IA mobile |
| `presentation-report.json` | Passe ciblée **passée** après les derniers ajustements visuels : aucun `img` DOM affiché cassé, journal et cartes de la mission enveloppe absents, pause du relais, débrief sans ancien accusé d’entrée |
| `summons-desktop.png`, `summons-mobile.png` | Sommation et conséquences annoncées ; sources de la passe de présentation |
| `field-desktop.png`, `field-mobile.png` | Rigs natifs, décor personnalisé et contrôles ; sources de la passe de présentation |
| `paused-desktop.png` | Pause contextualisée au relais ; horloge, position et intégrité figées |
| `debrief-phase-desktop.png` | Reddition depuis le terrain, puis débrief sans le message d’une phase précédente ; dernière présentation |
| `refused-write-desktop.png`, `surrender-desktop.png` | Gel puis réessai de l’écriture de reddition ; passe mécanique |
| `capture-mobile.png` | Résultat de la capture réellement portée par l’IA ; passe mécanique |
| `surrender-mobile.png` | Reddition depuis la sommation et détention conservée au rechargement ; dernière présentation |
| `selected-assets.json` | 74 chemins exacts, OID Git, SHA-256 et tailles ; tous les fichiers locaux correspondent à leurs blobs |

La passe mécanique précède la récupération du pictogramme DOM du biomask et
le dernier retrait du journal hors pause. Elle contient également l’ancien
accusé d’entrée dans son débrief. Ces détails ne sont pas revendiqués comme
la présentation finale ; la seconde passe les contrôle sur les sources
indiquées dans `presentation-report.json` et inclut le hash du bundle.

La capture mobile est obtenue après **9,35 secondes simulées**, avec
**1 point d’intégrité**, une protection du capteur encore à **320**, aucune
extraction et aucun crédit de mission. La limite d’attente de recette est de
120 secondes murales pour le Chromium en rendu logiciel. Le moteur conserve
son horloge normale. La tentative initiale limitée à 45 secondes murales
n’avait laissé jouer qu’environ six secondes et s’était arrêtée à 68 points
d’intégrité ; ce délai de recette a été corrigé sans modifier la simulation.

Les deux rapports ne contiennent ni exception JavaScript ni erreur de
commande inattendue. La passe de présentation vérifie aussi l’absence de
débordement horizontal sur le viewport mobile de 390 × 844.

## Images et limites de rendu

Les 74 fichiers sélectionnés représentent **5 418 964 octets** : deux rigs
modulaires existants et l’unique pictogramme DOM affiché. Aucun visuel de
substitution n’a été créé. Un fichier incomplet laissé par une première
matérialisation interrompue a été relu depuis Git ; la comparaison de chaque
fichier avec son OID empêche de qualifier ce fichier incomplet comme présent.

Les 108 requêtes génériques absentes de la passe finale sont consignées.
Elles appartiennent aux préchargements du Canvas commun ; l’absence de ces
fichiers n’est pas assimilée à une certification artistique de leur
catalogue. Le décor gris est le backdrop procédural `ash-plain` déclaré par
le terrain. L’image volcanique préchargée par la mission enveloppe n’est pas
dessinée lorsque ce décor personnalisé est actif. Les rigs requis et toutes
les images DOM effectivement affichées sont contrôlés séparément.

La fuite complète et la neutralisation de la protection suivie du retrait
sont validées par les tests du moteur natif CPU. Elles ne sont pas présentées
ici comme des parcours navigateur supplémentaires.

## Reproduction

```sh
NODE_OPTIONS=--max-old-space-size=768 node scripts/qa-enforcer-pursuit-v5.mjs
ENFORCER_QA_FOCUS=layout NODE_OPTIONS=--max-old-space-size=768 node scripts/qa-enforcer-pursuit-v5.mjs
```

`ENFORCER_QA_OUTPUT` choisit le dossier de preuves. Le navigateur provient de
`ENFORCER_QA_BROWSER`, de `/tmp/chromium` s’il existe, ou du Chromium installé
pour Playwright. En CI, les chemins de `selected-assets.json` sont ajoutés
au checkout. Pour une copie partielle locale seulement,
`ENFORCER_QA_FETCH_ASSETS=1` autorise la lecture des seuls fichiers
sélectionnés, avec une borne de 45 secondes et cinq lectures concurrentes.
