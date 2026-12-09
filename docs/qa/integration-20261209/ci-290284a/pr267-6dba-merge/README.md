# Mise à jour PR267 — 6dba1779

Les deux commits supplémentaires ajoutent et contrôlent les archives de publication V274. Leur fusion conserve la copie exacte de la scène historique, vérifiée par son empreinte et, si disponible localement, par Git. Le mode historique explicite reste en lecture seule et ne qualifie jamais les sources actuelles modifiées. Les 11 tests et le lint ciblé passent. Les preuves historiques demeurent partielles (9 contrôles sur 11) ; leur intégrité ne devient pas une validation complète du jeu.
