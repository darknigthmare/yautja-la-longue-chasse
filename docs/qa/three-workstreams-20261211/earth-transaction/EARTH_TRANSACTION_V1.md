# Earth — inscription transactionnelle des sorties jouées

Le correctif conserve le relevé terminal et la reprise tant que le registre refuse l’inscription. L’effacement intervient après l’acquittement de la sauvegarde de campagne. La scène reste affichée après un refus ; le joueur peut réessayer. **36 tests ciblés passent**, dont le writer réel, la reprise après rechargement et les callbacks réels des deux composants.

## Défaut observé

Dans la tête PR329 `112bc979b3a87de5b7ec384e0e5aa41f9b524c8a`, `EarthRealtimeSessionV1.finish()` pouvait effacer le dernier checkpoint confirmé avant l’écriture de campagne. La sonde de diagnostic avait conservé un point à 10 secondes après refus d’un point à 20 secondes, puis observé son effacement par `finish()`. Le handoff fermait également la scène avant de lire le booléen de `onSettle`.

## Ordre de la transaction

1. Le résultat natif est réduit à un reçu et figé dans la session. Le sidecar conserve ce reçu dans son snapshot avec les données de reprise. Si cette écriture refuse, le résultat reste en mémoire et le checkpoint durable précédent reste intact.
2. Le bouton d’inscription réessaie d’abord la persistance du terminal, vérifie la propriété de la session, puis appelle le registre. Un `false`, une absence d’acquittement ou une exception conserve le reçu et la scène.
3. Le registre lie le reçu à son propriétaire, sa coque, son numéro monotone, sa sortie et son terrain. Il recalcule les commandes exactes du reçu et les soumet une à une aux règles existantes. Le writer peut ainsi accepter ce lot précis sans autoriser une commande supplémentaire.
4. Après acceptation durable, le sidecar est effacé avec une nouvelle comparaison d’identité et de séquence. Un refus d’effacement ne bloque pas la sortie de l’écran. Lors d’une reprise, le même reçu est acquitté sans rejouer les commandes ni leur coût.

L’historique conserve les seize derniers acquittements. Son compteur continue à avancer : l’éviction d’un ancien détail ne rend jamais son numéro éligible. Un numéro occupé avec un autre propriétaire, une autre sortie, un autre terrain ou un autre contenu est refusé. Un numéro ancien dont le détail n’est plus retenu reste refusé ; il n’est pas reconstitué par supposition.

## Reprise et anatomie

Les trois valeurs cliniques sont relayées au rendu Earth : projection des prothèses, multiplicateur de vitesse de récupération et mode de blessure. Elles participent au contrôle de compatibilité de la reprise. Aucune nouvelle activation des traumatismes natifs n’est ajoutée pour Earth.

Un checkpoint PR329 antérieur aux quatre champs ajoutés reste reprenable lorsque son équipement, son inventaire, son apparence et ses choix correspondent exactement, et que l’état clinique courant est neutre : projection absente, vitesse 1, mode standard. La lecture ne réécrit pas le checkpoint. Sa prochaine écriture possédée enregistre le contexte autorisé de coque ; le format ancien n’apportait pas de preuve historique de coque. Une liaison explicite, une blessure ou un terminal déjà numéroté ne sont jamais réassignés.

En cas de refus d’un checkpoint pendant le jeu, l’hôte impose la pause et conserve le dernier payload. Le bouton de nouvelle tentative ne débloque la scène qu’après une écriture réussie. La suspension native retourne également `false` lorsque la persistance refuse.

## Validation et limites

Les quatre suites `earth-realtime-resume-v1`, `earth-realtime-v1`, `earth-okavango-v171` et `earth-realtime-transaction-v1` donnent 36 succès, zéro échec et zéro test ignoré. Le journal complet est `earth-final-36.tap` ; les commandes, empreintes et bornes de portée sont dans `EARTH_TRANSACTION_V1.json`. Le module autonome des identités/acquittements passe une vérification sémantique TypeScript stricte, sans diagnostic. Cela ne remplace pas le typecheck global.

Les tests incluent le writer de sauvegarde réel et exécutent les callbacks sources de l’hôte et du handoff. Ils ne constituent pas une navigation navigateur, une capture inspectée ou une validation artistique. La couverture d’export de l’archive complète n’est pas étendue : le nouveau sidecar Earth reste distinct de ses annexes historiquement prises en charge.

La référence de base est une tête distante PR329. Les résultats de ce document sont ceux du worktree consolidé et des empreintes listées ; le SHA publié et la CI de ce candidat restent à renseigner par la publication. Aucun commit ni index n’a été modifié par ce chantier.
