const base = "/game/interface/v208/campaign-signals";
type Signal = "equipe-passage" | "equipe-recuperation" | "balise-convoi" | "dossier-convoi"
  | "stabilisateur" | "repere-retour" | "interface-navigation" | "test-ok" | "test-reprendre" | "intervenir";

/** Decorative icon. The adjacent label carries the meaning for assistive technologies. */
export function CampaignSignalV208({ id, size = 28 }: { id: Signal; size?: number }) {
  return <img src={base + "/" + id + ".webp"} data-campaign-signal={id} width={size} height={size}
    alt="" draggable={false} style={{ verticalAlign: "middle", objectFit: "contain", pointerEvents: "none" }} />;
}
