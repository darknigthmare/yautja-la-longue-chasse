# V241 — continuation de l’assaut latéral et du RTS

Base publiée : `41812772155fceaf19361b7bde4d9d44cf45b472` (V240), branche `feat/clan-war-rts25d-assault-art`, PR 254 en brouillon.

## Tranche visée

- RTS15, **Le faux feu de l’île** : accès continus plage/gorge/pitons, observation et interventions sur une optique, réserves adverses finies, état de la tour, repli et retour physique.
- Assaut OR002, **Couper le renfort adverse** : portes et passage à bloquer dans une fenêtre propre au contrat.
- Assaut OR018, **Conserver le portage** : charges finies, porteurs identifiés, ponton contraint, dépôt/reprise et retour des charges.
- Animations U20 de travail et U19 de traction/portage, états du phare et de son optique. Les sprites suivent les opérations effectivement simulées.
- Interface, rendu, sauvegardes compatibles, vérifications et publication dans la PR existante.

Les coordonnées, durées et partitions de charges sont des réglages de cette adaptation. La Bible V6 et le catalogue V120 restent les références de conception ; ils ne sont pas déclarés intégralement réalisés par cette tranche. Les anciens journaux V240 restent inchangés.

## Contrats de raccordement

| Domaine | Point de raccordement | Critère observable |
| --- | --- | --- |
| RTS | `clanWarRtsBeaconMissionsV241.ts` délègue aux moteurs précédents | Un ancien mandat garde ses identités et son interprétation ; le nouveau possède son état et ses commandes physiques. |
| Assaut | Cartes, missions et registre V238 ; propriétaire d’opération V115 | La réussite requiert les interventions et le retour, le secours conserve le terrain et les pertes. |
| Interaction | `ClanWarRts25dV234.tsx`, panneau V241, commandes d’assaut | Actions disponibles selon personnes, accès et conditions réelles ; aucun état injecté par l’interface. |
| Rendu | Canvas RTS, scène SVG d’assaut, résolveur CombatArtV235 | Progrès effectif pour le travail, objet physique unique pour le portage, pause et reprise sans animation historique rejouée. |
| Sauvegarde | Enveloppe mission V241 + checkpoints protégés V238 | Reprise, anciens formats, archives incohérentes et concurrence distingués. |
| Vérification | Tests ciblés, parcours natifs, navigateur, CI | Résultats séparés par portée, journaux et empreintes des fichiers réellement vérifiés. |

## Références de méthode lues

`AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, `docs/gamedev-skill-sources.json`, documentation locale Next `interactive-apps.md`, référence `custom-engines` et guide `level-design` au commit épinglé `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`. Le skill imagegen est utilisé pour les nouveaux pixels ; extraction et comparaison restent déterministes.

Le propriétaire de campagne commun, la validation artistique humaine, la fidélité canonique certifiée et une mesure de performances ne sont pas implicites dans un test moteur ou une compilation.
