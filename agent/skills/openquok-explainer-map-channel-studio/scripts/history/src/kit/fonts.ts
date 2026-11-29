// OFL faces via @remotion/google-fonts (Latin subsets). Noto Serif TC ships under public/fonts/ (Han labels in m56).
// Legacy Thai catalog names in older styles resolve through LEGACY to the same Latin stacks.
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { loadFont as loadArchivo } from "@remotion/google-fonts/Archivo";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { loadFont as loadBarlowCondensed } from "@remotion/google-fonts/BarlowCondensed";
import { loadFont as loadBebasNeue } from "@remotion/google-fonts/BebasNeue";
import { loadFont as loadDMSans } from "@remotion/google-fonts/DMSans";
import { loadFont as loadIBMPlexSans } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadLato } from "@remotion/google-fonts/Lato";
import { loadFont as loadLexend } from "@remotion/google-fonts/Lexend";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadNunito } from "@remotion/google-fonts/Nunito";
import { loadFont as loadOpenSans } from "@remotion/google-fonts/OpenSans";
import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";
import { loadFont as loadOutfit } from "@remotion/google-fonts/Outfit";
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadRoboto } from "@remotion/google-fonts/Roboto";
import { loadFont as loadRobotoCondensed } from "@remotion/google-fonts/RobotoCondensed";
import { loadFont as loadSourceSans3 } from "@remotion/google-fonts/SourceSans3";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadWorkSans } from "@remotion/google-fonts/WorkSans";

const RESOLVE = new Map<string, string>();
const WAITS: Array<() => Promise<void>> = [];

/** Deprecated Thai / regional catalog names → Latin families we still load. */
const LEGACY: Record<string, string> = {
  "Athiti": "Inter",
  "Bai Jamjuree": "Barlow",
  "Chakra Petch": "Barlow Condensed",
  "Charm": "Roboto",
  "Charmonman": "Roboto",
  "Chonburi": "Oswald",
  "IBM Plex Sans Thai": "IBM Plex Sans",
  "Itim": "Nunito",
  "Kanit": "Inter",
  "Kodchasan": "DM Sans",
  "Mali": "Nunito",
  "Mitr": "Barlow",
  "Niramit": "Work Sans",
  "Pridi": "DM Sans",
  "Prompt": "Inter",
  "Sarabun": "Source Sans 3",
  "Sriracha": "Roboto",
  "Srisakdi": "Bebas Neue",
  "Taviraj": "DM Sans",
  "Trirong": "IBM Plex Sans",
};

function google(name: string, family: string, wait: () => Promise<void>) {
  RESOLVE.set(name, family);
  WAITS.push(wait);
}

const inter = loadInter("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Inter", inter.fontFamily, () => inter.waitUntilDone());
const dm = loadDMSans("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("DM Sans", dm.fontFamily, () => dm.waitUntilDone());
const plex = loadIBMPlexSans("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("IBM Plex Sans", plex.fontFamily, () => plex.waitUntilDone());
const barlow = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Barlow", barlow.fontFamily, () => barlow.waitUntilDone());
const barlowC = loadBarlowCondensed("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Barlow Condensed", barlowC.fontFamily, () => barlowC.waitUntilDone());
const oswald = loadOswald("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Oswald", oswald.fontFamily, () => oswald.waitUntilDone());
const space = loadSpaceGrotesk("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Space Grotesk", space.fontFamily, () => space.waitUntilDone());
const outfit = loadOutfit("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Outfit", outfit.fontFamily, () => outfit.waitUntilDone());
const source = loadSourceSans3("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Source Sans 3", source.fontFamily, () => source.waitUntilDone());
const roboto = loadRoboto("normal", { weights: ["400", "700"], subsets: ["latin"] });
google("Roboto", roboto.fontFamily, () => roboto.waitUntilDone());
const robotoC = loadRobotoCondensed("normal", { weights: ["400", "700"], subsets: ["latin"] });
google("Roboto Condensed", robotoC.fontFamily, () => robotoC.waitUntilDone());
const open = loadOpenSans("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Open Sans", open.fontFamily, () => open.waitUntilDone());
const work = loadWorkSans("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Work Sans", work.fontFamily, () => work.waitUntilDone());
const mont = loadMontserrat("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Montserrat", mont.fontFamily, () => mont.waitUntilDone());
const lato = loadLato("normal", { weights: ["400", "700"], subsets: ["latin"] });
google("Lato", lato.fontFamily, () => lato.waitUntilDone());
const pop = loadPoppins("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Poppins", pop.fontFamily, () => pop.waitUntilDone());
const nunito = loadNunito("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Nunito", nunito.fontFamily, () => nunito.waitUntilDone());
const arch = loadArchivo("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Archivo", arch.fontFamily, () => arch.waitUntilDone());
const lex = loadLexend("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
google("Lexend", lex.fontFamily, () => lex.waitUntilDone());
const bebas = loadBebasNeue("normal", { weights: ["400"], subsets: ["latin"] });
google("Bebas Neue", bebas.fontFamily, () => bebas.waitUntilDone());

if (typeof document !== "undefined") {
  const h = delayRender("fonts");
  const noto = new FontFace("Noto Serif TC", `url(${staticFile("fonts/NotoSerifTC-Bold.ttf")})`, { weight: "700" });
  RESOLVE.set("Noto Serif TC", "Noto Serif TC");
  Promise.all([...WAITS.map((w) => w()), noto.load().then((f) => document.fonts.add(f))])
    .then(() => continueRender(h))
    .catch((e) => cancelRender(e));
}

/** CSS font stack; resolves legacy names and loader family names. */
export const F = (family: string) => {
  const canonical = LEGACY[family] ?? family;
  const resolved = RESOLVE.get(canonical) ?? canonical;
  return `"${resolved}", "Noto Sans", system-ui, sans-serif`;
};