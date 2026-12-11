# Suite de qualification V4 : contrôle distant et correction des types

Le [workflow 48507861268](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48507861268) a terminé sur le commit `5e03fb253e4294bcc11666f7b99e7519fe671080`. Son job `149018243075` confirme les suites natives V3/V4, les régressions de sauvegarde et de compagnons, les douze sorties Chromium, le dossier de loyauté Chromium et le décodage des six terrains. Le contrôle TypeScript complet échoue avec deux diagnostics :

```text
app/game/InsertionPlanPanel.tsx(128,38): error TS7053: Element implicitly has an 'any' type because expression of type '"ready" | "dead" | "missing" | "recovering"' can't be used to index type 'Readonly<{ recovering: 20; missing: 60; }>'.
app/game/systems/apprenticeFieldDossierV3.ts(28,46): error TS2345: Argument of type 'string' is not assignable to parameter of type 'CompanionResidentId'.
```

La correction conserve d’abord une disponibilité de soins limitée à `recovering`, `missing` ou `null`, puis utilise cette même valeur dans le coût et dans le clic. Le dossier passe l’identifiant déjà résolu du véritable membre d’expédition à `companionHasRecruitment`. Aucun cast, assouplissement de type ou désactivation de règle n’est ajouté.

## Vérification après correction

```sh
NODE_OPTIONS=--max-old-space-size=512 node --experimental-strip-types --test --test-concurrency=1 tests/companion-death-v4.test.mjs tests/companion-death-campaign-v4.test.mjs tests/apprentice-loyalty-v4.test.mjs tests/companion-departure-v29.test.mjs
NODE_OPTIONS=--max-old-space-size=512 ./node_modules/.bin/eslint app/game/InsertionPlanPanel.tsx app/game/systems/apprenticeFieldDossierV3.ts
```

Les **54 groupes passent**, sans échec, et le lint des deux fichiers termine avec le code 0. Le [journal de régression](integration/ci-types-regression.log) conserve l’exécution. Le contrôle TypeScript global doit encore être confirmé sur le nouveau commit ; le succès des autres étapes sur l’ancienne tête ne vaut pas contrôle des types du correctif.
