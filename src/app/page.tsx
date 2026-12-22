"use client";

import { useState } from "react";
import LiveSelfieCamera from "@/components/LiveSelfieCamera";
import SelfiePreview from "@/components/SelfiePreview";
import SelfieUpload from "@/components/SelfieUpload";

interface Result {
  image: string;
  issues: string[];
}

type Mode = "live" | "upload";

export default function Home() {
  const [result, setResult] = useState<Result | null>(null);
  const [mode, setMode] = useState<Mode>("live");

  return (
    <>
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div className="flex items-center gap-3">
            <Logo />
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">Live Face Detection</h1>
          </div>

          {!result && (
            <div role="tablist" className="flex rounded-full border border-white/10 bg-night-900 p-1 text-sm font-medium">
              {(
                [
                  ["live", "Live camera"],
                  ["upload", "Upload photo"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  onClick={() => setMode(key)}
                  className={`rounded-full px-4 py-1.5 transition ${
                    mode === key ? "bg-scan-400 text-night-950" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        {result ? (
          <div className="mx-auto max-w-2xl">
            <SelfiePreview image={result.image} issues={result.issues} onRetake={() => setResult(null)} />
          </div>
        ) : mode === "live" ? (
          <LiveSelfieCamera onCapture={(image) => setResult({ image, issues: [] })} />
        ) : (
          <div className="mx-auto max-w-2xl">
            <SelfieUpload onResult={(image, issues) => setResult({ image, issues })} />
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 text-slate-400">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-5 text-sm sm:flex-row">
          <p>
            Built by <span className="font-medium text-white">Anuj Kumar</span>
          </p>
          <nav className="flex items-center gap-5">
            <a
              href="https://github.com/damnanuj"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-scan-300"
            >
              <GitHubIcon /> GitHub
            </a>
            <a
              href="https://www.damnanuj.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-scan-300"
            >
              <GlobeIcon /> Portfolio
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}

function Logo() {
  return (
    <span className="grid size-10 place-items-center rounded-xl bg-scan-400/10 text-scan-400 ring-1 ring-scan-400/30">
      <svg width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
        <path d="M6 15V9a3 3 0 0 1 3-3h6M33 6h6a3 3 0 0 1 3 3v6M42 33v6a3 3 0 0 1-3 3h-6M15 42H9a3 3 0 0 1-3-3v-6" />
        <circle cx="18" cy="21" r="1.5" fill="currentColor" />
        <circle cx="30" cy="21" r="1.5" fill="currentColor" />
        <path d="M18.5 31c3 2.4 8 2.4 11 0" />
      </svg>
    </span>
  );
}

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </svg>
  );
}
