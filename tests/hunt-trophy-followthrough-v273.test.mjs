import assert from 'node:assert/strict';
import test from 'node:test';
import { drawArticulatedTrophyV270, HUMAN_SKULL_ART_V270 } from '../app/game/systems/huntRitualPresentationV270.ts';

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-8, `${message ?? 'coordinates'}: ${a} / ${b}`);
const head = { id: 'registered-human-head' }, spine = { id: 'registered-spine' };
function render(input) {
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack = [], draws = [];
  const multiply = ([a, b, c, d, e, f]) => {
    const [A, B, C, D, E, F] = matrix;
    matrix = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d,
      A * e + C * f + E, B * e + D * f + F];
  };
  const context = {
    save() { stack.push([...matrix]); },
    restore() { matrix = stack.pop(); },
    translate(x, y) { multiply([1, 0, 0, 1, x, y]); },
    rotate(a) { multiply([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    scale(x, y) { multiply([x, 0, 0, y, 0, 0]); },
    drawImage(image, ...args) { draws.push({ image, args, matrix: [...matrix] }); },
  };
  const actualInput = { anchor: { x: 340, y: 180 }, size: 96, elapsed: .6, progress: .5,
    facing: 1, rotation: .55, partId: 'skull-and-spine', skullSource: HUMAN_SKULL_ART_V270.source,
    neckSource: HUMAN_SKULL_ART_V270.neckSource, ...input };
  assert.equal(drawArticulatedTrophyV270(context, { skull: head, spine }, actualInput), true);
  assert.deepEqual(matrix, [1, 0, 0, 1, 0, 0], 'all drawing transforms restored');
  assert.equal(stack.length, 0);
  return { draws, input: actualInput };
}
const point = (draw, x, y) => ({
  x: draw.matrix[0] * x + draw.matrix[2] * y + draw.matrix[4],
  y: draw.matrix[1] * x + draw.matrix[3] * y + draw.matrix[5],
});
function chain(rendered) {
  return rendered.draws.filter(draw => draw.image === spine).map(draw => ({
    start: point(draw, 0, 0), end: point(draw, 0, draw.args[7] - .6),
    source: draw.args.slice(0, 4),
  }));
}
function neck(rendered) {
  const draw = rendered.draws.find(entry => entry.image === head);
  const [sx, sy, sw, sh, dx, dy, dw, dh] = draw.args;
  return point(draw, dx + (rendered.input.neckSource.x - sx) / sw * dw,
    dy + (rendered.input.neckSource.y - sy) / sh * dh);
}

test('tilting the held skull leaves distal vertebrae hanging toward world gravity', () => {
  for (const facing of [-1, 1]) {
    const rendered = render({ facing, rotation: facing * .55, reducedMotion: true });
    const links = chain(rendered), first = links[0], last = links.at(-1);
    const firstAngle = Math.atan2(-(first.end.x - first.start.x), first.end.y - first.start.y);
    const lastAngle = Math.atan2(-(last.end.x - last.start.x), last.end.y - last.start.y);
    near(firstAngle, facing * .55, 'neck takes held head rotation');
    assert.ok(Math.abs(lastAngle) < .1, `distal spine returns to vertical, got ${lastAngle}`);
    assert.ok(links.every(link => link.end.y > link.start.y), 'no upward vertebrae');
  }
});

test('both facings mirror the complete moving chain exactly once', () => {
  for (const elapsed of [.13, .57, 1.07]) {
    const right = chain(render({ facing: 1, rotation: .55, elapsed }));
    const left = chain(render({ facing: -1, rotation: -.55, elapsed }));
    for (let i = 0; i < right.length; i++) for (const key of ['start', 'end']) {
      near(left[i][key].x, 680 - right[i][key].x, `${key} x segment ${i}`);
      near(left[i][key].y, right[i][key].y, `${key} y segment ${i}`);
    }
  }
});

test('the painted chain starts at the real skull neck and never stretches or detaches', () => {
  for (const facing of [-1, 1]) for (const rotation of [-.65, 0, .65]) for (const elapsed of [.2, 1.1]) {
    const rendered = render({ facing, rotation, elapsed });
    const links = chain(rendered), attachment = neck(rendered);
    assert.equal(links.length, 8);
    near(links[0].start.x, attachment.x, 'real neck x');
    near(links[0].start.y, attachment.y, 'real neck y');
    let length = 0;
    links.forEach((link, index) => {
      const segmentLength = Math.hypot(link.end.x - link.start.x, link.end.y - link.start.y);
      near(segmentLength, rendered.input.size * .66 / 8, 'fixed segment length');
      length += segmentLength;
      if (index + 1 < links.length) {
        near(link.end.x, links[index + 1].start.x, 'connected x');
        near(link.end.y, links[index + 1].start.y, 'connected y');
      }
      assert.deepEqual(link.source, [65, 210 + index * 115 / 8, 42, 115 / 8], 'exact registered sprite slice');
    });
    near(length, rendered.input.size * .66, 'total spine length');
    const skull = rendered.draws.find(draw => draw.image === head);
    assert.deepEqual(skull.args.slice(0, 4), Object.values(HUMAN_SKULL_ART_V270.source));
  }
});

test('pause is stable and reduced motion has no time-dependent spine movement', () => {
  assert.deepEqual(render({ elapsed: .75 }).draws, render({ elapsed: .75 }).draws);
  assert.notDeepEqual(render({ elapsed: .75 }).draws, render({ elapsed: 1.15 }).draws);
  for (const facing of [-1, 1]) {
    assert.deepEqual(render({ facing, reducedMotion: true, elapsed: 0 }).draws,
      render({ facing, reducedMotion: true, elapsed: 500 }).draws);
    const quiet = chain(render({ facing, rotation: 0, reducedMotion: true }));
    for (const link of quiet) near(link.start.x, quiet[0].start.x, 'neutral quiet spine remains vertical');
  }
});
