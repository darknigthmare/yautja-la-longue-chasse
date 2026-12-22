import {IslesBossSculptV1 as Sculpt} from "./islesBossSculptV1";
import type {IslesBossPhaseLookV1} from "./islesBossAppearanceV1";

const black = "#191d20", cloth = "#41464a", metal = "#8c9290", leather = "#503e36", gold = "#c9b27a", wine = "#962f3f";
const iron = "#585c60", brass = "#9c7846", ivory = "#ede6d7", hair = "#3b221e";

export function islesBossHeadV1(kost: boolean, gas: boolean, masked: boolean) {
  const part = new Sculpt(), optics = new Sculpt(), skin = kost ? "#c98f72" : "#c79880";
  // A brow, jaw, nose and ears underneath the removable mask.
  part.shell(skin, 0, 0, [[-.016, .043, .048, .052], [.019, .073, .081, .025], [.08, .089, .097, .01],
    [.155, .091, .099], [.208, .068, .075], [.225, .03, .04]], 14);
  for (const s of [-1, 1]) {
    part.oval(skin, s * .086, .08, 0, .018, .035, .024);
    if (!masked) {
      part.trim(kost ? hair : "#d9cdb6", [s * .012, .114, .102], [s * .067, .129, .077], .009, .006);
      part.oval("#553832", s * .039, .094, .097, .023, .009, .01);
      part.oval(ivory, s * .039, .096, .101, .016, .005, .006);
      part.oval(black, s * .039, .096, .106, .005, .005, .003);
      part.trim("#8f6350", [s * .02, .057, .104], [s * .038, .025, .097], .0025);
    }
  }
  part.shell(skin, 0, .102, [[.057, .016, .013, .008], [.068, .019, .022, .012], [.117, .011, .008]]);
  part.trim("#713b34", [-.025, .031, .104], [.025, .031, .104], .004);
  if (kost) {
    // Swept copper hair, a short tied braid and a solid tactical headset.
    part.shell(hair, 0, -.006, [[.142, .101, .108], [.171, .105, .121], [.206, .084, .107], [.236, .035, .043]]);
    for (let i = -2; i <= 2; i++) part.trim("#633e31", [i * .027, .159, .118 - Math.abs(i) * .014],
      [i * .023, .225, .047 - Math.abs(i) * .016], .004);
    part.oval("#61382b", 0, .159, -.112, .065, .061, .055);
    for (let i = 0; i < 4; i++) part.oval(i % 2 ? hair : "#603a30", (i % 2 - .5) * .023, .123 - i * .041, -.148, .029, .039, .028);
    for (const s of [-1, 1]) {
      part.trim("#784837", [s * .071, .164, .071], [s * .091, .154, -.086], .021, .014);
      part.plate(black, s * .097, .09, -.005, .041, .095, .088);
      part.plate(wine, s * .113, .09, -.005, .018, .06, .058);
    }
    part.plate(black, 0, .146, .094, .19, .026, .037);
    part.trim(iron, [-.086, .13, .093], [-.055, .103, .134], .019);
    part.trim(black, [-.043, .097, .098], [-.043, .097, .155], .047, .039);
    part.trim(metal, [-.043, .097, .147], [-.043, .097, .164], .037);
    optics.trim("#ff472a", [-.043, .097, .164], [-.043, .097, .17], .028);
    optics.oval("#fff2bd", -.05, .106, .173, .01, .01, .004);
    if (gas) {
      part.shell(black, 0, .088, [[-.019, .039, .044], [.035, .081, .062], [.081, .025, .039]], -1);
      for (const s of [-1, 1]) {
        part.trim(iron, [s * .045, .023, .119], [s * .088, .007, .149], .034, .032);
        part.trim(wine, [s * .076, .012, .142], [s * .095, .005, .153], .031);
        part.trim(black, [s * .094, .006, .153], [s * .098, .004, .156], .02);
      }
    }
  } else if (masked) {
    // Hale's stolen, ridged bronze faceplate over a sealed dark hood.
    part.oval(black, 0, .092, -.003, .13, .149, .136);
    part.shell(brass, 0, .024, [[-.034, .049, .095, .04], [.045, .089, .133], [.114, .134, .137],
      [.182, .126, .124, -.016], [.242, .08, .072, -.03]], 14);
    part.plate(black, 0, .097, .138, .191, .055, .026);
    for (const s of [-1, 1]) {
      part.trim(gold, [s * .012, .114, .158], [s * .12, .148, .092], .018, .027);
      part.trim(gold, [s * .036, .01, .148], [s * .117, .086, .097], .019, .025);
      part.trim(iron, [s * .023, .142, .165], [s * .043, .219, .103], .009);
      part.trim(gold, [s * .071, .148, .135], [s * .086, .185, .091], .006);
      part.oval(black, s * .092, .053, .118, .009, .009, .008);
      optics.trim("#efb855", [s * .021, .088, .153], [s * .078, .104, .149], .007, .01);
      for (let i = 0; i < 3; i++) part.trim(black, [s * (.105 + i * .008), .13, -.064 + i * .021],
        [s * (.15 + i * .01), -.016, -.087 + i * .023], .011);
    }
    part.plate(iron, 0, .023, .151, .077, .103, .042);
    for (let i = 0; i < 4; i++) part.plate(black, 0, -.006 + i * .017, .174, .058, .009, .01);
  } else {
    // The elderly collector keeps his own face beneath the exosuit.
    part.oval("#c6c1b6", 0, .127, -.052, .1, .092, .068);
    for (const s of [-1, 1]) {
      part.oval(ivory, s * .08, .142, -.019, .024, .061, .063);
      part.trim("#b7ad9c", [s * .081, .071, .046], [s * .051, -.012, .081], .014, .029);
      part.trim(ivory, [s * .003, .046, .111], [s * .039, .034, .103], .008, .015);
    }
    part.shell("#bdb6a6", 0, .074, [[-.056, .025, .021], [-.019, .058, .046], [.022, .052, .035]]);
    for (let i = 0; i < 3; i++) part.trim("#a57863", [-.034, .14 + i * .012, .09], [.034, .14 + i * .012, .09], .002);
  }
  return {part, optics: kost || masked ? optics : undefined};
}

