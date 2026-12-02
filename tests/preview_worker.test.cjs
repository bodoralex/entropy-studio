'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

const page = fs.readFileSync(require.resolve('../Entropy-Studio.html'), 'utf8');
const scripts = new Map(Array.from(page.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g),
  ([, id, textContent]) => [id, {textContent}]));

// Exercise the worker code assembled from the release. Supply just the image-data
// operations used by scalar fields, keeping the rasterizer and cache unmodified.
class RasterCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }
  getContext(kind) {
    assert.equal(kind, '2d');
    return {
      createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}),
      putImageData: (image, x, y) => {
        assert.deepEqual([x, y], [0, 0]);
        this.pixels = image.data;
      }
    };
  }
  transferToImageBitmap() {
    return {width: this.width, height: this.height, pixels: this.pixels, close() {}};
  }
}

test('built worker resolves release modules and reuses the original rendered pixels on undo', async () => {
  let starts = 0;
  class LocalWorker {
    constructor(url) {
      this.source = require('node:buffer').resolveObjectURL(url).text();
      starts++;
    }
    terminate() {}
    async postMessage(data) {
      try {
        const self = {postMessage: (bitmap, {transfer}) => {
          assert.equal(transfer[0], bitmap);
          this.onmessage({data: bitmap});
        }};
        const scope = vm.createContext({OffscreenCanvas: RasterCanvas, self});
        vm.runInContext(await this.source, scope);
        self.onmessage({data});
      } catch (error) {
        this.onerror({error, preventDefault() {}});
      }
    }
  }
  const doc = {getElementById: id => scripts.get(id)};
  const env = vm.createContext({document: doc, Blob, URL, Worker: LocalWorker, OffscreenCanvas: RasterCanvas});
  vm.runInContext(scripts.get('preview').textContent, env);
  const cache = env.createStudioPreviewCache(env.dispatchStudioPreview);
  const data = {generator: 'veined-marble', params: {scale: 2.4, warp: 1.15},
    width: 61, height: 39, colors: ['#000000', '#ffffff']};
  const frame = seed => new Promise((resolve, reject) => {
    cache.render({...data, seed}, (image, cached) => resolve({image, cached}),
      () => reject(new Error('Assembled raster worker fell back unexpectedly')));
  });
  const a = await frame(310);
  const b = await frame(311);
  const restored = await frame(310);
  assert.equal(starts, 2);
  assert.equal(a.cached, false);
  assert.equal(a.image.pixels.length, 61 * 39 * 4);
  const digest = image => crypto.createHash('sha256').update(image.pixels).digest('hex');
  assert.notEqual(digest(a.image), digest(b.image));
  assert.equal(restored.cached, true);
  assert.equal(restored.image, a.image);
  cache.clear();
});
