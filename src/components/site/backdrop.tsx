"use client";

import { motion, useReducedMotion } from "motion/react";

// Large soft color fields that drift slowly. Radial gradients fade out on their
// own, so no CSS blur filter is needed and only `transform` is animated.
const blobs = [
  { color: "var(--aurora-1)", size: "62rem", top: "-22rem", left: "-18rem", x: [0, 140, -60, 0], y: [0, 90, 160, 0], duration: 38 },
  { color: "var(--aurora-2)", size: "52rem", top: "8rem", left: "55%", x: [0, -160, 40, 0], y: [0, 120, -40, 0], duration: 46 },
  { color: "var(--aurora-3)", size: "48rem", top: "60%", left: "10%", x: [0, 120, 220, 0], y: [0, -140, -40, 0], duration: 52 },
  { color: "var(--aurora-4)", size: "40rem", top: "75%", left: "65%", x: [0, -120, -40, 0], y: [0, -80, 60, 0], duration: 42 },
];

// Fine film grain so the gradients don't band.
const grain =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Page background: drifting aurora color fields with a light grain overlay. */
export function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full will-change-transform"
          style={{
            width: b.size,
            height: b.size,
            top: b.top,
            left: b.left,
            background: `radial-gradient(circle at center, ${b.color}, transparent 65%)`,
          }}
          animate={reduce ? undefined : { x: b.x, y: b.y, scale: [1, 1.12, 0.95, 1] }}
          transition={{ duration: b.duration, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <div className="absolute inset-0 opacity-[var(--grain-opacity)] mix-blend-overlay" style={{ backgroundImage: grain }} />
    </div>
  );
}
