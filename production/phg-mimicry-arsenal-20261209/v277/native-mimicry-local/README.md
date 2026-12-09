# V277 — preuves locales du panneau mimicry

Les trois rapports sont des tentatives incomplètes, conservées sans transformation en succès. Le parcours complet comporte seize vérifications et doit être exécuté par la CI sur la tête publiée.

- Chaque tentative a exécuté le vrai polling manette, la navigation dans les boutons du dialogue et deux changements de voix via le bouton A virtuel. Seules les voix acquises sont proposées ; les charges, le second programme et le temps de simulation restent inchangés. Cette vérification a réussi dans les trois tentatives.
- Les deux premières ont démarré une vraie réception vocale sur le canal GameAudio. La première a expiré avant que le harness puisse atteindre le bouton d’arrêt ; la deuxième a échoué à l’assertion d’arrêt après deux démarrages observés. Ces essais ne qualifient pas la préécoute de bout en bout. Le harness utilise maintenant Espace sur le bouton déjà focalisé pour supprimer l’attente de stabilité additionnelle de Playwright.
- La troisième a perdu son renderer avant de terminer le contrôle audio. Aucune suite complète ni capture tactile/leurre sur corps de V277 n’est validée localement.
- Les 241 chemins du manifeste sont hydratés. Les 182 ressources effectivement demandées avant l’arrêt de chaque essai ont été servies, sans requête manquante. Les étapes suivantes et leurs ressources supplémentaires n’ont pas encore été parcourues localement. Ce contrôle de disponibilité ne certifie pas l’art 1:1, ni tous les sprites de chaque scénario qui n’a pas pu être atteint.

Le prochain parcours doit aussi contrôler refus/réconciliation d’écriture, retry/reload, portée et mur, cible tactile de 44 px, focus après retrait, neutralisation, déploiement tactile sur un corps enregistré par un dégât létal natif, et capteur de mouvement. Le scénario conserve les assets du dépôt et ne les remplace pas par des images factices.

Commande : `QA_MIMICRY_V276_OUT=<nouveau-dossier> node scripts/qa-hunt-mimicry-management-v276.mjs`. Le nom historique du script est conservé ; le rapport annonce `version: 277`.
