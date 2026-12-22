/* eslint-disable @next/next/no-img-element -- local data URL preview */

interface Props {
  image: string;
  issues: string[];
  onRetake: () => void;
}

export default function SelfiePreview({ image, issues, onRetake }: Props) {
  const ok = issues.length === 0;

  return (
    <div className="flex flex-col items-center gap-5">
      <img
        src={image}
        alt="Selfie"
        className="size-64 rounded-full border-4 object-cover sm:size-80"
        style={{ borderColor: ok ? "#10b981" : "#f59e0b" }}
      />

      {ok ? (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
          Selfie looks good
        </p>
      ) : (
        <ul className="flex flex-col gap-1 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {issues.map((i) => (
            <li key={i}>• {i}</li>
          ))}
        </ul>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onRetake}
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Retake
        </button>
        <a
          href={image}
          download="selfie.jpg"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Download
        </a>
      </div>
    </div>
  );
}
