import { createRoot } from "react-dom/client";
import ClanChroniclePanel from "../../app/game/ClanChroniclePanel";
import { defaultSave } from "../../app/game/save";

const save = defaultSave("2026-12-04T00:00:00.000Z");
const before = JSON.stringify(save);
declare global { interface Window { __humanConceptQa: { before: string; snapshot: () => string; closed: boolean } } }
window.__humanConceptQa = { before, snapshot: () => JSON.stringify(save), closed: false };
createRoot(document.getElementById("root")!).render(<ClanChroniclePanel save={save} onClose={() => { window.__humanConceptQa.closed = true; }} />);
