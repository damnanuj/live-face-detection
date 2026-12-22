"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  analyzeFace,
  getFaceLandmarker,
  getGuidance,
  getImageClassifier,
  type FaceChecks,
  type Guidance,
} from "@/lib/face";

// The classifier is heavier than the landmarker, so run it less often.
const CLASSIFY_EVERY_MS = 400;

export function useLiveFaceDetection(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean
) {
  const [modelsReady, setModelsReady] = useState(false);
  const [modelError, setModelError] = useState("");
  const [checks, setChecks] = useState<FaceChecks | null>(null);
  const [guidance, setGuidance] = useState<Guidance>({
    message: "Loading face models",
    isValid: false,
  });

  const lastGlassesRef = useRef(false);

  useEffect(() => {
    if (!active) return;

    let frame = 0;
    let stopped = false;
    let lastVideoTime = -1;
    let lastClassify = 0;

    (async () => {
      try {
        const [landmarker, classifier] = await Promise.all([
          getFaceLandmarker("VIDEO"),
          getImageClassifier("VIDEO"),
        ]);
        if (stopped) return;
        setModelsReady(true);

        const loop = () => {
          if (stopped) return;
          frame = requestAnimationFrame(loop);

          const video = videoRef.current;
          if (!video || video.readyState < 2 || video.currentTime === lastVideoTime) return;
          lastVideoTime = video.currentTime;

          const now = performance.now();
          const faces = landmarker.detectForVideo(video, now);

          let classes;
          if (now - lastClassify > CLASSIFY_EVERY_MS) {
            classes = classifier.classifyForVideo(video, now);
            lastClassify = now;
          }

          const next = analyzeFace(faces, classes, video.videoWidth, video.videoHeight);
          // Reuse the last glasses result on frames we skip classifying.
          if (classes) lastGlassesRef.current = next.isWearingGlasses;
          else next.isWearingGlasses = lastGlassesRef.current;

          setChecks(next);
          setGuidance(getGuidance(next));
        };
        loop();
      } catch (err) {
        console.error(err);
        if (!stopped) setModelError("Could not load face models. Check your connection.");
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [active, videoRef]);

  return { modelsReady, modelError, checks, guidance };
}
