# HackerOne profile

Canonical program URL uses `https://hackerone.com/<actual-handle>`; preserve underscores and do not infer handles from normalized directory names. Inspect the live program policy, structured scope and draft asset selector. A single reporting asset may represent one component of a chain, but each affected component still needs eligibility review.

Inspect title length, description/impact fields, weakness selector and severity mechanism. A program may expose a CVSS calculator rather than a priority dropdown. Do not translate P3 to arbitrary metric values. Inspect source-code-specific executable-PoC requirements and account clearance, identity, Signal/trial-report restrictions before declaring the package ready.

Capture exact current required controls and attachment limits. Do not assume VRT is required, optional or available. Verify saved text and upload completion, disclose material trial-report warnings and leave the final click to the operator.

## Report form mechanics

Observed on one HackerOne program form; confirm against the live form before relying on any of it.

Field selectors that stayed stable across renders:

| Field | Selector |
|---|---|
| Title | `#report_title` |
| Description | `#report_vulnerability_information` |
| Impact | `#report_impact` |
| Affected URL | `[name="field_8770.value"]` |
| Affected version | `[name="field_10134.value"]` |
| Weakness search | `input[aria-label="Search Weaknessess"]:nth-of-type(1)` |
| File input | `body > input.dz-hidden-input:nth-of-type(1)` |

The `field_*` names are program-specific and change between programs. Re-derive them from an observation instead of copying them.

### Weakness selection

Search the CWE id, then click the result button. The result list is `div.searchable-list.spec-weaknesses ul.result-list`, and the option is a `button.w-full.h-full` whose text is `Insufficient Session Expiration(CWE-613)`.

Read back by content: the selected region renders `Currently selected: (Deselect)` followed by the name and the `CWE-<id>` string. `Currently selected: None` means empty. The `(Deselect)` control is `type="submit"`, so a submit guard intercepts it — see the `dispatchEvent` note in `form-operation.md`.

### CVSS 4.0 calculator

Eleven metric groups, each a row of buttons. The buttons carry no `aria-pressed`; selection is class-based, so read the vector string to confirm state rather than reading button classes.

Set all eleven in one pass by locating each metric label `<span>`, walking up to the nearest ancestor holding at least two `<button>` children, then clicking the button whose text matches the target value exactly:

```js
const want = {
  'Attack Vector (AV)':'Network', 'Attack Complexity (AC)':'Low',
  'Attack Requirements (AT)':'Present', 'Privileges Required (PR)':'Low',
  'User Interaction (UI)':'None',
  'Vulnerable System Confidentiality Impact (VC)':'High',
  'Vulnerable System Integrity Impact (VI)':'High',
  'Vulnerable System Availability Impact (VA)':'None',
  'Subsequent System Confidentiality Impact (SC)':'None',
  'Subsequent System Integrity Impact (SI)':'None',
  'Subsequent System Availability Impact (SA)':'None',
};
```

Label text is the full verbose form (`Attack Vector (AV)`), while button text is the short form (`Network`, `Low`, `Present`, `None`, `High`). Confirm the resulting vector by reading the `CVSS:4.0/...` string.

### Asset selection

Assets render as `li.result-list-item` with an `.active` class on the selected one. Clicking an active asset again does **not** deselect it. There is no deselect affordance for assets, so an asset choice is effectively permanent for the life of the draft.

### Attachments

The upload input is a hidden Dropzone input (`input.dz-hidden-input`). It must be observed before upload, and the observed reference is invalidated by any intervening re-render. Chrome gates programmatic file input per extension: the agent's browser extension needs the `fileSystem` permission in its installed `manifest.json` for the file-selection path to work. Without it the failure surfaces as a misleading "enable Allow access to file URLs" message pointing at a toggle that does not exist in the UI.

### Draft behaviour

The draft is server-side and rehydrates on every navigation; `&fresh=1` and similar parameters do not discard it. Text fields can be zeroed and the empty state persists. Asset, weakness and attachment state persist independently and cannot all be cleared. See `form-operation.md` for what this means for a "clean form" request.

### Signal requirement

The form may warn that a Signal of 1.0 is required while the past-year Signal is not yet calculated (needs three closed reports). Submitting consumes a trial report. Surface this to the operator before `ready-for-click`; it is their decision, not a preparation detail.
