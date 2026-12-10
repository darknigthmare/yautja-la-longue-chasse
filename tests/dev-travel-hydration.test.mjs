import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

test('the real server catalogue preserves every destination and disables controls until hydration', () => {
  const qa = homeworldSceneSsrV78();
  const {DEV_DESTINATIONS} = qa.load('app/dev/destinations.ts');
  const html = qa.render('app/dev/client.tsx', {});
  assert.match(html, /data-dev-interactive="false"/);
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map(match => match[0]);
  const launches = buttons.filter(button => button.includes('data-dev-launch='));
  assert.deepEqual(launches.map(button => button.match(/data-dev-launch="([^"]+)"/)[1]).sort(),
    DEV_DESTINATIONS.map(destination => destination.id).sort());
  assert.ok(launches.every(button => /\bdisabled=""/.test(button)));
  const categories = buttons.filter(button => button.includes('data-dev-category='));
  assert.equal(categories.length, 8);
  assert.ok(categories.every(button => /\bdisabled=""/.test(button)));
  const search = html.match(/<input\b[^>]*data-dev-search=[^>]*>/)?.[0];
  assert.ok(search && /\bdisabled=""/.test(search));
  const nativeStart = html.indexOf('data-dev-native-paths');
  const nativePaths = html.slice(nativeStart, html.indexOf('</details>', nativeStart));
  const nativeButtons = [...nativePaths.matchAll(/<button\b[^>]*>/g)];
  assert.ok(nativeButtons.length > 0);
  assert.ok(nativeButtons.every(match => /\bdisabled=""/.test(match[0])));
  assert.match(html, /href="\/dev\/face-fx"/);
  assert.match(html, /href="\/dev\/vision"/);
});
