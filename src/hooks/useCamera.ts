"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Facing = "user" | "environment";

export function useCamera(enabled = true) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setReady(false);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setError("");
        setReady(true);
      } catch {
        if (!cancelled) setError("Camera access denied. Allow camera permission and reload.");
      }
    })();

    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled, facing, stop]);

  const flip = useCallback(
    () => setFacing((f) => (f === "user" ? "environment" : "user")),
    []
  );

  return { videoRef, facing, flip, ready, error, stop };
}
