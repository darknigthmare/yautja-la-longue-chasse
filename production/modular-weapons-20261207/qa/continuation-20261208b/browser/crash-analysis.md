# Analyse ciblée de l’interruption du navigateur — 8 décembre 2026

## Ce qui est établi

Le [premier essai archivé](verification-development-crash.json) s’interrompt avec `Target crashed` après **24 kits terminés**, lors du clic d’équipement du suivant (`dek-combistick-badlands`). Il utilise Chromium **158.0.8127.0**. Le rapport contient **0 erreur JavaScript et 0 ressource manquante** enregistrées ; cette absence ne décrit pas la cause du crash interne du renderer.

Conditions de cet essai, confirmées par l’exécuteur : bundle React de développement et contrôles lourds exécutés en parallèle. Une relance avec bundle React de production et sans ces contrôles concurrents est en cours au moment de la rédaction. **Aucune issue de cette relance n’est affirmée ici.** Ses fichiers courants doivent rester distincts des archives `*-development-crash.json`.

## Lecture des compteurs

Les [compteurs du premier essai](renderer-diagnostics-development-crash.json) comprennent **24 échantillons**. Le tas JavaScript utilisé varie de **52.86 à 185.02 Mio** ; le dernier relevé vaut **114.48 Mio**. Les compteurs DOM varient de **19831 à 21984 nœuds** et les listeners de **2021 à 10785**.

Ces valeurs présentent plusieurs hausses suivies de baisses importantes. Elles sont compatibles avec une récupération d’objets et ne démontrent pas une accumulation JavaScript irréversible. Elles ne mesurent ni l’ensemble des images décodées, ni la mémoire totale du renderer, ni toutes les surfaces graphiques. Aucun événement OOM, rapport natif de crash ou trace d’allocation établissant une cause n’est fourni par ces deux reçus. **Aucune fuite mémoire ni causalité mémoire n’est prouvée.**

## Chemins vérifiés dans les sources

- La grille de `ProducedArsenalSection.tsx` monte les **220 cartes**. Leurs aperçus utilisent des WebP limités à 512 px, avec chargement différé. Les détails de gameplay restent présents dans le DOM même fermés, ce qui explique une grille substantielle sans suffire à expliquer un crash.
- Les inspecteurs natifs des cartes ne sont montés que lorsque `partsOpen` est vrai. Le scénario vérifie leur démontage après fermeture. L’inspecteur principal et le rig utilisent les pièces natives de la sélection courante.
- La fixture équipe et sérialise déjà le modèle dans `chooseKit`, appelé par le changement du sélecteur. Le scénario clique ensuite sur « Équiper le modèle », qui répète ce chemin. Les bascules de côté et de lames réexécutent aussi le parent et la grille. Il s’agit d’un surcroît de travail identifiable, **pas d’une cause de crash démontrée**.
- Aucun tableau global croissant de pièces ni boucle d’animation laissée active n’a été identifié dans les composants relus. La requête d’animation de l’inspecteur est annulée, le listener de préférence de mouvement retiré et le ResizeObserver du rig déconnecté au démontage. Les effets de recoloration consultés neutralisent leurs callbacks lorsqu’ils se démontent.
- Le kit suivant le dernier succès utilise un maître de **2 172 × 724 pixels** et cinq pièces ; cette dimension seule n’isole pas une anomalie spécifique à ce modèle.

La relance en production est une condition d’essai plus représentative du produit. Une réussite ne suffirait pas à attribuer rétroactivement le crash à React de développement, aux contrôles concurrents ou aux images. **Aucun correctif produit n’est recommandé sans preuve supplémentaire.**

## Si une qualification par petits lots devient nécessaire

Conserver cet essai en échec. Répartir la même liste de kits dans plusieurs processus de navigateur frais, sans réduire les cartes de production ni supprimer les assertions de chaque kit. Enregistrer pour chaque lot sa liste exacte, ses résultats, son environnement et ses erreurs ; contrôler ensuite que l’union contient exactement les 61 kits sans doublon. Vérifier séparément la persistance et le format mobile prévus par le scénario.

Ce résultat pourrait être décrit comme une couverture fonctionnelle obtenue en plusieurs sessions. Il ne prouverait pas la stabilité d’une navigation continue parmi les 61 kits et ne devrait pas masquer cette limite. Si le crash se reproduit, le prochain diagnostic utile est le statut/code de sortie natif du renderer et ses conditions mémoire, pas une nouvelle attribution à partir du seul tas JavaScript.

Relecture en lecture seule : aucun composant, test, sprite ou solveur modifié. Ce document est la seule sortie ajoutée par cette analyse.
