# Point de reprise technique — V270, 8 décembre 2026

## Branche et périmètre

Branche : `feat/yautja-face-stealth-audio-20261207`, PR [267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267). Base du lot : `0c41709e384a198e4083f3bf564b17630d9d6bcc`, arbre `7527d6b4ea17ce00a84933eaf6fb46bc68d33804`. Le commit qui contient cette note porte les sources, rapports et captures V270 ; le résultat de publication et le SHA de tête sont consignés dans la PR.

Le travail continue les visages modulaires, lentilles, camouflage et SFX des Yautja, avec intégration native aux Isles. Le bond chargé et les visions par pièce restent les systèmes partagés existants. Aucun asset natif, ID artistique, octroi d’inventaire ou version de dépendance n’a été changé.

Lire d’abord [CONTINUITY_V270_20261208.md](CONTINUITY_V270_20261208.md), puis les notes d’optiques, de voix distantes et de ressources qu’il référence. Les documents et preuves V269 sont conservés avec leur statut historique ; ils ne représentent pas automatiquement la nouvelle source.

## Contrats à préserver

- `biomaskOpticsV270` lie un événement au masque porté. `bind` ne flashe jamais. `clear` n’efface ni le délai local ni le watermark distant. Le compositeur natif adopte une ancre stable ; retirer, remettre, changer, mourir ou reprendre ne doit pas rejouer le pulse.
- Le camouflage sépare la résolution de la quantité et l’apparence de cette quantité. Une inversion échantillonne l’ancien profil avant d’engager le suivant. Le fond réfracté est réellement capturé.
- `GameSceneAudio` garde l’unique contexte et le bus d’effets du `GameAudio` propriétaire. Les canaux spatiaux sont indépendants. Les enregistrements démarrent à l’offset reçu ; la synthèse reprend ses couches encore actives, avec une enveloppe et une phase approximées, sans revendication d’identité d’onde avec une lecture depuis zéro.
- `YautjaVocalReceipt.time()` est l’horloge du visage et devient définitivement nul après arrêt, remplacement, perte de graphe, recul invalide ou fin. Un déverrouillage tardif ne rejoue aucun one-shot refusé.
- Les voix réseau utilisent le flux facultatif `vocal` V270, distinct des poses strictes V269. Un début n’est envoyé qu’après acceptation locale. Un arrêt garde la révision du début accepté et dispose d’une capacité réservée. Aucun snapshot/rejoin ne contient une histoire vocale.
- Un objet vocal `{seq:0,voice:null}` ne prouve pas qu’un ancien pair utilise V270. Le raccord conserve les expressions visuelles V269 tant qu’aucun événement V270 n’a été observé.
- Le contrôleur distant borne à sept les canaux et fabriques en cours, et à quatre les voix simultanées. Les événements refusés sont consommés. Le premier update après reprise établit une base silencieuse.
- Les ressources Three ont des propriétaires explicites. Une entité supprimée ne peut plus recevoir un modèle terminé tardivement ; une géométrie ou texture partagée reste vivante tant qu’un autre propriétaire l’utilise.

## Reproduire les contrôles

```bash
YAUTJA_RESTORATION_CHECKS_OUTPUT=production/continuity-20261208-v270/checks node scripts/qa-restoration-checks-20261208.mjs
node scripts/qa-yautja-audio-v270.mjs
node scripts/qa-yautja-effects-lifecycle-v270.mjs
node scripts/qa-isles-vocal-v270.mjs
node scripts/verify-continuity-evidence-v270.mjs
```

Le contrôle de restauration résout les dépendances installées réelles et vérifie strictement les fichiers applicatifs et fixtures modifiés depuis la base historique documentée. Il ne prétend pas effectuer un `tsc` intégral du dépôt. Les suites Node sont ciblées sur le domaine de restauration.

Exécuter les navigateurs et le contrôle TypeScript lourd successivement. Le banc Isles V270 contient un récepteur 3D complet et un émetteur protocolaire léger, sur un relais local. Il ne certifie pas deux scènes 3D complètes simultanées, un hébergement Realtime externe ou un budget matériel cible.

La tentative Isles 01 a échoué après sept contrôles : le délai fixe après reprise ne prouvait pas qu’un update avait eu lieu. Le runner attend maintenant `ready` et un `lastUpdateMs` postérieur à la reprise. La tentative 02 a passé les treize contrôles. La dernière exécution garde ces treize contrôles avec un témoin Feral équipé du même combistick/poignets que la fixture V269, afin de laisser le visage lisible. L’ancien canon équipé recouvrait une partie du visage ; son placement artistique n’a pas été modifié.

## Environnement et limites

Vérifications effectuées avec Node 24.22.3, TypeScript 5.9.3, Three 0.186.1 et Chromium 158.0.8127.0. Les ressources publiques servies aux bancs sont les blobs Git natifs vérifiés ; les sources exécutées disposent de leurs propres empreintes.

Aucun build de production local n’a été lancé pour V270. Les réglages V269 `engines.node: 24.x` et `webpackMemoryOptimizations` sont conservés. Le déploiement historique `a93b618…` avait été interrompu pour manque de mémoire chez Vercel ; celui de `0c41709…` avait été refusé par la limite de builds. Ces incidents ne sont ni attribués aux ressources Three corrigées, ni déclarés résolus par les nouveaux tests. L’état automatique du nouveau commit doit être lu dans la PR et son statut Vercel.

Les guides externes épinglés custom-engines/game-feel/performance sont restés inaccessibles lors des tentatives documentées. Le travail s’appuie sur les contrats locaux, les sources Three installées et les documents Next disponibles dans la version du projet.

Le WS local rattache l’émetteur au siège du socket. Le Realtime public conserve son modèle sans signature d’identité de serveur de jeu. Aucun antitriche nouveau n’est revendiqué. Les voix synthétiques et réglages de profils restent provisoires au regard de la cible artistique 1:1 ; les tests ne remplacent pas une comparaison audiovisuelle et une validation humaine.
