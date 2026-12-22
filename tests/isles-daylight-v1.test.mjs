import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {ISLES_DAYLIGHT_V1, islesDaylightEaseV1, islesDaylightWeatherV1, islesSunV1} from "../app/game/isles/islesDaylightV1.ts";

const json = name => JSON.parse(fs.readFileSync(new URL(`../app/game/data/${name}.json`, import.meta.url), "utf8"));
const clock = json("islesFreeHuntV1").clock, types = Object.keys(json("islesLivingWorldV1").weatherTypes);

test("the sun rises in the east, culminates in the south and sets in the west", () => {
  const morning = islesSunV1(7, clock), noon = islesSunV1(12.5, clock), evening = islesSunV1(18, clock);
  assert.ok(morning.x > .8 && evening.x < -.8); assert.ok(Math.abs(noon.x) < .01 && noon.z > 0);
  assert.ok(noon.y > morning.y && noon.y > evening.y); assert.ok(noon.low === 0 && morning.low > .1);
  for (let hour = 0; hour < 24; hour += .25) for (const overview of [false, true]) {
    const s = islesSunV1(hour, clock, overview), degrees = Math.asin(s.y) * 180 / Math.PI;
    assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - 1) < 1e-9);
    assert.ok(degrees >= (overview ? ISLES_DAYLIGHT_V1.sun.lowestOverviewDegrees : ISLES_DAYLIGHT_V1.sun.lowestDegrees) - 1e-9, "shadows stay readable");
    assert.equal(s.up, hour > clock.dawn[0] && hour < clock.dusk[1]);
  }
});

test("every weather of the game has its light, and an unknown one is clear", () => {
  assert.deepEqual(Object.keys(ISLES_DAYLIGHT_V1.weather).sort(), [...types].sort());
  for (const type of types) {
    const w = islesDaylightWeatherV1(type);
    for (const key of ["cover", "gloom", "clear", "wet", "tintShare"]) assert.ok(w[key] >= 0 && w[key] <= 1, `${type}.${key}`);
    assert.ok(w.clear >= .3, `${type}: the hunter always sees beyond arm's length`); assert.match(w.tint, /^#[0-9a-f]{6}$/);
  }
  assert.equal(islesDaylightWeatherV1("inconnu"), ISLES_DAYLIGHT_V1.weather.clair);
});

test("the sky turns with time and never overshoots", () => {
  assert.equal(islesDaylightEaseV1(0), 0); assert.equal(islesDaylightEaseV1(-3), 0);
  assert.ok(islesDaylightEaseV1(1) > .2 && islesDaylightEaseV1(1) < .5 && islesDaylightEaseV1(60) <= 1);
});
