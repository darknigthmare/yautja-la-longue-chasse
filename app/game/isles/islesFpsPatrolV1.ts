/** Eye-level views of the Isles' unmodelled patrols. Actors keep their native
 * position, facing, visibility, role colour, thermal response and lifetime. */
import {
  Color, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader,
  type Group, type Object3D, type Texture,
} from "three";
import {fpsEnemyCellV1, fpsEnemyPivotV1, fpsEnemySheetV1} from "../fps/fpsEnemyFacingV1";
import type {IslesViewEntityV1} from "./islesSceneV1";
import type {IslesResourceScopeV270} from "./islesRenderResourcesV270";

// People without a GLB spec carry their type as model ID. Never derive a
// soldier from colour alone: it would turn civilians and named bosses into
// patrols. Keep crime factions, special characters and actual GLBs distinct.
const UNIFORMED = new Set(["militaire", "milice", "policier", "garde-prive", "gardien-prison", "vigile", "douanier"]);

export function islesPatrolTypeV1(entity: IslesViewEntityV1) {
  return entity.kind === "human" ? !entity.model && /^h\d+$/.test(entity.id)
    : entity.kind === "npc" && !!entity.model && UNIFORMED.has(entity.model);
}

type PatrolMesh = Mesh<PlaneGeometry, MeshLambertMaterial>;
export interface IslesFpsPatrolV1 {
  body: Group;
  mesh?: PatrolMesh;
  x: number;
  z: number;
  seconds: number;
  stride: number;
  step: 0 | 1 | 2;
}

export function islesPatrolStateV1(entity: IslesViewEntityV1, body: Group): IslesFpsPatrolV1 {
  return {body, x: entity.x, z: entity.z, seconds: -1, stride: 0, step: 0};
}

// Reverse Hunt humans have no animation flags. Measure displacement between
// simulation ticks, so pausing, zooming and rotating cannot advance a footstep.
function trackStep(actor: IslesFpsPatrolV1, entity: IslesViewEntityV1, seconds: number) {
  if (seconds === actor.seconds) return;
  const travel = Math.hypot(entity.x - actor.x, entity.z - actor.z);
  const walking = seconds > actor.seconds && travel > 0.0001 && travel < 2;
  actor.x = entity.x; actor.z = entity.z; actor.seconds = seconds;
  if (!walking) { actor.step = 0; actor.stride = 0; return; }
  actor.stride = (actor.stride + travel) % 1.24;
  actor.step = actor.stride < 0.62 ? 1 : 2;
}

// The original buildHuman volume spans the ground up to y=1.71. The torso
// bears its role colour. Keep both that height and the feet fixed per crop.
const HEIGHT = 1.71;
function makeMesh(map: Texture, entity: IslesViewEntityV1,
  light: (material: MeshLambertMaterial, actor: IslesViewEntityV1) => MeshLambertMaterial): PatrolMesh {
  const shape = new PlaneGeometry(1, 1, 1, 8);
  // Tilt only the lighting normal toward the sky. A vertical card otherwise
  // goes completely dark with its back to the sun, unlike a rounded torso.
  const normals = shape.getAttribute("normal");
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 0.6, 0.8);
  const role = new Color(entity.color ?? "#ffffff");
  role.multiplyScalar(1 / Math.max(0.08, role.r, role.g, role.b));
  const colors: number[] = [];
  for (let row = 0; row <= 8; row++) {
    const coat = new Color(0xffffff).lerp(role, row === 2 || row === 3 ? 0.76 : row === 4 ? 0.4 : 0);
    colors.push(coat.r, coat.g, coat.b, coat.r, coat.g, coat.b);
  }
  shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const material = light(new MeshLambertMaterial({map, vertexColors: true, alphaTest: 0.25, shadowSide: DoubleSide}), entity);
  // The illustration already includes painted self-shadow. Compensate for
  // the extra Lambert attenuation while keeping night and cast shadows.
  material.color.setScalar(1.48);
  const mesh = new Mesh(shape, material);
  mesh.name = "isles-fps-patrol"; mesh.position.y = HEIGHT / 2;
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

