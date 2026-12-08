# SYS-02 R1E-A — Balise SOS interactive, triangulation et accusé de réception

**8 décembre 2026 — première verticale radio de R1E codée sur PR #278 (brouillon, sans preuve CI finale).**
**Statut : triangulation RADIO jouable sur la branche ; navigation d'un vrai secouriste, arrimage, évacuation, remorquage et épaves 1:1 NON LIVRÉS.**

## 1. Les preuves existantes réutilisées

La balise provient du **véritable carnet spatial V159** : ID du voyage, route, segment et instance du vaisseau réellement acquise grâce au reçu V89/V161. L'intégrité de la coque doit être de 15 % ou moins pour émettre cette détresse ; elle est issue du combat en temps réel R1C. Un simple clic sur un écran de secours ne crée jamais une coque ni des personnes.

La reconnaissance du clan exige trois recrues existantes, effectivement recrutées et disponibles aux vrais postes du Clan Ship :
- **Veille des Astres** (star-watch), navigation au conseil ;
- **Suture Noire** (black-suture), soins ;
- **Garde du Seuil** (threshold-guard), confinement au hangar.

La disponibilité vient du registre des opérations et de la résidence des compagnons. Une mission spatiale active bloque la reconnaissance. **Ces trois confirmations donnent seulement un accusé RADIO, jamais une navette ou une extraction inventée.**

## 2. Parcours réellement codé

1. **Détresse** : le joueur active SOS depuis une coque gravement endommagée ; son signal reste dans le journal V159.
2. **Console radar 2D** : un radar vectoriel de gameplay (non encore visuel 1:1 des films) apparaît dans le poste de route.
3. **Azimut et bande** : corriger l'azimut entre −3 et +3 crans et sélectionner une des trois bandes via les boutons ou les flèches du clavier.
4. **Balayage** : mesurer la qualité du signal via Espace ou bouton ; cap et bande attendus sont déterministes selon propriétaire, voyage, route et segment.
5. **Verrouillage** : lorsque fréquence et cap coïncident, la transmission devient possible.
6. **Transmission** : envoyer la balise ; elle reste non accusée tant que la disponibilité du clan n'est pas prouvée.
7. **Réponse clanique** : l'accusé radio n'est accepté que si les trois noms, leurs postes et la révision du roster sont vérifiés dans la sauvegarde active.
8. **Reprise** : chaque geste est consigné dans un journal d'ordres, relu et rejoué de façon déterministe après export/import.
9. **Saturation et reset** : limite de 24 gestes par essai ; un réglage non encore accusé peut être relancé sans effacer le SOS. Un accusé obtenu ne peut pas être effacé par ce reset.
10. **Aucune récompense fictive** : aucun transfert d'équipage, réparation, navire, trophée ou changement de planète ne provient de la console radio.

## 3. Sauvegarde et anti-fraude

Le champ additionnel facultatif **spaceRoutesV159.rescueHomingLogR1E** est interne au carnet V159 : pas de nouvelle sauvegarde parallèle. Il conserve, par voyage, un journal avec propriétaire, route, segment, coque et ordres successifs. Le validateur :
- rejoue les ordres (déplacement, sélection de bande, balayage, transmission, accusé) et contrôle leurs conditions ;
- exige une détresse historique qui corresponde précisément au journal et refuse les entrées dupliquées ;
- distingue signal envoyé mais non reconnu et signal avec accusé radio ;
- rejette le mauvais propriétaire, les ordres impossibles, les valeurs hors bornes et un accusé sans trio prouvé ;
- vérifie à l'import le **recrutement historique réel** dans le Clan Ship ; l'équipe peut changer après la réponse, mais l'archive du recrutement reste exigée.

L'état source de la coque, les reçus de kits R1D et les rencontres V159 ne sont ni recréés ni réinitialisés.

## 4. Fichiers et preuves de test à confirmer

| Fichier | Responsabilité |
| --- | --- |
| app/game/systems/spaceRescueHomingR1E.ts | Algorithme déterministe, validation et relecture de chaque ordre |
| app/game/systems/spaceRescueCrewProofR1E.ts | Trio réel recruté/disponible à ses postes |
| app/game/systems/spaceRoutesV159.ts | Mutation radio via même carnet et SOS d'origine |
| app/game/save.ts | Import refusé pour faux recrutement historique |
| app/game/SpaceRescueHomingPanelR1E.tsx et .module.css | Mini-jeu radar vectoriel et contrôles accessibles |
| app/game/SpaceRoutesPanelV159.tsx et GameClient.tsx | Montage sur la route et preuve de roster depuis la campagne |
| tests/space-rescue-homing-r1e.test.mjs | 10 scénarios de SOS, radio, anti-fraude, reprise, saturation et rendu |
| tests/space-rescue-clan-roster-r1e.test.mjs | 2 scénarios avec véritables contrats/recrutements et import/export |

**Les tests existent en branche, mais leurs résultats CI restent à établir.** Un contrôle SSR ne vaut pas une recette manette/tactile/navigateur ni une validation artistique.

## 5. R1E-B à R1E-I — encore à produire

- **B** : réserver une coque de secours, son propriétaire et son équipage réel, une capacité V85 et un carburant prouvé.
- **C** : naviguer vers le SOS, temps mondial, interceptions et avaries réelles.
- **D** : approche physique 2D, grappins, pression, sas et collisions, avec vrai changement d'intérieur.
- **E** : transfert de chaque passager, blessé, compagnon et captif selon manifeste et places réellement disponibles.
- **F** : cargo, trophées, montures, unités transportées ou abandonnées physiquement.
- **G** : retour du secouriste, soins, débriefing et reçus idempotents.
- **H** : remorquage et épaves persistantes au bon secteur, droit de prise séparé.
- **I** : répercussions de chronologie, rangs et loyauté, animations/sprites/vues 1:1, QA navigateur.

Voir le [cycle R1E complet de secours et d'épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md).

**Aucun passager n'est considéré sauvé sur la seule foi de la radio.**
