import { analyzeFace, type FaceChecks } from "./analyze";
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
    getImageClassifier("IMAGE"),
  ]);

  const faces = landmarker.detect(img);
  const classes = classifier.classify(img);
  return analyzeFace(faces, classes, img.naturalWidth, img.naturalHeight);
}
