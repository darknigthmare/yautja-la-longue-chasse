import { build, stop } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { relative, extname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
export const CONTACT_BASELINE_V258 = '194eb34f1';
const exports = `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export * from './app/game/hunterMountedPose';
export * from './app/game/userHunterMountAnimations';
export * from './app/game/hunterLasershotClawV254';
export {defaultSave} from './app/game/save';
`;

/** Load the real modules; a historical run reads every bundled source from that commit. */
export async function mountedContactModuleV258(root, baseline) {
  const cachedBaseline = process.env.MOUNTED_CONTACT_BASELINE_CJS ?? '/tmp/yautja-mounted-v254-baseline.cjs';
  if (baseline && existsSync(cachedBaseline)) {
    const record = JSON.parse(readFileSync(resolve(root, 'production/freeroam-recovery-v258/contacts/baseline-inputs.json'), 'utf8'));
    const actual = createHash('sha256').update(readFileSync(cachedBaseline)).digest('hex');
    if (record.baseline !== baseline || !record.bundleSha256 || record.bundleSha256 !== actual)
      throw Error('The saved baseline bundle does not match its recorded commit/hash');
    return { module: require(cachedBaseline), inputs: record.inputs, bundleSha256: actual };
  }
  let built;
  try { built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: exports },
    bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent', metafile: true,
    plugins: baseline ? [{ name: 'committed-contact-baseline', setup(builder) {
      builder.onLoad({ filter: /\.(?:tsx?|json)$/ }, args => {
        const path = relative(root, args.path).replaceAll('\\', '/');
        if (path.startsWith('../') || path.includes('node_modules/')) return;
        return { contents: execFileSync('git', ['show', `${baseline}:${path}`], { cwd: root, encoding: 'utf8',
          maxBuffer: 16 * 1024 * 1024, env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0' } }),
        loader: extname(path).slice(1) };
      });
    } }] : [] }); } finally { stop(); }
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, loaded, loaded.exports);
  const inputs = Object.keys(built.metafile.inputs).filter(path => path !== '<stdin>');
  built = null;
  return { module: loaded.exports, inputs };
}

export function mountedContactActorsV258(module) {
  const base = module.defaultSave('2026-12-09T00:00:00.000Z').appearance;
  return [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
        appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...module.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: module.selectUserHunterVariant(base, variant.id) })),
  ];
}

export function traversalContactCaseV258(module, appearance, modelId, heading, speed, distance = 137, mode = 'vehicle') {
  const art = module.traversalTransportArtV246(modelId, mode);
  if (!art) throw Error(`Missing actual ${mode} art for ${modelId}`);
  const size = module.hunterWorldMorphologyV1(appearance);
  const geometry = module.traversalTransportGeometryV246(art, 1536, 1024, heading, 1, { x: 100, y: 200 });
  return { art, geometry, pose: module.traversalMountedPoseV246(appearance, art, geometry, speed, distance, false,
    size.heightScale, size.widthScale) };
}
