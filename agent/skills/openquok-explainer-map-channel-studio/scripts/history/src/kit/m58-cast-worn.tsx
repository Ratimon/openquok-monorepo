// Copied for m58 from the stickbook kit (src/kit/cast/worn.tsx); ours. Imports rewired to m58-* copies.
// <Worn>: wrap a costume overlay that a scene draws OVER a figure (a helmet, a hat, a pauldron placed at stickHead /
// stickPoint). With a silhouette cast in charge it floods to the cast's ink so the piece becomes part of the
// outline; with any other cast it draws unchanged. Use it inside the overlay component, before its own <Lit>.
import { useContext, type ReactNode } from "react";
import { Silhouette } from "./m58-light";
import { CastCtx } from "./m58-cast-context";

export function Worn({ children }: { children: ReactNode }) {
  const ink = useContext(CastCtx)?.ink;
  return ink ? <Silhouette color={ink}>{children}</Silhouette> : <>{children}</>;
}
