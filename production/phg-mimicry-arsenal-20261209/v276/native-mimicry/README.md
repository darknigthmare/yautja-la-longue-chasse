# Mimicry V276 — programmation durable et gestion locale

État du 9 décembre 2026, prolongement de la base `b365b59cf`.

**25 tests ciblés passent : 17 tests purs et 8 tests utilisant les fonctions natives de HuntCanvas, les callbacks réels de GameClient et l’API de sauvegarde. Le lint des 11 fichiers JavaScript/TypeScript concernés passe. La recette navigateur reste incomplète : deux arrêts du renderer avant le premier contrôle, aucune capture V276 exploitable.**

## Comportements livrés

- Un profil de programmation appartient à la campagne identifiée par `save.createdAt`. Il contient le choix du leurre et du piège de capture séparément, sans URL audio libre. Le writer doit confirmer la sauvegarde avant de remplacer le programme actif ; une proposition refusée reste disponible pour le réessai.
- Une nouvelle chasse reprend le profil confirmé. Un retry conserve le programme actif. Un resume préfère le profil confirmé de campagne à un ancien checkpoint ; le programme du checkpoint sert de migration pour une campagne ancienne ou une session autonome. Les dispositifs déjà déployés conservent leur copie initiale.
- Les fréquences du Congo réellement acquises restent disponibles après un retrait puis une autre visite qui remplace `last`. La projection valide le journal de campagne complet avec `inspectEarthOkavangoV171`, puis rejoue les interactions Congo via le moteur natif. Une commande refusée, un simple nom de fréquence ou un journal d’une autre campagne ne débloque rien.
- La pause affiche les dispositifs présents et les actions locales. La récupération exige un appareil personnel jamais déclenché, une portée de 88 pixels, un appui stable, des mains libres et un accès physique dégagé. Elle rend exactement une charge dans un emplacement compatible, sans dépasser sa capacité ni modifier le cooldown. Un appareil utilisé peut être neutralisé sans remboursement. Le retrait du dispositif et de ses événements audio forme une seule mise à jour ; répéter l’action ne restitue aucune seconde charge.

Ces règles de programmation persistante et de récupération sont des adaptations de **Yautja — The Long Hunt**. Elles ne constituent pas une affirmation de fonctionnalités canoniques de PHG. L’attache sur cadavre reste également l’adaptation demandée du leurre de Cuchillo dans *Predators*.

## Preuves exécutées

| Groupe | Portée | Résultat et journal |
| --- | --- | --- |
| Profil | propriétaire, JSON, nouvelle chasse/retry/resume, ancien format, version future, voix verrouillée, média libre refusé | 5 tests, `checks/pure.log` |
| Captures | vraies commandes Congo, retrait et remplacement de `last`, une/deux fréquences, ancien mode de vision, commandes refusées | 5 tests, `checks/pure.log` |
| Dispositifs | proximité, propriétaire, LOS, appui, mains, vol, appareil utilisé, charge plafonnée, duplication et ancien piège | 7 tests, `checks/pure.log` |
| Raccord natif | slot réel, vrais callbacks pause/GameClient extraits par AST, vraie API save, refus/readback/réessai, export/import, retry/resume, mur, capteur seul | 8 tests, `checks/native.log` |
| Lint ciblé | modules, composant, tests, extracteur AST et recette navigateur | code 0, `checks/lint.log` |

Le raccord natif vérifie notamment qu’un snapshot de pause ne fait pas avancer les timers, qu’une récupération conserve exactement le cooldown, qu’un dispositif déjà retiré ne rembourse pas deux fois et qu’une restauration ne recrée pas sa queue audio. Les scénarios de frontière entre une écriture de programme en attente et les écritures de fin de chasse, découverte, réglages ou réessai global sont couverts séparément par `tests/mimicry-campaign-write-v276.test.mjs` ; ils ne sont pas inclus dans le total de 25 ci-dessus.

## Recette navigateur préparée et limites observées

`scripts/qa-hunt-mimicry-management-v276.mjs` monte le vrai HuntCanvas dans le vrai provider, utilise le writer de GameClient extrait sans réécriture, la vraie API save, le vrai GameAudio et les sprites existants. La fixture admet explicitement un terrain Vey dégagé, un checkpoint natif, un mur solide et des dégâts létaux. Les déplacements et actions de pause sont prévus par les entrées natives. Elle ne représente pas une navigation complète dans GameClient.

La recette prévoit de vérifier, dans cet ordre :

1. Une voix Congo non acquise reste verrouillée ; refus d’écriture et réessai conservent puis confirment le choix sans redémarrer le runtime, déplacer le joueur ni avancer le temps de pause.
2. Une écriture réussie dont la lecture de confirmation échoue est réconciliée avant activation du programme.
3. La mort native et le retry de checkpoint conservent le programme confirmé tout en gardant la voix initiale du dispositif déjà posé.
4. Le déplacement réel hors portée bloque la récupération ; un retour réel rétablit l’accès.
5. Un mur solide natif bloque récupération et neutralisation.
6. La gestion tient dans 390 pixels, ses actions mesurent au moins 44 pixels, la pause fige le temps.
7. La récupération rend une charge, retire le dispositif et conserve son cooldown.
8. La neutralisation d’un leurre utilisé ne rend aucune charge et retire ses événements audio.
9. Un rechargement complet reprend le checkpoint natif en conservant un profil de campagne confirmé plus récent, sans rejouer l’audio.
10. Une nouvelle instance de chasse hérite du programme de campagne.
11. Un équipement composé seulement d’un capteur et d’un netgun expose la gestion ; une approche réelle permet de neutraliser le capteur utilisé sans renouveler sa charge.

**Aucun de ces 11 parcours n’a atteint sa validation dans les deux tentatives locales.** La première a perdu le renderer au premier sélecteur après le montage et la seconde pendant le clic sur « Commencer la chasse ». La seconde utilise les mêmes flags Chromium que la recette V275 précédemment exécutée. Les rapports et le journal `pw:browser` conservent les erreurs exactes. La pression de ressources est suspectée, sans cause système formellement démontrée ; aucune régression de gameplay n’est déduite de ces seuls arrêts.

Les rapports recensent respectivement 115 et 91 ressources absentes au moment des arrêts. Le chargement de la seconde tentative n’était pas terminé. Aucun sprite n’a été remplacé, généré ou masqué pour faire passer le banc. Il n’existe donc aucune capture desktop/mobile V276 ni affirmation de fidélité visuelle dans ce dossier. Les anciennes preuves V275 restent inchangées.

Après ces tentatives, seule la fixture a été ajustée pour respecter les règles React : installation de l’observateur dans un effet et création du writer dans son callback d’action. La recette finale passe la syntaxe/lint mais n’a pas été relancée dans Chromium. `verification.json` donne les hashes des sources finales et les deux rapports gardent ceux des sources effectivement exécutées.

## Relance reproductible

```bash
node --test --test-concurrency=1 tests/mimicry-profile-v276.test.mjs tests/mimicry-captured-history-v276.test.mjs tests/hunt-device-recovery-v276.test.mjs
node --test --test-concurrency=1 tests/hunt-mimicry-native-v276.test.mjs
DEBUG=pw:browser CHROMIUM_PATH=/path/to/chromium node scripts/qa-hunt-mimicry-management-v276.mjs
```

La recette sert les ressources déjà présentes dans `public/`, ne copie pas le catalogue et n’accepte que les requêtes vers son serveur local. `QA_MIMICRY_V276_OUT` permet de choisir le répertoire du nouveau rapport sans modifier les preuves archivées.
