// Copied for m58 from the stickbook kit (src/kit/cast/context.ts); ours. Imports rewired to m58-* copies.
// The cast switch: a React context that tells <Stick> which cast draws it. Kept free of the cast modules so
// stick.tsx can import it without an import cycle (the casts import the stick's skeleton).
import { createContext, useContext, type ReactNode } from "react";
import type { CastMember } from "./m58-cast-types";

/** The cast in charge of a subtree: `draw` turns the Stick props (+ optional `who`) of one figure into that cast's figure. */
export type CastDraw = {
  id: string;
  draw: (p: CastMember) => ReactNode;
  /** Head-local scale: the cast's head frame / the stick head frame (r = 120). Overlays authored on the stick head
   *  (eye glows, glasses, helmets placed by hand) multiply their head-local offsets by it. */
  headK: number;
  /** Silhouette casts: the colour that costume overlays drawn by the scene (helmets, hats, pauldrons) flood to, so
   *  they join the figure's outline (see <Worn>). Undefined = overlays keep their colours. */
  ink?: string;
};

/** null = no provider: <Stick> draws the white round-head stick figure. */
export const CastCtx = createContext<CastDraw | null>(null);

/** Head-local scale of the cast in charge (1 for the stick figure). */
export const useHeadK = () => useContext(CastCtx)?.headK ?? 1;
