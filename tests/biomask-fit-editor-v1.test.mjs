import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const bundle = await build({
  stdin: { resolveDir: new URL('../', import.meta.url).pathname, loader: 'ts', contents: `
    export { default as Editor } from './app/game/BiomaskFitEditorV1';
    export { DEFAULT_BIOMASK_FIT_V1, nativeBiomaskFitKeyV1 } from './app/game/biomaskFitProfilesV1';
  ` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, write: false, logLevel: 'silent',
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const { Editor, DEFAULT_BIOMASK_FIT_V1, nativeBiomaskFitKeyV1 } = loaded.exports;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

function render(scaleX, scaleY) {
  const appearance = {
    presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: 'jungle',
    skinId: 'ochre-mottle', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic',
    armorTintId: 'bronze', trophyAdornmentId: 'none', laserColorId: 'crimson',
    biomaskFitsV1: { [nativeBiomaskFitKeyV1('jungle', 'classic')]: { ...DEFAULT_BIOMASK_FIT_V1, scaleX, scaleY } },
  };
  const before = structuredClone(appearance);
  const html = renderToStaticMarkup(createElement(Editor, { appearance,
    onChange: () => assert.fail('Rendering a bound must not change the stored proportions.') }));
  assert.deepEqual(appearance, before);
  return html;
}

function input(html, field, kind = 'control') {
  const result = [...html.matchAll(/<input\b[^>]*>/g)].map(match => match[0])
    .find(tag => tag.includes(`data-biomask-fit-${kind}="${field}"`));
  assert.ok(result, `${field} ${kind} input exists`);
  return result;
}
const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

test('equal dimensions retain the full 50–150 percent general size range', () => {
  for (const scale of [.5, .875, 1, 1.173, 1.5]) {
    const html = render(scale, scale);
    for (const kind of ['control', 'value']) {
      const tag = input(html, 'size', kind);
      near(Number(attribute(tag, 'min')), 50);
      near(Number(attribute(tag, 'max')), 150);
      assert.doesNotMatch(tag, /\bdisabled=/);
    }
    assert.match(html, /Plage possible en conservant les proportions : 50 à 150 %/);
  }
});

test('the real editor exposes only sizes that preserve the current ratio within both scale limits', () => {
  for (const [scaleX, scaleY] of [[1.2, .6], [.6, 1.2], [1.1, .95], [1.5, 1.2], [.7, .5]]) {
    const html = render(scaleX, scaleY);
    const range = input(html, 'size');
    const number = input(html, 'size', 'value');
    const min = Number(attribute(range, 'min')), max = Number(attribute(range, 'max'));
    assert.ok(min > 50 && max < 150);
    assert.equal(attribute(number, 'min'), attribute(range, 'min'));
    assert.equal(attribute(number, 'max'), attribute(range, 'max'));
    assert.equal(attribute(range, 'step'), 'any', 'Fractional ratio bounds must remain reachable by the slider.');
    for (const [size, edge] of [[min, .5], [max, 1.5]]) {
      const factor = size / (Math.sqrt(scaleX * scaleY) * 100);
      const x = scaleX * factor, y = scaleY * factor;
      assert.ok(x >= .5 - 1e-9 && y >= .5 - 1e-9 && x <= 1.5 + 1e-9 && y <= 1.5 + 1e-9);
      near(x / y, scaleX / scaleY);
      assert.ok(Math.min(Math.abs(x - edge), Math.abs(y - edge)) < 1e-9,
        'Each endpoint reaches one actual dimension limit.');
    }
    for (const size of [min - .01, max + .01]) {
      const factor = size / (Math.sqrt(scaleX * scaleY) * 100);
      assert.ok([scaleX * factor, scaleY * factor].some(value => value < .5 || value > 1.5),
        'Expanding the displayed interval would again advertise an impossible size.');
    }
  }
});

test('opposite dimension limits disable only general size and explain how to release it', () => {
  for (const [scaleX, scaleY] of [[1.5, .5], [.5, 1.5]]) {
    const html = render(scaleX, scaleY);
    for (const kind of ['control', 'value']) {
      const tag = input(html, 'size', kind);
      near(Number(attribute(tag, 'min')), Math.sqrt(.75) * 100);
      assert.equal(attribute(tag, 'min'), attribute(tag, 'max'));
      assert.match(tag, /\bdisabled=""/);
      const description = attribute(tag, 'aria-describedby');
      assert.ok(description && html.includes(`id="${description}"`));
    }
    for (const field of ['scaleX', 'scaleY', 'offsetX']) {
      assert.doesNotMatch(input(html, field), /\bdisabled=/, `${field} remains independently editable`);
    }
    assert.match(html, /Taille fixe à 86,6 %/);
    assert.match(html, /Décoche « Conserver les proportions », puis ajuste la largeur ou la hauteur/);
  }
});

test('fractional endpoints keep the displayed numeric size inside its real bounds', () => {
  for (const [scaleX, scaleY] of [[1, .5], [1.5, .75], [.5, 1], [.75, 1.5]]) {
    const tag = input(render(scaleX, scaleY), 'size', 'value');
    const value = Number(attribute(tag, 'value'));
    const min = Number(attribute(tag, 'min')), max = Number(attribute(tag, 'max'));
    assert.ok(value >= min && value <= max,
      'Rounding a bound to two decimals must not introduce rangeOverflow or rangeUnderflow.');
    assert.equal(attribute(tag, 'step'), 'any',
      'A preserved ratio can yield a fractional size unrelated to a one-percent step.');
  }
});
