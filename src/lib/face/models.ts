import {
  FaceLandmarker,
  FilesetResolver,
  ImageClassifier,
  type WasmFileset,
} from "@mediapipe/tasks-vision";

type Mode = "VIDEO" | "IMAGE";

// Pin the wasm runtime to the installed package version.
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";

const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// EfficientNet-Lite0 is trained on ImageNet, which has a "sunglasses" class.
const CLASSIFIER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite";

let fileset: Promise<WasmFileset> | null = null;
const landmarkers = new Map<Mode, Promise<FaceLandmarker>>();
let classifier: Promise<ImageClassifier> | null = null;

// The wasm runtime logs normal INFO lines through console.error,
// which the Next.js dev overlay reports as errors. Drop only those.
let consoleFiltered = false;
function filterWasmInfoLogs() {
  if (consoleFiltered || typeof window === "undefined") return;
  consoleFiltered = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("INFO:")) return;
    original(...args);
  };
}

function getFileset() {
  filterWasmInfoLogs();
  fileset ??= FilesetResolver.forVisionTasks(WASM_URL);
  return fileset;
}

export function getFaceLandmarker(mode: Mode): Promise<FaceLandmarker> {
  if (!landmarkers.has(mode)) {
    landmarkers.set(
      mode,
      getFileset().then((vision) =>
        FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
          runningMode: mode,
          numFaces: mode === "VIDEO" ? 2 : 5,
          minFaceDetectionConfidence: 0.7,
          minFacePresenceConfidence: 0.5,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
        })
      )
    );
  }
  return landmarkers.get(mode)!;
}

// Runs on small eye crops, so one IMAGE-mode instance serves live and upload.
export function getImageClassifier(): Promise<ImageClassifier> {
  classifier ??= getFileset().then((vision) =>
    ImageClassifier.createFromOptions(vision, {
      baseOptions: { modelAssetPath: CLASSIFIER_MODEL, delegate: "GPU" },
      runningMode: "IMAGE",
      maxResults: 5,
    })
  );
  return classifier;
}
