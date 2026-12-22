import { memo } from "react";

interface Props {
  radius: number;
  valid: boolean;
  progress?: number; // 0..1, share of checks passed
  bars?: number;
}

// Ring of thin bars around the camera circle. Lights up as checks pass and
// turns green when the selfie is valid.
function BorderBars({ radius, valid, progress = 0, bars = 160 }: Props) {
  const barWidth = 22;
  const barHeight = 1.5;
  const lit = Math.round(progress * bars);

  return (
    <>
      {Array.from({ length: bars }, (_, i) => {
        // Start at the top and go clockwise.
        const angle = (i / bars) * 360 - 90;
        const rad = (angle * Math.PI) / 180;
        const r = radius - barWidth / 2;
        // Round so server and client render identical styles.
        const x = Math.round(Math.cos(rad) * r * 100) / 100;
        const y = Math.round(Math.sin(rad) * r * 100) / 100;
        const color = valid ? "bg-emerald-400" : i < lit ? "bg-scan-400" : "bg-white/15";
        return (
          <span
            key={i}
            className={`absolute rounded-sm transition-colors duration-300 ${color}`}
            style={{
              width: barWidth,
              height: barHeight,
              left: radius + x - barWidth / 2,
              top: radius + y - barHeight / 2,
              transform: `rotate(${angle}deg)`,
            }}
          />
        );
      })}
    </>
  );
}

// 160 bars: skip re-rendering unless the size or state changes.
export default memo(BorderBars);
