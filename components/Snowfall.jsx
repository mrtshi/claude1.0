import React from "react";

// A layered snowfall: a mix of crisp flakes and softly glowing foreground flakes.
const FLAKES = Array.from({ length: 72 }, (_, i) => ({
  left: `${(i * 43 + 7) % 100}%`,
  size: `${10 + ((i * 17) % 13)}px`,
  duration: `${9 + ((i * 11) % 17)}s`,
  delay: `${-((i * 7) % 26)}s`,
  drift: `${-48 + ((i * 23) % 97)}px`,
  opacity: 0.58 + ((i * 19) % 34) / 100,
  glyph: i % 3 === 0 ? "❅" : i % 3 === 1 ? "❄" : "✧",
  blur: i % 7 === 0 ? "0.35px" : "0px",
}));

export default function Snowfall() {
  return (
    <div className="snowfall-layer" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className={`snowflake ${i % 5 === 0 ? "snowflake--soft" : ""}`}
          style={{
            left: flake.left,
            fontSize: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            "--snow-drift": flake.drift,
            "--snow-blur": flake.blur,
          }}
        >
          {flake.glyph}
        </span>
      ))}
    </div>
  );
}
