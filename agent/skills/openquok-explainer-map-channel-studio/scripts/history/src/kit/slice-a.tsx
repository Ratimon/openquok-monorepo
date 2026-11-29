// Slice A (m02-m07) helper: data credits that wrap onto stacked lines in the narrow 9:16 frame.
import { F } from "./fonts";
import { Attribution } from "./ui";

/** Credits joined with " · "; in portrait each credit gets its own right-aligned line. */
export function Credits({ credits, portrait, color, font = F("Source Sans 3"), size, bottom = 18, side = 26 }: { credits: string[]; portrait: boolean; color?: string; font?: string; size?: number; bottom?: number; side?: number }) {
  const lines = portrait ? credits : [credits.join(" · ")];
  return (
    <>
      {lines.map((text, i) => (
        <Attribution key={i} text={text} color={color} font={font} size={size ?? (portrait ? 15 : 16)} bottom={bottom + (lines.length - 1 - i) * 22} side={side} />
      ))}
    </>
  );
}
