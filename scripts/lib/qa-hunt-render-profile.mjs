import assert from "node:assert/strict";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { setTimeout as delay } from "node:timers/promises";

/** Measure frame cadence and renderer JS heap on a mounted product canvas. */
export async function profileHuntRendering(page, browser, { seconds, drive }) {
  assert.ok(Number.isFinite(seconds) && seconds >= 1 && seconds <= 120);
  const graphics = await browser.newBrowserCDPSession();
  const gpu = await graphics.send("SystemInfo.getInfo").finally(() => graphics.detach());
  const renderer = await page.context().newCDPSession(page);
  const heapSamples = [];
  const recordHeap = async () => {
    const { usedSize, totalSize } = await renderer.send("Runtime.getHeapUsage");
    heapSamples.push({ atMs: Date.now(), usedBytes: usedSize, allocatedBytes: totalSize });
  };
  let done = false;
  let timer = null;
  let inFlight = Promise.resolve();
  const scheduleHeapSample = () => {
    timer = setTimeout(() => {
      inFlight = recordHeap().then(() => { if (!done) scheduleHeapSample(); });
      // The final await reports the error after the sampling window.
      void inFlight.catch(() => {});
    }, 1000);
  };

  try {
    await recordHeap();
    const measure = page.evaluate(duration => new Promise((resolve, reject) => {
      const canvas = document.querySelector(".hunt-screen canvas.hunt-canvas");
      if (!canvas || !canvas.isConnected || document.visibilityState !== "visible") {
        reject(new Error("The live hunt canvas must be in the foreground."));
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const display = {
        width: innerWidth, height: innerHeight, devicePixelRatio,
        canvasCssWidth: rect.width, canvasCssHeight: rect.height,
        canvasBitmapWidth: canvas.width, canvasBitmapHeight: canvas.height,
        userAgent: navigator.userAgent,
      };
      let first, previous, frame;
      const intervals = [];
      const timeout = setTimeout(() => {
        cancelAnimationFrame(frame);
        reject(new Error("Frame sampling timed out."));
      }, duration * 2 + 5000);
      function sample(now) {
        if (!canvas.isConnected || document.visibilityState !== "visible") {
          clearTimeout(timeout);
          reject(new Error("The canvas detached or the document lost visibility during sampling."));
          return;
        }
        first ??= now;
        if (previous !== undefined) intervals.push(now - previous);
        previous = now;
        if (now - first >= duration) {
          clearTimeout(timeout);
          resolve({ intervals, durationMs: now - first, display });
        } else frame = requestAnimationFrame(sample);
      }
      frame = requestAnimationFrame(sample);
    }), seconds * 1000);
    scheduleHeapSample();
    const [frames] = await Promise.all([measure, drive(seconds)]);
    assert.ok(frames.intervals.length > 0, "The browser must have sampled native frames");
    done = true;
    clearTimeout(timer);
    await inFlight;
    await recordHeap();

    const sorted = [...frames.intervals].sort((a, b) => a - b);
    const percentile = value => sorted[Math.ceil(sorted.length * value) - 1];
    return {
      scope: "Foreground browser cadence and renderer JS heap. Browser samples do not measure process RSS or physical VRAM.",
      host: { os: platform(), osRelease: release(), architecture: arch(),
        cpuModel: cpus()[0]?.model ?? null, logicalCores: cpus().length, ramBytes: totalmem() },
      browser: { version: browser.version(), ...frames.display, gpuDevices: gpu.gpu.devices,
        gpuFeatureStatus: gpu.gpu.featureStatus },
      time: { requestedMs: seconds * 1000, observedMs: frames.durationMs },
      frameIntervalsMs: {
        samples: sorted.length, p50: percentile(0.50), p95: percentile(0.95),
        p99: percentile(0.99), max: sorted.at(-1),
      },
      rendererJavaScriptHeap: {
        peakUsedBytes: Math.max(...heapSamples.map(sample => sample.usedBytes)),
        peakAllocatedBytes: Math.max(...heapSamples.map(sample => sample.allocatedBytes)),
        samples: heapSamples,
      },
    };
  } finally {
    done = true;
    clearTimeout(timer);
    await inFlight.catch(() => {});
    await renderer.detach();
  }
}

/** Alternate ordinary movement and scan inputs during the measurement window. */
export async function driveHuntProfile(page, seconds) {
  let remainingMs = seconds * 1000;
  const directions = ["ArrowRight", "ArrowLeft"];
  for (let leg = 0; remainingMs > 0; leg += 1) {
    const key = directions[leg % directions.length];
    const durationMs = Math.min(700, remainingMs);
    await page.keyboard.down(key);
    try {
      if (leg % 4 === 0) await page.keyboard.press("KeyV");
      await delay(durationMs);
    } finally {
      await page.keyboard.up(key);
    }
    remainingMs -= durationMs;
  }
}
