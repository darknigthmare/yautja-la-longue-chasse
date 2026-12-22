import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {transformSync} from 'esbuild';
import ts from 'typescript';

// As in campaign-menu-navigation.test.mjs, render the production JSX. CommonJS
// lowers import() to a deferred require: only the VM controls its settlement.
function compile(component) {
  return ts.transpileModule(readFileSync(`app/game/${component}.tsx`, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
  }).outputText;
}
const front = compile('CampaignFrontEnd'), menu = compile('CampaignMainMenu');
// Browsers need no runtime process: the default Next/Vite define replaces the
// entire property access. Test the raw comparison separately, without a define.
const defaultBuild = transformSync(front, {define: {'process.env.NEXT_PUBLIC_YAUTJA_SPEE': '"0"'}}).code;
const jsx = (type, props) => ({type, props});

/** Descend rendered children, not the implementation of unrelated screens. */
export const walk = node => Array.isArray(node) ? node.flatMap(walk) : node && typeof node === 'object' ? [node, ...walk(node.props?.children)] : [];
export const tick = () => new Promise(resolve => setImmediate(resolve));

function component(source, globals, modules, spee) {
  const state = [], refs = [], effects = [], exports = {};
  let index, refIndex, mounted = false, back;
  const react = {
    useState(initial) {
      const i = index++;
      if (!(i in state)) state[i] = initial;
      return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }];
    },
    useRef(initial) { return refs[refIndex++] ??= {current: initial}; },
    useCallback: fn => fn, useSyncExternalStore: (_subscribe, _snapshot, server) => server(),
    useEffect(fn) { if (!mounted) effects.push(fn); },
    useLayoutEffect() {}, Suspense: 'suspense',
    // The native screens are lazy too. Identify the SPEE factory without running it.
    lazy: factory => String(factory).includes('./spee/') ? spee.lazy(factory) : 'lazy-screen',
  };
  vm.runInNewContext(source, {...globals, exports, require(name) {
    if (name === 'react') return react;
    if (name === 'react-dom') return {flushSync: fn => fn()};
    if (name === 'react/jsx-runtime') return {jsx, jsxs: jsx};
    if (name === './useMenuGamepad') return {useMenuGamepad(_root, _enabled, _key, onBack) { back = onBack; }};
    return modules(name);
  }});
  return {
    render(props) {
      index = refIndex = 0;
      const result = exports.default(props);
      mounted = true;
      return result;
    },
    mount() {
      const cleanups = effects.map(effect => effect());
      return () => cleanups.forEach(cleanup => cleanup?.());
    },
    back: () => back(),
  };
}

/** Render the real menu independently, keeping hook state between commands. */
export function renderMenu(props) {
  const ui = component(menu, {window: {location: {hash: ''}}}, name => {
    if (name.endsWith('/mainMenuModesV81')) return {MAIN_MENU_MODE_LABELS_V81: {'the-pit': 'The Pit', 'game-reserve': 'Game Reserve Planet'}};
    return {default: {}};
  });
  const render = () => ui.render(props);
  const find = (key, value = true) => walk(render()).find(node => node.props?.[key] === value);
  const click = (key, value) => {
    const button = find(key, value);
    assert(button && !button.props.disabled, `${key}=${value} available`);
    button.props.onClick({currentTarget: {isConnected: false}});
  };
  return {render, find, click, back: ui.back};
}

function storage(name, entries, io) {
  const values = new Map(entries);
  return {
    values,
    getItem(key) { io.push([name, 'getItem', key]); return values.get(key) ?? null; },
    setItem(key, value) { io.push([name, 'setItem', key]); values.set(key, value); },
    removeItem(key) { io.push([name, 'removeItem', key]); values.delete(key); },
    clear() { io.push([name, 'clear']); values.clear(); },
  };
}

/** One mounted FrontEnd with disposable storage and the native archive refresh. */
export function mountFront(options = {}) {
  const io = [], timers = new Map(), listeners = new Set();
  const counts = {imports: 0, lazy: 0};
  const localStorage = storage('local', options.entries, io), sessionStorage = storage('session', options.entries, io);
  let next = 0;
  const record = name => function (...args) { io.push([name, ...args]); };
  const browser = {
    localStorage, sessionStorage,
    setTimeout(fn, ms) { timers.set(++next, {fn, ms}); return next; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(_type, fn) { listeners.add(fn); }, removeEventListener(_type, fn) { listeners.delete(fn); },
    requestAnimationFrame: record('raf'), setInterval: record('interval'), fetch: record('fetch'),
    indexedDB: {open: record('idb'), deleteDatabase: record('idb')},
    XMLHttpRequest: record('xhr'), Worker: record('worker'), BroadcastChannel: record('channel'),
    Audio: record('audio'), AudioContext: record('audio-context'),
    ...options.globals,
  };
  const catalog = options.catalog ?? {status: 'ready', legacy: 'none', slots: [], activeSlotId: null};
  const slots = new Proxy({CAMPAIGN_SLOT_IDS: [1, 2, 3, 4, 5], loadCampaignSlots() { io.push(['catalog']); return catalog; }, ...options.slots}, {
    get: (target, key) => key in target ? target[key] : record(key),
  });
  const globals = {
    window: browser, ...browser, performance,
    process: {env: {NEXT_PUBLIC_YAUTJA_SPEE: '1'}}, ...options.globals,
  };
  const ui = component(options.defaultBuild ? defaultBuild : front, globals, name => {
    switch (name) {
      case './CampaignMainMenu': return {default: 'menu'};
      case './systems/campaignSlots': return slots;
      case './systems/archiveTransferGuard': return {ARCHIVE_TRANSFER_JOURNAL_KEY: 'yautja-long-hunt.archive-transfer'};
      case './systems/mainMenuModesV81': return {mainMenuBrowserShipContextV81: () => ({}), mainMenuModeAccessV81: () => ({})};
      case './save': return {loadSaveWithStatus() { io.push(['load']); return {loaded: false}; }, defaultSave: record('default-save')};
      case './spee/SpeeMode': counts.imports++; return {default: 'spee-mode'};
      default: return {default: {}};
    }
  }, {lazy: factory => (counts.lazy++, {lazy: factory})});
  const render = () => ui.render({SessionComponent: 'campaign'});
  render();
  const unmount = ui.mount();
  const refresh = [...timers].filter(([, task]) => task.ms === 0);
  assert.equal(refresh.length, 1, 'one pending native archive refresh');
  const [[id, {fn}]] = refresh;
  timers.delete(id);
  fn();
  const menuProps = () => {
    const tree = render();
    assert.equal(tree.type, 'menu');
    assert.equal(tree.props.busy, false);
    return tree.props;
  };
  return {render, menuProps, unmount, io, counts};
}
