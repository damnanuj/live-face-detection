import type {
  Classifications,
  FaceLandmarkerResult,
  ImageClassifierResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";

export interface FaceChecks {
  faceCount: number;
  isFaceCentered: boolean;
  isLookingStraight: boolean;
  areEyesOpen: boolean;
  isWearingGlasses: boolean;
}

export interface Guidance {
  message: string;
  isValid: boolean;
}

// Landmark indices from the MediaPipe face mesh.
const LM = {
  leftEyeOuter: 33,
  rightEyeOuter: 263,
  noseTip: 1,
  chin: 152,
  leftEyeTop: 159,
  leftEyeBottom: 145,
  rightEyeTop: 386,
  rightEyeBottom: 374,
};

// Face centre must be within this share of the frame size from the middle.
const CENTER_TOLERANCE = 0.12;
const EYE_OPEN_MIN = 0.015;
const BLINK_MAX = 0.5;

function isFaceCentered(landmarks: NormalizedLandmark[], aspect: number) {
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const { x, y } of landmarks) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const dx = ((minX + maxX) / 2 - 0.5) * aspect;
  const dy = (minY + maxY) / 2 - 0.5;
  return Math.hypot(dx, dy) < CENTER_TOLERANCE * Math.max(aspect, 1);
}

function isLookingStraight(lm: NormalizedLandmark[]) {
  const left = lm[LM.leftEyeOuter];
  const right = lm[LM.rightEyeOuter];
  const nose = lm[LM.noseTip];
  const chin = lm[LM.chin];

  const eyeMidX = (left.x + right.x) / 2;
  const eyeSpan = Math.abs(right.x - left.x) || 1;
  // Yaw: nose should sit near the middle of the eyes.
  const yawOk = Math.abs(nose.x - eyeMidX) / eyeSpan < 0.12;

  // Pitch: nose height relative to eye-to-chin distance.
  const eyeMidY = (left.y + right.y) / 2;
  const ratio = Math.abs(nose.y - eyeMidY) / (Math.abs(chin.y - eyeMidY) || 1);
  const pitchOk = ratio > 0.2 && ratio < 0.5;

  return yawOk && pitchOk;
}

function areEyesOpen(lm: NormalizedLandmark[], blendshapes?: Classifications) {
  const scores = blendshapes?.categories;
  if (scores?.length) {
    const blink = (name: string) =>
      scores.find((c) => c.categoryName === name)?.score ?? 0;
    return blink("eyeBlinkLeft") < BLINK_MAX && blink("eyeBlinkRight") < BLINK_MAX;
  }
  // Fallback: vertical eyelid gap.
  const gap = (top: number, bottom: number) => Math.abs(lm[top].y - lm[bottom].y);
  return (
    gap(LM.leftEyeTop, LM.leftEyeBottom) > EYE_OPEN_MIN &&
    gap(LM.rightEyeTop, LM.rightEyeBottom) > EYE_OPEN_MIN
  );
}

function hasSunglasses(result?: ImageClassifierResult) {
  const categories = result?.classifications?.[0]?.categories ?? [];
  return categories.some(
    (c) => c.categoryName.toLowerCase().includes("sunglass") && c.score > 0.2
  );
}

export function analyzeFace(
  faces: FaceLandmarkerResult,
  classes: ImageClassifierResult | undefined,
  width: number,
  height: number
): FaceChecks {
  const faceCount = faces.faceLandmarks?.length ?? 0;
  const lm = faces.faceLandmarks?.[0];

  if (!lm) {
    return {
      faceCount,
      isFaceCentered: false,
      isLookingStraight: false,
      areEyesOpen: false,
      isWearingGlasses: false,
    };
  }

  return {
    faceCount,
    isFaceCentered: isFaceCentered(lm, width / (height || 1)),
    isLookingStraight: isLookingStraight(lm),
    areEyesOpen: areEyesOpen(lm, faces.faceBlendshapes?.[0]),
    isWearingGlasses: hasSunglasses(classes),
  };
}

// First failing check wins, in order of what the user should fix first.
export function getGuidance(c: FaceChecks): Guidance {
  if (c.faceCount === 0) return { message: "No face detected", isValid: false };
  if (c.faceCount > 1) return { message: "Multiple faces detected", isValid: false };
  if (c.isWearingGlasses) return { message: "Remove sunglasses", isValid: false };
  if (!c.isFaceCentered) return { message: "Move your face to the centre", isValid: false };
  if (!c.isLookingStraight) return { message: "Look straight into the camera", isValid: false };
  if (!c.areEyesOpen) return { message: "Keep your eyes open", isValid: false };
  return { message: "Great! Hold still", isValid: true };
}

export function listIssues(c: FaceChecks): string[] {
  const issues: string[] = [];
  if (c.faceCount === 0) return ["No face detected"];
  if (c.faceCount > 1) issues.push("Multiple faces detected");
  if (c.isWearingGlasses) issues.push("Remove sunglasses");
  if (!c.isFaceCentered) issues.push("Face is not centred");
  if (!c.isLookingStraight) issues.push("Not looking straight");
  if (!c.areEyesOpen) issues.push("Eyes look closed");
  return issues;
}
