# Form inspection, preparation and resume

Use supported browser tools available in DSH and read their current documentation. Prefer an existing intended draft, verify its actual program and URL before editing, and use live visible/structured UI observations. Do not invent selectors, script internal platform APIs, bypass browser policies, or replay old numeric element IDs after navigation.

Inspect requirements early and read-only. Store them in the revision input:

```json
{
  "requirements":{
    "platform":"hackerone",
    "programUrl":"https://hackerone.com/example",
    "observedAt":"actual UTC timestamp",
    "evidence":"reference to the supported-tool observation",
    "requiredFields":["title","description","impact","asset","weakness","severity"],
    "defaultValues":{"description":"exact observed default text"},
    "assets":["exact available asset values"],
    "maxTitleLength":150,
    "requiresExecutablePoc":false,
    "warnings":[{"id":"trial-report","requiresAcknowledgment":true}]
  }
}
```

The numbers and fields above are illustrative, not platform defaults. Record the actual severity control and allowed weakness. If a platform omits a control, keep the reviewed internal field, add `requirements.fieldModes: {"weakness":"not-present"}` (and/or severity), exclude it from requiredFields, and list it in read-back `absentFields` without a fabricated `fields` value. The absence itself must be observed. Additional required fields must exist in approved `fields`. Requirements must be observed within 24 hours for form readiness; material changes require a new revision/review.

Do not upload attachments or mutate form fields until the package is approved and the current task authorizes these external actions. Existing authorization persists; do not ask again simply because a skill was loaded. A required account action such as identity verification stays with the operator.

Fill exact approved field values using supported text transfer. Verify saved content by reading it back; clipboard success, a filled-looking screenshot or default template text is insufficient. Only CRLF/LF differences normalize automatically. Confirm the selected program/asset/weakness/severity and every required field. If the actual control requires a change to approved content, reconcile/review rather than invent a substitute.

Upload the exact `bundle.zip`. Link the tool's selected absolute file to its local SHA-256 and size, then confirm upload completion in the UI. A filename alone does not establish attachment identity. Do not reuse an old upload if that linkage is unknown. Do not delete a partially prepared draft without authorization.

Read-back JSON for `form-check --input` contains:

```json
{
  "programUrl":"https://hackerone.com/example",
  "draftUrl":"actual observed draft URL",
  "draftIdentityVerified":true,
  "observedAt":"actual UTC timestamp",
  "evidence":"supported-tool observation reference",
  "fields":{"title":"exact saved title","description":"exact saved body","impact":"exact saved impact","asset":"exact selected value","weakness":"exact reviewed value","severity":"exact reviewed value"},
  "attachments":[{"name":"bundle.zip","digest":"approved ZIP SHA-256","size":12345,"complete":true,"transferEvidence":"file selection and UI completion observations"}],
  "warnings":[],
  "acknowledgedWarnings":[]
}
```

Use actual values, not this example. Record current warnings and operator acknowledgments when required; an unknown warning prevents readiness. Read-back must be no older than 30 minutes and be repeated after resume or mutation. The tool validates the recorded observation; it does not fetch the page itself. Do not fabricate observations to make it pass.

On transfer or read-back restrictions, stop only the dependent operation, retain the draft URL and completed fields, and describe exactly what is missing. Do not repeat unchanged blocked attempts or claim readiness. Resume that draft after the blocker is resolved, checking which values and uploads survived.

At `ready-for-click`, give the operator the verified draft link and concise field/package summary, including material account warnings. Stop before final submit. After an operator-provided URL, inspect the report and verify program, ID and submitted state. `confirm-submitted` requires `{reportUrl,reportId,programUrl,observedAt,evidence,verified:true,digest}` from that actual observation. A click or pre-existing local marker does not establish submission.

## Read-back must test content, never element presence

A presence check is the most common false positive in form verification. These shapes all pass while the field is empty, and each one has been observed to report success on a genuinely blank field:

