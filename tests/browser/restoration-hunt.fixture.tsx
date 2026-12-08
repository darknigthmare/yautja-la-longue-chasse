import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import HuntCanvas from "../../app/game/HuntCanvas";
import { MISSIONS } from "../../app/game/data";
import { defaultSave } from "../../app/game/save";
import { GameAudio } from "../../app/game/sound";

const save = defaultSave("2026-12-08T00:00:00.000Z");
function Fixture() {
  const audio = useRef<GameAudio | null>(null);
  useEffect(() => {
    audio.current = new GameAudio();
    const unlock = () => { void audio.current?.unlock(); };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); audio.current?.dispose(); };
  }, []);
  return <main><HuntCanvas mission={MISSIONS[0]} encounterRun={1} loadout={save.loadout}
    inventory={save.inventory} difficulty="young-blood" appearance={save.appearance}
    reducedGore={true} screenShake={false} highContrastVision={false}
    createYautjaVocalAudio={() => audio.current?.createYautjaVocalChannel() ?? null}
    onSound={sound => audio.current?.playSfx(sound)} onFinish={() => {}} onAbort={() => {}} />
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
