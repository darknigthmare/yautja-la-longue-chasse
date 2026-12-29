import {Group, Texture, type Material, type Object3D, type SkinnedMesh} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {modelBytes} from './localMedia.ts';

/** A sheet shares geometry, images and material across instances and LODs. Release each once. */
export function releaseModel(root: Object3D) {
  const materials = new Set<Material>(), textures = new Set<Texture>(), held = new Set<{dispose(): void}>();
  root.traverse(o => {
    const mesh = o as SkinnedMesh;
    if (!mesh.isMesh) return;
    if (mesh.skeleton) held.add(mesh.skeleton);
    held.add(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach(m => materials.add(m));
    else materials.add(mesh.material);
  });
  for (const mat of materials) {
    for (const v of Object.values(mat)) if (v instanceof Texture) textures.add(v);
    mat.dispose();
  }
  const images = new Set<ImageBitmap>();
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) images.add(texture.image);
    texture.dispose();
  }
  for (const image of images) image.close();
  for (const object of held) object.dispose();
}

/** One GLB at a time, independently of the orbital images. The timeout starts at the head of the queue. */
let queue = Promise.resolve();
export function loadModel(url: string, signal = new AbortController().signal): Promise<Group> {
  const request = queue.then(async () => {
    signal.throwIfAborted();
    await new Promise<void>(ready => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => ready(), {timeout: 100});
      else setTimeout(ready, 0);
    });
    signal.throwIfAborted();
    const active = new AbortController(), cancel = () => active.abort();
    signal.addEventListener('abort', cancel, {once: true});
    const timer = setTimeout(cancel, 25000);
    try {
      const bytes = await modelBytes(url, active.signal);
      const {scene} = await new GLTFLoader().parseAsync(bytes, '');
      // GLTFLoader cannot cancel the image decoder once it has the bytes.
      if (active.signal.aborted) { releaseModel(scene); active.signal.throwIfAborted(); }
      return scene;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  });
  queue = request.then(() => {}, () => {});
  return request;
}

/** Per-URL lifetime. A cache eviction can cancel just one awaiting GLB.
 * The decoder may be running when the same URL is requested again. Keeping
 * the old signal distinct prevents a stale model or retry entering the cache. */
type Request = {controller: AbortController; retry: number; scene?: Group};

export class ModelStream {
  private disposed = false;
  private readonly slots = new Map<string, Request>();

  request(url: string, adopt: (model: Group) => void) {
    if (this.disposed || typeof document === 'undefined' || performance.now() < (this.slots.get(url)?.retry ?? 0)) return;
    const slot: Request = {controller: new AbortController(), retry: Infinity};
    this.slots.set(url, slot);
    const {signal} = slot.controller;
    void loadModel(url, signal).then(model => {
      if (signal.aborted) { releaseModel(model); return; }
      slot.scene = model;
      adopt(model);
    }).catch(() => {
      if (signal.aborted) return;
      if (slot.scene) { releaseModel(slot.scene); slot.scene = undefined; }
      slot.retry = performance.now() + 30000;
    });
  }

  release(url: string) {
    const slot = this.slots.get(url);
    if (!slot) return;
    this.slots.delete(url);
    slot.controller.abort();
    if (slot.scene) releaseModel(slot.scene);
  }

  dispose() {
    this.disposed = true;
    for (const url of this.slots.keys()) this.release(url);
  }
}
