"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import BorderBars from "./BorderBars";
import ChecksList, { CHECKS, passedCount } from "./ChecksList";
import { useCamera } from "@/hooks/useCamera";
import { useLiveFaceDetection } from "@/hooks/useLiveFaceDetection";

interface Props {
  onCapture: (dataUrl: string) => void;
}

function useCircleSize() {
  const [size, setSize] = useState(340);
  useEffect(() => {
    const update = () => setSize(window.innerWidth < 640 ? 270 : 360);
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

  const failed = Boolean(error || modelError);
  const status = error || modelError || (!ready ? "Starting camera" : guidance.message);
  const valid = ready && modelsReady && guidance.isValid;
  const progress = ready && modelsReady ? passedCount(checks) / CHECKS.length : 0;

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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      {/* Camera stage */}
      <div className="grid-bg relative flex flex-col items-center gap-6 overflow-hidden rounded-3xl border border-white/10 bg-night-900 px-5 py-8">
        <div className="flex w-full items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span
              className={`size-2 rounded-full ${
                failed ? "bg-rose-400" : ready && modelsReady ? "animate-pulse bg-scan-400" : "bg-slate-500"
              }`}
            />
            {failed ? "Not available" : ready && modelsReady ? "Live" : "Loading"}
          </span>
          <span>{facing === "user" ? "Front camera" : "Back camera"}</span>
        </div>

        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          <BorderBars radius={size / 2} valid={valid} progress={progress} />
          <div
            className={`absolute overflow-hidden rounded-full bg-night-800 ring-1 transition-shadow duration-300 ${
              valid ? "shadow-[0_0_60px_-10px] shadow-emerald-400/60 ring-emerald-400/40" : "ring-white/10"
            }`}
            style={{ width: inner, height: inner }}
          >
            {!ready && (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm text-slate-400">
                <FaceIcon />
                {failed ? "Camera unavailable" : "Starting camera"}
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
            {ready && !valid && (
              <div className="sweep pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-scan-400/15 to-transparent" />
            )}
          </div>
        </div>

        <div
          className={`rounded-full px-5 py-2 text-center text-sm font-medium transition-colors duration-300 ${
            failed
              ? "bg-rose-400/10 text-rose-300"
              : valid
                ? "bg-emerald-400/15 text-emerald-300"
                : "bg-white/5 text-slate-200"
          }`}
          aria-live="polite"
        >
          {status}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={flip}
            aria-label="Flip camera"
            title="Flip camera"
            className="grid size-11 place-items-center rounded-full border border-white/15 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <FlipIcon />
          </button>
          <button
            type="button"
            onClick={capture}
            disabled={!valid}
            aria-label="Take photo"
            title={valid ? "Take photo" : "All checks must pass first"}
            className="group grid size-16 place-items-center rounded-full border-2 border-white/30 transition enabled:border-emerald-400 disabled:cursor-not-allowed"
          >
            <span className="size-12 rounded-full bg-white/15 transition group-enabled:bg-emerald-400 group-enabled:group-hover:scale-95" />
          </button>
          <span className="size-11" aria-hidden />
        </div>
        <p className="-mt-3 text-xs text-slate-500">
          {valid ? "Ready, take the photo" : "The button unlocks when every check passes"}
        </p>
      </div>

      {/* Checks panel */}
      <div className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-night-900 p-5">
        <ChecksList checks={ready && modelsReady ? checks : null} />

        {debug && glassesDebug && (
          <pre className="rounded-lg bg-night-950 px-3 py-2 font-mono text-xs text-slate-300">
            {`pitch      ${glassesDebug.pitch.toFixed(1)}
yaw        ${glassesDebug.yaw.toFixed(1)}
face size  ${glassesDebug.faceSize.toFixed(2)}
bridge     ${glassesDebug.bridge.toFixed(3)}
sunglasses ${glassesDebug.sunglasses.toFixed(3)}
score      ${glassesDebug.score.toFixed(2)}
smoothed   ${glassesDebug.smoothed.toFixed(2)}`}
          </pre>
        )}

        <p className="mt-auto text-xs leading-5 text-slate-500">
          Face tracking runs in your browser with MediaPipe. The camera feed is not sent anywhere.
        </p>
      </div>
    </div>
  );
}

function FlipIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

export function FaceIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <path d="M6 15V9a3 3 0 0 1 3-3h6M33 6h6a3 3 0 0 1 3 3v6M42 33v6a3 3 0 0 1-3 3h-6M15 42H9a3 3 0 0 1-3-3v-6" />
      <circle cx="18" cy="21" r="1.4" fill="currentColor" />
      <circle cx="30" cy="21" r="1.4" fill="currentColor" />
      <path d="M24 22v6h-2M18.5 32c3 2.4 8 2.4 11 0" />
    </svg>
  );
}
