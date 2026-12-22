import type {
  Classifications,
  FaceLandmarkerResult,
  Matrix,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";

export type Distance = "ok" | "tooClose" | "tooFar";

export interface FaceChecks {
  faceCount: number;
  distance: Distance;
  faceSize: number; // face height as a share of the visible square, 0..1+
  pitch: number; // head up/down in degrees (from the face model)
  yaw: number; // head left/right in degrees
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
// Face height as a share of the visible square (the camera circle shows the
// centre square of the frame). Measured on a laptop webcam: normal seat
// 0.37-0.41, leaning in 0.60-0.96, sitting back 0.28-0.35.
// Each limit has an "enter" and a looser "leave" value so the message does
// not flicker when the face sits right on the edge.
const TOO_FAR = { enter: 0.34, leave: 0.37 };
const TOO_CLOSE = { enter: 0.7, leave: 0.66 };

function bounds(landmarks: NormalizedLandmark[]) {
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const { x, y } of landmarks) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}

function faceSize(landmarks: NormalizedLandmark[], width: number, height: number) {
  const { minY, maxY } = bounds(landmarks);
  return ((maxY - minY) * height) / (Math.min(width, height) || 1);
}

function distanceFor(size: number, prev: Distance | null): Distance {
  if (prev === "tooClose" && size > TOO_CLOSE.leave) return "tooClose";
  if (prev === "tooFar" && size < TOO_FAR.leave) return "tooFar";
  // No history (a single photo): use the midpoint of each band.
  const close = prev ? TOO_CLOSE.enter : (TOO_CLOSE.enter + TOO_CLOSE.leave) / 2;
  const far = prev ? TOO_FAR.enter : (TOO_FAR.enter + TOO_FAR.leave) / 2;
  if (size > close) return "tooClose";
  if (size < far) return "tooFar";
  return "ok";
}

function isFaceCentered(landmarks: NormalizedLandmark[], aspect: number) {
  const { minX, maxX, minY, maxY } = bounds(landmarks);
  const dx = ((minX + maxX) / 2 - 0.5) * aspect;
  const dy = (minY + maxY) / 2 - 0.5;
  return Math.hypot(dx, dy) < CENTER_TOLERANCE * Math.max(aspect, 1);
}

// Max head rotation still counted as looking straight. Measured on a laptop
// webcam: straight -2..1 deg pitch, looking down reaches +30 deg.
const MAX_PITCH = 12;
const MAX_YAW = 12;

// Head rotation from the face model's 4x4 transform (column-major).
export function headPose(m?: Matrix): { pitch: number; yaw: number } | null {
  if (!m || m.data.length < 16) return null;
  const r = (row: number, col: number) => m.data[col * 4 + row];
  const deg = 180 / Math.PI;
  return {
    pitch: Math.atan2(r(2, 1), r(2, 2)) * deg,
    yaw: Math.asin(Math.max(-1, Math.min(1, -r(2, 0)))) * deg,
  };
}

// Fallback when the transform matrix is not available.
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

export function analyzeFace(
  faces: FaceLandmarkerResult,
  width: number,
  height: number,
  isWearingGlasses: boolean,
  prevDistance: Distance | null = null
): FaceChecks {
  const faceCount = faces.faceLandmarks?.length ?? 0;
  const lm = faces.faceLandmarks?.[0];

  if (!lm) {
    return {
      faceCount,
      // Leaning in too far makes the face vanish: keep asking to move back.
      distance: faceCount === 0 && prevDistance === "tooClose" ? "tooClose" : "ok",
      faceSize: 0,
      pitch: 0,
      yaw: 0,
      isFaceCentered: false,
      isLookingStraight: false,
      areEyesOpen: false,
      isWearingGlasses: false,
    };
  }

  const size = faceSize(lm, width, height);
  const pose = headPose(faces.facialTransformationMatrixes?.[0]);
  return {
    faceCount,
    distance: distanceFor(size, prevDistance),
    faceSize: size,
    pitch: pose?.pitch ?? 0,
    yaw: pose?.yaw ?? 0,
    isFaceCentered: isFaceCentered(lm, width / (height || 1)),
    isLookingStraight: pose
      ? Math.abs(pose.pitch) <= MAX_PITCH && Math.abs(pose.yaw) <= MAX_YAW
      : isLookingStraight(lm),
    areEyesOpen: areEyesOpen(lm, faces.faceBlendshapes?.[0]),
    isWearingGlasses,
  };
}

// First failing check wins, in order of what the user should fix first.
export function getGuidance(c: FaceChecks): Guidance {
  if (c.distance === "tooClose") return { message: "Too close, please move back", isValid: false };
  if (c.faceCount === 0) return { message: "No face detected", isValid: false };
  if (c.faceCount > 1) return { message: "Multiple faces detected", isValid: false };
  if (c.distance === "tooFar") return { message: "Too far, please come closer", isValid: false };
  if (c.isWearingGlasses) return { message: "Please remove your glasses", isValid: false };
  // Tilting the head also moves the face, so fix the angle before centring.
  if (!c.isLookingStraight) return { message: "Look straight into the camera", isValid: false };
  if (!c.isFaceCentered) return { message: "Move your face to the centre", isValid: false };
  if (!c.areEyesOpen) return { message: "Keep your eyes open", isValid: false };
  return { message: "Great! Hold still", isValid: true };
}

export function listIssues(c: FaceChecks): string[] {
  const issues: string[] = [];
  if (c.faceCount === 0) return ["No face detected"];
  if (c.faceCount > 1) issues.push("Multiple faces detected");
  if (c.distance === "tooClose") issues.push("Face is too close to the camera");
  if (c.distance === "tooFar") issues.push("Face is too far from the camera");
  if (c.isWearingGlasses) issues.push("Glasses detected, please remove them");
  if (!c.isFaceCentered) issues.push("Face is not centred");
  if (!c.isLookingStraight) issues.push("Not looking straight");
  if (!c.areEyesOpen) issues.push("Eyes look closed");
  return issues;
}
