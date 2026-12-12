import {Group, Mesh, Vector3, type Material} from "three";
import type {IslesBossAppearanceV1} from "./islesBossAppearanceV1";
import {islesBossCoatV1, islesBossHeadV1, islesBossLimbV1, islesBossPropV1} from "./islesBossCostumesV1";

const down = new Vector3(0, -1, 0);
const ramp = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

/** Two-link inverse kinematics. Both bones use the very same joint. The boot
 * stays on its ground point and the gloved palm stays on its costume prop. */
function chain(upper: Mesh, lower: Mesh, a: number, b: number, pole: Vector3) {
  const axis = new Vector3(), joint = new Vector3(), bend = new Vector3(), direction = new Vector3();
  function align(mesh: Mesh, start: Vector3, end: Vector3, length: number) {
    direction.subVectors(end, start);
    mesh.position.copy(start);
    mesh.scale.y = direction.length() / length;
    mesh.quaternion.setFromUnitVectors(down, direction.normalize());
  }
  return (start: Vector3, end: Vector3) => {
    axis.subVectors(end, start);
    const distance = Math.max(.001, axis.length());
    axis.normalize();
    const along = (a * a - b * b + distance * distance) / (2 * distance);
    bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
    joint.copy(start).addScaledVector(axis, along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    align(upper, start, joint, a); align(lower, joint, end, b);
  };
}

export function createIslesBossRigV1(pose: IslesBossAppearanceV1, material: Material, opticsMaterial: Material) {
  const {phase, id} = pose, kost = id === "kost", old = phase === "old-man", armor = !kost && !old;
  const broken = phase === "broken", long = phase === "thermal" || broken;
  const root = new Group(), chest = new Group(), head = new Group();
  root.name = "isles-fps-" + id; root.userData.phase = phase; root.add(chest); chest.add(head);
  chest.name = "coat"; head.name = "head"; head.position.y = .583;
  islesBossCoatV1(kost, armor, broken).mesh(chest, material, "costume");
  const face = islesBossHeadV1(kost, phase === "gas", armor);
  face.part.mesh(head, material, armor ? "stolen-mask" : kost ? "thermal-visor" : "collector");
  const optics = face.optics?.mesh(head, opticsMaterial, "lenses");
  const prop = islesBossPropV1(phase)?.mesh(chest, material, "prop-" + phase);
  const limbs = [-1, 1].map(side => {
    const parts = islesBossLimbV1(side, kost, armor, broken), suffix = side < 0 ? "-right" : "-left";
    const leg = chain(parts.thigh.mesh(root, material, "thigh" + suffix), parts.shin.mesh(root, material, "shin" + suffix),
      .416, .416, new Vector3(side * .18, 0, 1));
    const arm = chain(parts.upper.mesh(chest, material, "arm" + suffix), parts.lower.mesh(chest, material, "forearm" + suffix),
      .316, .286, new Vector3(side * .63, -1, -.36));
    return {side, arm, leg, hip: new Vector3(), shoulder: new Vector3(side * (armor ? .247 : .213), .451, 0),
      boot: parts.boot.mesh(root, material, "boot" + suffix), hand: parts.hand.mesh(chest, material, "hand" + suffix)};
  });
  const point = new Vector3();

  function update(p: IslesBossAppearanceV1, yaw: number, deadFor: number, reduceMotion: boolean) {
    const time = reduceMotion ? 0 : p.seconds;
    const fall = p.fallen ? reduceMotion ? 1 : ramp(deadFor / .48) : 0;
    const kneel = old ? reduceMotion ? 1 : ramp(p.phaseSeconds / .61) : 0;
    const step = p.walking ? Math.sin(p.stride / 1.48 * 2 * Math.PI) : 0;
    const lift = p.walking ? Math.cos(p.stride / 1.48 * 2 * Math.PI) : 0;
    const breathe = Math.sin(time * (p.gas ? 4.7 : old ? 3.3 : 2.45));
    const react = reduceMotion ? 0 : Math.sin(p.flinch * Math.PI);
    const action = reduceMotion ? 0 : Math.sin(p.gesture * Math.PI);
    // Keep the last actual heading when sight breaks, including for the choice.
    root.rotation.set(0, (p.heading ?? yaw) - yaw, fall * (Math.PI / 2 - .03), "YXZ");
    root.position.set(.82 * fall * Math.cos(root.rotation.y), fall * .275, -.82 * fall * Math.sin(root.rotation.y));
    const height = .872 + .014 * Math.abs(lift) - .349 * kneel - .029 * react;
    chest.position.set(step * .021, height, 0);
    chest.rotation.set(.075 + .24 * kneel + .016 * breathe - .21 * react, .074 * step, .04 * step + .055 * react);
    head.rotation.set(-.127 + .075 * kneel - .023 * breathe, p.sees || old || p.fallen ? 0 : .34 * Math.sin(time * .82), react * .14);
    if (optics) optics.visible = !p.fallen;
    if (prop) {
      prop.visible = !p.fallen && (phase !== "hunter" || p.shoulder);
      const short = p.action === "fusil-a-pompe";
      if (phase === "hunter") {
        prop.position.set(.248, .654, -.002);
        prop.rotation.set(-.073 - action * .14, p.sees ? -.14 : .18, 0);
      } else if (long) {
        prop.position.set(-.113, .303 + .026 * breathe + .016 * action, .241 - .044 * action);
        prop.rotation.set((p.sees ? -.086 : .23) - action * (short ? .31 : .15), p.sees ? .37 : .84, -.071);
      } else if (phase === "gas") {
        prop.position.set(-.119, .337 + .021 * breathe + .057 * action, .46 - .04 * action);
        prop.rotation.set(-.065 - .26 * action, .21, .03);
      } else {
        prop.position.set(-.319 + .302 * action, .195 + .106 * action, .231 + .243 * action);
        prop.rotation.set(.21 + action * .8, -.14, .44 + action * 1.1);
      }
    }
    for (const {side, hip, shoulder, leg, arm, boot, hand} of limbs) {
      const travel = side * step, raised = Math.max(0, side * lift);
      hip.set(side * .098 + step * .021, height, 0);
      boot.position.set(side * (.172 + .023 * kneel), .09 + raised * .096 + .091 * kneel, side * (.091 - .065 * kneel) + travel * .211 - .315 * kneel);
      boot.rotation.set(.18 * raised + .56 * kneel, side * .128, 0);
      leg(hip, boot.position);
      if (prop?.visible && phase !== "hunter" && side === -1) {
        hand.position.copy(prop.position); hand.rotation.copy(prop.rotation);
      } else if (prop?.visible && (long || phase === "gas")) {
        if (long) point.set(.006, .004, .237);
        else point.set(.054, -.034, -.021);
        hand.position.copy(point.applyQuaternion(prop.quaternion)).add(prop.position);
        hand.rotation.copy(prop.rotation);
      } else {
        hand.position.set(side * (.238 + .063 * fall), -.041 + kneel * .052 + fall * .18 + (side < 0 && armor ? .119 : 0),
          .164 + (kost || side < 0 && armor ? .15 : .022) + kneel * .149 - travel * .118);
        hand.rotation.set(0, side * .35, side * -.18);
      }
      if (fall && side < 0) hand.position.lerp(point.set(-.054, .187, .409), fall);
      arm(shoulder, hand.position);
    }
  }
  return {root, update, phase, id};
}
