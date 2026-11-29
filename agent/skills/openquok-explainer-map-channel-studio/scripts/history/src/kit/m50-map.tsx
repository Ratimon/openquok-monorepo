// m50 map sheet: dark navy sea with ripple lines along the coast, parchment land with a printed inner edge, a faint
// 1° graticule, overview rivers (Natural Earth) that hand over to true-width local rivers (OpenStreetMap) as the camera
// closes in, a territory tint for the place the story is about, and a flood layer that drowns everything around it.
// Everything sits in one plane transform; line weights are screen px (non-scaling) unless a real width is given.
import type { GeoProjection } from "d3-geo";
import { clamp01, lineD, pathOf, planeTransform, projLine, type Cam, type LL } from "./core";
import { WHY } from "./m50-why";

const NS = { vectorEffect: "non-scaling-stroke" as const };

/** A local river with its real width (km) and how strongly it is lit (0..1, glow + flow dashes). */
export type WetLine = { pts: LL[]; widthKm: number; lit?: number };

/** Plane units per km for an eqc projection built with `scale` (units per radian). */
export const unitsPerKm = (scale: number) => scale / 6371.0088;

export function WhyMap({ W, H, cam, proj, scale, land, rivers, main, wet, wetK, region, regionK = 0, regionColor = WHY.red, flood = 0, t }: {
  W: number; H: number; cam: Cam; proj: GeoProjection; scale: number;
  land: LL[][][]; rivers: LL[][]; main: LL[]; wet: WetLine[]; wetK: number;
  region?: LL[]; regionK?: number; regionColor?: string; flood?: number; t: number;
}) {
  const P = pathOf(proj);
  const landD = P({ type: "MultiPolygon", coordinates: land }) ?? "";
  const pxKm = unitsPerKm(scale) * cam.k;
  const regionD = region ? lineD(projLine(proj, region)) + "Z" : "";
  const overK = 1 - wetK;
  // flood sheet: a big box around the region with the region cut out (even-odd)
  let floodD = "";
  if (flood > 0 && region) {
    const c = region[0];
    const box = projLine(proj, [[c[0] - 0.6, c[1] - 0.6], [c[0] + 0.6, c[1] - 0.6], [c[0] + 0.6, c[1] + 0.6], [c[0] - 0.6, c[1] + 0.6]]);
    floodD = lineD(box) + "Z" + regionD;
  }
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="m50sea" cx="50%" cy="45%" r="75%">
          <stop offset="0%" stopColor="#14284A" />
          <stop offset="100%" stopColor={WHY.seaDeep} />
        </radialGradient>
        <clipPath id="m50land">
          <path d={landD} transform={planeTransform(cam, W, H)} />
        </clipPath>
        {/* paper grain (screen px) */}
        <pattern id="m50grain" width={34} height={34} patternUnits="userSpaceOnUse">
          <circle cx={5} cy={7} r={1.3} fill={WHY.landEdge} />
          <circle cx={22} cy={18} r={1} fill={WHY.landEdge} />
          <circle cx={13} cy={29} r={1.5} fill={WHY.landShade} />
          <path d="M26 5l4 2M3 22l3 -2" stroke={WHY.landEdge} strokeWidth={1.2} strokeLinecap="round" />
        </pattern>
        {/* flood ripples in screen px, drifting with t; the transform undoes the plane transform */}
        <pattern id="m50wave" width={64} height={34} patternUnits="userSpaceOnUse" patternTransform={`translate(${cam.x} ${cam.y}) scale(${1 / cam.k}) translate(${-W / 2 + ((t * 16) % 64)} ${-H / 2})`}>
          <path d="M6 12q8 -7 16 0t16 0M38 29q8 -7 16 0" fill="none" stroke={WHY.riverLit} strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#m50sea)" />
      <g transform={planeTransform(cam, W, H)}>
        {/* ripple lines on the sea side: the coast stroked wide under the land */}
        <g fill="none" strokeLinejoin="round">
          {([[64, WHY.seaLine, 0.16], [56, WHY.sea, 1], [40, WHY.seaLine, 0.24], [32, WHY.sea, 1], [18, WHY.seaLine, 0.4]] as const).map(([sw, c, o], i) => (
            <path key={i} d={landD} stroke={c} strokeWidth={sw} opacity={o} style={NS} />
          ))}
        </g>
        <path d={landD} fill={WHY.land} />
      </g>
      {/* printed inner edge */}
      <g clipPath="url(#m50land)">
        <g transform={planeTransform(cam, W, H)}>
          <path d={landD} fill="none" stroke={WHY.landShade} strokeWidth={26} opacity={0.75} style={NS} />
          <path d={landD} fill="none" stroke={WHY.landEdge} strokeWidth={8} opacity={0.5} style={NS} />
        </g>
      </g>
      <rect width={W} height={H} fill="url(#m50grain)" opacity={0.55} clipPath="url(#m50land)" />
      <g transform={planeTransform(cam, W, H)}>
        <path d={landD} fill="none" stroke={WHY.coast} strokeWidth={2.6} style={NS} />
        <Graticule proj={proj} />
        {overK > 0.01 && (
          <g opacity={overK}>
            {rivers.map((r, i) => <path key={i} d={lineD(projLine(proj, r))} fill="none" stroke={WHY.river} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} style={NS} />)}
            <path d={lineD(projLine(proj, main))} fill="none" stroke={WHY.river} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" style={NS} />
          </g>
        )}
        {flood > 0 && (
          <g opacity={clamp01(flood)}>
            <path d={floodD} fill="#2B7BC0" fillRule="evenodd" opacity={0.72} />
            <path d={floodD} fill="url(#m50wave)" fillRule="evenodd" />
          </g>
        )}
        {region && regionK > 0 && (
          <g opacity={clamp01(regionK)}>
            <path d={regionD} fill={regionColor} opacity={0.28} />
            <path d={regionD} fill="none" stroke={regionColor} strokeWidth={3} strokeDasharray="10 6" style={NS} />
          </g>
        )}
        {wetK > 0.01 && (
          <g opacity={wetK}>
            {wet.map((w, i) => {
              const d = lineD(projLine(proj, w.pts));
              const sw = Math.max(2.5, w.widthKm * pxKm);
              const lit = w.lit ?? 0;
              return (
                <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
                  {lit > 0 && <path d={d} stroke={WHY.riverLit} strokeWidth={sw + 22} opacity={0.35 * lit} style={NS} />}
                  <path d={d} stroke={WHY.coast} strokeWidth={sw + 4} opacity={0.55} style={NS} />
                  <path d={d} stroke={WHY.river} strokeWidth={sw} style={NS} />
                  {lit > 0 && <path d={d} stroke={WHY.riverLit} strokeWidth={Math.max(2, sw * 0.18)} strokeDasharray="10 26" strokeDashoffset={-t * 40} opacity={0.9 * lit} style={NS} />}
                </g>
              );
            })}
          </g>
        )}
      </g>
    </svg>
  );
}

function Graticule({ proj }: { proj: GeoProjection }) {
  const lines: LL[][] = [];
  for (let lon = 94; lon <= 108; lon++) lines.push([[lon, 6], [lon, 22]]);
  for (let lat = 6; lat <= 22; lat++) lines.push([[94, lat], [108, lat]]);
  return <path d={lines.map((l) => lineD(projLine(proj, l))).join("")} fill="none" stroke="#FFFFFF" strokeWidth={1} opacity={0.08} style={NS} />;
}
