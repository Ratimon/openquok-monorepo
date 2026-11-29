// Copied for m58 from the stickbook kit (src/kit/cast/types.ts); ours. Imports rewired to m58-* copies.
// The cast interface: every cast takes the Stick's props (same Pose, same skeleton, same anchors) plus an optional
// `who` (the person's identity for casts that draw people). The stick figure ignores `who`.
import type { Hat, StickProps } from "./m58-stick";

/** Registered casts (src/kit/cast/index.tsx: CASTS). "stick" is the default white round-head figure. */
export type CastId = "stick" | "flat-human" | "silhouette" | "mannequin" | "chibi";

/** Hair silhouettes shared by the people casts (flat-human draws them in colour, silhouette in black). */
export type HairStyle = "short" | "side" | "buzz" | "curly" | "long" | "bob" | "bun" | "ponytail" | "bald" | "messy";

/** The stick's hats plus the people casts' extras. The period hats from "kepi" on are drawn by the chibi cast only;
 *  the other people casts draw no hat for them (hatParts' default). */
export type CastHat =
  | Hat
  | "fedora"
  | "beanie"
  | "kepi"
  | "bicorne"
  | "tophat"
  | "fez"
  | "navalcap"
  | "pith"
  | "helmet-brodie"
  | "helmet-round"
  | "turban"
  | "keffiyeh"
  | "bonnet"
  | "boater";

/** Chibi garments: military tunic (belt, buttons, epaulettes), knee-length frock coat, ankle-length robe (galabiya),
 *  long dress, sailor blouse, shirt + waistcoat. */
export type CastCoat = "tunic" | "frock" | "robe" | "dress" | "sailor" | "vest";

/** Who a figure is. Every field is optional; casts read what they can draw and ignore the rest. */
export type Who = {
  /** Skin tone of a person (flat-human; `SKIN` lists six). A creature's colour comes from Stick `skin` instead. */
  tone?: string;
  hair?: HairStyle;
  hairColor?: string;
  /** Iris colour (flat-human). */
  eyes?: string;
  /** Body and face cues: "f" = lashes, lip tint, narrower shoulders, wider hips. */
  gender?: "f" | "m";
  /** child ≈ 0.68 × height with a bigger head; teen 0.9 ×; elder = grey hair and face lines (no stoop: the head
   *  stays on the skeleton's head point, so anchors and head overlays still fit; stoop with the pose instead). */
  age?: "child" | "teen" | "adult" | "elder";
  build?: "slim" | "average" | "broad" | "heavy";
  beard?: "none" | "stubble" | "beard" | "goatee";
  glasses?: boolean;
  /** Overrides `outfit.hat` for the people casts. */
  hat?: CastHat;
  /** Hat colour (chibi; default per hat). */
  hatColor?: string;
  /** Side colour (chibi): hat band, collar tab and cuffs. The colour language for sides (CHIBI_BAND). */
  band?: string;
  /** Chibi garment; unset = shirt + trousers (or the scene outfit's top). */
  coat?: CastCoat;
  /** Moustache (chibi; `outfit.stache` = walrus). */
  stache?: "none" | "walrus" | "curl" | "thin";
  /** Everyday clothes used when the scene's `outfit` leaves the top / bottom unset. */
  shirt?: string;
  pants?: string;
  shoes?: string;
  /** Knee skirt instead of trousers in the everyday clothes. */
  skirt?: boolean;
  /** Backpack (survival, travel). */
  pack?: boolean;
  /** Mannequin finish (body colour), e.g. MANNEQUIN_FINISH.walnut. */
  finish?: string;
};

/** Props of every cast member: exactly the Stick's props (pose, face, look, blink, outfit, hold, held, headwear, lit,
 *  clipBelow, …) plus `who`, and `talk` = 0..1 mouth open for character lines (chibi flaps its mouth; other casts
 *  ignore it). Write a beat once with these; any cast can play it. */
export type CastMember = StickProps & { who?: Who; talk?: number };
