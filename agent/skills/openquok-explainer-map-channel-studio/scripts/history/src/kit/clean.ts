// "Clean frame" mode for cover art: Root passes input prop `clean: true` and the clip's own text layers (hook, captions,
// the comment question, credits) step aside, so tools/cover.ts --from-frame can grab the map and its props as the art
// of a cover (the cover draws its own headline). Map labels, chips, cards and photos stay: they are part of the picture.
import { createContext, useContext } from "react";

export const CleanFrame = createContext(false);
export const useClean = () => useContext(CleanFrame);
