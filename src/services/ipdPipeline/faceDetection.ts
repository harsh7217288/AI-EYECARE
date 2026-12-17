import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { FaceDetectionResult } from './types';

/** Self-hosted by scripts/setup-ipd-assets.mjs; the remote URL is only a model-file fallback. */
const WASM_PATH = '/mediapipe/wasm';
const LOCAL_MODEL = '/mediapipe/face_landmarker.task';
const REMOTE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

async function createLandmarker(): Promise<FaceLandmarker> {
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
  const create = (modelAssetPath: string) =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath },
      runningMode: 'IMAGE',
      numFaces: 2,
    });
  try {
    return await create(LOCAL_MODEL);
  } catch {
    return create(REMOTE_MODEL);
  }
}

export function loadFaceLandmarker(): Promise<FaceLandmarker> {
  landmarkerPromise ??= createLandmarker().catch((err) => {
    landmarkerPromise = null; // allow a retry
    throw err;
  });
  return landmarkerPromise;
}

/** Runs the face mesh in the browser. Image pixels are never uploaded. */
export async function detectFaceRegion(
  imageSource?: CanvasImageSource | null
): Promise<FaceDetectionResult> {
  if (typeof window === 'undefined' || !imageSource) {
    return {
      status: 'not_implemented',
      message: 'On-device face landmark detection is not active in this runtime environment.',
    };
  }

  try {
    const landmarker = await loadFaceLandmarker();
    const source = imageSource as HTMLCanvasElement;
    const faces = landmarker.detect(source).faceLandmarks;
    if (faces.length === 0) {
      return {
        status: 'no_face_detected',
        message: 'No clear front-facing face was detected. Centre your face and retake.',
      };
    }
    if (faces.length > 1) {
      return {
        status: 'multiple_faces',
        message: 'More than one face was detected. Retake with only your face in view.',
      };
    }
    return {
      status: 'detected',
      landmarks: faces[0].map((p) => ({ x: p.x * source.width, y: p.y * source.height })),
      message: 'Face landmarks identified on-device.',
    };
  } catch {
    return {
      status: 'not_implemented',
      message: 'The on-device face model could not be loaded or run in this browser.',
    };
  }
}
