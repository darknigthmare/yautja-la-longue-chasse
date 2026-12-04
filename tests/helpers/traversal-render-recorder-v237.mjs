/** Records real Canvas commands. It checks presentation contracts, not rendered pixels or browser interaction. */
export function withTraversalCanvasRecorderV237(run) {
  const previous = { Image: globalThis.Image, DOMMatrix: globalThis.DOMMatrix, document: globalThis.document };
  const canvases = [];
  const clone = value => JSON.parse(JSON.stringify(value));
  const canvas = (width = 1600, height = 900) => {
    const element = { id: canvases.length, width, height, dataset: {}, calls: [] };
    let path = [], dash = [], matrix = [1, 0, 0, 1, 0, 0];
    const stack = [], target = { canvas: element, globalAlpha: 1, lineWidth: 1, strokeStyle: '#000000', fillStyle: '#000000',
      lineCap: 'butt', lineJoin: 'miter', font: '10px sans-serif', textAlign: 'start', lineDashOffset: 0 };
    const stateKeys = Object.keys(target).filter(key => key !== 'canvas');
    const state = () => ({ ...Object.fromEntries(stateKeys.map(key => [key, target[key]])), dash: [...dash], matrix: [...matrix] });
    const record = (kind, args = [], includePath = false) => element.calls.push(clone({ kind, args, state: state(), ...(includePath ? { path } : {}) }));
    const transform = (a, b, c, d, e, f) => {
      const [m, n, o, p, q, r] = matrix;
      matrix = [m * a + o * b, n * a + p * b, m * c + o * d, n * c + p * d, m * e + o * f + q, n * e + p * f + r];
    };
    const gradient = (kind, args) => ({ kind, args, stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); } });
    const methods = {
      save() { stack.push(state()); },
      restore() { const saved = stack.pop(); if (saved) { for (const key of stateKeys) target[key] = saved[key]; dash = saved.dash; matrix = saved.matrix; } },
      beginPath() { path = []; },
      setLineDash(value) { dash = [...value]; }, getLineDash() { return [...dash]; },
      translate(x, y) { transform(1, 0, 0, 1, x, y); }, scale(x, y) { transform(x, 0, 0, y, 0, 0); },
      rotate(angle) { transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0); }, transform,
      setTransform(a, b, c, d, e, f) { matrix = [a, b, c, d, e, f]; },
      resetTransform() { matrix = [1, 0, 0, 1, 0, 0]; },
      createLinearGradient(...args) { return gradient('linear', args); },
      createRadialGradient(...args) { return gradient('radial', args); },
      createPattern() { return { setTransform() {} }; },
      drawImage(source, ...args) { record('drawImage', [source?.src ?? 'canvas:' + source?.id, ...args]); },
      measureText(text) { return { width: text.length * 7 }; },
    };
    for (const kind of ['moveTo', 'lineTo', 'ellipse', 'arc', 'rect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo'])
      methods[kind] = (...args) => path.push({ kind, args, matrix: [...matrix] });
    for (const kind of ['stroke', 'fill', 'clip']) methods[kind] = (...args) => record(kind, args, true);
    for (const kind of ['fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText']) methods[kind] = (...args) => record(kind, args);
    const context = new Proxy(target, { get: (object, key) => key in object ? object[key] : methods[key] ?? (() => {}) });
    element.getContext = () => context; canvases.push(element); return element;
  };
  try {
    globalThis.Image = undefined;
    globalThis.DOMMatrix = class {};
    globalThis.document = { createElement: () => canvas() };
    return run({ canvas, canvases });
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
}

export function recordedPolylineV237(call) {
  if (!call.path?.length || call.path.some(command => command.kind !== 'moveTo' && command.kind !== 'lineTo')) return null;
  return call.path.map(command => {
    const [x, y] = command.args, [a, b, c, d, e, f] = command.matrix;
    return { x: x * a + y * c + e, y: x * b + y * d + f };
  });
}
