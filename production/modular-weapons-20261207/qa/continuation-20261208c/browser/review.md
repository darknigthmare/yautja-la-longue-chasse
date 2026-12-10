# Recette navigateur — coups des armes articulées

## Résultat terminé

La recette `scripts/qa-modular-weapon-melee.mjs` a terminé avec **six groupes réussis** sous **Chromium 158.0.8127.0**, avec les composants React compilés en production. Elle a chargé **67 ressources natives**, sans erreur JavaScript ni ressource manquante imprévue. Le navigateur a été fermé proprement à la fin de l’exécution.

Commande utilisée pour l’exécution terminée :

```bash
TMPDIR=/mnt/data/yautja-melee-browser-tmp DEBUG=pw:browser YAUTJA_MELEE_QA_DIAGNOSTIC=1 node scripts/qa-modular-weapon-melee.mjs
```

Le répertoire temporaire existait avant le lancement. Le script accepte `YAUTJA_WEAPON_CHROMIUM` pour changer le binaire et `YAUTJA_MELEE_QA_OUT` pour diriger les preuves vers un autre dossier. Le serveur lit les ressources du checkout ou leurs objets Git vérifiés ; il ne substitue aucune image manquante.

## Ce qui a été parcouru

| Groupe | Interactions et résultat |
| --- | --- |
| Fouet Wolf | Coup simple et coup lourd : curseur dans les trois phases, lecture, pause, reprise, fin et relecture depuis le début. Les transformations reviennent exactement au repos ; le cadre reste stable. |
| Tentacule Clan Leader | Même parcours avec ses vraies durées de combat. Les poses de préparation, frappe et retour sont distinctes et toutes les pièces restent dans le cadre. |
| Changement de modèle | La lecture et la sélection de pièce sont réinitialisées. Le fléau Warrior, dont les joints restent fixes, ne reçoit aucun bouton d’aperçu articulé. |
| Mobile 390 px | Aucun débordement horizontal. Le curseur reste utilisable lorsque le mouvement réduit désactive la lecture automatique. |
| Erreur d’image Wolf | Interruption contrôlée du chargement de `chain-root.png` : le véritable événement `onError` de `HunterRigPreview` remplace toutes les pièces par un seul master complet. |
| Erreur d’image Clan Leader | Même contrôle indépendant : un master, aucune pièce partielle et aucun double affichage après l’erreur. |

Les deux erreurs réseau `net::ERR_FAILED` du registre sont intentionnelles et identifiées par leur chemin. Elles ne sont pas comptées comme des chargements réussis. Tous les autres chargements attendus ont réussi.

Le mode historique **Animer la chaîne / Phase de la chaîne** demeure utilisable après l’aperçu du coup. Son arrêt conserve la pose et **Vue d’origine** restaure l’assemblage initial. Le changement de la préférence native `prefers-reduced-motion` arrête la lecture en cours ; son retrait ne la relance pas automatiquement.

## Visibilité de page : limite explicite

Dans ce Chromium sans interface, deux véritables onglets restent déclarés visibles même après changement d’onglet actif. La commande CDP de remplacement de visibilité n’est pas disponible. La recette contrôle donc `document.hidden` dans sa fixture et déclenche `visibilitychange`, puis laisse le **véritable gestionnaire du composant** réagir. Elle vérifie arrêt, maintien de la pose et absence de reprise automatique au retour.

Ce contrôle est une **simulation du signal de visibilité dans le navigateur**. Il ne certifie pas l’occultation réelle d’une fenêtre par le système d’exploitation.

## Captures inspectées

- `wolf-strike-desktop.png` : aperçu d’un coup simple pendant la frappe ; commande de lecture, progression et trois durées visibles.
- `wolf-recovery-mobile.png` : coup lourd pendant le retour, viewport 390 px et mouvement réduit ; lecture désactivée, contrôle manuel disponible, aucune découpe au bord.

Le cadre conservateur montre l’enveloppe complète des pièces pendant le coup. L’arme apparaît donc relativement petite sur mobile ; les PNG natifs et les liens de téléchargement gardent leurs dimensions d’origine. Ces captures ne représentent pas une nouvelle génération artistique.

## Essais interrompus conservés

Trois rapports précédents sont conservés séparément : `verification-initial-renderer-crash.json`, `verification-tmpdir-renderer-crash.json` et `verification-selector-diagnostic-crash.json`. Le renderer s’est interrompu pendant l’attente du sélecteur exact **Type de coup**, avant tout groupe terminé, sans erreur JavaScript ni ressource manquante enregistrée.

Le diagnostic a montré que le label implicite complet du champ était **Type de coupCoup simpleCoup lourd**. La recherche exacte de la fixture ne trouvait donc pas le champ. Le sélecteur a été corrigé pour rechercher ce label sans exiger une égalité complète, comme les inspecteurs précédents. La recette a ensuite terminé sans modification du composant de production ni affaiblissement des assertions. Cela identifie le défaut de sélection de la fixture ; cela n’établit pas à lui seul la cause système des crashes du renderer.

La portée reste celle des composants de production dans une fixture locale : **aucune campagne complète, mesure de FPS, performance mobile ou fidélité artistique canonique 1:1 n’est attestée**.
