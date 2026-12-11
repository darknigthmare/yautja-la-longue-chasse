# Biomask V4 — dossier de vérification

Révision préparée le 11 décembre 2026 à partir de
`8a535b4829800832c3a04e0e927c7f541200b87d`, dans la PR #319.
Les empreintes finales des sources et des preuves figurent dans
[verification.json](verification.json). Les essais ont eu lieu avant le commit
de publication : leurs champs `head` désignent donc la base V3, tandis que
leurs empreintes désignent les sources réellement exécutées.

## Résultats retenus

| Contrôle | Résultat final | Preuve |
| --- | --- | --- |
| Cycle, contact au sol et véritable hôte HuntCanvas | 87/87 | [Journal](ground/runtime-regression.log), [commande](ground/runtime-regression-process.json) |
| Audio physique, protocoles et régressions réseau | 74/74 | [Rapport initial](audio/verification.json), [18 nouveaux cas](audio/protocol-tests.log), [56 régressions](audio/network-regressions.log) |
| Reprise explicite des captures et compatibilité | 69/69 | [Index](reserve-reconciliation/README.md), [rapport](reserve-reconciliation/verification.json) |
| Cas distincts dans les trois ensembles | **229/229 dans 18 fichiers** | Le test unique du codec `biomask-capture-checkpoint-v1` apparaît dans deux ensembles et n'est compté qu'une fois. |
| Réexécution après les derniers correctifs TypeScript | 34/34 | [Journal](final-model-regression/post-type-tests.log) ; les 18 cas audio et 16 cas de reprise sont déjà compris dans les 229. |
| Chromium : chasse libre réelle | **7/7** | [Rapport](free-browser-final/verification.json), [journal](free-browser-final/free-browser.log), trois captures PNG |
| Chromium et propriétaire réseau de production | **13/13** | [Rapport](network-audio-browser-verified/verification.json), [journal](network-audio-browser-verified/network-browser-verified.log), sept captures PNG |
| TypeScript strict ciblé, vrais imports | **19 fichiers, zéro diagnostic** | [14 modèles](typecheck/ts-models-final.json), [HuntCanvas](typecheck/ts-hunt-final.json), [IslesMode](typecheck/ts-isles.json), [save, hôte et fixture](typecheck/ts-save-fixtures.json) |
| ESLint standard ciblé | **28 fichiers distincts, zéro diagnostic** | [25 fichiers](lint/scoped-lint-process.json), [trois autres](lint/aux-lint-process.json), [recette réseau revérifiée](lint/runner-lint-final-process.json) |
| Ordre et dépendances des hooks de GameClient | Zéro erreur ni avertissement | [Journal](lint/client-hooks.log), [commande](lint/client-hooks-process.json) |

Le total des tests est celui des cas distincts des fichiers exécutés. Les
réexécutions, les contrôles navigateur et les validations statiques ne sont
pas additionnés à ce total. Ce dossier ne déclare pas le passage de toute la
suite du dépôt.

## Ce que les preuves établissent

### Objet exposé dans la chasse Canvas 2D

Les 16 tests géométriques couvrent la traversée continue du rectangle orienté,
les limites exclusives et les égalités de contact. Treize autres exécutent le
véritable `HuntCanvas`, son résolveur de projectiles et son chemin `stepGame`.
La lecture alpha reçoit les pixels décodés du véritable asset Jungle, dont
l'empreinte SHA-256 est
`8200cc50718767c07ec461808688a1f3e7135e8e325a71dc16a172a2e29ae709`.
Le calcul de contact et la logique de dégâts ne sont pas remplacés dans ces
tests. La seule façade Canvas fournit la lecture de ces pixels sous Node.

Les vérifications couvrent l'obstacle, le corps et le dispositif placés avant
ou après la pièce, les projectiles rapides, le retour des armes, le transfert
de récupération et le checkpoint d'une pièce cassée. Une coque à zéro reste
solide, récupérable et distincte de la santé du porteur.

### Jeu réel dans Free

La fixture choisit un PNJ écrit dans la carte, sa position, sa dispersion
initialisée et son délai de tir. Le PNJ émet ensuite le véritable tir et le
moteur calcule ses contacts : aucun impact biomask n'est injecté. La recette
vérifie couverture, torse, arrière de tête, face, casse, retrait forcé,
récupération sans réparation, refus d'écriture, nouvelle tentative et reprise
du même objet. Elle utilise les commandes et le stockage réels du mode.

### Réseau, pixels et son

Le propriétaire est un client Node de production avec l'adaptateur biomask
réel. L'observateur est le véritable `IslesMode` dans Chromium ; les échanges
passent par le relais WebSocket existant. Les positions et contacts du
propriétaire sont des entrées QA déclarées. Le test ne représente pas deux
interfaces graphiques simultanées ni un service Supabase hébergé.

L'instrumentation observe les appels effectifs au canal de scène et les
démarrages natifs de sources Web Audio. Les assertions demandent un contexte
actif et des volumes master/effets non nuls. Le son, l'horloge et le graphe
audio ne sont pas remplacés. Cela établit le déclenchement et l'arrêt du son,
sans constituer une écoute artistique ou une comparaison avec une bande de
film. Les tests de transport Realtime utilisent séparément les véritables
clients sur un transport Phoenix déterministe.

