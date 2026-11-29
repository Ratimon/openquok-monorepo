// m58 cutaway sets: three painted 2.5D sets drawn in code (street/quay, office/war room, trench/dig/survey field), the
// iris that carries the camera from a map pin into a scene and back, and a QA sheet of every variant.
// Contract and shared finish: src/kit/m58-set-kit.tsx.
import type { ReactNode } from "react";
import type { Mood, SetDef } from "./m58-set-kit";
import { FONT } from "./m58-chrome";
import { SetField } from "./m58-set-field";
import { SetOffice } from "./m58-set-office";
import { SetStreet } from "./m58-set-street";

export { SetField, SetOffice, SetStreet };
export type { Mood, SetDef, SetProps, Stage } from "./m58-set-kit";

/**
 * Circular reveal from a map pin (x, y): k 0 closed .. 1 the circle covers the whole frame. A thin warm ring rides the
 * edge while it opens, so the cut reads as "zooming into the pin".
 */
export function Iris({ W, H, x, y, k, children }: { W: number; H: number; x: number; y: number; k: number; children: ReactNode }) {
  if (k <= 0) return null;
  const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
  const r = Math.max(1, far * k * k * (3 - 2 * k));
  const ring = k < 1 ? 1 - k : 0;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, clipPath: k >= 1 ? undefined : `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)` }}>{children}</div>
      {ring > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <circle cx={x} cy={y} r={r} fill="none" stroke="#FFB52E" strokeWidth={6 + 10 * ring} opacity={Math.min(1, ring * 2.5)} />
          <circle cx={x} cy={y} r={r + 10} fill="none" stroke="#FFF4DD" strokeWidth={2.5} opacity={Math.min(1, ring * 2)} />
        </svg>
      )}
    </div>
  );
}

const SHEET: [SetDef, string, Mood, string][] = [
  [SetStreet, "street", "warm", "Street · warm"],
  [SetStreet, "quay", "day", "Quay · day"],
  [SetStreet, "street", "night", "Street · night"],
  [SetOffice, "office", "warm", "Office · warm"],
  [SetOffice, "warroom", "night", "War room · night"],
  [SetField, "trench", "fog", "Trench · fog"],
  [SetField, "trench", "night", "Trench · night"],
  [SetField, "dig", "dust", "Digging · dust"],
  [SetField, "survey", "day", "Desert survey · day"],
];

/** 3 x 3 grid of every set variant at one mood each (QA and the book's set page). */
export function SET_SHEET({ W, H, t }: { W: number; H: number; t: number }) {
  const cw = W / 3, ch = H / 3;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#1b1410" }}>
      {SHEET.map(([S, variant, mood, label], i) => {
        const x = (i % 3) * cw, y = Math.floor(i / 3) * ch;
        return (
          <div key={i} style={{ position: "absolute", left: x + 4, top: y + 4, width: 1920, height: 1080, transform: `scale(${(cw - 8) / 1920})`, transformOrigin: "0 0", overflow: "hidden" }}>
            <S.Back W={1920} H={1080} t={t} variant={variant} mood={mood} />
            <S.Front W={1920} H={1080} t={t} variant={variant} mood={mood} />
            <div style={{ position: "absolute", left: 30, top: 24, fontFamily: FONT.head, fontSize: 64, color: "#FFF4DD", textShadow: "0 3px 10px rgba(0,0,0,0.7)" }}>{label}</div>
          </div>
        );
      })}
    </div>
  );
}
