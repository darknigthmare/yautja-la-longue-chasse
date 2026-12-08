# Biomasque V274 — reprise après erreur et changement de source

## Périmètre

Audit du HUD de capture sonore et de la banque vocale Congo depuis la base
`11092e71109653d6bb04b65b05f2df04771b05cc`.
Les améliorations de capture V270–V272 restent utilisées : trace dérivée du
PCM réel, glyphes liés au temps média, attente explicite, analyse suspendable,
mémoire confirmée par le système de terrain et prise en compte des préférences.

Aucune nouvelle anomalie n'a été confirmée dans les trois scénarios ci-dessous.
Ce lot ajoute uniquement un runner de vérification et ses preuves ; il ne
modifie ni les composants de production, ni les fichiers audio, ni la fixture
V270, ni le format de sauvegarde.

## Trois parcours supplémentaires

| Parcours exécuté | Résultat observé |
| --- | --- |
| Restitution refusée par HTTP 503, puis réessai | L'extrait est annoncé indisponible. Lorsque sa vraie ressource est de nouveau accessible, le réessai efface cet avertissement, décode le MP3 original et atteint la fin de restitution. La fréquence déjà enregistrée reste unique. |
| Dernier extrait de la fréquence B indisponible | La première phrase est jouée ; l'échec du guetteur est nommé, sa trace reste vide et les deux fréquences enregistrées restent présentes. Après rétablissement du fichier radio, sa restitution fonctionne et l'avertissement disparaît. |
| Passage de A réellement bloquée vers B, puis pause | Le serveur retient les derniers octets du vrai MP3 A jusqu'à provoquer l'état d'attente du décodeur. La nouvelle source B devient active. Après 0,45 seconde de B, la pause fige trace, rail et glyphes ; libérer la réponse A ne change ni cette source ni son état de pause. La reprise explicite termine les deux extraits B. |

Les erreurs HTTP sont provoquées volontairement par le contrôle réseau du
navigateur. Les événements `playing`, `waiting`, `ended` et les changements
de temps proviennent du vrai élément audio ; aucun faux événement média ni
oscillateur de remplacement n'est injecté. Le débit de lecture est accéléré
à 4× dans certaines étapes pour atteindre naturellement la fin des MP3.

Le serveur retient 1 875 octets sur les 37 484 du fichier `releve-radio.mp3`.
Les requêtes du lecteur et du décodage de l'enveloppe sont toutes deux
concernées. Le changement de session conserve ses mécanismes existants
d'annulation et de rejet des résultats devenus périmés.

## Vérification

- **3 parcours sur 3 réussis** dans Chromium `158.0.8127.0`.
- **20 empreintes de sources** vérifiées à nouveau après l'exécution, sans écart.
- **9 assets** servis et enregistrés avec leur taille et leur SHA-256.
- **Aucune erreur JavaScript de page** et aucune ressource locale manquante,
  en dehors des indisponibilités HTTP délibérément provoquées par les scénarios.
- ESLint ciblé du nouveau runner : **zéro erreur et zéro avertissement**.

Les résultats exacts sont dans
[`production/hunt-feedback-v274/biomask/report.json`](../production/hunt-feedback-v274/biomask/report.json).
Les trois captures montrent la reprise de restitution, la récupération du
dernier extrait B et sa trace réelle mise en pause après un changement de source :

- [Réessai de restitution](../production/hunt-feedback-v274/biomask/01-retry-real-playback.png).
- [Dernier extrait B récupéré](../production/hunt-feedback-v274/biomask/02-final-queue-recovery.png).
- [Source B en pause](../production/hunt-feedback-v274/biomask/03-source-switch-paused.png).

## Reproduction

Commande réellement exécutée depuis la racine du dépôt :

```bash
CHROMIUM_EXECUTABLE=/tmp/chromium \
BIOMASK_QA_OUTPUT=/tmp/hunt-v274-biomask \
node scripts/qa-biomask-audio-v274.mjs
```

Les sorties ont ensuite été copiées sans modification dans le dossier de
preuves V274 et leurs empreintes comparées. Le runner accepte
`CHROMIUM_EXECUTABLE` pour utiliser le navigateur installé ; sa valeur par
défaut est `/usr/bin/chromium`. Le répertoire de sortie par défaut est
`production/hunt-feedback-v274/biomask`, modifiable avec `BIOMASK_QA_OUTPUT`.
Il résout les dépendances du dépôt sans chemin absolu vers cet environnement.

Ces contrôles utilisent le composant de production et le réducteur de terrain
dans une fixture isolée. Ils ne constituent pas une campagne complète ni une
validation Safari/iOS, et ne remplacent pas les preuves historiques V270–V272.