La dernière comparaison de pixels s'effectue après avoir quitté proprement
la scène WebGL réelle, puis créé les deux peintres natifs avec des lectures
Canvas symétriques. Les assertions sur le corps, les optiques, les horloges,
le visage suivant et l'objet au sol sont conservées. Aucune modification du
moteur de rendu ne sert à obtenir leur réussite.

### Reprise des captures

Les tests exécutent le véritable hôte, sa confirmation explicite et le writer
de campagne. Ils vérifient l'intégrité minimale, l'identité, les révisions,
la copie immuable de l'enveloppe d'origine, l'idempotence, le quota et les
refus de conversion. Ce parcours est couvert sous Node ; les deux recettes
Chromium ci-dessus ne testent pas visuellement son panneau de confirmation.

## Portée et provenance des contrôles statiques

Le checker `scripts/typecheck-biomask-targets-v4.mjs` charge la vraie
configuration TypeScript et les vrais imports, sans module de substitution.
Il demande les diagnostics sémantiques des seuls fichiers explicitement
nommés, ainsi que les diagnostics globaux, de syntaxe et d'options. Il conserve
les empreintes des textes effectivement chargés et les options résolues,
puis refuse les changements concurrents. Les implémentations de tous les
imports ne sont pas vérifiées sémantiquement : ce n'est pas un build Next.

Le contrôle de `GameClient` a dépassé le tas V8 à 1 300 Mio, puis lors d'une
unique nouvelle tentative à 1 750 Mio. Les deux arrêts restent consignés dans
[ts-client-process.json](typecheck/ts-client-process.json) et
[ts-client-final-process.json](typecheck/ts-client-final-process.json).
Ils ne sont pas des réussites sans diagnostic. Aucun build Next local complet
ni lint Next/React complet des trois gros hôtes n'est attesté par ce dossier.

Les premières preuves audio précèdent le garde TypeScript explicite sur le
point de contact. Les preuves de reprise précèdent le remplacement du type
interface par un alias fermé. Les 34 cas concernés sont réexécutés après ces
deux corrections ; les contrôles statiques finaux et les recettes Chromium
utilisent également les sources finales. Les anciens rapports restent datés
de leurs propres sources.

## Échecs conservés

- Le build Vercel V3 a échoué sur `TS2352` dans
  `biomaskReserveCaptureV3.ts`. Le [relevé distant](baseline-static/vercel-type-error.json)
  est conservé. La V4 valide le rapport terminal par le garde réel avant de
  l'utiliser ; ses contrôles ciblés passent.
- L'essai TypeScript initial trop large a été arrêté avec le code 137 ;
  [processus](baseline-static/models.json), [journal vide](baseline-static/models.log).
- Le premier contrôle des modèles V4 garde ses trois diagnostics ; le garde
  du point audio et l'alias fermé de la commande les corrigent. Comparer
  [essai initial](typecheck/ts-models.json) et
  [contrôle final](typecheck/ts-models-final.json).
- Les deux premiers essais de réconciliation ont trouvé respectivement huit
  puis deux échecs. Leurs journaux restent dans le sous-dossier dédié. Les
  corrections conservent la sortie canonique des normaliseurs et la pause
  réelle ; aucune règle de succession de sauvegarde n'a été assouplie.
- Le premier essai réseau V4 a cliqué sur une zone de Canvas couverte par le
  pied de page. Le second a terminé 11 contrôles fonctionnels, puis a essayé
  de quitter derrière le panneau de pause. Leurs dossiers
  `network-audio-browser` et `network-audio-browser-final` restent en échec.
  La recette finale vise une zone réellement exposée et reprend la scène
  avant de la quitter : `network-audio-browser-verified` passe les 13 contrôles.
- Le passage Free intermédiaire après correction de V3 reste dans
  `free-browser-after-type-fix`. Le résultat retenu après intégration complète
  est celui de `free-browser-final`.

## Limites du lot

- Les assets existants sont inchangés. Animations procédurales, bruitages
  synthétiques, durées et seuils de gameplay ne sont pas certifiés image et
  son 1:1. Feral ne reçoit pas le souffle des raccords classiques.
- Les nouveaux dégâts de l'objet au sol concernent `HuntCanvas`. Ils ne sont
  pas ajoutés au résolveur d'armes des Îles, aux explosions ou à la mêlée.
- Le contact est un rectangle orienté serré sur les bornes alpha de l'image,
  sans trous intérieurs ni géométrie 3D. Il n'ajoute pas d'impulsion à l'objet.
- Les checkpoints conservent les dégâts ; le lot garde la cadence de
  sauvegarde existante et ne promet pas une écriture synchrone à chaque tir.
- Le réseau reste coopératif et ces essais ne mesurent pas les performances
  des appareils des joueurs. Le statut du build distant de publication doit
  être lu dans les contrôles de la PR ; aucun déploiement terminé n'est déduit
  des validations locales.

[Spécification V4](../../docs/gameplay/biomask-lifecycle-v4.md) ·
[Contact au sol](../../docs/gameplay/biomask-ground-contact-v4.md) ·
[Audio des Îles](../../docs/gameplay/isles-biomask-audio-v4.md) ·
[Réconciliation](../../docs/gameplay/biomask-reserve-reconciliation-v4.md)
