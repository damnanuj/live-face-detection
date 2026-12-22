"use client";

import { useEffect, useState, type RefObject } from "react";
import {
  analyzeFace,
  getFaceLandmarker,
  getGuidance,
  getImageClassifier,
  GlassesSmoother,
  measureGlasses,
  type FaceChecks,
  type GlassesSignals,
  type Guidance,
} from "@/lib/face";

// The classifier is heavier than the frame-line check, so run it less often.
const CLASSIFY_EVERY_MS = 300;
// How long "move back" stays up after a too-close face disappears.
const LOST_CLOSE_FACE_MS = 2000;
// Debug readout refresh rate.
const DEBUG_EVERY_MS = 200;

const sameChecks = (a: FaceChecks | null, b: FaceChecks) =>
  !!a &&
  a.faceCount === b.faceCount &&
  a.distance === b.distance &&
  a.isFaceCentered === b.isFaceCentered &&
  a.isLookingStraight === b.isLookingStraight &&
  a.areEyesOpen === b.areEyesOpen &&
  a.isWearingGlasses === b.isWearingGlasses;

export interface GlassesDebug extends GlassesSignals {
  smoothed: number;
  faceSize: number;
  pitch: number;
  yaw: number;
}

export function useLiveFaceDetection(
  videoRef: RefObject<HTMLVideoElement | null>,
  cameraReady: boolean,
  debug = false
) {
  const [modelsReady, setModelsReady] = useState(false);
  const [modelError, setModelError] = useState("");
  const [checks, setChecks] = useState<FaceChecks | null>(null);
  const [guidance, setGuidance] = useState<Guidance>({
    message: "Loading face models",
    isValid: false,
  });
  const [glassesDebug, setGlassesDebug] = useState<GlassesDebug | null>(null);

  // Start downloading models right away, in parallel with the camera.
  useEffect(() => {
    let cancelled = false;
    Promise.all([getFaceLandmarker("VIDEO"), getImageClassifier()])
      .then(() => !cancelled && setModelsReady(true))
      .catch((err) => {
        console.error(err);
        if (!cancelled) setModelError("Could not load face models. Check your connection.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cameraReady || !modelsReady) return;

    let frame = 0;
    let stopped = false;
    let lastVideoTime = -1;
    let lastClassify = 0;
    let lastDebug = 0;
    let sunglasses = 0;
    let prevChecks: FaceChecks | null = null;
    let lastFaceAt = 0;
    const smoother = new GlassesSmoother();

    (async () => {
      const [landmarker, classifier] = await Promise.all([
        getFaceLandmarker("VIDEO"),
        getImageClassifier(),
      ]);

      const loop = () => {
        if (stopped) return;
        frame = requestAnimationFrame(loop);

        const video = videoRef.current;
        if (!video || video.readyState < 2 || video.currentTime === lastVideoTime) return;
        lastVideoTime = video.currentTime;

        const now = performance.now();
        const w = video.videoWidth;
        const h = video.videoHeight;
        const faces = landmarker.detectForVideo(video, now);
        const lm = faces.faceLandmarks?.[0];

        let glasses = false;
        let signals: GlassesSignals | null = null;
        if (lm && faces.faceLandmarks.length === 1) {
          const runClassifier = now - lastClassify > CLASSIFY_EVERY_MS;
          if (runClassifier) lastClassify = now;

          signals = measureGlasses(
            video,
            lm,
            w,
            h,
            runClassifier ? classifier : null,
            sunglasses
          );
          sunglasses = signals.sunglasses;
          glasses = smoother.update(signals.score);
        } else {
          smoother.reset();
        }

        if (lm) lastFaceAt = now;
        const recentlySeen = now - lastFaceAt < LOST_CLOSE_FACE_MS;
        const prevDistance = lm || recentlySeen ? (prevChecks?.distance ?? "ok") : "ok";
        const next = analyzeFace(faces, w, h, glasses, prevDistance);

        if (debug && signals && now - lastDebug > DEBUG_EVERY_MS) {
          lastDebug = now;
          setGlassesDebug({ ...signals, smoothed: smoother.smoothed, faceSize: next.faceSize, pitch: next.pitch, yaw: next.yaw });
        }
        // Only re-render when a check actually flips.
        if (!sameChecks(prevChecks, next)) {
          prevChecks = next;
          setChecks(next);
          setGuidance(getGuidance(next));
        }
      };
      loop();
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [cameraReady, modelsReady, videoRef, debug]);

  return { modelsReady, modelError, checks, guidance, glassesDebug };
}
