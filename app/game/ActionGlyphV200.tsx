type ActionName = "parler" | "examiner" | "echanger" | "offrir" | "menacer" | "saluer" | "suivre" | "partir";

/** Decorative glyph alongside an existing localized action label. */
export default function ActionGlyphV200({ action }: { action: ActionName }) {
  return <span aria-hidden="true" data-action-glyph={action} style={{
    display: "inline-block", width: 20, height: 20, marginInlineEnd: 5, verticalAlign: "middle",
    background: `url(/game/interface/v200/actions/${action}.webp) center / contain no-repeat`,
  }} />;
}
