/* окремий робітник: шукає долоню на кадрі, щоб гра тим часом не гальмувала. Бібліотека MediaPipe (Apache-2.0, див. LICENSE), усе лежить поруч; кадри нікуди не надсилаються */
importScripts('vision.js');
let H = null, last = 0;
const start = async () => { H = await Vision.HandLandmarker.createFromOptions({ wasmLoaderPath: new URL('vision-wasm.js', location).href, wasmBinaryPath: new URL('vision.wasm', location).href }, { baseOptions: { modelAssetPath: new URL('dolonia.task', location).href, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .55, minHandPresenceConfidence: .55, minTrackingConfidence: .5 }); };
onmessage = async ({ data: d }) => {
  try {
    if (d.start) { await start(); H.detectForVideo(new ImageData(64, 64), last = performance.now()); return postMessage({ ready: true }); } // перший прогін найдовший, хай буде до камери
    const a = performance.now(), r = H.detectForVideo(new ImageData(new Uint8ClampedArray(d.px), d.w, d.h), last = Math.max(last + 1, a));
    postMessage({ n: d.n, ms: performance.now() - a, px: d.px, hands: r.landmarks.map((l, i) => ({ l: l.map(q => [q.x, q.y, q.z]), w: r.worldLandmarks[i].map(q => [q.x, q.y, q.z]), s: r.handedness[i][0].categoryName })) }, [d.px]);
  } catch (e) { postMessage({ n: d.n, fail: String(e?.message || e) }); }
};
