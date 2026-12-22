"use client";

import { useState } from "react";
import LiveSelfieCamera from "@/components/LiveSelfieCamera";
import SelfiePreview from "@/components/SelfiePreview";
import SelfieUpload from "@/components/SelfieUpload";

interface Result {
  image: string;
  issues: string[];
}

export default function Home() {
  const [result, setResult] = useState<Result | null>(null);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-8 px-5 py-10">
      <header className="flex flex-col items-center gap-2 text-center">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          On-device with MediaPipe
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Live Face Detection
        </h1>
        <p className="max-w-xl text-zinc-600">
          Real-time selfie quality checks for ID and visa photos: one face,
          right distance, centred, looking straight, eyes open and no glasses.
        </p>
      </header>

      <section className="w-full rounded-2xl border border-zinc-200 bg-white p-6">
        {result ? (
          <SelfiePreview
            image={result.image}
            issues={result.issues}
            onRetake={() => setResult(null)}
          />
        ) : (
          <div className="flex flex-col items-center gap-6">
            <LiveSelfieCamera onCapture={(image) => setResult({ image, issues: [] })} />

            <div className="flex w-full items-center gap-4 text-sm text-zinc-400">
              <span className="h-px flex-1 bg-zinc-200" />
              OR
              <span className="h-px flex-1 bg-zinc-200" />
            </div>

            <SelfieUpload onResult={(image, issues) => setResult({ image, issues })} />
          </div>
        )}
      </section>
    </main>
  );
}
