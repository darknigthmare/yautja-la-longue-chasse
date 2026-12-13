/** Real camp cargo UI, native walking and confirmed campaign writes.
 * Run only after integration is stable. A new output directory is mandatory;
 * historical evidence is never overwritten. Chromium/assets are prerequisites. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const BODY = 'planet-oseris-vi', REGION = BODY + '-region-1';
const ZERO = { [S]: 0, [C]: 0 }, ONE_EACH = { [S]: 1, [C]: 1 };
const hash = value => createHash('sha256').update(value).digest('hex');
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM. This recipe never installs a browser.');
const out = process.env.PLANETARY_CAMP_CARGO_QA_OUT
  ? path.resolve(root, process.env.PLANETARY_CAMP_CARGO_QA_OUT)
  : await fs.mkdtemp(path.join(path.dirname(root), 'planetary-camp-cargo-ui-'));
await fs.mkdir(out, { recursive: true });
if ((await fs.readdir(out)).length) throw new Error('Evidence directory must be empty; choose a fresh PLANETARY_CAMP_CARGO_QA_OUT: ' + out);
const report = {
  date: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), executedAt: new Date().toISOString(),
  status: 'running', scope: 'real-dossier-native-walk-pause-camp-transfers-writer-faults-reload-abandon-cross-route-revisit',
  fixturePreparation: 'Blooded rank, two unlocked Wolf gadgets and a normalized historic camp/cache are explicit fixtures, not acquisition proof. Owned stock is initialized by campaignFieldSupplyStateV3. Ship acquisition and orbital survey use real reducers. After departure no actor placement, health, objective, cargo, checkpoint or result is injected.',
  limitations: ['Isolated campaign host uses production components/reducers/writer; it is not the complete GameClient navigation.',
    'No successful physical extraction is claimed by this recipe; abandonment is exercised natively.',
    'Headless Chromium keeps background tabs visible. A real second tab is opened and a browser-window minimization supplies a trusted blur; pagehide is dispatched explicitly as a lifecycle fault, with no gameplay mutation.',
    'Screenshots support interaction review, not artistic approval or performance certification.'],
  reactBuild: 'production-minified', canvasBackend: 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)',
  checks: [], errors: [], consoleErrors: [], requests: [], missingAssets: [], requestFailures: [],
  screenshots: [], sourceHashes: {}, changedSources: [], steps: [], observations: [], traces: [],
};
let buildOut, server, browser, page;
const check = (label, condition) => {
  assert.ok(condition, label); report.checks.push(label); console.log('PASS ' + label);
};
const same = (label, actual, expected) => {
  assert.deepEqual(actual, expected, label); report.checks.push(label); console.log('PASS ' + label);
};
const step = label => { report.steps.push(label); console.log('STEP ' + label); };
const snapshot = () => page.evaluate(() => window.__planetaryCampCargoQaV1.snapshot());
const durable = () => page.evaluate(() => window.__planetaryCampCargoQaV1.durable());
const pending = () => page.evaluate(() => window.__planetaryCampCargoQaV1.pending());
const observe = (label, state) => report.observations.push({ label, cargo: state.cargo, central: state.central,
  centralRevision: state.centralRevision, primaryWrites: state.primaryWrites, access: state.access,
  runId: state.journal.active?.runId ?? null, routeId: state.journal.active?.routeId ?? null,
  checkpointElapsed: state.journal.active?.checkpoint?.elapsed ?? null,
  checkpointChecksum: state.journal.active?.checkpoint?.snapshot.checksum ?? null });
const stored = state => state.cargo?.camps[REGION]?.supplies ?? ZERO;
const carried = state => state.cargo?.active?.carried ?? ZERO;
const panel = () => page.locator('[data-planetary-camp-cargo-v1]');
const action = (direction, gearId) => page.locator('[data-camp-cargo-' + direction + '="' + gearId + '"]');
const native = () => page.evaluate(() => {
  const state = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  if (!state) return null;
  const p = state.player;
  return { elapsed: state.elapsed, paused: state.paused, blocked: state.planetaryCheckpointBlockedV1,
    identity: state.planetarySceneV3, completed: [...state.completedObjectives],
    player: { x: p.x, y: p.y, width: p.width, height: p.height, grounded: p.grounded,
      health: p.health, medicomps: p.medicomps, weaponAmmo: [...p.weaponAmmo] },
    arsenal: structuredClone(state.arsenal) };
});
const screenshot = async name => {
  // Capture the real viewport. Full-page capture relocates fixed native/modal
  // overlays into a much taller dossier and misrepresents the 320px screen.
  await page.screenshot({ path: path.join(out, name), fullPage: false }); report.screenshots.push(name);
};
const pause = async () => {
  if (!(await native()).paused) await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.paused);
};
const openField = async (resume = false) => {
  same('Production regional level validates before native entry', (await snapshot()).levelErrors, []);
  await page.getByRole('button', { name: resume ? 'Reprendre sur le terrain' : 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
  if (!resume) {
    const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
    if (await start.isVisible()) await start.click();
    await page.locator('canvas.hunt-canvas').focus();
    await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .15);
  }
};
const walkToCamp = async label => {
  const before = await native(), centerX = 790;
  check(label + ': departure is outside the camp service radius', Math.abs(before.player.x + before.player.width / 2 - centerX) > 64);
  await page.locator('canvas.hunt-canvas').focus();
  const right = before.player.x + before.player.width / 2 < centerX;
  const key = right ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ centerX, right }) => {
      const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
      return p && (right ? p.x + p.width / 2 >= centerX : p.x + p.width / 2 <= centerX);
    }, { centerX, right }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
  await page.waitForFunction(() => {
    const s = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
    return s && s.player.grounded && [...s.completedObjectives].some(id => id.endsWith('-camp'));
  }, null, { timeout: 12000 });
  await pause();
  await page.waitForFunction(() => window.__planetaryCampCargoQaV1.snapshot().access.allowed);
  const arrived = await native();
  check(label + ': native walking and the camp hold produce a verified physical checkpoint',
    arrived.elapsed > before.elapsed && Math.abs(arrived.player.x + arrived.player.width / 2 - centerX) <= 64 &&
    arrived.player.grounded && arrived.player.health > 0);
  report.observations.push({ label: label + ': native route', before, arrived });
};
const openCamp = async () => {
  const button = page.locator('[data-planetary-camp-open-v1]');
  check('Native pause exposes the camp service only from a confirmed eligible checkpoint', await button.isEnabled());
  await button.click(); await panel().waitFor();
  await page.waitForFunction(() => {
    const dialog = document.querySelector('[data-planetary-camp-cargo-v1]');
    return dialog?.contains(document.activeElement);
  });
};
const displayed = async (gearId, expectedCarried, expectedStored) => {
  same(gearId + ': displayed carried quantity is confirmed',
    (await page.locator('[data-camp-cargo-carried="' + gearId + '"]').innerText()).trim(), String(expectedCarried));
  same(gearId + ': displayed regional quantity is confirmed',
    (await page.locator('[data-camp-cargo-stored="' + gearId + '"]').innerText()).trim(), String(expectedStored));
};
const blockedPending = async label => {
  check(label + ': modal exposes pending confirmation', await panel().getAttribute('data-write-pending') === 'true');
  for (const id of [S, C]) for (const direction of ['deposit', 'withdraw'])
    check(label + ': ' + direction + ' ' + id + ' is blocked', await action(direction, id).isDisabled());
  check(label + ': close is blocked', await page.locator('[data-camp-cargo-close]').isDisabled());
  const before = await native();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(140);
  check(label + ': Escape cannot close an unconfirmed transfer', await panel().isVisible());
  same(label + ': native simulation remains frozen while confirmation is pending', (await native()).elapsed, before.elapsed);
  check(label + ': only the retained operation can be retried', await page.locator('[data-camp-cargo-retry]').isEnabled());
};
const lifecycleDuringPending = async () => {
  const before = await snapshot(), candidate = await pending();
  const checkpointsBefore = await page.evaluate(() => window.__planetaryCampCargoQaV1.trace
    .filter(row => row.kind === 'checkpoint' || row.kind === 'suspend').length);
  await page.evaluate(() => {
    window.__campCargoLifecycleEvents = [];
    for (const kind of ['blur', 'focus', 'pagehide']) window.addEventListener(kind, event =>
      window.__campCargoLifecycleEvents.push({ kind, trusted: event.isTrusted, hidden: document.hidden, focused: document.hasFocus() }));
  });
  const session = await page.context().newCDPSession(page);
  // Playwright's focus emulation otherwise keeps a minimized headless page
  // focused. Disable only this browser emulation to observe a trusted blur.
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const windowInfo = await session.send('Browser.getWindowForTarget');
  const other = await page.context().newPage();
  await other.goto('about:blank'); await other.bringToFront();
  const background = await page.evaluate(() => ({ hidden: document.hidden, focused: document.hasFocus() }));
  await page.bringToFront();
  await session.send('Browser.setWindowBounds', { windowId: windowInfo.windowId, bounds: { windowState: 'minimized' } });
  await page.waitForFunction(() => !document.hasFocus());
  const eventsAfterBlur = await page.evaluate(() => window.__campCargoLifecycleEvents);
  check('A real browser-window blur occurs while the transfer is unconfirmed', eventsAfterBlur.some(row => row.kind === 'blur' && row.trusted));
  await session.send('Browser.setWindowBounds', { windowId: windowInfo.windowId, bounds: { windowState: 'normal' } });
  await page.bringToFront(); await other.close();
  // Deliberately invoke the actual pagehide listener without navigating away
  // and destroying the pending UI. Report this event as synthetic, not a real
  // navigation/BFCache restoration. It only exercises the lifecycle boundary.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  const after = await snapshot(), events = await page.evaluate(() => window.__campCargoLifecycleEvents);
  same('Blur and pagehide preserve the exact pending cargo candidate', await pending(), candidate);
  same('Blur and pagehide do not submit another primary write', after.primaryWrites, before.primaryWrites);
  same('Blur and pagehide do not submit a competing regional checkpoint',
    await page.evaluate(() => window.__planetaryCampCargoQaV1.trace.filter(row => row.kind === 'checkpoint' || row.kind === 'suspend').length), checkpointsBefore);
  check('Blur and pagehide do not create a second checkpoint recovery lock', !(await native()).blocked &&
    !await page.locator('[data-planetary-checkpoint-retry]').count());
  check('The refused transfer remains the only retry control after lifecycle events',
    await panel().getAttribute('data-write-pending') === 'true' && await page.locator('[data-camp-cargo-retry]').isEnabled());
  report.observations.push({ label: 'Pending cargo lifecycle boundary', secondRealTabOpened: true,
    backgroundTabObservation: background, events, syntheticPagehide: true, focusEmulationDisabledForRealBlur: true,
    primaryWritesBefore: before.primaryWrites, primaryWritesAfter: after.primaryWrites,
    checkpointSubmissionsBefore: checkpointsBefore });
  await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await session.detach();
};

try {
  buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-camp-cargo-browser-'));
  const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-camp-cargo-v1.fixture.tsx'],
    bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
    entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
    loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
    external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'] });
  await stop();
  report.syntheticBundleInputs = Object.keys(bundle.metafile.inputs).filter(file => file.startsWith('<'));
  const sources = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('node_modules/') && !file.startsWith('<')),
    'scripts/qa-planetary-camp-cargo-browser-v1.mjs'])].sort();
  for (const source of sources) report.sourceHashes[source] = hash(await fs.readFile(path.join(root, source)));
  const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Dépôts régionaux · contrôle navigateur</title>' + css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
    '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
    '<div id="root"></div><script type="module" src="/app.js"></script></html>';
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
  server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
    const built = path.resolve(buildOut, '.' + url.pathname), source = path.resolve(root, 'public', '.' + url.pathname);
    const file = built.startsWith(buildOut + path.sep) && existsSync(built) ? built : source;
    if (!file.startsWith(buildOut + path.sep) && !file.startsWith(path.resolve(root, 'public') + path.sep)) {
      response.statusCode = 403; response.end(); return;
    }
    if (!existsSync(file)) { response.statusCode = 404; response.end('Missing original asset'); return; }
    response.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'fr-FR' });
  page = await context.newPage(); page.setDefaultTimeout(25000);
  // Existing production QA hook exposes the live state for observation only.
  // It does not change inputs, simulation, access guards or persistence.
  await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
  page.on('pageerror', error => report.errors.push(String(error.stack ?? error)));
  page.on('crash', () => report.errors.push('Chromium page crashed'));
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  page.on('requestfailed', request => report.requestFailures.push({ url: new URL(request.url()).pathname, failure: request.failure()?.errorText }));
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin !== origin) return;
    report.requests.push({ path: url.pathname, status: response.status() });
    if (response.status() >= 400) report.missingAssets.push({ path: url.pathname, status: response.status() });
  });

  step('Open the production dossier with declared historic camp and owned stock');
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('[data-planetary-dossier-v1]').waitFor();
  const initial = await snapshot(); observe('Initial explicit fixture', initial);
  same('Owned central stock comes from the real one-time initializer', initial.central, { [S]: 3, [C]: 2 });
  check('Historic camp is coherent and the new cargo ledger is initially absent',
    initial.journal.version === 3 && initial.journal.active === null && initial.cargo === null &&
    initial.journal.bodies[BODY].regions[REGION].campEstablished);
  check('Dossier warns that carried doses are lost on abandonment or defeat',
    (await page.locator('[data-planetary-dossier-v1]').innerText()).includes('doses portées sont perdues'));
  for (const gearId of [S, C]) await page.locator('[data-planetary-camp-load-v1="' + gearId + '"]').fill('1');
  await screenshot('01-dossier-owned-cargo.png');
  await page.locator('[data-planetary-route-v1="low"]').click();
  const departure = await snapshot(), runId = departure.journal.active.runId;
  same('Confirmed departure debits each selected dose once', departure.central, { [S]: 2, [C]: 1 });
  same('Confirmed departure owns exactly the selected sealed cargo', carried(departure), ONE_EACH);
  same('Departure does not fabricate regional stock', stored(departure), ZERO);
  check('The selected low route starts at the landing zone', departure.journal.active.routeId === 'low' && departure.journal.active.insertionSiteId === 'landing');
  observe('Confirmed low-route departure', departure);
  await openField();
  await pause();
  check('Camp service is blocked at the landing zone', await page.locator('[data-planetary-camp-open-v1]').isDisabled() && !(await snapshot()).access.allowed);
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await walkToCamp('Low route');
  await openCamp();
  const nativeBeforeTransfers = await native();
  await displayed(S, 1, 0); await displayed(C, 1, 0);
  await screenshot('02-camp-physically-reached.png');

  step('Deposit through a real keyboard activation');
  await action('deposit', S).focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(id => window.__planetaryCampCargoQaV1.snapshot().cargo?.active?.carried[id] === 0, S);
  const deposited = await snapshot(); observe('First confirmed deposit', deposited);
  same('Keyboard deposit moves one owned dose into the regional camp', stored(deposited), { [S]: 1, [C]: 0 });
  same('Keyboard deposit leaves only the other carried dose', carried(deposited), { [S]: 0, [C]: 1 });
  same('A camp deposit does not replenish central stock', deposited.central, departure.central);

  step('Refuse a primary write and retry the exact retained transfer at 320px');
  await page.setViewportSize({ width: 320, height: 740 });
  const bytesBeforeFailure = await durable();
  await page.evaluate(() => window.__planetaryCampCargoQaV1.refuseNextWrite('before-write'));
  await action('deposit', C).click();
  await page.waitForFunction(() => !!window.__planetaryCampCargoQaV1.pending());
  const beforeWritePending = await pending();
  same('Refusal before primary write leaves durable bytes unchanged', await durable(), bytesBeforeFailure);
  same('Refusal before primary write leaves visible cargo unchanged', (await snapshot()).cargo, deposited.cargo);
  await displayed(C, 1, 0); await blockedPending('Before-write fault');
  same('Blocked controls keep the exact pending candidate', await pending(), beforeWritePending);
  await lifecycleDuringPending();
  await screenshot('03-mobile-pending-primary-write.png');
  await page.locator('[data-camp-cargo-retry]').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__planetaryCampCargoQaV1.pending() === null);
  const afterRetry = await snapshot(); observe('Retry after refused primary write', afterRetry);
  same('Retry deposits the second dose once', stored(afterRetry), ONE_EACH);
  same('Retry consumes only the carried dose being deposited', carried(afterRetry), ZERO);
  same('Before-write retry performs one confirmed primary write', afterRetry.primaryWrites, deposited.primaryWrites + 1);
  same('Before-write retry uses the same command', await page.evaluate(() => {
    const commands = window.__planetaryCampCargoQaV1.trace.filter(row => row.kind === 'cargo-command');
    return commands.slice(-2).map(row => row.command);
  }), [JSON.parse(beforeWritePending.candidate).planetaryCampCargoV1.lastOperation.command,
    JSON.parse(beforeWritePending.candidate).planetaryCampCargoV1.lastOperation.command]);

  step('Refuse readback after writing, then reconcile without a second write');
  await page.evaluate(() => window.__planetaryCampCargoQaV1.refuseNextWrite('after-readback'));
  await action('withdraw', S).click();
  await page.waitForFunction(() => !!window.__planetaryCampCargoQaV1.pending());
  const afterWritePending = await pending(), unconfirmed = await snapshot(), writtenBytes = await durable();
  same('Readback refusal retains previously confirmed visible quantities', unconfirmed.cargo, afterRetry.cargo);
  same('The primary write happened exactly once before readback failed', unconfirmed.primaryWrites, afterRetry.primaryWrites + 1);
  same('Unconfirmed durable candidate already contains the withdrawal', JSON.parse(writtenBytes).planetaryCampCargoV1.active.carried, { [S]: 1, [C]: 0 });
  await displayed(S, 0, 1); await blockedPending('After-write readback fault');
  same('Readback failure keeps the original candidate unchanged', await pending(), afterWritePending);
  report.observations.push({ label: 'Retained failed candidates', beforeWriteCandidateSha256: hash(beforeWritePending.candidate),
    afterWriteCandidateSha256: hash(afterWritePending.candidate), afterWriteDurableSha256: hash(writtenBytes) });
  await screenshot('04-mobile-pending-readback.png');
  await page.evaluate(() => window.__planetaryCampCargoQaV1.allowReadback());
  await page.locator('[data-camp-cargo-retry]').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__planetaryCampCargoQaV1.pending() === null);
  const reconciled = await snapshot(); observe('Confirmed readback reconciliation', reconciled);
  same('Readback reconciliation acknowledges the original durable bytes', await durable(), writtenBytes);
  same('Readback reconciliation does not perform another primary write', reconciled.primaryWrites, unconfirmed.primaryWrites);
  same('Withdrawal moves the same dose back to sealed cargo', carried(reconciled), { [S]: 1, [C]: 0 });
  same('Withdrawal decrements only this camp inventory', stored(reconciled), { [S]: 0, [C]: 1 });
  const rollback = await page.evaluate(() => window.__planetaryCampCargoQaV1.rollbackProbe());
  check('The real writer rejects rollback without changing durable bytes', !rollback.persisted && rollback.failure === 'save-conflict' &&
    rollback.bytesUnchanged && rollback.primaryWrites === rollback.writesBefore);
  report.observations.push({ label: 'Actual writer rollback refusal', ...rollback });
  const nativeAfterTransfers = await native();
  same('Camp transfers never recharge or alter the native arsenal', nativeAfterTransfers.arsenal, nativeBeforeTransfers.arsenal);
  same('Camp transfers preserve native health, medicomps and ammunition', nativeAfterTransfers.player, nativeBeforeTransfers.player);
  same('All modal activity leaves the native clock paused', nativeAfterTransfers.elapsed, nativeBeforeTransfers.elapsed);

  step('Check modal focus wrapping and 320px geometry');
  const geometry = await panel().evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, width: rect.width, viewport: innerWidth,
      scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
  });
  check('Camp controls fit the 320px viewport without horizontal clipping', geometry.left >= 0 && geometry.right <= 320 && geometry.scrollWidth <= geometry.clientWidth);
  report.observations.push({ label: '320px modal geometry', ...geometry });
  await panel().evaluate(element => { element.parentElement.scrollTop = 0; });
  await screenshot('05-mobile-confirmed-stock-top.png');
  const controls = panel().locator('button:not(:disabled)');
  await controls.last().focus(); await page.keyboard.press('Tab');
  check('Tab wraps from the final camp control to the first', await controls.first().evaluate(element => element === document.activeElement));
  await page.keyboard.press('Shift+Tab');
  check('Shift+Tab wraps from the first camp control to the last', await controls.last().evaluate(element => element === document.activeElement));
  await screenshot('05-mobile-confirmed-stock.png');
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });
  check('Escape closes a confirmed transfer and keeps native play paused', (await native()).paused);
  check('After retry and close, no competing checkpoint lock or recovery button remains', !(await native()).blocked &&
    !await page.locator('[data-planetary-checkpoint-retry]').count());
  check('Closing the portal restores focus to the native camp opener', await page.locator('[data-planetary-camp-open-v1]').evaluate(element => element === document.activeElement));
  await page.setViewportSize({ width: 1440, height: 1100 });

  step('Suspend and fully reload the same cargo, camp and native checkpoint');
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = await snapshot(), savedBytes = await durable();
  check('Native suspension confirms the checkpoint before unmounting', !await page.locator('canvas.hunt-canvas').count() && !!saved.journal.active.checkpoint);
  report.traces.push({ session: 'before-reload', trace: await page.evaluate(() => window.__planetaryCampCargoQaV1.trace) });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const loaded = await snapshot(); observe('Full reload', loaded);
  same('Reload preserves the exact cargo ledger', loaded.cargo, saved.cargo);
  same('Reload preserves the exact V3 checkpoint and regional history', loaded.journal, saved.journal);
  same('Reload preserves the central debit without another stock grant', loaded.central, saved.central);
  same('Loading a saved campaign does not rewrite it', await durable(), savedBytes);
  await openField(true);
  const restored = await native(), savedPlayer = saved.journal.active.checkpoint.snapshot.checkpoint.player;
  check('Native resume keeps the saved run and physical position', restored.identity.runId === runId &&
    Math.abs(restored.player.x - savedPlayer.x) < 1 && Math.abs(restored.player.y - savedPlayer.y) < 1);
  check('Native resume raises no checkpoint recovery error', !await page.getByText('Ce point de reprise ne peut pas être rétabli.', { exact: false }).count());
  await pause(); await openCamp();
  await displayed(S, 1, 0); await displayed(C, 0, 1);
  await screenshot('06-native-resume-preserved-camp.png');
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });

  step('Abandon through native controls and preserve only deposited stock');
  await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).click();
  await page.locator('[data-planetary-expedition-v1="report"]').waitFor();
  await page.locator('[data-planetary-report-v1]').click();
  await page.waitForFunction(() => window.__planetaryCampCargoQaV1.snapshot().journal.active === null);
  const abandoned = await snapshot(); observe('Confirmed native abandonment', abandoned);
  check('Abandonment settles the actual run as abandoned', abandoned.journal.lastReturn?.runId === runId &&
    abandoned.journal.lastReturn.outcome === 'abandoned' && abandoned.cargo.active === null);
  same('Abandonment loses the carried trace dose without refunding central stock', abandoned.central, departure.central);
  same('Abandonment preserves the cleaner dose already deposited', stored(abandoned), { [S]: 0, [C]: 1 });
  same('Cargo return records exactly the carried doses forfeited', abandoned.cargo.lastOperation.carried, { [S]: 1, [C]: 0 });
  check('Abandonment does not fabricate another successful extraction or cache',
    abandoned.journal.bodies[BODY].regions[REGION].extractions === 1 && abandoned.journal.bodies[BODY].claimedCacheRegionIds.length === 1);
  await screenshot('07-abandoned-cargo-camp-preserved.png');

  step('Revisit by the high route with empty cargo and recover the same regional dose');
  for (const gearId of [S, C]) await page.locator('[data-planetary-camp-load-v1="' + gearId + '"]').fill('0');
  await page.locator('[data-planetary-route-v1="high"]').click();
  const revisiting = await snapshot();
  check('Other route owns a new run in the same region', revisiting.journal.active.runId !== runId &&
    revisiting.journal.active.routeId === 'high' && revisiting.journal.active.regionId === REGION);
  same('Empty departure does not debit central stock', revisiting.central, abandoned.central);
  same('Empty departure begins without free cargo', carried(revisiting), ZERO);
  same('Both routes share the same existing camp stock', stored(revisiting), { [S]: 0, [C]: 1 });
  await openField(); await walkToCamp('High route'); await openCamp();
  await displayed(C, 0, 1);
  await action('withdraw', C).focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(id => window.__planetaryCampCargoQaV1.snapshot().cargo?.active?.carried[id] === 1, C);
  const recovered = await snapshot(); observe('High-route recovery', recovered);
  same('High route withdraws the same dose deposited on the low route', carried(recovered), { [S]: 0, [C]: 1 });
  same('Shared regional store is decremented by the high-route withdrawal', stored(recovered), ZERO);
  same('Camp withdrawal cannot create a central refill', recovered.central, abandoned.central);
  await action('deposit', C).click();
  await page.waitForFunction(id => window.__planetaryCampCargoQaV1.snapshot().cargo?.active?.carried[id] === 0, C);
  const redeposited = await snapshot(); observe('High-route redeposit', redeposited);
  same('Redeposit restores one stored dose with no duplication', stored(redeposited), { [S]: 0, [C]: 1 });
  await screenshot('08-other-route-shared-camp.png');
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  report.traces.push({ session: 'after-reload', trace: await page.evaluate(() => window.__planetaryCampCargoQaV1.trace) });
  report.finalDurableSha256 = hash(await durable());
  check('All real interactions complete without a JavaScript page error', report.errors.length === 0);
  if (report.missingAssets.length) console.error('Camp cargo missing assets', JSON.stringify(report.missingAssets));
  check('Every requested source asset is available without a substitute', report.missingAssets.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error.stack ?? error); console.error(report.failure);
  if (page && !page.isClosed()) {
    report.failureState = await snapshot().catch(() => null);
    report.failureNative = await native().catch(() => null);
    report.failureLifecycle = await page.evaluate(() => window.__campCargoLifecycleEvents ?? []).catch(() => []);
    report.failureText = await page.locator('body').innerText().catch(() => null);
    report.traces.push({ session: 'failure', trace: await page.evaluate(() => window.__planetaryCampCargoQaV1?.trace ?? []).catch(() => []) });
    await screenshot('failure.png').catch(() => {});
  }
} finally {
  await stop();
  for (const [source, expected] of Object.entries(report.sourceHashes)) {
    const actual = await fs.readFile(path.join(root, source)).then(hash).catch(() => null);
    if (actual !== expected) report.changedSources.push({ source, expected, actual });
  }
  if (report.changedSources.length) {
    report.status = 'failed'; report.errors.push('Sources changed while the browser recipe was running; rerun after integration is stable.');
  }
  report.missingAssets = [...new Map(report.missingAssets.map(item => [item.path, item])).values()];
  const observedAssets = [...new Set(report.requests.filter(item => /^\/(?:game|audio|sprites|fonts)\//.test(item.path))
    .map(item => 'public' + item.path))].sort();
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, 'observed-assets.json'), JSON.stringify(observedAssets, null, 2) + '\n', { flag: 'wx' });
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  if (buildOut) await fs.rm(buildOut, { recursive: true, force: true });
}
console.log('Camp cargo browser report: ' + path.join(out, 'report.json'));
if (report.status !== 'passed') process.exitCode = 1;
