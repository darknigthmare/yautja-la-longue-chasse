# V274 — recette receiver13, unique tentative

**État : FAIL — 1 PASS, 1 FAIL, 11 étapes non atteintes.** Le chargement du personnage natif distant réussit ; le démarrage vocal distant échoue au deuxième contrôle après 15 secondes d’attente.

| Frontière observée | Mesure |
| --- | ---: |
| Requête du coordinateur QA → envoi source | 2.100 ms |
| Envoi source → callback observateur | 541.300 ms |
| Âge vocal mappé à la réception | 517.200 ms |
| Âge de la pose à l’admission | 611.500 ms |
| Callback → rafraîchissement audio | 0.600 ms |
| Callback → prochaine image achevée | 269.200 ms |

Le message vocal arrive déjà au-delà des **250 ms** autorisées. La pose reste fraîche sous **750 ms**. Le rafraîchissement audio se produit directement dans le traitement du message ; aucun canal ni source audio n’est créé pour cet événement refusé. La séquence est consommée. Les traces ne répartissent pas le délai entre serveur, transport, file de messages du navigateur et rendu.

La requête initiale vient du coordinateur QA sur BroadcastChannel après un rendu complet, conformément à la recette existante. Il ne s’agit pas d’une frappe clavier utilisateur. Les durées entre pages utilisent leurs origines temporelles distinctes et les timestamps epoch correspondants.

| Étape | Résultat |
| --- | --- |
| 1. complete Isles observer renders the exact native remote equipped profile | PASS |
| 2. real received voice drives the native composite and a separate spatial channel | FAIL |
| 3. position updates pan a playing voice without restarting its audio age | NOT_REACHED |
| 4. local vocal input publishes a fresh event and does not preempt the remote channel | NOT_REACHED |
| 5. explicit stop cancels audio and the native receipt despite an old visual cue | NOT_REACHED |
| 6. out-of-range events are consumed and do not replay when the source returns | NOT_REACHED |
| 7. pause stops actual remote audio and resume consumes events received while paused | NOT_REACHED |
| 8. a stale presentation stops voice and fresh poses do not replay it | NOT_REACHED |
| 9. observed death releases its voice and revival does not replay the old event | NOT_REACHED |
| 10. leaving and rejoining releases native and audio ownership with no vocal replay | NOT_REACHED |
| 11. observer vision changes actual terrain and native pieces while keeping custom colours saved | NOT_REACHED |
| 12. public charged leap still composes anticipation, flight and landing in the complete scene | NOT_REACHED |
| 13. scene exit releases every tracked resource and voice while preserving campaign bytes | NOT_REACHED |

Aucune erreur ni aucun avertissement navigateur, aucune perte dans les traces. Le nettoyage applicatif final n’est pas atteint ; la fermeture du navigateur ne le valide pas. Une seule tentative, aucun changement des seuils, paquets ou horloges.

Rapport source : `verification.json`, SHA-256 `d454f7c27d6f030352308bb4aa845a2575c27e10eb48ecb38ced12254ef581f3`. Les événements exacts et le calcul des intervalles sont conservés dans `timing-analysis.json`.