- `document.querySelector('.selected-item') ? 'SET' : 'NONE'` — the container element persists after deselection and renders `Currently selected: None` inside it.
- `input.value` read from a stale reference after a re-render.
- A filled-looking screenshot, a character counter, or a clipboard write.
- `evaluate` returning a truncated snapshot field (see below).

Verify content, not structure:

```js
// weakness / asset / any selector with a "currently selected" region
const t = el.textContent.replace(/\s+/g, ' ').trim();
const ok = /CWE-613/.test(t) && !/selected:\s*None/i.test(t);

// text fields: exact length equality against the approved value
el.value.length === approved.length   // plus a tail/head slice comparison
```

Compare lengths exactly, not approximately. A one-character gap is a real defect: a missing trailing newline is the usual cause, and it silently changes the archived body.

## Long text transfer

Platform textareas accept long bodies, but the transport between the agent and the page does not. Observed limits and failure modes:

- Per-action `value` cap around 50,000 characters; per-call action count cap around 10. Exceeding either crashes the transport and reloads the page, losing the batch.
- A single `fill` of a ~26,000-character body reports `verified` and can still leave the field short. Treat `verified` as "the action dispatched", never as "the content landed".
- `evaluate` with a template literal breaks on any backtick in the body (markdown code fences are backticks). `evaluate` with a double-escaped JSON string breaks on quote/backslash collisions.

Reliable path: generate the JSON with a real serializer (`ConvertTo-Json`, `JSON.stringify`) rather than hand-escaping, and send the body in chunks of roughly 6,000–7,000 characters, each chunk appending to the current value and re-firing `input` and `change`. Verify the running length after every chunk and the final length against the approved value. Never reconstruct report prose from memory to save a round trip — that substitutes a paraphrase for the approved text and is worse than a slow fill.

## Native setters, and when clicks are intercepted

Assigning `el.value = x` on a framework-controlled field does not notify the framework. Use the prototype setter, then dispatch the events:

```js
const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
el.dispatchEvent(new Event('input',  { bubbles: true }));
el.dispatchEvent(new Event('change', { bubbles: true }));
```

A submit guard that intercepts `HTMLElement.prototype.click` will also block legitimate controls whose `type` is `submit` — a `(Deselect)` button inside the form is the common case. `dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, view:window}))` reaches the handler without passing through the intercepted `.click()`. Note that this does not update React state for every control: when it does not, the control needs a real click through the browser tool, which is not intercepted.

## Draft persistence and what "clean" can mean

Platform drafts are server-side. Client-side clearing does not persist: navigating away and back rehydrates the saved draft, and cache-busting query parameters do not discard it. Consequences:

- Text fields can be zeroed and the server accepts the empty state — this survives a reload.
- Selector controls (asset, weakness) frequently cannot be deselected through the UI at all. A weakness `(Deselect)` may work while an asset cannot be unselected by clicking it again.
- There is often no "discard draft" affordance and no draft key in `localStorage` or `sessionStorage`.

A genuinely empty form therefore requires a program whose draft does not exist yet, which changes the asset and weakness under test. When the operator asks for a timed run from a clean page, state plainly which controls are still carrying state before starting the clock, and time the fields that can actually be cleared. Do not report a partially clean form as empty.

## Timed runs are dominated by round-trip cost

Each browser tool call costs a fixed round trip (observed ~7.5s per call in one environment). A nine-field form is therefore bounded by call count, not by typing speed. Reduce calls, and measure rather than estimate:

- One `evaluate` can set several text fields and click a whole metric grid in a single call.
- The long description is the only field that genuinely needs chunking; budget three calls for it.
- Do not spend calls clearing controls that cannot be cleared.

Report the measured elapsed time and the call count together. A time without the call breakdown invites the wrong optimization.

## Verify every field at the end of every run, always

Clearing a form degrades fields that were already correct. A CVSS calculator reset to all-`None` and a deselected weakness are both silent: nothing errors, the form looks complete, and the report ships with a wrong score. The final read-back must cover every required field, every time, including runs that only intended to touch text.

When a field is found degraded, fix it and re-verify the whole set again. Two consecutive full-set verifications is the bar before `ready-for-click`.
