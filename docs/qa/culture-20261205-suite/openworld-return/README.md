# Retour durable d’une traversée — recette du 5 décembre 2026

## Résultat

Les **six scénarios passent à 390 × 844 pixels**, avec le vrai composant `HomeworldOpenWorldV225`, ses événements clavier, `prepareOpenTravelSettlementV229`, `writeSaveWithStatus` et le stockage `localStorage` du navigateur. Les captures ont été produites avec Chromium 153.0.8010.0. Aucun débordement horizontal, aucune erreur JavaScript ni réponse HTTP en erreur n’ont été observés.

`results.json` contient les relevés transmis aux callbacks, le nombre de tentatives et d’écritures effectives, les états relus après rechargement, ainsi que les empreintes SHA-256 des sources compilées et des captures.

| Scénario | Contrôle effectué | Écritures effectives du fichier de campagne |
| --- | --- | ---: |
| `gate-denied` | Deux demandes à une porte refusée, aucune préparation ni écriture de règlement ; la traversée continue ensuite et le retour est sauvegardé une seule fois. Maintenir E ne répète pas la demande à chaque pas. | 1, au retour seulement |
| `return-quota` | Une première écriture échoue ; la scène se fige ; le bouton de reprise transmet exactement le même relevé, puis le retour est confirmé. | 1 après 2 tentatives |
| `return-readback` | Les octets sont écrits, puis leur confirmation échoue ; la scène reste ouverte ; la reprise reconnaît le règlement existant sans réécrire ni réattribuer les gains. | 1 après 1 tentative d’écriture |
| `gate-quota` | Même contrôle de quota sur une entrée de région ; la destination reste celle de la première tentative. | 1 après 2 tentatives |
| `gate-readback` | Même contrôle de confirmation après écriture sur une entrée de région ; le règlement déjà présent est reconnu. | 1 après 1 tentative d’écriture |
| `empty-return` | Retour avant le premier pas : fermeture acceptée, sans reçu, usure ni gain de lien. | 0 |

Dans les deux scénarios de retour non vide, le chien part des Forges, piste une harde et abat une bête. Le joueur se déplace ensuite, donne le rappel **au tick final**, puis demande le retour sans pas supplémentaire. Pendant l’échec de sauvegarde, une nouvelle commande de déplacement et un nouvel ordre au chien sont essayés. La reprise conserve la même référence de rapport, son JSON, son `completedAt`, ses segments, ses ordres et sa destination. Après confirmation, le lien vaut **82**, la révision du registre de mobilité vaut **1**, et le même identifiant de sortie figure une seule fois dans les règlements. Ces valeurs et les octets de campagne restent identiques après rechargement de la page.

Le compteur visible affiche **« prises 1 »** après la prise du chien, y compris pendant l’attente de sauvegarde. Il additionne les ennemis abattus et les prises du chien dans les hardes, qui sont deux compteurs distincts du moteur. La recette voisine vérifie également **« prises 0 »** après une capture vivante ; les captures ne sont pas ajoutées au total des mises à mort affichées.

## Périmètre et limites

La sauvegarde d’entrée est préparée : chasseur Blooded, engin personnel, chien sélectionné au lien 80. Les scénarios `return-quota`, `return-readback` et `empty-return` utilisent le départ réel du moteur aux Forges. Les scénarios de porte placent le personnage à la porte du Désert de Verre ; ils vérifient le refus, la continuation et le protocole de retour, sans prétendre avoir joué tout le déplacement jusqu’à cette porte.

L’horloge du navigateur est contrôlée pour placer les entrées clavier avant un pas précis. Une unique erreur de quota ou de lecture de confirmation est injectée dans l’adaptateur de stockage. Le calcul du règlement, le writer, la normalisation et les octets de `localStorage` sont réels.

Cette recette monte le composant de traversée et le helper de règlement. Elle **ne monte pas `GameClient` ni `MobilityGarage`**. La matrice native complémentaire `tests/open-travel-settlement-v229.test.mjs` exécute les véritables corps des callbacks de production, notamment `persistSocialProgress` et l’entrée de région, sur retour/porte × quota/confirmation. Ces preuves ont des périmètres complémentaires ; cette recette navigateur ne constitue pas une campagne complète jouée.

Les scénarios de capture vivante, d’effondrement et de rejeu des ordres du chien sont conservés dans le dossier voisin `../openworld/` et ont été réexécutés après le raccord des callbacks structurés.

## Reproduction

Depuis la racine du dépôt, avec les dépendances installées :

```bash
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-culture-openworld-return-20261205.mjs
```

Le chemin du navigateur peut être remplacé par celui d’un Chromium utilisable. Le wrapper `/usr/bin/chromium` de l’environnement ayant une cible absente, la recette enregistrée utilise `/tmp/chromium`.

Fichiers de recette :

- `scripts/qa-culture-openworld-return-20261205.mjs`
- `tests/browser/culture-openworld-return-20261205.fixture.tsx`
- `docs/qa/culture-20261205-suite/openworld-return/results.json`

Captures principales :

- `390-gate-denied-refus.png` : porte refusée, traversée encore active.
- `390-return-quota-attente.png` : relevé en attente, bouton de reprise et retour ordinaire désactivé.
- `390-return-readback-confirme.png` : état durable confirmé après lecture incertaine.
- `390-gate-quota-attente.png` et `390-gate-readback-attente.png` : destination de porte conservée pendant l’attente.
