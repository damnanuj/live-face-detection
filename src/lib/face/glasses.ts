import type { ImageClassifier, NormalizedLandmark } from "@mediapipe/tasks-vision";

/*
 * Glasses detection.
 *
 * The ImageNet classifier only knows "sunglasses", so clear spectacles are
 * often missed. We combine two signals:
 *
 * 1. Bridge line: a spectacle bridge crosses the nose with a sharp horizontal
 *    line, where bare skin is smooth. The strip is sampled aligned to the eye
 *    line, so a tilted head does not break the line. (Rim and frame-side
 *    strips were tried too, but hair and shadows made them unreliable.)
 * 2. Sunglasses classifier run on a tight crop around the eyes (not the whole
 *    frame), which makes dark lenses much easier to recognise.
 */

type Source = HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;
type Pt = { x: number; y: number };

export interface GlassesSignals {
  bridge: number; // line strength across the nose bridge
  sunglasses: number; // 0..1 classifier score for sunglass labels
  score: number; // fused 0..1 probability
}

// Landmark indices (MediaPipe face mesh).
const L = {
  leftOuter: 33,
  leftInner: 133,
  rightOuter: 263,
  rightInner: 362,
  glabella: 168,
  bridgeMid: 6,
  faceLeft: 127,
  faceRight: 356,
};

// Bridge line strength (fraction of mean brightness per pixel step).
// Measured on a laptop webcam: bare skin 0.006-0.028, spectacles 0.071-0.23.
export const LINE_LOW = 0.035;
export const LINE_HIGH = 0.07;
const SUNGLASS_LABEL = /sunglass/i;

const PATCH_W = 48;
const PATCH_H = 32;
const CROP_SIZE = 224;

let patchCtx: CanvasRenderingContext2D | null = null;
let cropCanvas: HTMLCanvasElement | null = null;
const gray = new Float32Array(PATCH_W * PATCH_H);

function getPatchCtx() {
  if (!patchCtx) {
    const c = document.createElement("canvas");
    c.width = PATCH_W;
    c.height = PATCH_H;
    patchCtx = c.getContext("2d", { willReadFrequently: true });
  }
  return patchCtx!;
}

function getCropCanvas() {
  if (!cropCanvas) {
    cropCanvas = document.createElement("canvas");
    cropCanvas.width = CROP_SIZE;
    cropCanvas.height = CROP_SIZE;
  }
  return cropCanvas;
}

const px = (p: NormalizedLandmark, w: number, h: number): Pt => ({ x: p.x * w, y: p.y * h });
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/*
 * Samples a strip of the source into a small grayscale patch. The strip is
 * centred at `c`, `sw` x `sh` source pixels, rotated by `angle` (the eye line),
 * so patch rows run parallel to the eyes.
 */
function samplePatch(src: Source, c: Pt, sw: number, sh: number, angle: number) {
  const ctx = getPatchCtx();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, PATCH_W, PATCH_H);
  ctx.translate(PATCH_W / 2, PATCH_H / 2);
  ctx.scale(PATCH_W / sw, PATCH_H / sh);
  ctx.rotate(-angle);
  ctx.translate(-c.x, -c.y);
  ctx.drawImage(src, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const d = ctx.getImageData(0, 0, PATCH_W, PATCH_H).data;
  let sum = 0;
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const g = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
    gray[i] = g;
    sum += g;
  }
  return sum / gray.length || 1;
}

/*
 * Strongest coherent edge in the patch. A frame edge is a line, so all pixels
 * along it change together; skin texture and noise average out.
 */
function lineStrength(src: Source, c: Pt, sw: number, sh: number, angle: number): number {
  if (sw < 4 || sh < 4) return 0;
  const mean = samplePatch(src, c, sw, sh, angle);

  let best = 0;
  for (let y = 0; y < PATCH_H - 1; y++) {
    let diff = 0;
    for (let x = 0; x < PATCH_W; x++) diff += gray[(y + 1) * PATCH_W + x] - gray[y * PATCH_W + x];
    best = Math.max(best, Math.abs(diff / PATCH_W));
  }
  // Normalise by brightness so dim and bright rooms score alike.
  return best / mean;
}

