import assert from 'node:assert/strict';

/** A new confirmed departure now plays its real airdrop before ordinary hunt
 * controls become available. By default play that whole sequence; the explicit
 * skip option is reserved for the two named skip regressions. Both paths use
 * the real visible controls and then return a native paused checkpoint.
 * Mid-hunt reloads keep their own explicit resume assertions. No reducer call,
 * simulated tick, position or campaign write is injected here. */
export async function waitForReserveDeploymentPauseV1(page, { timeout = 90000, skip = false } = {}) {
  const field = page.locator('[data-reserve-managed-field]');
  await field.waitFor({ state: 'visible', timeout });
  await page.waitForFunction(() => {
    const state = document.querySelector('[data-reserve-managed-field]')?.dataset;
    if (state?.fieldDeployment !== 'true') return false;
    if (state.fieldPaused === 'false') return true;
    return [...document.querySelectorAll('[aria-label="Pause de chasse"] button')]
      .some(button => button.textContent.trim() === 'Continuer le déploiement' && !button.disabled);
  }, null, { timeout });
  if (await field.getAttribute('data-field-paused') === 'true') {
    try { await page.getByRole('button', { name: 'Continuer le déploiement', exact: true }).click({ timeout: 3000 }); }
    catch (error) {
      // A fresh departure may start automatically between the observation and
      // click. Accept only that observed transition, never a still-paused error.
      if (await field.getAttribute('data-field-paused') !== 'false') throw error;
    }
  }
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false', null, { timeout });
  if (skip) {
    assert.equal(await field.getAttribute('data-field-deployment-active'), 'true', 'The explicit skip starts during the real deployment');
    await page.getByRole('button', { name: 'Passer le déploiement', exact: true }).click();
  }
  await page.waitForFunction(() => {
    const state = document.querySelector('[data-reserve-managed-field]')?.dataset;
    return state?.fieldDeploymentActive === 'false' && state.fieldPhase === 'hunt';
  }, null, { timeout });
  await page.getByRole('button', { name: 'Mettre la chasse en pause', exact: true }).click();
  await page.getByRole('button', { name: 'Reprendre la chasse', exact: true }).waitFor({ state: 'visible', timeout });
  const state = await field.evaluate(node => ({ ...node.dataset }));
  assert.equal(state.fieldDeployment, 'true', 'The real departure keeps its airdrop rules');
  assert.equal(state.fieldDeploymentActive, 'false', 'The selected native deployment path has completed');
  assert.equal(state.fieldPhase, 'hunt', 'The ordinary hunt starts only after deployment');
  assert.equal(state.fieldPaused, 'true', 'The visible pause prepares a durable checkpoint');
}
