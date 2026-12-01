import test from 'node:test';
import assert from 'node:assert/strict';
import { MASK_OPTIONS } from '../app/game/hunterLookOptions.ts';
import { EQUIPPABLE_BIOMASK_EDITIONS } from '../app/game/biomaskEditions.ts';
import { hunterBodyPartPath, hunterMaskRigPlacement } from '../app/game/hunterVisuals.ts';
import socket from '../app/game/data/biomaskSocket.json' with { type: 'json' };

test('every wearable and its laser housing use the measured eye socket of both head families', () => {
  const [cx, cy] = socket.reference.classic;
  for (const { id } of MASK_OPTIONS.filter(item => item.id)) {
    const base = hunterMaskRigPlacement(id, 'classic', 'reference');
    assert.ok(socket.emitters[id], id);
    for (const [style, sockets] of [['reference', socket.reference], ['legacy-clan', socket.clan]]) {
      for (const [morph, [x, y, scale]] of Object.entries(sockets)) {
        const draw = hunterMaskRigPlacement(id, morph, style);
        assert.ok(Math.abs(draw.x - (x + (base.x - cx) * scale)) < 1e-8, id);
        assert.ok(Math.abs(draw.y - (y + (base.y - cy) * scale)) < 1e-8, id);
        assert.ok(Math.abs(draw.width / base.width - scale) < 1e-8, id);
        assert.ok(Math.abs(draw.height / base.height - scale) < 1e-8, id);
      }
    }
  }
});

test('full shells fold the mandibles and open visors keep the uncovered head', () => {
  for (const edition of EQUIPPABLE_BIOMASK_EDITIONS) {
    for (const style of ['reference','legacy-clan']) {
      const bare = hunterBodyPartPath('feral','head',style);
      const worn = hunterBodyPartPath('feral','head',style,edition.key);
      assert.equal(worn === bare, Boolean(edition.openMandibles), edition.key);
    }
  }
  assert.equal(hunterBodyPartPath('classic','head','reference','feral'), hunterBodyPartPath('classic','head'));
});