export function islesBossCoatV1(kost: boolean, armored: boolean, broken: boolean) {
  const part = new Sculpt(), accent = kost ? wine : armored ? brass : "#52616b";
  part.shell(kost ? "#393e42" : "#44505b", 0, 0, [[-.045, .166, .114], [.14, .147, .098], [.28, .172, .122],
    [.411, .222, .137], [.489, .201, .105], [.534, .076, .089]], 14);
  part.shell(black, 0, 0, [[.485, .105, .096], [.527, .109, .1], [.575, .085, .081]]);
  part.shell(leather, 0, 0, [[.56, .07, .065], [.628, .061, .062]]);
  part.shell(black, 0, 0, [[.028, .186, .126], [.111, .183, .124]]);
  part.plate(armored ? gold : metal, 0, .071, .128, .082, .067, .024);
  part.plate(black, 0, .071, .14, .052, .04, .012);
  for (let i = 0; i < 4; i++) part.plate(i % 2 ? cloth : iron, 0, .15 + i * .032, .106 + i * .006, .226 + i * .013, .04, .052);
  for (const s of [-1, 1]) {
    part.plate(leather, s * .154, .072, .077, .091, .121, .106);
    part.plate(iron, s * .154, .104, .134, .085, .034, .021);
    part.plate(brass, s * .154, .095, .145, .017, .018, .01);
    part.trim(black, [s * .115, .127, .104], [s * .162, .475, .083], .031);
    part.trim(accent, [s * .111, .148, .117], [s * .158, .482, .092], .021);
    part.trim(accent, [s * .096, .168, -.12], [s * .164, .464, -.093], .032);
    if (armored) {
      part.plate(broken && s === 1 ? iron : brass, s * .09, .388, .119, .178, .172, .092);
      part.trim(black, [s * .01, .467, .168], [s * .161, .467, .168], .006);
      for (let i = 0; i < 3; i++) part.oval(iron, s * .146, .325 + i * .06, .166, .009, .009, .007);
      for (let i = 0; i < 3; i++) part.trim(i === 0 ? gold : iron, [s * .015, .319 + i * .04, .167], [s * .166, .37 + i * .04, .147], .013);
      part.plate(iron, s * .143, .372, -.116, .092, .294, .105);
      if (broken && s === 1) {
        part.trim(black, [.162, .462, .173], [.094, .41, .177], .009);
        part.trim(black, [.094, .41, .177], [.131, .332, .175], .007);
      }
    }
    if (!kost) for (let i = 0; i < 5; i++) part.oval(i % 2 ? "#998f80" : "#beb3a0", s * (.056 + i * .027),
      .505 + Math.sin(i) * .013, -.02 + i * .016, .049, .038, .096);
  }
  if (kost) {
    part.plate(wine, 0, .371, .122, .278, .185, .091);
    for (const s of [-1, 1]) {
      part.trim(iron, [s * .12, .287, .14], [s * .14, .462, .127], .013);
      part.trim(black, [s * .128, .457, .116], [s * .116, .532, .008], .018);
      part.plate(metal, s * .135, .423, .158, .022, .028, .016);
    }
    part.plate("#5b2330", 0, .37, .168, .225, .135, .032);
    for (let i = 0; i < 5; i++) {
      part.plate(black, (i - 2) * .049, .329, .189, .041, .093, .032);
      part.plate(iron, (i - 2) * .049, .351, .205, .036, .023, .01);
    }
    for (let i = 0; i < 3; i++) part.plate(ivory, -.065, .394 + .012 * i, .189, .048 - i * .012, .007, .009);
    part.plate(wine, 0, .349, -.138, .237, .25, .079);
  }
  if (armored || kost) {
    part.plate(black, 0, .341, -.174, .139, .244, .083);
    for (let i = 0; i < 5; i++) part.plate(iron, 0, .276 + i * .031, -.218, .103, .017, .014);
  }
  return part;
}

