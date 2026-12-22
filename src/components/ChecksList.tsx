import type { FaceChecks } from "@/lib/face";

export const CHECKS: { label: string; hint: string; pass: (c: FaceChecks) => boolean }[] = [
  { label: "One face", hint: "Only you in the frame", pass: (c) => c.faceCount === 1 },
  { label: "Distance", hint: "Not too close or too far", pass: (c) => c.faceCount > 0 && c.distance === "ok" },
  { label: "Centred", hint: "Face in the middle of the circle", pass: (c) => c.isFaceCentered },
  { label: "Looking straight", hint: "Head level, facing the camera", pass: (c) => c.isLookingStraight },
  { label: "Eyes open", hint: "Both eyes clearly open", pass: (c) => c.areEyesOpen },
  { label: "No glasses", hint: "Take off glasses or sunglasses", pass: (c) => c.faceCount > 0 && !c.isWearingGlasses },
];

export const passedCount = (checks: FaceChecks | null) =>
  checks ? CHECKS.filter((c) => c.pass(checks)).length : 0;

export default function ChecksList({ checks }: { checks: FaceChecks | null }) {
  const passed = passedCount(checks);
  const all = passed === CHECKS.length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold text-white">Checks</h2>
          <span className={`text-sm font-medium ${all ? "text-emerald-400" : "text-slate-400"}`}>
            {passed} of {CHECKS.length} passed
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-300 ${
              all ? "bg-emerald-400" : "bg-scan-400"
            }`}
            style={{ width: `${(passed / CHECKS.length) * 100}%` }}
          />
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {CHECKS.map(({ label, hint, pass }) => {
          const ok = checks ? pass(checks) : false;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-300 ${
                ok ? "border-emerald-400/25 bg-emerald-400/5" : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
                  ok ? "bg-emerald-400 text-night-950" : "border border-white/15 text-transparent"
                }`}
              >
                <CheckIcon />
              </span>
              <div className="min-w-0">
                <p className={`text-sm font-medium ${ok ? "text-white" : "text-slate-300"}`}>{label}</p>
                <p className="truncate text-xs text-slate-500">{hint}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
