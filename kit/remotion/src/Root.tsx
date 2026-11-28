import { Composition } from "remotion";
import { Valence3, VAL3_DUR } from "./ep/Valence3";
// add one <Composition> per new episode (id = episode slug, durationInFrames = 173*30)
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Valence3" component={Valence3} durationInFrames={Math.round(VAL3_DUR * 30)} fps={30} width={1920} height={1080} />
  </>
);
