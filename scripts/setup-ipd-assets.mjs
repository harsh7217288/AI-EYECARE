// Copies the MediaPipe WASM runtime and fetches the face model so both are self-hosted.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'public/mediapipe';
const MODEL = `${OUT}/face_landmarker.task`;
const URL_ =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

mkdirSync(OUT, { recursive: true });
cpSync('node_modules/@mediapipe/tasks-vision/wasm', `${OUT}/wasm`, { recursive: true });

if (!existsSync(MODEL)) {
  try {
    const res = await fetch(URL_, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(MODEL, Buffer.from(await res.arrayBuffer()));
  } catch (err) {
    console.warn(`Face model not downloaded (${err.message}); the browser will fetch it at runtime.`);
  }
}
