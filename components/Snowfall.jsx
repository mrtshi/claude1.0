import React from "react";

// Deterministic positions keep the snowfall stable between renders.
const FLAKES = Array.from({ length: 76 }, (_, i) => {
  const size = 8 + ((i * 17) % 17);
  return {
    left: `${(i * 47 + 13) % 100}%`,
    size: `${size}px`,
    duration: `${9 + ((i * 11) % 17)}s`,
    delay: `${-((i * 7) % 29)}s`,
    drift: `${-55 + ((i * 23) % 111)}px`,
    sway: `${2.5 + ((i * 5) % 5)}s`,
    opacity: 0.48 + ((i * 13) % 48) / 100,
    blur: i % 7 === 0 ? "0.8px" : "0px",
  };
});

export default function Snowfall() {
  return (
    <div className="snowfall-layer" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className={`snowflake ${i % 5 === 0 ? "snowflake--soft" : ""}`}
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}, ${flake.sway}`,
            animationDelay: `${flake.delay}, ${flake.delay}`,
            "--snow-drift": flake.drift,
            "--snow-blur": flake.blur,
          }}
        />
      ))}
      <div className="snowdrift snowdrift--back" />
      <div className="snowdrift snowdrift--front" />
      {["left", "right"].map((side) => (
        <div key={side} className={`holiday-garland holiday-garland--${side}`}>
          {[0, 1, 2].map((strand) => (
            <div key={strand} className={`garland-strand garland-strand--${strand}`}>
              <svg className="garland-wire" viewBox="0 0 64 900" preserveAspectRatio="none" aria-hidden="true">
                <path d="M32 0 C8 90 56 150 32 225 S8 360 32 450 S56 585 32 675 S8 810 32 900" />
              </svg>
              {Array.from({ length: 30 }, (_, i) => (
                <span
                  key={i}
                  className="garland-bulb"
                  style={{
                    top: `${1.5 + i * 3.35}%`,
                    left: `${25 + ((i + strand) % 2) * 24}%`,
                    "--bulb-delay": `${-((i * 13 + strand * 7) % 31) / 10}s`,
                    "--bulb-size": `${4.5 + ((i * 7 + strand * 3) % 3) * 0.7}px`,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
