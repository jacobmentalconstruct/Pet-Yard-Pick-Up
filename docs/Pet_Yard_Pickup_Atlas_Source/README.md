# Pet Yard Pick-Up — Gameplay Experience Atlas

A separate, editable orientation artifact. No changes to the game repository or runtime are required.

## Contents

- `gameplay_model.json` — authored natural-language model of stages, systems, links, feedback loops, planned changes and source evidence. Stable IDs identify model entries.
- `atlas_assets.json` — curated inline SVG markup extracted from the supplied `icon_visual_asset_library.md`. Asset function names and reference/shipped classifications are retained. Verify against the live icon functions when refreshing assets.
- `render_atlas.py` — deterministic presentation of the model as offline HTML, optionally PDF. Python standard library suffices for HTML; PDF export uses WeasyPrint.
- `gameplay_atlas.html` — standalone visual atlas; open directly in any modern browser.
- `gameplay_atlas.pdf` — shareable, two-page landscape export.

## Refresh procedure

1. Inspect the current `index.html` and `GAME_RULES.md` on the intended branch; record the commit. Reconcile discrepancies explicitly rather than assuming the rules doc is current.
2. Edit `gameplay_model.json` (including `overview_flow` if the main flow changes), evidence links, implementation status and source revision. Add/remove referenced assets in `atlas_assets.json` if needed. Keep the source model and asset snapshot together.
3. In this folder run `python render_atlas.py`. For a PDF, install WeasyPrint in your own environment and run `python render_atlas.py --pdf`, or print the generated HTML from your browser. The renderer checks stage IDs, relationship references, icon references and SVG XML syntax. Review the layout after larger content changes.
4. Commit the updated model and optionally the generated HTML/PDF to a documentation directory. Do not introduce this as a runtime game feature.

## Evidence status

Initial snapshot: `395285d` on `poc/maple-lane-neighborhood` (2026-12-12). Refreshed to `317f6cc` (2026-12-12) after the Neighborhood POC's composition pass gave the four peripheral areas distinct, hand-authored geometry. “Source checked” means selected implementation paths were inspected, not that a browser test was run. “Documented” means the claim comes from the rules document. “Mixed” includes a planned aspect. New artwork used in the atlas can be reference-only. Planned gameplay is explicitly separated. The model is curated manually from project evidence; the renderer is deterministic, not an automated source-code analyzer.

The first edition deliberately stays at six experience stages and six system groups. It is an orientation model rather than a complete behavioral specification.
