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

/** One request per visible source. The existing coarse body remains available during a retry. */
export class ModelStream {
  private readonly controller = new AbortController();
  private readonly next = new Map<string, number>();
  private readonly sources = new Set<Group>();

  request(url: string, adopt: (model: Group) => void) {
    const {signal} = this.controller;
    if (signal.aborted || typeof document === 'undefined' || performance.now() < (this.next.get(url) ?? 0)) return;
    this.next.set(url, Infinity);
    void loadModel(url, signal).then(model => {
      if (signal.aborted) { releaseModel(model); return; }
      this.sources.add(model);
      adopt(model);
    }, () => {
      if (!signal.aborted) this.next.set(url, performance.now() + 30000);
    });
  }
  dispose() {
    this.controller.abort();
    for (const scene of this.sources) releaseModel(scene);
    this.sources.clear();
    this.next.clear();
  }
}
