"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import BorderBars from "./BorderBars";
import ChecksList from "./ChecksList";
import { useCamera } from "@/hooks/useCamera";
import { useLiveFaceDetection } from "@/hooks/useLiveFaceDetection";

interface Props {
  onCapture: (dataUrl: string) => void;
}

function useCircleSize() {
  const [size, setSize] = useState(340);
  useEffect(() => {
    const update = () => setSize(window.innerWidth < 640 ? 260 : 340);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

// Add ?debug to the URL to see the raw glasses scores.
const noop = () => () => {};
function useDebugFlag() {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).has("debug"),
    () => false
  );
}

export default function LiveSelfieCamera({ onCapture }: Props) {
  const size = useCircleSize();
  const inner = size - 50;

  const { videoRef, facing, flip, ready, error } = useCamera();
  const debug = useDebugFlag();
  const { modelsReady, modelError, checks, guidance, glassesDebug } = useLiveFaceDetection(
    videoRef,
    ready,
    debug
  );

  const status = error || modelError || (!ready ? "Starting camera" : guidance.message);
  const valid = ready && modelsReady && guidance.isValid;

  const capture = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Mirror the front camera so the photo matches what the user saw.
    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL("image/jpeg", 0.92));
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className={`rounded-lg px-4 py-2 text-center text-sm font-medium ${
          valid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
        }`}
        aria-live="polite"
      >
        {status}
      </div>

      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <BorderBars radius={size / 2} valid={valid} />
        <div
          className="absolute overflow-hidden rounded-full bg-zinc-200"
          style={{ width: inner, height: inner }}
        >
          {!ready && (
            <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
              Loading camera
            </div>
          )}
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`h-full w-full object-cover ${ready ? "block" : "hidden"}`}
            style={{ transform: facing === "user" ? "scaleX(-1)" : "none" }}
          />
        </div>
      </div>

      <ChecksList checks={checks} />

      {debug && glassesDebug && (
        <pre className="rounded-lg bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100">
          {`pitch      ${glassesDebug.pitch.toFixed(1)}
yaw        ${glassesDebug.yaw.toFixed(1)}
face size  ${glassesDebug.faceSize.toFixed(2)}
bridge     ${glassesDebug.bridge.toFixed(3)}
sunglasses ${glassesDebug.sunglasses.toFixed(3)}
score      ${glassesDebug.score.toFixed(2)}
smoothed   ${glassesDebug.smoothed.toFixed(2)}`}
        </pre>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={capture}
          disabled={!valid}
          className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          Take photo
        </button>
        <button
          type="button"
          onClick={flip}
          className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Flip camera
        </button>
      </div>
    </div>
  );
}
