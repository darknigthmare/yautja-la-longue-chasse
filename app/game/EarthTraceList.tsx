import { EarthSign } from "./EarthInstrumentsV210";
import { EARTH_SOLVENT_DOSES, earthFieldDevices, type EarthResidue } from "./systems/earthFieldTraces";
import type { EarthFieldContract, EarthFieldPoint, EarthFieldView } from "./systems/earthFieldContracts";
import styles from "./EarthFieldPanel.module.css";

const names = { blood: "Sang du chasseur", body: "Corps exposé" };
function TraceIcon({ kind }: { kind: EarthResidue | "device" | "solvent" }) {
  return <img className={styles.sign} width={34} height={34} alt="" draggable={false} src={"/game/interface/v212/earth-traces/" + kind + ".webp"} />;
}

export default function EarthTraceList({ contract, view, blocked = false, onClean }: {
  contract: EarthFieldContract; view: EarthFieldView; blocked?: boolean; onClean?(kind: EarthResidue): void;
}) {
  const devices = earthFieldDevices(contract, view);
  const residue = view.residue ?? [];
  if (!contract.hazards?.some(hazard => hazard.device) && !view.residue) return null;
  const doses = EARTH_SOLVENT_DOSES - (view.solventUsed ?? 0);
  const address = (at: EarthFieldPoint) => contract.lanes[at.lane] + " · case " + (at.x + 1);
  return <details className={styles.traceList} data-earth-trace-count={devices.length + residue.length}>
    <summary><EarthSign id="traces" /> Traces restantes · {devices.length + residue.length}</summary>
    <ul>
      {devices.map(device => <li key={device.name}><TraceIcon kind="device" />
        <span><strong>{device.name}</strong><small>Point de coupure · {device.control} · {address(device.at)}</small></span></li>)}
      {residue.map(trace => <li key={trace.kind + ":" + trace.lane + ":" + trace.x}>
        <TraceIcon kind={trace.kind} /><span><strong>{names[trace.kind]}</strong><small>{address(trace)}</small></span>
        {onClean && <button type="button" className="ghost-button" data-earth-dissolve={trace.kind}
          aria-label={"Dissoudre · " + names[trace.kind] + " · " + address(trace)}
          disabled={blocked || !doses || trace.x !== view.x || trace.lane !== view.lane}
          onClick={() => onClean(trace.kind)}>Dissoudre</button>}
      </li>)}
    </ul>
    {!devices.length && !residue.length && <p>Le secteur est nettoyé.</p>}
    {view.residue && <p><TraceIcon kind="solvent" /> Dissolvant bleu · {doses} / {EARTH_SOLVENT_DOSES} doses</p>}
  </details>;
}
