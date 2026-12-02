# Recette des contrats de clan

Les neuf contrats C01 à C09 ajoutent trois secteurs par maison et deux jugements possibles. Ils deviennent disponibles au fil des neuf chapitres et restent accessibles après l’épilogue. Le résultat d’une reconstitution ne remplace ni le jugement de la maison ni celui de Keshra.

## Reproduire les contrôles

Depuis la racine du dépôt, après `npm ci`, lancer la suite avec Node 22.13 ou ultérieur. Le chemin de Chromium dépend de l’installation locale.

```sh
CHROMIUM_EXECUTABLE=/usr/bin/chromium node --test tests/trois-cendres-contracts.test.mjs
```

Sous PowerShell, définir `$env:CHROMIUM_EXECUTABLE` avec le chemin complet de Chrome ou Chromium, puis lancer la même commande `node --test`. Sans cette variable, Node exécute les contrôles de données et d’images et signale le scénario navigateur comme ignoré.

| Contrôle reproductible | Résultat attendu |
| --- | --- |
| Distribution et progression | Trois maisons par planète, une offre supplémentaire à chaque chapitre, deux jugements distincts par maison et 27 répliques de clan. |
| Topologie | Le point de retour, le centre, les adversaires et les 70 repères physiques des 27 secteurs sont accessibles à partir de leur insertion. |
| Ressources | Le fichier de chacun des neuf portraits et de chaque objet de contrat référencé possède une enveloppe RIFF/WebP intacte et la longueur annoncée. |
| Ancienne sauvegarde | Un épilogue antérieur sans rubrique de contrats ouvre les neuf offres. Une mission acceptée et suspendue se recharge sur son terrain. |
| Reconstitution | Après le jugement de C07, l’entrée en reconstitution puis la sortie conservent exactement le résultat de la maison, son temps enregistré, l’épilogue et les récompenses de la campagne. |

## Parcours réalisés sous Chromium

Le parcours accéléré des neuf contrats a franchi les 27 secteurs par les commandes normales du jeu. Il couvre la mesure du coureur à distance, les parades, le transport et l’appariement des masques, l’orientation des mires, le rabattage de la gueule de vase, la veille sous observation, la frappe de forge et le retour aux maisons. La vérification complémentaire des 18 jugements est partie de points de reprise juste avant chaque décision. Le test d’une marque sur le terrain principal a activé le balayage étendu de Khar puis vérifié que son aide avait été consommée pour ce secteur. Les 45 secteurs de l’histoire principale sont également restés franchissables.

**Le compteur de terrain du parcours accéléré des neuf contrats a totalisé 17 min 37 s.** L’automate connaissait les cartes, les actions et les réponses. Les lectures, la recherche d’itinéraire par un joueur et le temps de décision dans les dialogues ne figurent pas dans cette mesure. Les **45 à 75 minutes** envisagées pour une première découverte des neuf contrats constituent un budget de conception. Un parcours humain chronométré reste nécessaire pour le confirmer.
