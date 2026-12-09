# Réglage de chaîne et confirmation de départ — suite V3

## Commandes livrées

Le panneau natif du molosse propose **Courte**, **Standard** et **Longue** après
l’attache. Ces réglages correspondent à 100, 220 et 360 unités du monde de jeu ;
ils sont des valeurs d’équilibrage, pas des dimensions canoniques.

`resizeHoundLeashV1` reprend les positions réelles de la main modulaire et du
collier, ainsi que les obstacles solides. Le réglage est accepté seulement si
le trajet complet de la chaîne tient dans la longueur demandée. Un segment
contournant un obstacle consomme sa longueur réelle, même si la distance directe
entre les deux acteurs paraît courte.

Un refus conserve le réglage et les positions. Le message invite à rappeler le
molosse ou à s’en rapprocher. Cette commande n’avance pas le temps de simulation,
ne déplace pas le chien, ne tire pas le chasseur à travers un obstacle et ne
produit aucun dégât ou gain de lien. Les mouvements et attaques suivants passent
toujours par les contraintes physiques existantes.

La longueur reste dans `leashV1`, déjà sérialisé par le checkpoint natif. Une
libération puis une réattache conservent le réglage. Les boutons sont désactivés
en pause ; une commande déjà en attente est également supprimée par la boucle
native en cas de pause, perte de focus, fin de chasse ou changement de scène.
Aucun nouveau format de sauvegarde n’est introduit.

## Confirmation de départ sans éclaireur

La confirmation d’extraction ou d’abandon possède désormais le verrou de pause.
Une pression sur Échap/Start ne peut plus remettre la chasse en mouvement
derrière ce dialogue. La simulation réaffirme la pause tant que la confirmation
reste ouverte, même si un autre appel a changé le booléen de pause.

Le bouton de pause direct respecte le même verrou. Le piège de focus réagit
aussi au remplacement du menu Pause par cette confirmation, puis au retour.
Les choix explicites du dialogue conservent leur rôle : rester pour rappeler ou
récupérer, ou confirmer le départ avec sa conséquence persistante.

## Vérification

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/hound-leash-v1.test.mjs tests/hunt-support-native-v1.test.mjs
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium node scripts/qa-hound-leash-controls-v3.mjs
```

- **36/36 tests comportementaux** : 20 sur la chaîne et le moteur du molosse,
  16 dans la vraie boucle `HuntCanvas`. Les cinq nouveaux cas couvrent
  l’ajustement sans déplacement, les routes autour d’obstacles, les valeurs
  invalides et attaques hors portée, la reprise native et le verrou de sortie.
- **Chromium 158** : cinq contrôles réussis avec le vrai panneau React et la
  consommation native des entrées. Clic, activation clavier, refus lisible,
  pause, libération/réattache et présentation à 390 px ont été exercés.
- Aucune erreur navigateur ni requête échouée ; commandes tactiles d’au moins
  44 px, sans défilement horizontal. La capture mobile a été relue.
- ESLint des fichiers modifiés et `git diff --check` réussis.

La rencontre navigateur est une fixture calme. Elle vérifie ces commandes,
sans constituer un parcours complet de campagne ni une validation artistique
des sprites. Le verrou de confirmation est vérifié dans la simulation native ;
aucun parcours navigateur complet de cette confirmation n’est revendiqué ici.

Preuves : [rapport navigateur](hound-leash-controls-v3-browser-qa.json) et
[capture mobile](hound-leash-controls-v3-mobile.png).
