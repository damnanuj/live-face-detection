import { analyzeFace, type FaceChecks } from "./analyze";
import { measureGlasses } from "./glasses";
import { getFaceLandmarker, getImageClassifier } from "./models";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

// Runs the same checks as the live camera on a single still image.
export async function checkImage(src: string): Promise<FaceChecks> {
  const [img, landmarker, classifier] = await Promise.all([
    loadImage(src),
    getFaceLandmarker("IMAGE"),
    getImageClassifier(),
  ]);

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const faces = landmarker.detect(img);
  const lm = faces.faceLandmarks?.[0];

  // No smoothing for a single photo, so use a plain 50% cut-off.
  const glasses = lm ? measureGlasses(img, lm, w, h, classifier).score >= 0.5 : false;
  return analyzeFace(faces, w, h, glasses);
}
