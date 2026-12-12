# Vey · Relire la dernière trace

Dans **/dev**, choisir la mission de la jungle de Vey. Le même affichage accompagne les chasses qui utilisent la carte de secteurs.

1. Ouvrir la pause avant le premier scan. Relever le nombre de secteurs parcourus et les noms masqués.
2. En jeu, relever un contact ou une signature avec le Wristcomp à proximité d’une frontière. Revenir en pause. Le point ambre et la ligne de texte donnent le dernier indice par secteur. Un relevé au-delà du seuil laisse le « ? » et le compteur de visite intacts.
3. Épingler le relevé dans le journal. Reprendre la chasse, attendre ou retrouver le même contact ailleurs, puis retourner à la carte. Le losange reste au point choisi. Le nom du repère reste masqué tant que le secteur est inconnu.
4. Traverser la limite. Seul le secteur rejoint se dévoile. Revenir en arrière, sauvegarder et reprendre pour contrôler la continuité des visites et du repère.

Le temps écoulé vient de la simulation et se fige en pause. Une empreinte indique le temps depuis le passage. Un contact, une signature et une ancienne piste indiquent le temps depuis le relevé. La présence actuelle doit être vérifiée sur le terrain.

## Périmètre de SYS03-R1-05

La vue agrège les entrées restantes du journal de la chasse et distingue la géographie de ce que le chasseur a détecté. Un indice sorti du journal n’est plus compté. Le repère fixe subsiste indépendamment. Les récits de clan, les changements de praticabilité et les observations entre expéditions restent ouverts.

Vérification automatisée avec `node --test tests/exploration-map.test.mjs tests/hunt-wristcomp.test.mjs`.
