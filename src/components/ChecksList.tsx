import type { FaceChecks } from "@/lib/face";

const ROWS: { label: string; pass: (c: FaceChecks) => boolean }[] = [
  { label: "One face in view", pass: (c) => c.faceCount === 1 },
  { label: "Good distance", pass: (c) => c.faceCount > 0 && c.distance === "ok" },
  { label: "Face centred", pass: (c) => c.isFaceCentered },
  { label: "Looking straight", pass: (c) => c.isLookingStraight },
  { label: "Eyes open", pass: (c) => c.areEyesOpen },
  { label: "No glasses", pass: (c) => c.faceCount > 0 && !c.isWearingGlasses },
];

export default function ChecksList({ checks }: { checks: FaceChecks | null }) {
  return (
    <ul className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
      {ROWS.map(({ label, pass }) => {
        const ok = checks ? pass(checks) : false;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                ok ? "bg-emerald-500" : "bg-zinc-300"
              }`}
            >
              {ok ? "✓" : ""}
            </span>
            <span className={ok ? "text-zinc-900" : "text-zinc-500"}>{label}</span>
          </li>
        );
      })}
    </ul>
  );
}
