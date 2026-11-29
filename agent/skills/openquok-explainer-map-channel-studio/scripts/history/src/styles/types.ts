import type React from "react";

/** Sales-page metadata for one map style (on-screen copy rules: no em dash, no trailing period on captions). */
export type StyleMeta = {
  id: string; // m01..m32
  nameEn: string;
  /** One line: what the style looks like and what it is good for. */
  desc: string;
  /** Channel niches that fit the style best. */
  niches: string[];
  /** Main palette hex colours, background first. */
  palette: string[];
  /** The clip's mini-story in one line. */
  story: string;
  /** Data credits shown on screen. */
  credits: string[];
  /** Frame used for the poster still. */
  poster: number;
  /** Clip length in seconds (default 15). */
  seconds?: number;
  /** Gallery tag; tagged styles are listed first on /map, in id order. */
  tag?: string;
};

export type StyleModule = { meta: StyleMeta; Scene: React.FC };