function bridgeLine(src: Source, lm: NormalizedLandmark[], w: number, h: number) {
  const lInner = px(lm[L.leftInner], w, h);
  const rInner = px(lm[L.rightInner], w, h);
  const lOuter = px(lm[L.leftOuter], w, h);
  const rOuter = px(lm[L.rightOuter], w, h);
  const glabella = px(lm[L.glabella], w, h);
  const bridgeMid = px(lm[L.bridgeMid], w, h);

  const eyeW = (dist(lOuter, lInner) + dist(rOuter, rInner)) / 2;
  const angle = Math.atan2(rOuter.y - lOuter.y, rOuter.x - lOuter.x);
  // Unit vector pointing down the face, perpendicular to the eye line.
  const v = { x: -Math.sin(angle), y: Math.cos(angle) };
  const down = (p: Pt, d: number): Pt => ({ x: p.x + v.x * d, y: p.y + v.y * d });

  // Between the inner eye corners, from brow level to mid nose,
  // tall enough for both high and low bridges.
  const top = down(glabella, -eyeW * 0.35);
  const bottom = down(bridgeMid, eyeW * 0.1);
  const center = { x: (top.x + bottom.x) / 2, y: (top.y + bottom.y) / 2 };
  return lineStrength(src, center, dist(lInner, rInner) * 0.55, dist(top, bottom), angle);
}

function sunglassesScore(
  src: Source,
  lm: NormalizedLandmark[],
  w: number,
  h: number,
  classifier: ImageClassifier
): number {
  const left = px(lm[L.faceLeft], w, h);
  const right = px(lm[L.faceRight], w, h);
  const glabella = px(lm[L.glabella], w, h);
  const side = Math.abs(right.x - left.x);
  if (side < 8) return 0;

  // Square crop centred between the eyes, as wide as the face.
  const canvas = getCropCanvas();
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
  ctx.drawImage(
    src,
    (left.x + right.x) / 2 - side / 2,
    glabella.y - side / 2,
    side,
    side,
    0,
    0,
    CROP_SIZE,
    CROP_SIZE
  );

  const result = classifier.classify(canvas);
  const cats = result.classifications?.[0]?.categories ?? [];
  return cats
    .filter((c) => SUNGLASS_LABEL.test(c.categoryName))
    .reduce((s, c) => s + c.score, 0);
}

const lineProb = (v: number) => clamp01((v - LINE_LOW) / (LINE_HIGH - LINE_LOW));

/**
 * Measures glasses signals for one face. Pass `classifier` only on frames
 * where the (heavier) sunglasses check should run; otherwise `prevSunglasses`
 * is reused.
 */
export function measureGlasses(
  src: Source,
  lm: NormalizedLandmark[],
  w: number,
  h: number,
  classifier: ImageClassifier | null,
  prevSunglasses = 0
): GlassesSignals {
  const bridge = bridgeLine(src, lm, w, h);
  const sunglasses = classifier ? sunglassesScore(src, lm, w, h, classifier) : prevSunglasses;

  // Either a clear bridge line or a confident sunglasses label counts.
  const dark = clamp01(sunglasses / 0.3);
  return { bridge, sunglasses, score: Math.max(lineProb(bridge), dark) };
}

/**
 * Smooths the per-frame score and applies hysteresis so the result does not
 * flicker when the score hovers around the threshold.
 */
export class GlassesSmoother {
  private value = 0;
  private on = false;

  constructor(
    private alpha = 0.25,
    private onAt = 0.6,
    private offAt = 0.35
  ) {}

  update(score: number): boolean {
    this.value += this.alpha * (score - this.value);
    if (!this.on && this.value >= this.onAt) this.on = true;
    else if (this.on && this.value <= this.offAt) this.on = false;
    return this.on;
  }

  get smoothed() {
    return this.value;
  }

  reset() {
    this.value = 0;
    this.on = false;
  }
}
