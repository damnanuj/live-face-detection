/* eslint-disable @next/next/no-img-element -- local data URL preview */

interface Props {
  image: string;
  issues: string[];
  onRetake: () => void;
}

export default function SelfiePreview({ image, issues, onRetake }: Props) {
  const ok = issues.length === 0;

  return (
    <div className="grid-bg flex flex-col items-center gap-6 rounded-3xl border border-white/10 bg-night-900 px-5 py-10">
      <div className="relative">
        <img
          src={image}
          alt="Selfie"
          className={`size-64 rounded-full object-cover ring-4 sm:size-80 ${
            ok ? "shadow-[0_0_70px_-10px] shadow-emerald-400/50 ring-emerald-400" : "ring-amber-400"
          }`}
        />
        <span
          className={`absolute right-4 bottom-4 grid size-11 place-items-center rounded-full text-night-950 ring-4 ring-night-900 sm:right-6 sm:bottom-6 ${
            ok ? "bg-emerald-400" : "bg-amber-400"
          }`}
        >
          {ok ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <span className="text-lg font-bold">!</span>
          )}
        </span>
      </div>

      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <h2 className="text-xl font-semibold text-white">
          {ok ? "Selfie looks good" : "This photo needs another try"}
        </h2>
        {ok ? (
          <p className="text-sm text-slate-400">Every check passed. You can download the photo.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-left">
            {issues.map((i) => (
              <li
                key={i}
                className="flex items-center gap-2.5 rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-sm text-amber-200"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-amber-400/20 text-xs font-bold text-amber-300">
                  !
                </span>
                {i}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onRetake}
          className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
        >
          Retake
        </button>
        <a
          href={image}
          download="selfie.jpg"
          className="rounded-full bg-scan-400 px-6 py-2.5 text-sm font-semibold text-night-950 hover:bg-scan-300"
        >
          Download
        </a>
      </div>
    </div>
  );
}
