# Essai H interrompu

Ce rapport est un diagnostic échoué, pas une preuve de réussite. Chromium a interrompu son renderer après cinq groupes, pendant la marche vers la console de route. Aucun pageerror ni console error JavaScript n’est enregistré ; stderr ne permet pas d’attribuer la cause. Les sources exactes sont consignées dans le rapport.

Le harness final isole les scénarios indépendants dans des contextes séparés, garde le parcours principal sur sa même campagne, et mesure les ressources sans GC forcé. Le rapport final réussi, s’il est obtenu, est conservé séparément.
