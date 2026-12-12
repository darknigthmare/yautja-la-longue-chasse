import {
  PLAYER_BODY_LABELS_V1, playerLimbNeedsCareV1,
  type PlayerBodySlotV1, type PlayerProstheticsInspectionV1,
} from "./systems/playerProstheticsV1";

/** Original clinical diagram only. No facial sockets, inventory or abilities are inferred. */
export default function PlayerOcularDiagramV1({ inspection, slot, className }: {
  inspection: PlayerProstheticsInspectionV1;
  slot: PlayerBodySlotV1;
  className?: string;
}) {
  if (inspection.status !== "ready" || (slot !== "left-eye" && slot !== "right-eye")) return null;
  const eye = inspection.state.limbs[slot];
  const relay = eye.prosthesis;
  // A working relay may cover a lost natural eye. Preserve both facts.
  const state = relay ? relay.damaged ? "damaged" : "fitted" : eye.condition;
  const status = {
    fitted: "Relais oculaire fonctionnel",
    damaged: "Relais oculaire à réparer",
    missing: "Œil absent · aucun relais posé",
    disabled: "Vision diminuée · œil naturel",
    injured: "Œil naturel blessé",
    sound: "Œil naturel fonctionnel",
  }[state];
  const care = playerLimbNeedsCareV1(eye);
  const mark = care ? "#ffc48a" : "#91e1ce";

  return <figure className={className} data-ocular-diagram-v1={slot} data-ocular-state={state}>
    <svg viewBox="0 0 192 104" width="192" height="104" aria-hidden="true" focusable="false">
      <g transform={slot === "left-eye" ? "translate(192 0) scale(-1 1)" : undefined}>
        <path d="M8 32V16l8-8h32M8 72v16l8 8h32M184 32V16l-8-8h-32M184 72v16l-8 8h-32"
          fill="none" stroke="#718982" strokeWidth="2" />
        <path d="M16 52h160M89 5v94" stroke="#3b544e" strokeDasharray="3 5" />
        {relay ? <g data-ocular-relay-v1={relay.modelId}>
          <path d="M105 27h29l13 13h16l8 12-8 12h-16l-13 13h-29Z"
            stroke="#bd9b69" strokeWidth="2" fill="#513f30" />
          <path d="M126 41h8l10 11h18M126 63h8l10-11" stroke={mark} strokeWidth="3" fill="none" />
          <circle cx="89" cy="52" r="37" fill="#172525" stroke="#e1c38f" strokeWidth="4" />
          <circle cx="89" cy="52" r="30" fill="#223735" stroke="#9c8b6a" strokeWidth="5" strokeDasharray="26 5.42" />
          <circle cx="89" cy="52" r="20" fill="#081616" stroke={mark} strokeWidth="2" />
          {relay.damaged
            ? <path d="m76 38 26 28m0-28-26 28" stroke={mark} strokeWidth="5" />
            : <><circle cx="89" cy="52" r="12" fill="#367f79" />
              <circle cx="89" cy="52" r="6" fill={mark} /><circle cx="96" cy="44" r="3" fill="#f3fff2" /></>}
        </g> : eye.condition === "missing"
          ? <g fill="none" stroke={mark} strokeWidth="3">
            <circle cx="89" cy="52" r="32" strokeDasharray="6 6" />
            <path d="M74 52h30" />
          </g>
          : <g>
            <path d="M28 52Q82 5 148 47Q99 101 28 52Z" fill="#15241d" stroke="#c0ac85" strokeWidth="3" />
            <circle cx="89" cy="52" r="18" fill="#70512d" stroke={mark} strokeWidth="2" />
            <ellipse cx="89" cy="52" rx="6" ry="13" fill="#101819" />
            <circle cx="97" cy="45" r="3" fill="#f8eaca" />
          </g>}
        {care && <path d="M22 75h25l6-9 7 15 5-6h10" stroke={mark} fill="none" strokeWidth="3" />}
      </g>
    </svg>
    <figcaption aria-live="polite" aria-atomic="true">
      <span>{PLAYER_BODY_LABELS_V1[slot]} · schéma clinique</span>
      <strong>{status}</strong>
      {care && <span>{eye.stabilized ? "État stabilisé · soins à poursuivre" : "Soins nécessaires"}</span>}
    </figcaption>
  </figure>;
}
