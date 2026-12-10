<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App data stays in localStorage and is mirrored per user to the `dados_usuario` table via src/lib/nuvem-sync.js — keeps the original component untouched while syncing across devices.
- Each discipline's calculator lives in its own component (e.g. src/components/CalcGas.jsx) and is wired in CalcExtras.jsx — keeps the 1800-line main component from growing.
- Environment kits use a dedicated calculator component and pure kit helpers; merge into the active sector's existing material state to retain its local and cloud saving flow.
- Bulk floor duplication uses the local storage API and a dedicated dialog; copy all source keys under independent sibling-sector IDs and enqueue cloud sync only after local writes succeed, so the original and all disciplines are preserved.
- Commercial purchase conversion uses pure helpers shared by the print view and exports; never mutate measured quantities or reconvert pre-counted bars, to prevent double rounding and losses.
- Work/sector deletion stores snapshots in a synced local trash key for 30 days; restore and deletion commit locally before enqueueing cloud writes to preserve all disciplines on failure.
- Company settings use a dedicated dialog and shared identity helpers under a user-synced global key; keep them outside sector data so switching or deleting works cannot change report identity.
- Budget prices use a user-synced global catalog keyed by material name and unit; shared pure helpers price purchase quantities once and distinguish unit from package prices to avoid double conversion.
