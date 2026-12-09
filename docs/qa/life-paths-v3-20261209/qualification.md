# Qualification V3 — état de travail

## Résultats acquis localement

| Vérification | Résultat observé |
| --- | --- |
| Enfance : V3 et parcours V1/V2 | 20 tests réussis, dont 72 combinaisons de sortie/origine |
| Apprentis : règles et vraie simulation HuntCanvas | 27 tests réussis : 8 règles, 18 retours blessés et 1 disparition |
| Prédation : journal, justice, hôte et Hardcore | 11 tests réussis |
| Prédation : vrai HuntCanvas et vrai écrivain de sauvegarde | 7 tests réussis à la première passe ; contrôle final CI requis après durcissement des candidats |
| Justice historique | 22 tests réussis |
| Six fonds V3 | Générés, convertis en WebP, inspection visuelle assistant ; empreintes dans le manifeste |

La vérification TypeScript locale et plusieurs anciennes suites à chargeur récursif ont été interrompues par le système (code137, sans diagnostic de type ou assertion). Cela ne constitue pas un résultat réussi. Le workflow V3 exécute la vérification globale et les suites séquentielles sur un environnement séparé.

## Navigateur

La recette de nurserie a atteint le retour du premier parcours Canopée avec les vrais atlas ; une capture a été conservée. Chromium a ensuite signalé `Target crashed`. Une seconde tentative a aussi été interrompue au chargement. Aucune couverture complète des douze scènes dans le navigateur n’est revendiquée à ce stade.

Les 19 PNG réellement chargés pour Canopée représentent environ114Mio pour un seul tampon RGBA. Cette mesure seule n’établit pas la cause du crash. Le diagnostic doit rester distinct du résultat de la logique et du décodage des six fonds.

## Limites de portée

- Les six images sont des lieux originaux compatibles, sans certification artistique humaine1:1.
- Les douze sorties réemploient les cycles natifs existants ; les gestes détaillés de portage et de signal ne forment pas un nouveau pack d’animation complet.
- L’IA native des dix-huit apprentis est jouée dans des admissions de scénario déclarées, puis leur retour réel est réglé dans la sauvegarde. Ce n’est pas une traversée manuelle complète de chaque planète.
- Les compagnons Yautja possèdent blessures, mise à terre, disparition et rapatriement ; ce lot n’ajoute pas un événement de décès confirmé inexistant.
- Les quatre rencontres Bad Blood ont des victimes et terrains originaux. Elles ne remplacent pas les scènes officielles et n’accordent pas les récompenses de l’enveloppe de mission réutilisée.