/** One side of the articulated costume. Local -Y runs along the limb. */
export function islesBossLimbV1(side: number, kost: boolean, armored: boolean, broken: boolean) {
  const thigh = new Sculpt(), shin = new Sculpt(), boot = new Sculpt(), upper = new Sculpt(), lower = new Sculpt(), hand = new Sculpt();
  const accent = kost ? wine : armored ? brass : cloth;
  thigh.shell(cloth, 0, 0, [[-.419, .069, .067], [-.335, .086, .083], [-.13, .113, .11], [.038, .088, .093]]);
  thigh.trim(iron, [side * .045, -.128, .102], [side * .03, -.351, .083], .007);
  thigh.plate(iron, 0, -.164, .106, .115, .034, .022);
  thigh.shell(black, 0, 0, [[-.291, .099, .093], [-.249, .103, .098]]);
  thigh.plate(armored ? brass : "#4d4a47", side * .098, -.192, .003, .054, .175, .149);
  thigh.plate(iron, side * .111, -.135, .003, .044, .053, .145);
  shin.shell(black, 0, 0, [[-.429, .06, .063], [-.312, .073, .076], [-.111, .097, .084], [.03, .074, .076]]);
  shin.plate(iron, 0, -.17, .049, .135, .24, .099);
  shin.oval(accent, 0, -.006, .062, .087, .089, .07);
  shin.plate(black, 0, -.006, .128, .093, .045, .023);
  shin.plate(metal, 0, -.011, .129, .066, .024, .018);
  for (let i = 0; i < 3; i++) shin.plate(armored ? gold : cloth, 0, -.148 - i * .052, .102, .109, .019, .013);
  boot.shell(black, 0, .043, [[-.09, .079, .148], [-.052, .083, .149], [.012, .075, .138],
    [.088, .067, .075, -.048]], -1);
  boot.plate(iron, 0, -.031, .152, .14, .052, .078);
  for (let i = 0; i < 3; i++) boot.plate(leather, 0, .052 - .016 * i, .076 + .02 * i, .102, .014, .024);
  upper.shell(cloth, 0, 0, [[-.326, .065, .063], [-.12, .085, .08], [.018, .084, .083]]);
  upper.oval(armored ? iron : accent, 0, -.032, 0, armored ? .128 : .104, armored ? .137 : .107, armored ? .149 : .102);
  if (armored && !(broken && side === 1)) {
    upper.shell(brass, 0, 0, [[-.079, .14, .148], [.056, .133, .143], [.105, .092, .094]], 10);
    upper.shell(gold, 0, 0, [[-.074, .142, .15], [-.05, .144, .15]], 10);
  }
  if (kost || armored) {
    const radius = armored ? .145 : .102;
    upper.plate(iron, 0, -.021, radius, .085, .087, .02);
    upper.plate(black, 0, -.021, radius + .01, .064, .06, .018);
    for (let i = 0; i < 3; i++) upper.plate(armored ? gold : wine, 0, -.041 + i * .018, radius + .021, .049 - i * .01, .01, .009);
    upper.shell(black, 0, 0, [[-.13, .091, .093], [-.108, .094, .095]]);
  }
  upper.shell(black, 0, 0, [[-.231, .082, .08], [-.189, .086, .082]]);
  lower.shell(iron, 0, 0, [[-.29, .052, .049], [-.25, .059, .062], [-.093, .081, .076], [.043, .063, .061]]);
  lower.plate(accent, side * .046, -.139, .021, .067, .17, .093);
  for (let i = 0; i < 3; i++) lower.shell(i === 1 ? leather : black, 0, 0, [[-.26 + i * .034, .07, .07], [-.237 + i * .034, .07, .07]]);
  hand.oval(black, 0, 0, 0, .055, .064, .063);
  for (let i = 0; i < 4; i++) hand.oval(armored ? brass : "#574b41", 0, -.036 + i * .023, .041, .043, .013, .027);
  hand.oval(leather, -side * .035, .027, .016, .024, .026, .041);
  return {thigh, shin, boot, upper, lower, hand};
}

