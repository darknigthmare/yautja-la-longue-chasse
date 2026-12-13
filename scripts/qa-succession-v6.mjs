/** Browser qualification of the production succession menu and slot services.
 * Elder eligibility is an admitted seed. Sealing and retirement use reducers;
 * the destination fixture reads the real activated save and plays no childhood. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
import { chromium } from 'playwright-core';
import { successionQaV6, successionFixturesV6 } from '../tests/helpers/succession-v6-fixture.mjs';

const root = process.cwd();
const output = resolve(process.env.SUCCESSION_QA_OUTPUT || 'outputs/qa-current/succession-v6');
const sourcePaths = ['app/game/CampaignFrontEnd.tsx', 'app/game/CampaignMainMenu.tsx', 'app/game/CampaignMainMenu.module.css',
  'app/game/SuccessionReviewPanelV6.tsx', 'app/game/SuccessionReviewPanelV6.module.css', 'app/game/systems/campaignSlots.ts',
  'app/game/systems/successionV6.ts', 'app/game/systems/heritageV152.ts', 'app/game/systems/lifePathsV1.ts',
  'app/game/save.ts', 'app/globals.css', 'tests/browser/succession-v6.fixture.tsx', 'tests/helpers/succession-v6-fixture.mjs',
  'scripts/qa-succession-v6.mjs'];
const sha256 = value => createHash('sha256').update(value).digest('hex');
const gitOid = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const hashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha256(await readFile(path))])));
const sourceHashes = await hashes();
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/succession-v6.fixture.tsx'],
  outdir: '/tmp/succession-v6-fixture', format: 'esm', splitting: true,
  bundle: true, minify: true, write: false, jsx: 'automatic', platform: 'browser',
  external: ['/game/*'], define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_YAUTJA_BUILD_ID': JSON.stringify(revision.slice(0, 8)) }, logLevel: 'silent' });
// Keep production lazy boundaries: unrelated Canvas and bonus-mode chunks are
// compiled intact but are not loaded by this menu flow, as in the actual app.
const javascript = bundle.outputFiles.find(file => file.path.endsWith('/succession-v6.fixture.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('/succession-v6.fixture.css'));
const generatedFiles = new Map(bundle.outputFiles.map(file => ['/' + basename(file.path), file.contents]));
assert(javascript && css, 'Production FrontEnd, menu, panel and styles compile together');
if (process.argv.includes('--check')) {
  console.log(JSON.stringify({ compiled: true, browserExecuted: false, javascriptBytes: javascript.contents.length, cssBytes: css.contents.length }));
  process.exit(0);
}
await mkdir(output, { recursive: true });
assert.equal((await readdir(output)).length, 0, 'Use a fresh output directory for current browser evidence');
const qa = await successionQaV6({ canvas: false });
const fixtures = successionFixturesV6(qa), data = { living: fixtures.sealed(), retired: fixtures.retired() };
const globals = (await postcss([tailwindcss()]).process(await readFile('app/globals.css', 'utf8'), { from: resolve('app/globals.css') })).css;
const selected = new Set(['/game/prologue/v47/village.png', '/game/prologue/v47/arena.png',
  ...['classic-balanced', 'feral-balanced', 'feral-powerful', 'super-balanced', 'super-colossal']
    .map(key => `/game/training/v214/${key}/portrait-right.png`)]);
// Select every delivered candidate for the actual menu locations, without
// modifying the production selector or claiming undelivered layered scenery.
const menuData = JSON.parse(await readFile('app/game/data/mainMenuSceneV1.json', 'utf8'));
for (const bg of menuData.backgrounds.filter(bg => !bg.when && (bg.id === menuData.defaultId || ['new-game', 'deck', 'prologue'].includes(bg.loc))))
  for (const layer of bg.layers.filter(layer => layer.d === 1))
    for (const src of [layer.src, layer.ns, layer.ov?.src]) if (src) selected.add(src);
assert(selected.size < 100, 'Bounded source art materialization');
const tracked = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...[...selected].map(src => 'public' + src)], { encoding: 'utf8' }).trim()
  .split('\n').filter(Boolean).map(line => { const [meta, path] = line.split('\t'); return { path, gitBlob: meta.split(/\s+/)[2] }; });
assert.equal(tracked.length, selected.size, 'Every used source image is tracked');
const missing = tracked.filter(row => !existsSync(row.path));
console.log(`Succession source images: ${tracked.length}, missing locally: ${missing.length}.`);
if (missing.length && process.env.SUCCESSION_QA_FETCH_ASSETS === '1') {
  const queue = [...missing], exec = promisify(execFile);
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const row = queue.shift();
      const { stdout } = await exec('git', ['show', `HEAD:${row.path}`], { encoding: 'buffer', timeout: 60000,
        maxBuffer: 8 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
      assert.equal(gitOid(stdout), row.gitBlob); await mkdir(dirname(row.path), { recursive: true }); await writeFile(row.path, stdout);
    }
  }));
}
const assets = await Promise.all(tracked.map(async row => {
  assert(existsSync(row.path), `Missing exact source art: ${row.path}`);
  const bytes = await readFile(row.path); assert.equal(gitOid(bytes), row.gitBlob, `Unaltered image: ${row.path}`);
  return { ...row, bytes: bytes.length, sha256: sha256(bytes) };
}));
await writeFile(resolve(output, 'selected-assets.json'), JSON.stringify(assets, null, 2) + '\n');
assert.deepEqual(await hashes(), sourceHashes, 'Sources stable during fixture bundling');
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Succession réelle · QA V6</title><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/fixture.css"><style>
.succession-qa-session{max-width:980px;margin:36px auto;padding:28px;border:1px solid #735b36;background:#121b15;color:#dfd5ba;border-radius:12px}.succession-qa-session h1{font-size:clamp(25px,4vw,36px);line-height:1.15;margin:12px 0}.succession-qa-session p{line-height:1.55}.succession-qa-eyebrow{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#cfad72}.succession-qa-readout{display:grid;grid-template-columns:220px 1fr;gap:24px;margin:24px 0}.succession-qa-readout dl{margin:0}.succession-qa-readout dl>div{padding:10px 0;border-bottom:1px solid #394037}.succession-qa-readout dt{font-size:12px;color:#aca98f}.succession-qa-readout dd{margin:3px 0;overflow-wrap:anywhere}.succession-qa-session button{border:1px solid #ac9254;border-radius:8px;padding:12px 18px;background:#374333;color:#fff4d8}@media(max-width:650px){.succession-qa-session{margin:10px;padding:18px}.succession-qa-readout{grid-template-columns:1fr}.succession-qa-readout figure{max-width:210px;margin:auto}}
</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`;
const requests = new Set(), missingRequests = new Set(), errors = [], warnings = [], checks = [], screenshots = [], observations = {};
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const send = (type, body) => { response.writeHead(200, { 'content-type': type }); response.end(body); };
  if (pathname === '/') send('text/html; charset=utf-8', html);
  else if (pathname === '/fixture.js') send('application/javascript', javascript.contents);
  else if (pathname === '/fixture.css') send('text/css', css.contents);
  else if (generatedFiles.has(pathname)) send(pathname.endsWith('.css') ? 'text/css' : 'application/javascript', generatedFiles.get(pathname));
  else if (pathname === '/global.css') send('text/css', globals);
  else if (pathname === '/fixture-data.json') send('application/json', JSON.stringify(data));
  else if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); }
  else if (pathname.startsWith('/game/') && !pathname.includes('..')) {
    requests.add(pathname);
    try { send(({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(pathname)] ?? 'application/octet-stream', await readFile(resolve('public', '.' + pathname))); }
    catch { missingRequests.add(pathname); response.writeHead(404); response.end(); }
  } else { missingRequests.add(pathname); response.writeHead(404); response.end(); }
});
const check = (name, value, detail) => { assert(value, name + (detail ? ': ' + detail : '')); checks.push({ name, status: 'PASS', ...(detail ? { detail } : {}) }); };
const same = (name, actual, expected) => { assert.deepEqual(actual, expected, name); checks.push({ name, status: 'PASS' }); };
const disk = page => page.evaluate(() => window.__successionQa.disk());
const save = page => page.evaluate(() => window.__successionQa.save());
const catalog = page => page.evaluate(() => window.__successionQa.catalog());
const view = (page, name) => page.locator(`[data-campaign-menu="${name}"]`).waitFor();
const idle = page => page.waitForFunction(() => document.querySelector('[data-campaign-menu]')?.getAttribute('aria-busy') === 'false');
const modal = page => page.locator('[data-campaign-succession-dialog]');
const reviewButton = page => page.getByRole('button', { name: 'Examiner la transmission vers ce descendant', exact: true });
const slotKey = id => `yautja-long-hunt.campaign-slot.${id}`;
const screenshot = async (page, name, fullPage = false) => {
  await page.screenshot({ path: resolve(output, name + '.png'), fullPage, animations: 'disabled' }); screenshots.push(name + '.png');
};
const decodeImages = page => page.evaluate(async () => { await Promise.all([...document.images].map(image => image.decode())); });
const restoreFocus = async (page, name) => check(name, await reviewButton(page).evaluate(node => node === document.activeElement));
async function newForm(page, { name = 'Sha’ren', origin = 'O3', morph = 'feral', body = 'feral-powerful' } = {}) {
  await page.locator('[data-menu-section="campaign"]').click(); await view(page, 'campaign');
  await page.locator('[data-menu-action="new"]').click(); await view(page, 'new');
  await page.locator('[data-campaign-slot="2"]').click();
  await page.getByLabel('Nom du chasseur', { exact: true }).fill(name);
  await page.getByLabel(/^Silhouette/).selectOption(morph);
  await page.getByLabel(/^Corpulence/).selectOption(body);
  await page.locator(`input[name="campaign-origin"][value="${origin}"]`).check();
  await decodeImages(page);
}
async function openReview(page) {
  await page.locator('[data-heritage-offer="1"] input').check();
  await reviewButton(page).click(); await modal(page).waitFor();
  await page.waitForFunction(() => document.querySelector('[data-campaign-succession-dialog]')?.contains(document.activeElement));
}
async function heirState(page, { name = 'Sha’ren', origin = 'O3', morph = 'feral', build = 'powerful' } = {}) {
  await page.locator('[data-qa-succession-session="2"]').waitFor(); await decodeImages(page);
  const current = await save(page), slots = await catalog(page);
  check(`${name}: real activated owner is new`, current.createdAt !== fixtures.owner && slots.activeSlotId === 2);
  check(`${name}: form choices persist`, current.profile.hunterName === name && current.originV151?.originId === origin &&
    current.appearance.bodyMorphId === morph && current.appearance.bodyBuildIdV180 === build);
  check(`${name}: honor 100 once, actual nursery has not progressed`, current.profile.honor === 100 && current.prologue?.status === 'active' &&
    current.prologue.checkpoint.phase === 'loading' && current.prologue.chronicle.evidence.length === 0 && current.prologue.chronicle.rites.length === 0);
  check(`${name}: real inheritance has source testament and new owner`, current.heritageV152?.inheritance?.testament.id === `testament:${fixtures.owner}` &&
    current.heritageV152.inheritance.heirOwnerCreatedAt === current.createdAt && current.heritageV152.inheritance.bonusHonorApplied === 100);
  check(`${name}: source offer consumed once and two slots only`, slots.heritageOffers.find(offer => offer.slotId === 1)?.claimed === true &&
    slots.slots.filter(slot => slot.status === 'ready').length === 2);
  return { owner: current.createdAt, name: current.profile.hunterName, origin: current.originV151?.originId,
    body: `${current.appearance.bodyMorphId}-${current.appearance.bodyBuildIdV180}`, honor: current.profile.honor,
    prologue: { status: current.prologue.status, phase: current.prologue.checkpoint.phase, evidence: current.prologue.chronicle.evidence, rites: current.prologue.chronicle.rites },
    inheritance: current.heritageV152.inheritance, activeSlotId: slots.activeSlotId };
}
let browser, failure = null, origin;
try {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.SUCCESSION_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : chromium.executablePath()),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  async function session(kind = 'retired', width = 1440) {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 },
      isMobile: width < 600, hasTouch: width < 600, timezoneId: 'Europe/Paris', reducedMotion: 'reduce' });
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/?source=${kind}`); await view(page, 'main'); await idle(page); await decodeImages(page);
    await page.evaluate(() => { window.__successionQa.writes.length = 0; });
    return { context, page };
  }
  console.log('Living Elder: sealed legacy remains closed.');
  {
    const { context, page } = await session('living'); const before = await disk(page);
    check('Admitted living Elder remains Elder after real persistence', (await save(page)).profile.rankId === 'elder');
    await newForm(page);
    check('Living Elder: sealed legacy disabled in the actual creation form', await page.locator('[data-heritage-offer="1"] input').isDisabled());
    const text = await page.locator('[data-heritage-offer="1"]').innerText();
    check('Living Elder: displayed reason explains an open life', /vivant|ouverte|encore|clôtur/i.test(text), text);
    same('Living Elder: form editing creates no storage write', await disk(page), before);
    check('Living Elder: navigation and editing call no storage setter', (await page.evaluate(() => window.__successionQa.writes)).length === 0);
    await page.locator('[data-heritage-offer="1"]').scrollIntoViewIfNeeded(); await screenshot(page, '01-living-sealed-disabled');
    await context.close();
  }
  console.log('Retired source: review, explicit consent, cancellation, focus and other-tab guard.');
  {
    const { context, page } = await session(); const before = await disk(page);
    await newForm(page); await openReview(page);
    check('Review shows source slot 1 and new slot 2', await page.locator('[data-succession-review-v6]').getAttribute('data-source-slot') === '1' &&
      await page.locator('[data-succession-review-v6]').getAttribute('data-target-slot') === '2');
    check('Review confirmation waits for explicit acceptance', await page.locator('[data-succession-confirm]').isDisabled() && !await page.locator('[data-succession-accept]').isChecked());
    same('Preparing a complete review writes no storage', await disk(page), before);
    check('Review construction calls no storage setter', (await page.evaluate(() => window.__successionQa.writes)).length === 0);
    await modal(page).evaluate(node => { node.scrollTop = 0; }); await screenshot(page, '02-desktop-review');
    await page.locator('[data-succession-accept]').focus(); await page.keyboard.press('Shift+Tab');
    check('Review reverse Tab stays inside modal on Cancel', await page.locator('[data-succession-cancel]').evaluate(node => node === document.activeElement));
    await page.keyboard.press('Tab'); check('Review Tab wraps to explicit acceptance', await page.locator('[data-succession-accept]').evaluate(node => node === document.activeElement));
    await page.locator('[data-succession-accept]').check(); check('Explicit checkbox enables the confirmation', await page.locator('[data-succession-confirm]').isEnabled());
    await page.keyboard.press('Escape'); await modal(page).waitFor({ state: 'detached' }); await restoreFocus(page, 'Escape restores the exact review trigger');
    same('Escape after acceptance has no storage side effect', await disk(page), before);
    await reviewButton(page).click(); await modal(page).waitFor();
    check('Reopening review requests fresh explicit acceptance', !await page.locator('[data-succession-accept]').isChecked());
    await page.locator('[data-succession-cancel]').click(); await modal(page).waitFor({ state: 'detached' }); await restoreFocus(page, 'Cancel restores the exact review trigger');
    same('Cancel after review remains read-only', await disk(page), before);
    check('Review, explicit checkbox and both cancellations call no storage setter', (await page.evaluate(() => window.__successionQa.writes)).length === 0);
    await reviewButton(page).click(); await modal(page).waitFor(); await page.locator('[data-succession-accept]').check();
    const writer = await context.newPage(); writer.on('pageerror', error => errors.push(error.message));
    await writer.goto(origin + '/?writer'); await writer.waitForFunction(() => window.__successionQa.ready);
    const mutation = await writer.evaluate(() => window.__successionQa.mutateSource()); check('Second browser tab writes through the actual checkpoint service', mutation.ok, JSON.stringify(mutation));
    await page.bringToFront(); await page.waitForFunction(() => document.querySelector('[data-succession-accept]')?.disabled === true);
    check('Other-tab source change disables confirmation and clears acceptance', await page.locator('[data-succession-confirm]').isDisabled() && !await page.locator('[data-succession-accept]').isChecked());
    check('Stale review explains the changed archives', /archives ont changé/.test(await modal(page).innerText()));
    check('Other-tab invalidation does not create target', (await disk(page))[slotKey(2)] === undefined);
    await modal(page).evaluate(node => { node.scrollTop = 0; }); await screenshot(page, '03-other-tab-invalidated-review');
    observations.otherTab = { mutation, targetAbsent: true, catalog: await catalog(page) }; await context.close();
  }
  console.log('Quota refusal, retry, real heir activation and preserved former chronicle.');
  {
    const { context, page } = await session(); const sourceBefore = await save(page);
    check('Retired source remains Elder after real persistence', sourceBefore.profile.rankId === 'elder');
    await newForm(page); await openReview(page); const before = await disk(page);
    await page.locator('[data-succession-accept]').check(); await page.evaluate(() => { window.__successionQa.fault = 'quota-target'; window.__successionQa.writes.length = 0; });
    await page.locator('[data-succession-confirm]').click();
    await page.waitForFunction(() => window.__successionQa.writes.some(write => write.fault)); await idle(page);
    same('Quota refusal leaves every existing storage byte unchanged', await disk(page), before);
    check('Quota refusal explains storage failure and leaves a retry control', /quota|stockage|écriture/i.test(await page.locator('[data-succession-message]').innerText()) &&
      await page.locator('[data-succession-confirm]').isEnabled());
    observations.quotaFailure = { message: await page.locator('[data-succession-message]').innerText(), writes: await page.evaluate(() => window.__successionQa.writes) };
    await page.locator('[data-succession-message]').scrollIntoViewIfNeeded(); await screenshot(page, '04-quota-refusal-retry');
    await page.evaluate(() => { window.__successionQa.fault = 'none'; }); await page.locator('[data-succession-confirm]').click();
    observations.desktopHeir = await heirState(page);
    check('Quota retry commits the target document exactly once', (await page.evaluate(() => window.__successionQa.writes)).filter(write => write.key === 'yautja-long-hunt.campaign-slot.2' && !write.fault).length === 1);
    await screenshot(page, '05-desktop-real-session-arrival', true);
    await page.getByRole('button', { name: 'Retour au menu principal', exact: true }).click(); await view(page, 'campaign'); await idle(page);
    check('Return to menu keeps the heir as active campaign', (await catalog(page)).activeSlotId === 2);
    await screenshot(page, '06-heir-returned-to-menu');
    await page.locator('[data-menu-action="load"]').click(); await view(page, 'load'); await page.locator('[data-campaign-slot="1"]').click();
    await page.locator('[data-checkpoint-id="auto-1"]').click(); await page.getByRole('button', { name: 'Confirmer le chargement', exact: true }).click();
    await page.locator('[data-qa-succession-session="1"]').waitFor(); const restored = await save(page);
    check('Previous owner opens as a retired chronicle', restored.createdAt === fixtures.owner && await page.locator('[data-qa-succession-session]').getAttribute('data-retired') === 'true');
    same('Former hunter profile remains intact', restored.profile, sourceBefore.profile);
    same('Former testament remains intact', restored.heritageV152, sourceBefore.heritageV152);
    same('Former retirement journal remains intact', restored.lifePathsV1, sourceBefore.lifePathsV1);
    await decodeImages(page); await screenshot(page, '07-source-chronicle-preserved', true);
    await context.close();
  }
  console.log('Mobile: source-to-new-owner review and arrival.');
  {
    const { context, page } = await session('retired', 390); const before = await disk(page);
    await newForm(page, { name: 'Dha’khor', origin: 'O5', morph: 'super', body: 'super-colossal' }); await openReview(page);
    same('Mobile review stays read-only', await disk(page), before);
    check('Mobile review calls no storage setter', (await page.evaluate(() => window.__successionQa.writes)).length === 0);
    check('Mobile modal and page fit 390 CSS pixels', await modal(page).evaluate(node => { const r = node.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && node.scrollWidth <= node.clientWidth; }) &&
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await modal(page).evaluate(node => { node.scrollTop = 0; }); await screenshot(page, '08-mobile-review-top');
    await page.locator('[data-succession-accept]').scrollIntoViewIfNeeded(); await screenshot(page, '09-mobile-explicit-consent');
    check('Mobile confirmation remains disabled before touch acceptance', await page.locator('[data-succession-confirm]').isDisabled());
    await page.locator('[data-succession-accept]').tap(); await page.locator('[data-succession-confirm]').tap();
    observations.mobileHeir = await heirState(page, { name: 'Dha’khor', origin: 'O5', morph: 'super', build: 'colossal' });
    await screenshot(page, '10-mobile-real-session-arrival', true); await context.close();
  }
  console.log('Committed heir with refused activation: durable state and explicit recovery.');
  {
    const { context, page } = await session(); await newForm(page, { name: 'Reprise confirmée' }); await openReview(page);
    await page.locator('[data-succession-accept]').check(); await page.evaluate(() => { window.__successionQa.fault = 'activation-once'; window.__successionQa.writes.length = 0; });
    await page.locator('[data-succession-confirm]').click(); await page.waitForFunction(() => window.__successionQa.writes.some(write => write.fault)); await idle(page);
    const after = await disk(page), slots = await catalog(page), current = await save(page), text = await page.locator('[data-succession-message]').innerText();
    const heirDocument = JSON.parse(after[slotKey(2)]);
    check('Activation failure retains exactly one durable heir and the former workspace owner', slots.slots.filter(slot => slot.status === 'ready').length === 2 &&
      slots.activeSlotId === 1 && current.createdAt === fixtures.owner && heirDocument.ownerCreatedAt !== fixtures.owner);
    check('Activation failure informs that creation already succeeded', /déjà conservé dans la partie 2/.test(text));
    check('Persisted heir cannot be confirmed again in stale review', await page.locator('[data-succession-confirm]').isDisabled());
    check('Activation-failure guidance leads to the existing heir in Load slot 2', /Charger une partie/.test(text) && /choisissez la partie 2/.test(text) && !/Utilisez Continuer/.test(text));
    observations.activationFailure = { message: text, activeSlotId: slots.activeSlotId, persistedHeirOwner: heirDocument.ownerCreatedAt,
      writes: await page.evaluate(() => window.__successionQa.writes) };
    await page.locator('[data-succession-message]').scrollIntoViewIfNeeded(); await screenshot(page, '11-creation-saved-activation-refused');
    await page.locator('[data-succession-cancel]').click(); await page.keyboard.press('Escape'); await view(page, 'campaign');
    await page.locator('[data-menu-action="load"]').click(); await view(page, 'load'); await page.locator('[data-campaign-slot="2"]').click();
    await page.locator('[data-checkpoint-id="auto-1"]').click(); await page.getByRole('button', { name: 'Confirmer le chargement', exact: true }).click();
    observations.recoveredHeir = await heirState(page, { name: 'Reprise confirmée' });
    check('Loading saved heir preserves exact owner after activation refusal', observations.recoveredHeir.owner === heirDocument.ownerCreatedAt);
    await screenshot(page, '12-recovered-existing-heir', true); await context.close();
  }
  check('All native art requests decoded with no missing resource', missingRequests.size === 0, JSON.stringify([...requests]));
  check('Browser emitted no uncaught application error', errors.length === 0, JSON.stringify(errors));
} catch (error) {
  failure = { message: error.message, stack: error.stack };
  if (browser) for (const context of browser.contexts()) for (const [index, page] of context.pages().entries()) {
    try { await screenshot(page, 'failure-page-' + index); await writeFile(resolve(output, 'failure-page-' + index + '.html'), await page.content()); } catch { /* The original failure is preserved. */ }
  }
} finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  const finalHashes = await hashes(), changedSources = sourcePaths.filter(path => finalHashes[path] !== sourceHashes[path]);
  const report = { status: failure ? 'FAIL' : warnings.length || changedSources.length ? 'PASS_WITH_NOTES' : 'PASS',
    generatedAt: new Date().toISOString(), revision, sourceHashes, changedSources, checks, warnings, failure, errors,
    viewport: { desktop: [1440, 1000], mobile: [390, 844] }, screenshots, requestedAssets: [...requests].sort(), missingRequests: [...missingRequests], observations,
    scope: { actual: ['CampaignFrontEnd', 'CampaignMainMenu', 'SuccessionReviewPanelV6', 'campaign slot services', 'localStorage', 'native source images', 'production CSS'],
      admitted: ['Elder rank and honor as source precondition'], reduced: ['The destination session reads the actual activated save; no nursery or adulthood traversal is played.'],
      faults: ['Quota refusal on target slot setItem', 'One refusal of activation transfer journal'], seed: 'Real heritage seal and retirement reducers from successionFixturesV6' } };
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, checks: checks.length, warnings, failure, errors: errors.length, missing: missingRequests.size, changedSources, output }, null, 2));
}
if (failure) process.exitCode = 1;
