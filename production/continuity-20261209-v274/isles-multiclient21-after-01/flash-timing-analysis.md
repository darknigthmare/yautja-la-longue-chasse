# V274 — recette multiclient21, unique tentative

**État global : FAIL — 3 PASS, interruption avant le quatrième contrôle, puis 17 étapes non atteintes.** Le rapport original n’ajoute pas de ligne FAIL à sa liste de contrôles, car cette recette inscrit ses contrôles après succès. La présente matrice décrit l’interruption sans réécrire ce rapport.

| Frontière observée | Mesure |
| --- | ---: |
| Touche L → premier envoi | 2.700 ms |
| Premier envoi → callback observateur | 612.300 ms |
| Âge mappé après le callback | 611.500 ms |
| Callback → rafraîchissement audio | 0.100 ms |
| Callback → prochaine image achevée | 264.100 ms |

Le personnage source est vivant, masqué, camouflé, en vision normale, sans pause ni onglet caché. La frappe est fiable (`isTrusted`), non répétée et cible le canvas. Deux images locales montrent une émission optique positive.

À réception, la pose de **611,5 ms** est encore fraîche sous la limite de **750 ms**. En revanche, la durée optique de **560 ms** est déjà dépassée. Les messages 115 et 116 portent la même séquence de flash 2 : ils conservent son ancre initiale et ne la redémarrent pas. La première image distante achevée garde le personnage camouflé avec `maskFlashAt=-100` et `optics=0`.

| Étape | Résultat dérivé |
| --- | --- |
| 1. two independent realtime clients receive the exact native equipped profiles | PASS |
| 2. remote movement uses the native run pose and observer-relative facing | PASS |
| 3. public aim and manual mask flash reach the remote native compositor | PASS |
| 4. manual network flash reaches the optical layer while the native peer remains camouflaged | INTERRUPTED_BEFORE_CHECK |
| 5. optical cloak and per-piece spectral response belong to each observer | NOT_REACHED |
| 6. a public roar from a complete client plays remotely and drives its native face | NOT_REACHED |
| 7. simultaneous two-client voices preserve independent local and remote playback | NOT_REACHED |
| 8. charged leap uses the shared native rig through realtime presentation | NOT_REACHED |
| 9. stale peer animation settles without lens or cue replay | NOT_REACHED |
| 10. a voice sent by the other complete client during pause is consumed without replay | NOT_REACHED |
| 11. backwards eldest clock corrects world time while fieldcraft and cue clocks remain monotone | NOT_REACHED |
| 12. leave removes native painter, texture owner and per-peer cue anchors | NOT_REACHED |
| 13. rejoin receives current appearance without replaying prior voice or lens cues | NOT_REACHED |
| 14. room switch isolates membership and native render resources | NOT_REACHED |
| 15. real local WS service renders both native owned profiles through the same mode | NOT_REACHED |
| 16. local WS carries admitted motion, mask and transient lens state | NOT_REACHED |
| 17. real local WS voice playback drives the native observer face | NOT_REACHED |
| 18. local WS cloak retains per-observer material vision | NOT_REACHED |
| 19. a real legacy local peer remains visible through the existing fallback | NOT_REACHED |
| 20. all scene exits release tracked native and audio ownership and preserve both campaigns | NOT_REACHED |
| 21. bounded native appearance packets exclude campaign and inventory | NOT_REACHED |

Aucun crash, aucune erreur, aucun avertissement navigateur ni perte de contexte WebGL n’est enregistré. Les traces ne signalent aucune perte d’événement. Les nettoyages applicatifs ne sont pas atteints (`cleanups=[]`). Une seule tentative a été exécutée ; les seuils et le protocole restent inchangés.

Le délai est inférieur à celui du flash de la capture V273 précédente, mais une unique tentative ne permet pas de transformer cette observation en statistique réseau ni d’attribuer toute la variation au correctif graphique. Le profil de scènes complètes et le contrôle ciblé des ombres sont des preuves distinctes.

Rapport source : `verification.json`, SHA-256 `312d43816ff1bb57cc87a65cb291b88859bc3bb19d58ef906bcc1e0c62b4b3a1`. Les événements exacts et le calcul des intervalles sont conservés dans `flash-timing-analysis.json`.