export function islesBossPropV1(phase: IslesBossPhaseLookV1) {
  const prop = new Sculpt();
  if (phase === "old-man") return;
  if (phase === "hunter") {
    prop.plate(iron, 0, -.09, -.098, .09, .244, .115);
    prop.plate(black, -.018, -.117, .045, .117, .087, .084);
    prop.trim(black, [0, 0, -.207], [0, 0, .207], .105, .065);
    for (let i = 0; i < 5; i++) prop.trim(i % 2 ? brass : iron, [0, 0, -.177 + .058 * i], [0, 0, -.133 + .058 * i], .112 - i * .008);
    prop.trim(gold, [0, 0, .143], [0, 0, .208], .079);
    prop.trim(black, [0, 0, .208], [0, 0, .212], .055);
    prop.trim("#48c5e1", [0, 0, .213], [0, 0, .218], .037);
  } else if (phase === "knife") {
    prop.plate(leather, 0, 0, 0, .034, .162, .036);
    prop.plate(iron, 0, .082, 0, .043, .017, .092);
    prop.shell("#d5d9d4", 0, 0, [[.087, .009, .024], [.215, .007, .021], [.284, .002, .002, .021]], -1);
  } else {
    const compact = phase === "gas", shade = phase === "broken" ? leather : iron;
    prop.plate(black, 0, .047, compact ? .051 : .076, .065, .091, compact ? .203 : .417);
    prop.plate(shade, 0, .071, compact ? .057 : .145, .069, .045, compact ? .199 : .392);
    if (!compact) {
      prop.plate(shade, 0, .021, -.158, .063, .101, .147);
      prop.plate(black, 0, -.031, .083, .053, .118, .068);
      prop.trim(black, [0, .055, .304], [0, .055, .549], .034, .026);
      for (let i = 0; i < 4; i++) prop.plate(metal, 0, .047, .172 + .033 * i, .075, .084, .019);
    }
  }
  return prop;
}
