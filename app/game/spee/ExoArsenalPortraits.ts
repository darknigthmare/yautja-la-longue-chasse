import * as T from 'three';
import {weaponModel, wristModel} from './ExoArsenalModels';
import {launcherModel} from './ExoLauncherModels';

const WIDTH = 360, HEIGHT = 132;
/** Drawn once per session: the rack opens at once the next time. */
const kept = new Map<string, string>();

/** Draws the weapons one after the other, a few per frame, and tells `show` as they come. Returns the way to stop. */
export function portraits(keys: readonly string[], show: (all: ReadonlyMap<string, string>) => void) {
  const left = keys.filter(k => !kept.has(k));
  if (left.length < keys.length) queueMicrotask(() => show(new Map(kept)));
  if (!left.length) return () => {};
  let stage: ReturnType<typeof studio> | undefined, frame = 0, stopped = false;
  const end = () => { stopped = true; cancelAnimationFrame(frame); stage?.close(); stage = undefined; };
  const next = () => {
    if (stopped) return;
    try {
      stage ??= studio();
      for (const until = performance.now() + 12; left.length && performance.now() < until;) { const key = left.shift()!; kept.set(key, stage.draw(key)); }
    } catch { end(); return; } // No second drawing surface on this device: the rack stays readable without pictures.
    show(new Map(kept));
    if (left.length) frame = requestAnimationFrame(next); else end();
  };
  frame = requestAnimationFrame(next);
  return end;
}

export function studio(scale = 1) {
  const canvas = document.createElement('canvas'), scene = new T.Scene(), key = new T.DirectionalLight(0xffffff, 4), rim = new T.DirectionalLight(0x9fd8ff, 2);
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(scale); renderer.setSize(WIDTH, HEIGHT, false); renderer.toneMapping = T.ACESFilmicToneMapping;
  key.position.set(3, 4, -1); rim.position.set(2, -1.5, 3); scene.add(new T.HemisphereLight(0xcfd8e6, 0x30343c, 2.4), key, rim);
  return {
    draw(name: string) {
      const [slot, id] = name.split('/'), model = slot === 'main' ? weaponModel(id) : slot === 'shot' ? launcherModel(id) : wristModel(id), yaw = slot === 'shot' ? .4 : .28, wide = WIDTH / HEIGHT;
      scene.add(model); model.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(model), mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
      const half = Math.max(size.y * 1.15 + size.x * .3, (size.z * Math.cos(yaw) + size.x) * 1.08 / wide) / 2;
      const camera = new T.OrthographicCamera(-half * wide, half * wide, half, -half, .01, 20);
      camera.position.set(Math.cos(yaw), .22, Math.sin(yaw)).multiplyScalar(6).add(mid); camera.lookAt(mid);
      renderer.render(scene, camera);
      const url = scale===1 ? canvas.toDataURL('image/webp', .86) : canvas.toDataURL('image/png');
      model.removeFromParent();
      model.traverse(o => { if (o instanceof T.Mesh || o instanceof T.Line) { o.geometry.dispose(); (o.material as T.Material).dispose(); if (o instanceof T.InstancedMesh) o.dispose(); } });
      return url;
    },
    close() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}
