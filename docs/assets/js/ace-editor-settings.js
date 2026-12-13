import {
    aceKeybindings,
    aceThemes,
    populatePreferenceSelect,
    readEditorPreferences,
    saveEditorPreferences,
} from "./ace-editor-preferences.js";

class AceEditorSettings extends HTMLElement {
    connectedCallback() {
        if (this.shadowRoot) return;

        const shadow = this.attachShadow({ mode: "open" });
        shadow.innerHTML = `
          <style>
            *, *::before, *::after { box-sizing: border-box; }

            :host {
              position: relative;
              display: inline-block;
              flex: 0 0 auto;
              color: var(--color-text, #20251f);
              font: inherit;
            }

            details { position: relative; }

            summary {
              display: grid;
              width: 2.75rem;
              height: 2.75rem;
              place-items: center;
              border: 0;
              border-radius: 50%;
              color: var(--color-text, #20251f);
              background: transparent;
              cursor: pointer;
              list-style: none;
            }

            summary::-webkit-details-marker { display: none; }
            summary::marker { content: ""; }

            summary:hover,
            summary:focus-visible,
            details[open] summary {
              color: var(--color-accent, #2d6a4f);
            }

            summary:focus-visible,
            select:focus-visible {
              outline: 2px solid var(--color-accent, #2d6a4f);
              outline-offset: 2px;
            }

            svg {
              width: 1.5rem;
              height: 1.5rem;
              fill: none;
              stroke: currentColor;
              stroke-width: 1.8;
              stroke-linecap: round;
              stroke-linejoin: round;
            }

            .visually-hidden {
              position: absolute;
              width: 1px;
              height: 1px;
              overflow: hidden;
              clip-path: inset(50%);
              white-space: nowrap;
            }

            .settings-panel {
              position: absolute;
              top: calc(100% + 0.5rem);
              right: 0;
              z-index: 20;
              display: grid;
              width: min(18rem, calc(100vw - 2rem));
              gap: 0.85rem;
              padding: 1rem;
              border: 1px solid var(--color-border, #e3e8e2);
              border-radius: 0.55rem;
              background: var(--color-surface, #fff);
              box-shadow: 0 0.65rem 1.8rem rgb(0 0 0 / 18%);
            }

            h2 {
              margin: 0;
              font: inherit;
              font-size: 0.95rem;
              font-weight: 700;
            }

            label {
              display: grid;
              gap: 0.35rem;
              color: var(--color-muted, #5e675f);
              font-size: 0.82rem;
              font-weight: 650;
            }

            select {
              width: 100%;
              min-height: 2.4rem;
              padding: 0.4rem 0.55rem;
              border: 1px solid var(--color-control-border, #ccd5cc);
              border-radius: 0.4rem;
              color: var(--color-text, #20251f);
              background: var(--color-surface, #fff);
              font: inherit;
            }

            @media (max-width: 38rem) {
              .settings-panel { right: -0.25rem; }
            }
          </style>
          <details>
            <summary aria-label="Editor settings" aria-controls="ace-editor-settings-panel" aria-expanded="false" title="Editor settings">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37a1.724 1.724 0 0 0 2.573-1.065z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span class="visually-hidden">Editor settings</span>
            </summary>
            <section class="settings-panel" id="ace-editor-settings-panel" aria-label="Editor settings">
              <h2>Editor settings</h2>
              <label>
                Keybindings
                <select data-preference="keybinding"></select>
              </label>
              <label>
                Theme
                <select data-preference="editorTheme"></select>
              </label>
            </section>
          </details>
        `;

        const keybindingSelect = shadow.querySelector('[data-preference="keybinding"]');
        const themeSelect = shadow.querySelector('[data-preference="editorTheme"]');
        populatePreferenceSelect(keybindingSelect, aceKeybindings);
        populatePreferenceSelect(themeSelect, aceThemes);

        const savedPreferences = readEditorPreferences();
        this.restoreSelectValue(keybindingSelect, savedPreferences.keybinding);
        this.restoreSelectValue(themeSelect, savedPreferences.editorTheme);

        const details = shadow.querySelector("details");
        const summary = shadow.querySelector("summary");
        details.addEventListener("toggle", () => {
            summary.setAttribute("aria-expanded", String(details.open));
        });
        shadow.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || !details.open) return;
            event.preventDefault();
            details.open = false;
            summary.focus();
        });

        this.outsideClickHandler = (event) => {
            if (!event.composedPath().includes(this)) details.open = false;
        };
        document.addEventListener("pointerdown", this.outsideClickHandler);

        const dispatchPreferences = () => {
            const preferences = this.preferences;
            saveEditorPreferences(preferences);
            this.dispatchEvent(new CustomEvent("ace-editor-preferences-change", {
                bubbles: true,
                composed: true,
                detail: preferences,
            }));
        };
        keybindingSelect.addEventListener("change", dispatchPreferences);
        themeSelect.addEventListener("change", dispatchPreferences);
    }

    disconnectedCallback() {
        if (this.outsideClickHandler) {
            document.removeEventListener("pointerdown", this.outsideClickHandler);
        }
    }

    restoreSelectValue(select, value) {
        if (typeof value === "string" && [...select.options].some((option) => option.value === value)) {
            select.value = value;
        }
    }

    get preferences() {
        const shadow = this.shadowRoot;
        return {
            keybinding: shadow?.querySelector('[data-preference="keybinding"]')?.value ?? "default",
            editorTheme: shadow?.querySelector('[data-preference="editorTheme"]')?.value ?? "site",
        };
    }
}

customElements.define("ace-editor-settings", AceEditorSettings);
