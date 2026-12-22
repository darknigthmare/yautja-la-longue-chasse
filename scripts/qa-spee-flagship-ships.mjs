// Exercice seul, sans serveur Next, fichiers publics ni capture d'écran.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), loader: 'tsx', contents: `
    import { StrictMode } from 'react';
    import { createRoot } from 'react-dom/client';
    import { Box3, Matrix4, Scene, Vector3 } from 'three';
    import Exercise from './app/dev/flagship-ships-exercise';
    const root = createRoot(document.querySelector('main'));
    const live = new Set(), contexts = new Set();
    const report = window.qa = { renders: 0, released: 0, writes: 0 };
    Storage.prototype.setItem = () => report.writes++;
    window.closedLab = () => !live.size && contexts.size === 1 && [...contexts].every(gl => gl.isContextLost());
    Scene.prototype.onAfterRender = function(renderer, scene, camera) {
      contexts.add(renderer.getContext());
      scene.traverse(node => {
        if (!node.isMesh) return;
        for (const resource of [node.geometry, node.material]) if (!live.has(resource)) {
          live.add(resource);
          resource.addEventListener('dispose', () => { live.delete(resource); report.released++; });
        }
      });
      const part = name => scene.getObjectByName(name);
      const { triangles, calls } = renderer.info.render;
      report.renders++;
      report.pose = [camera.position.x, camera.position.y, camera.position.z, camera.zoom];
      report.axis = camera.getWorldDirection(new Vector3()).toArray();
      // Mesure indépendante dans le clip space, après le cadrage et le zoom.
      const bounds = new Box3(), point = new Vector3(), mvp = new Matrix4();
      scene.traverseVisible(node => {
        if (!node.isMesh) return;
        mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(node.matrixWorld);
        const pos = node.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) bounds.expandByPoint(point.fromBufferAttribute(pos, i).applyMatrix4(mvp));
      });
      const size = bounds.getSize(point);
      report.coverage = Math.max(size.x, size.y) / 2;
      report.clipped = Math.max(...bounds.max.toArray(), ...bounds.min.negate().toArray()) > 1;
      report.stats = { triangles, calls, ramp: part('boarding-ramp').visible,
        engines: part('in-flight').children.length, bay: part('belly-door1')?.position.x ?? -1 };
    };
    root.render(<StrictMode><Exercise suspended={false} onClose={() => root.unmount()} /></StrictMode>);
  ` }, bundle: true, write: false, jsx: 'automatic', outdir: 'qa', loader: { '.module.css': 'local-css' },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('request', r => errors.push(r.url()));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  await page.setContent('<main></main>');
  for (const file of outputFiles) {
    if (file.path.endsWith('.css')) await page.addStyleTag({ content: file.text });
    else await page.addScriptTag({ content: file.text });
  }
  await page.waitForFunction(() => window.qa?.renders > 0);
  const canvas = page.locator('canvas');
  const pose = () => page.evaluate(() => window.qa.pose);
  const first = await pose();
  await canvas.press('ArrowRight');
  await page.waitForFunction(x => window.qa.pose[0] !== x, first[0]);
  const second = await pose(), rect = await canvas.boundingBox();
  await page.mouse.move(rect.x + 40, rect.y + 50);
  await page.mouse.down();
  await page.mouse.move(rect.x + 140, rect.y + 75, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(x => window.qa.pose[0] !== x, second[0]);
  await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => window.qa.pose[3] > 1);
  const button = name => page.getByRole('button', { name, exact: true }).click();
  const stats = () => page.evaluate(() => window.qa.stats);
  const coverage = [];
  async function inspectView(label, dimension, direction) {
    const before = await page.evaluate(() => window.qa.renders);
    await button(label);
    await page.waitForFunction(([n, i, sign]) => window.qa.renders > n && window.qa.axis[i] * sign > .999,
      [before, dimension, direction]);
    const view = await page.evaluate(() => window.qa);
    assert.equal(view.pose[3], 1);
    assert.ok(!view.clipped && view.coverage > .87, label + ' : ' + view.coverage);
    coverage.push(view.coverage);
  }
  for (const [index, engines] of [2, 1, 2, 4].entries()) {
    await page.getByLabel('Coque de chasse').selectOption({ index });
    await page.waitForFunction(n => window.qa.stats.engines === n && window.qa.stats.ramp, engines);
    const landed = await stats();
    await inspectView('Profil', 0, -1);
    await button('En vol');
    await page.waitForFunction(() => !window.qa.stats.ramp);
    const flight = await stats();
    await inspectView('Dessus', 1, -1);
    await inspectView('Dessous', 1, 1);
    for (const [mode, offset] of [['closed', 0], ['open', .84], ['none', -1]]) {
      await page.getByLabel('Baie de récupération').selectOption(mode);
      await page.waitForFunction(x => window.qa.stats.bay === x && window.qa.pose[1] < 0, offset);
    }
    await button('Posé');
    await button('Trois quarts');
    console.log(`${index + 1} · posé ${landed.triangles}/${landed.calls} · vol ${flight.triangles}/${flight.calls}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await inspectView('Profil', 0, -1);
  await inspectView('Dessus', 1, -1);
  console.log(`${coverage.length} cadrages sans découpe, au moins ${(100 * Math.min(...coverage)).toFixed(1)} % sur l’axe limitant.`);
  // Quitter en pleine animation, pas seulement après un rendu statique.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('En vol');
  await page.waitForFunction(() => !window.qa.stats.ramp);
  await button('Retour aux lieux');
  await page.waitForFunction(() => !document.querySelector('canvas') && window.closedLab());
  const { released, writes } = await page.evaluate(() => window.qa);
  assert.equal(writes, 0);
  assert.deepEqual(errors, []);
  console.log(`Un contexte rendu et libéré, ${released} géométries et matériaux libérés. Aucun appel réseau ni écriture.`);
} finally {
  await browser.close();
}
