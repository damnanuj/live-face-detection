"use client";

import { useRef, useState } from "react";
import { checkImage, listIssues } from "@/lib/face";
import { FaceIcon } from "./LiveSelfieCamera";

interface Props {
  onResult: (image: string, issues: string[]) => void;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function SelfieUpload({ onResult }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const handle = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const image = await readAsDataUrl(file);
      const checks = await checkImage(image);
      onResult(image, listIssues(checks));
    } catch (err) {
      console.error(err);
      setError("Could not check this image. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handle(e.dataTransfer.files?.[0]);
      }}
      className={`grid-bg flex flex-col items-center gap-5 rounded-3xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
        dragging ? "border-scan-400 bg-scan-400/5" : "border-white/15 bg-night-900"
      }`}
    >
      <span className={busy ? "animate-pulse text-scan-400" : "text-slate-400"}>
        <FaceIcon />
      </span>
      <div>
        <p className="text-lg font-semibold text-white">{busy ? "Checking the photo" : "Check a selfie from your device"}</p>
        <p className="mt-1 text-sm text-slate-400">
          Drop an image here or choose one. It runs the same checks as the live camera.
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="rounded-full bg-scan-400 px-6 py-2.5 text-sm font-semibold text-night-950 hover:bg-scan-300 disabled:opacity-60"
      >
        {busy ? "Checking" : "Choose image"}
      </button>
      {error && <p className="text-sm text-rose-300">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
