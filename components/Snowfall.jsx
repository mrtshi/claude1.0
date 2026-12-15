import React from "react";

// Fixed, deterministic snowfall avoids layout shifts and keeps the effect lightweight.
const FLAKES = Array.from({ length: 92 }, (_, i) => ({
  left: `${(i * 47 + 13) % 100}%`,
  size: `${3 + ((i * 17) % 8)}px`,
  duration: `${10 + ((i * 11) % 19)}s`,
  delay: `${-((i * 7) % 31)}s`,
  drift: `${-42 + ((i * 23) % 85)}px`,
  opacity: 0.42 + ((i * 13) % 50) / 100,
  blur: i % 8 === 0 ? "1px" : "0px",
}));

function FirBranch({ side }) {
  const mirror = side === "right" ? "translate(180 0) scale(-1 1)" : undefined;
  const twigs = Array.from({ length: 17 }, (_, i) => {
    const y = 24 + i * 12;
    const length = 34 + (i % 4) * 7;
    const rise = i % 2 === 0 ? -1 : 1;
    return { y, length, rise };
  });

  return (
    <svg className={`fir-branch fir-branch--${side}`} viewBox="0 0 180 250" aria-hidden="true">
      <g transform={mirror}>
        <path d="M12 8 C42 45 58 90 83 130 S130 205 166 244" fill="none" stroke="#493d2d" strokeWidth="5" strokeLinecap="round" />
        {twigs.map((twig, i) => {
          const x = 18 + i * 8.2;
          const y = twig.y;
          const endX = Math.min(166, x + twig.length);
          const endY = y + (i % 2 === 0 ? 19 : -17);
          return (
            <g key={i}>
              <path d={`M${x} ${y} Q${x + 13} ${y + twig.rise * 4} ${endX} ${endY}`} fill="none" stroke="#315b3e" strokeWidth="3.2" strokeLinecap="round" />
              {Array.from({ length: 9 }, (_, j) => {
                const t = j / 8;
                const nx = x + (endX - x) * t;
                const ny = y + (endY - y) * t;
                const spread = 10 + (j % 3) * 2;
                return (
                  <g key={j}>
                    <path d={`M${nx} ${ny} l${-spread} ${-spread * 0.85}`} stroke="#214b32" strokeWidth="2.1" strokeLinecap="round" />
                    <path d={`M${nx + 1} ${ny + 1} l${-spread * 0.7} ${spread * 0.9}`} stroke="#3f7650" strokeWidth="2" strokeLinecap="round" />
                    <path d={`M${nx + 2} ${ny - 1} l${spread * 0.65} ${-spread}`} stroke="#477e55" strokeWidth="1.8" strokeLinecap="round" />
                  </g>
                );
              })}
              <path d={`M${x + 5} ${y - 2} Q${x + 20} ${y - 7} ${endX - 4} ${endY - 5}`} fill="none" stroke="#f7fbff" strokeWidth="3.4" strokeLinecap="round" opacity=".92" />
              <path d={`M${x + 13} ${y + 4} Q${x + 24} ${y + 2} ${endX - 12} ${endY + 2}`} fill="none" stroke="#eaf3f8" strokeWidth="2.2" strokeLinecap="round" opacity=".86" />
            </g>
          );
        })}
        <path d="M10 7 Q24 4 34 22 Q26 21 19 17 Q14 14 10 7Z" fill="#fff" opacity=".96" />
        <path d="M72 112 Q90 109 99 127 Q86 126 72 112Z" fill="#f7fbff" opacity=".9" />
        <path d="M130 198 Q145 194 155 214 Q141 211 130 198Z" fill="#fff" opacity=".94" />
      </g>
    </svg>
  );
}

export default function Snowfall() {
  return (
    <div className="snowfall-layer" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className={`snowflake ${i % 6 === 0 ? "snowflake--soft" : ""}`}
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}, ${2.8 + (i % 5) * 0.7}s`,
            animationDelay: `${flake.delay}, ${flake.delay}`,
            "--snow-drift": flake.drift,
            "--snow-blur": flake.blur,
          }}
        />
      ))}
      <FirBranch side="left" />
      <FirBranch side="right" />
      <div className="window-snow window-snow--left" />
      <div className="window-snow window-snow--right" />
      <div className="snowdrift snowdrift--back" />
      <div className="snowdrift snowdrift--front" />
    </div>
  );
}
