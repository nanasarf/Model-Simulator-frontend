# Model Simulator 2 — Visual Direction

**Status:** Art direction and design-token proposal only. No production styles, component library, or global theme is changed in Batch 5A.

## 1. Identity

Model Simulator should feel like a **contemporary economics laboratory inside a living world**. The visual language is editorial and analytical: deep charcoal as the working surface, honey gold as the signature accent, warm neutral paper for long-form reading, and restrained color reserved for data meaning and state.

Honeybee inspiration comes from tonal contrast, cell/grid geometry and amber accents—not cartoon hives, smiley bees, decorative honey drips, or childlike reward framing. Existing bee artwork remains environmental; academic content uses a professional information hierarchy.

## 2. Palette tokens (proposal)

| Token | Hex | Use |
|---|---:|---|
| `ink-950` | `#11110F` | Primary shell / deep canvas |
| `ink-900` | `#191A17` | Elevated dark regions, world overlay |
| `ink-800` | `#292A25` | Rules, dividers and secondary controls on dark |
| `honey-500` | `#D99A22` | Primary accent, active stage, key action underline |
| `honey-300` | `#F1C66B` | High-contrast accent on dark surfaces |
| `amber-700` | `#8A5418` | Amber emphasis on light surface; never small text on dark |
| `paper-100` | `#F1EEE6` | Warm reading canvas, charts and forms |
| `paper-200` | `#E4E0D6` | Subtle section surfaces and table stripe |
| `text-strong` | `#20211E` | Main text on paper |
| `text-muted` | `#5D605B` | Secondary text on paper |
| `text-on-dark` | `#F3F1EA` | Main text on ink |
| `text-muted-dark` | `#C1C0B8` | Secondary text on ink |
| `success` | `#286B4C` | Confirmed/released state, paired with icon+label |
| `warning` | `#88530C` | Needs attention/blocker explanation |
| `danger` | `#A33E32` | Failed/closed/error state |
| `info` | `#356477` | Informational state only, restrained |

State colors are not the only signal: every badge has text/icon/shape; chart colors are assigned by series meaning and tested for color-vision differences. Validate contrast for each actual pairing before implementation, particularly gold text and muted-on-ink.

## 3. Typography and layout

- **Display / editorial headings:** a licensed or system-available humanist serif such as `Charter`, `Georgia`, or an institutionally approved serif stack. Use for scenario questions and section titles, not dense tables.
- **Interface and body:** a highly readable system sans stack (e.g. `Segoe UI`, `Aptos`, `Arial`, platform UI fallback); do not make Inter, Geist, or Space Grotesk the product identity.
- **Numeric/data:** tabular numerals with stable alignment; monospace only for identifiers or technical diagnostics.
- **Scale:** body 16–18px desktop, compact control text never below 14px, line-height 1.45–1.65. Keep long-form measures and instructions at readable line lengths.
- **Layout:** strong left alignment, editorial columns, fine rules and section spacing. Use cards only for independent objects or actionable summaries; avoid a rounded-card wrapper around every field.
- **Responsive behavior:** content becomes one column at tablet/narrow widths, sticky action/status controls collapse into an accessible summary, data tables gain a labelled horizontal scroll or stacked semantic layout.

## 4. Components and visual grammar

### Navigation

Dark top/workspace frame with restrained gold active marker. Use real labels alongside icons; icons are not the only affordance. Student shell prioritizes Classroom → Active session; Instructor shell prioritizes Classroom → Live session/Scenarios. Keep the existing role switch and focus behavior.

### Stage and status

Represent lifecycle as a horizontal or vertical **stage rail** with current phase, completed stages only when authoritative, and next owner/action. Use typography and a thin rule, not a gamified progress bar. Draft, Briefing, Decision, Paused, Locked, Results, Reflection, Completed and Cancelled each get explicit text and icon. Cancellation is not a completed stage.

### Decision panels

Use a large, clean central workspace, not nested cards. Role/objective is a compact context header; inputs are grouped with visible constraints; review state is separated by a rule. A confirmation modal or review step uses the same input values and clear consequence text. For policy v2, “Confirmed quotation” and “Executed trade” have separate labels and states.

### Instructor room

Use a broad, responsive data table/roster with pinned stage status and explicit column labels. Put the main permitted action beside the blocker summary. Use quiet density and avoid surveillance-like activity meters, online-time counters, or animated presence as the dominant display.

### Results and charts

Use a chart only when available observations support it. Each chart must include title as claim, unit, period, scope, source and a one-sentence plain-language summary. Provide data table/text equivalent. Use a neutral baseline and two or three carefully selected series colors; do not use gold for every series. A single paired price result may use a labelled midpoint marker and quote bracket only if those values are authorized and directly supplied; the graphic must not imply a full market curve.

### Honeyville

Preserve tilemap and bee world. React overlays use ink with paper reading surfaces, a honey accent for selected facility, and compact labels. Facility interaction prompt is understated; persistent direct “Academic workspace” link remains accessible. Reduced-motion disables nonessential bee bobbing, interpolation embellishment and transition effects where possible while preserving understandable state.

## 5. Motion and feedback

- Motion confirms state change, focus and navigation; it never carries required economic information.
- 120–220ms for simple panel transitions; avoid spring/bounce and parallax.
- Honor `prefers-reduced-motion: reduce`: no nonessential motion; immediate state changes with clear text.
- Avoid automatic chart animation that obscures comparison; allow users to inspect data without time pressure.
- Loading states use stable skeleton/text, not indefinite spinners. Accepted submission response is textual and remains recoverable after refresh.

## 6. Accessibility rules

- WCAG 2.2 AA target for contrast, keyboard, focus, reflow and target size, with manual testing beyond automated scans.
- Gold is an accent; do not use low-contrast amber for body copy.
- Visible focus uses a double outline that works on ink and paper.
- Controls have persistent labels, error associations and live status announcements. Confirmation dialog traps/restores focus and supports Escape cancellation when safe.
- No drag-only operation for role/team assignment; provide form/table alternative.
- Data tables use scoped headers; charts include detailed textual descriptions and values.
- Test at 200% zoom, narrow viewport, keyboard-only, screen reader and reduced motion.

## 7. Example token block for a future implementation

```css
:root {
  --ms-ink-950: #11110f;
  --ms-ink-900: #191a17;
  --ms-ink-800: #292a25;
  --ms-honey-500: #d99a22;
  --ms-honey-300: #f1c66b;
  --ms-paper-100: #f1eee6;
  --ms-paper-200: #e4e0d6;
  --ms-text-strong: #20211e;
  --ms-text-muted: #5d605b;
  --ms-success: #286b4c;
  --ms-warning: #88530c;
  --ms-danger: #a33e32;
  --ms-radius-control: 0.25rem;
  --ms-rule: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  --ms-focus: 3px solid #f1c66b;
}
```

Radius/shadow/motion tokens should remain low-key. No glass surfaces, neon glows, decorative orbs or heavy shadow system.

## 8. Review before adopting

Before production use, review contrast on actual surfaces; test the font stack across Windows/macOS/chromebooks; evaluate color meaning with economics faculty; prototype projector contrast in a bright classroom; ensure dense instructor tables reflow; and validate the theme against current Honeyville art without recoloring existing assets. Token examples are a direction, not final accessible values until measured.
