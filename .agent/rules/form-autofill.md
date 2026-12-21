# Mandatory Form AI Auto-Fill Rule (Kingdom Ekklesias Koinonia)

Every public or member `<form>` on `kingdomekklesiaskoinonia.org` — both existing forms and **any new form created in the future** — MUST be accompanied by KEK AI step-by-step Auto-Fill assistance:

1. **Automatic On-Form Assistant Bar (`assets/kek-shell.js` Section 8)**:
   - Every non-admin, non-password `<form>` automatically receives the **`✍️ Auto-Fill with KEK AI`** bar via `scanAllFormsForAi()` + `MutationObserver`, wired to `window.KEKConcierge.assistDomForm(formEl)`.
2. **Authoring Standard for Any New `<form>`**:
   - Always give new forms a unique `id="..."` and descriptive `data-form-title="..."`.
   - Always pair every `<input>`, `<select>`, and `<textarea>` with an explicit `<label for="...">` (and clean `placeholder`) so `buildSchemaFromDomForm()` in `assets/kek-concierge.js` automatically generates crisp conversational questions and 1-tap choice buttons with zero extra boilerplate.
   - If the new form is a major permanent site workflow, also add an entry to `SANCTUARY_FORMS_CATALOG` in `assets/kek-concierge.js` so visitors can launch and auto-fill it cross-page from **✨ Ask KEK AI → ✍️ Fill Any Form** on any route.
   - Use `data-no-ai-assist` ONLY on search/filter bars, password login forms, or internal admin forms.
