import React from "react";

const FLAKES = Array.from({ length: 42 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  size: `${4 + ((i * 13) % 7)}px`,
  duration: `${11 + ((i * 7) % 14)}s`,
  delay: `${-((i * 5) % 24)}s`,
  drift: `${-35 + ((i * 19) % 71)}px`,
  opacity: 0.35 + ((i * 17) % 60) / 100,
}));

export default function Snowfall() {
  return (
    <div className="snowfall-layer" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            "--snow-drift": flake.drift,
          }}
        />
      ))}
    </div>
  );
}
