import type { Storyboard } from "../cinema3d/board";
import { CinemaCompositions } from "../cinema3d/scene/Cinema";
import kochang from "../examples/kochang.json";

export const RemotionRoot = () => <CinemaCompositions boards={[kochang as unknown as Storyboard]} />;
