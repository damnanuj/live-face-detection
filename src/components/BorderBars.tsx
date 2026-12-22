import { memo } from "react";

interface Props {
  radius: number;
  valid: boolean;
  bars?: number;
}

// Ring of thin bars around the camera circle; turns green when the selfie is valid.
function BorderBars({ radius, valid, bars = 160 }: Props) {
  const barWidth = 22;
  const barHeight = 1.5;

  return (
    <>
      {Array.from({ length: bars }, (_, i) => {
        const angle = (i / bars) * 360;
        const rad = (angle * Math.PI) / 180;
        const r = radius - barWidth / 2;
        // Round so server and client render identical styles.
        const x = Math.round(Math.cos(rad) * r * 100) / 100;
        const y = Math.round(Math.sin(rad) * r * 100) / 100;
        return (
          <span
            key={i}
            className={`absolute rounded-sm transition-colors duration-300 ${
              valid ? "bg-emerald-500" : "bg-zinc-300"
            }`}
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