type Frame = {x: number; y: number; width: number; height: number};
function useFrame(mesh: PatrolMesh, source: {width: number; height: number}, rect: Frame, index: number, mirror: boolean) {
  if (mesh.userData.frame === index && mesh.userData.mirror === mirror) return;
  const position = mesh.geometry.getAttribute("position"), uv = mesh.geometry.getAttribute("uv");
  // Sample only down to the actual sole. The padded border must not
  // suspend the guard above the plane of the real 1.71 m body.
  const sole = fpsEnemyPivotV1("common--colonial-patrol", index)?.[1] ?? rect.height;
  for (let i = 0; i < position.count; i++) {
    const u = 0.5 + (mirror ? -1 : 1) * position.getX(i), v = 0.5 - position.getY(i);
    // Rectangles use top-left coordinates. Three uploads image textures with
    // flipY, so the top of the original sheet samples v=1.
    uv.setXY(i, (rect.x + 0.5 + u * (rect.width - 1)) / source.width,
      1 - (rect.y + 0.5 + v * (sole - 1)) / source.height);
  }
  uv.needsUpdate = true;
  mesh.scale.set(HEIGHT * rect.width / rect.height, HEIGHT, 1);
  mesh.userData.frame = index; mesh.userData.mirror = mirror;
}

/** One sRGB atlas per scene. Every admitted actor owns its own UVs and
 * spectral material, never a cloned texture or per-frame canvas. */
export function createIslesFpsPatrolsV1(shared: IslesResourceScopeV270,
  light: (material: MeshLambertMaterial, actor: IslesViewEntityV1) => MeshLambertMaterial) {
  const source = fpsEnemySheetV1("common--colonial-patrol");
  let requested = false, atlas: Texture | undefined;
  function request() {
    if (requested || !source || typeof document === "undefined") return;
    requested = true;
    const texture = new TextureLoader().load(source.src, ready => {
      if (shared.closed) return;
      const image = ready.image as {width: number; height: number};
      if (image.width === source.width && image.height === source.height) atlas = ready;
    }, undefined, () => { /* Keep native bodies for an unavailable sheet. */ });
    texture.colorSpace = SRGBColorSpace;
    shared.texture(texture);
  }
  return (actor: IslesFpsPatrolV1, entity: IslesViewEntityV1, object: Object3D, resources: IslesResourceScopeV270,
    seconds: number, eye: {x: number; z: number} | null, billboardYaw: number) => {
    trackStep(actor, entity, seconds);
    const enabled = eye && !entity.downed && entity.alive !== false && entity.surrendered === false && (entity.opacity ?? 1) > 0.02;
    if (enabled && !requested) request();
    if (eye && enabled && atlas && source) {
      // Isles yaw zero faces +Z. Positive relative yaw faces screen right
      // when the observer looks toward this actor. A pan alone never flips it.
      const bearing = Math.atan2(eye.x - entity.x, eye.z - entity.z);
      // During a search the patrol follows its own sweep. It never acquires
      // an observer just because its detailed model is still loading.
      const relative = entity.facing - bearing + (entity.pose?.look ?? 0) * .63;
      const gesture = (entity.pose?.lunge ?? 0) > .42 ? 3 : actor.step;
      const {index, mirror} = fpsEnemyCellV1(Math.cos(relative), gesture, Math.sin(relative) < -0.0001);
      const rect = source.frames[index];
      if (rect && rect.width > 0 && rect.height > 0) {
        if (!actor.mesh) {
          actor.mesh = resources.tree(makeMesh(atlas, entity, light));
          object.add(actor.mesh);
        }
        useFrame(actor.mesh, source, rect, index, mirror);
        // Keep an upright camera-facing plane across the screen. Rotating
        // the card toward the eye would shear feet on a wide-angle lens.
        const yaw = billboardYaw - entity.facing;
        actor.mesh.rotation.y = yaw;
        const pivot = fpsEnemyPivotV1("common--colonial-patrol", index);
        if (pivot) {
          const offset = (rect.width / 2 - pivot[0]) * HEIGHT / rect.height * (mirror ? -1 : 1);
          actor.mesh.position.set(offset * Math.cos(yaw), HEIGHT / 2, -offset * Math.sin(yaw));
        }
        actor.mesh.visible = true; actor.body.visible = false;
        return;
      }
    }
    if (actor.mesh) actor.mesh.visible = false;
    actor.body.visible = true;
  };
}
