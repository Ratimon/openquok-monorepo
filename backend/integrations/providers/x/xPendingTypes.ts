import type { XResolvedSettings } from "./xPublish.js";

/** Opaque state carried between `postPending`, `checkPostStatus`, and `finalizePost`. */
export type XPendingData = {
    message: string;
    settings: XResolvedSettings;
    mediaIds: string[];
    coverMediaId?: string;
    inlineMediaIds?: Record<string, string>;
    processingIds: string[];
    attempting?: boolean;
    confirmed?: boolean;
};