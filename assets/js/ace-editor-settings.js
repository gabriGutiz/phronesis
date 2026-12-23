import {
    aceKeybindings,
    aceThemes,
    readEditorPreferences,
    saveEditorPreferences,
} from "./ace-editor-preferences.js";
import { createFilterSelect } from "./filter-select.js";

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
              z-index: 30;
              color: var(--color-text, #111111);
              font: inherit;
            }

            details { position: relative; }

            summary {
              display: grid;
              width: 2.5rem;
              height: 2.5rem;
              place-items: center;
              border: 0;
              border-radius: 50%;
              color: var(--color-text, #111111);
              background: transparent;
              cursor: pointer;
              list-style: none;
            }

            summary::-webkit-details-marker { display: none; }
            summary::marker { content: ""; }

            summary:hover,
            details[open] summary {
              color: var(--color-muted, #63635e);
            }

            summary:focus-visible {
              outline: none;
              background: var(--color-toolbar, #f6f6f4);
            }

            summary svg {
              width: 1.4rem;
              height: 1.4rem;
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
              top: calc(100% + 0.4rem);
              right: 0;
              z-index: 60;
              display: grid;
              width: min(20rem, calc(100vw - 2rem));
              gap: 1.15rem;
              padding: 1.15rem;
              border: 1px solid var(--color-border, #e4e4e0);
              border-radius: 0.15rem;
              background: var(--color-page, #ffffff);
            }

            h2 {
              margin: 0;
              font-family: var(--font-display, Georgia, serif);
              font-size: 1.5rem;
              font-style: italic;
              font-weight: 400;
              line-height: 1.1;
            }

            .filter-select {
              position: relative;
              min-width: 0;
            }

            .filter-select-trigger {
              display: flex;
              align-items: center;
              gap: 0.6rem;
              width: 100%;
              min-height: 2.4rem;
              padding: 0.45rem 0;
              border: 0;
              border-bottom: 1px solid var(--color-control-border, #c8c8c2);
              border-radius: 0;
              color: var(--color-text, #111111);
              background: transparent;
              font: inherit;
              font-size: 0.9rem;
              font-weight: 400;
              cursor: pointer;
            }

            .filter-select-prefix {
              color: var(--color-muted, #63635e);
              font-family: var(--font-mono, ui-monospace, monospace);
              font-size: 0.72rem;
              font-weight: 500;
              line-height: 1.2;
            }

            .filter-select-trigger:hover,
            .filter-select.is-open .filter-select-trigger,
            .filter-select-trigger:focus-visible {
              outline: none;
              border-bottom-color: var(--color-text, #111111);
              box-shadow: 0 1px 0 var(--color-text, #111111);
            }

            .filter-select-icon {
              display: grid;
              flex: 0 0 auto;
              width: 1.15rem;
              height: 1.15rem;
              place-items: center;
              margin-left: auto;
              color: var(--color-muted, #63635e);
            }

            .filter-select.is-open .filter-select-icon {
              color: var(--color-text, #111111);
            }

            .filter-select-icon svg {
              width: 1.15rem;
              height: 1.15rem;
              fill: none;
              stroke: currentColor;
              stroke-width: 1.8;
              stroke-linecap: round;
              stroke-linejoin: round;
              transition: transform 140ms ease;
            }

            .filter-select.is-open .filter-select-icon svg {
              transform: rotate(180deg);
            }

            .filter-select-menu {
              position: absolute;
              top: calc(100% + 0.35rem);
              left: 0;
              z-index: 5;
              min-width: 100%;
              width: max-content;
              max-width: min(16rem, 80vw);
              margin: 0;
              padding: 0.25rem;
              list-style: none;
              border: 1px solid var(--color-border, #e4e4e0);
              border-radius: 0.15rem;
              background: var(--color-page, #ffffff);
            }

            .filter-select-menu[hidden] { display: none; }

            .filter-select-option {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 1.5rem;
              padding: 0.45rem 0.65rem;
              border-radius: 0.1rem;
              color: var(--color-text, #111111);
              font-family: var(--font-sans, system-ui, sans-serif);
              font-size: 0.88rem;
              line-height: 1.3;
              white-space: nowrap;
              cursor: pointer;
            }

            .filter-select-option:hover,
            .filter-select-option:focus-visible,
            .filter-select-option[aria-selected="true"] {
              background: var(--color-toolbar, #f6f6f4);
            }

            .filter-select-option:focus-visible {
              outline: 1px solid var(--color-text, #111111);
              outline-offset: -1px;
            }

            .filter-select-option[aria-selected="true"]::after {
              color: var(--color-muted, #63635e);
              content: "✓";
              font-family: var(--font-mono, ui-monospace, monospace);
              font-size: 0.75rem;
            }

            @media (max-width: 38rem) {
              .settings-panel { right: -0.25rem; }
            }
          </style>
          <details>
            <summary aria-label="Editor settings" aria-controls="ace-editor-settings-panel" aria-expanded="false" title="Editor settings">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 2.924 1.756 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37a1.724 1.724 0 0 0 2.573-1.065z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span class="visually-hidden">Editor settings</span>
            </summary>
            <section class="settings-panel" id="ace-editor-settings-panel" aria-label="Editor settings">
              <h2>Editor settings</h2>
              <div class="filter-select" data-filter-select>
                <button class="filter-select-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="theme-menu" aria-labelledby="theme-label theme-value">
                  <span class="filter-select-prefix" id="theme-label">Theme</span>
                  <span class="filter-select-value" id="theme-value">Site</span>
                  <span class="filter-select-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
                  </span>
                </button>
                <ul class="filter-select-menu" id="theme-menu" role="listbox" aria-label="Theme" hidden></ul>
              </div>
              <div class="filter-select" data-filter-select>
                <button class="filter-select-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="keybinding-menu" aria-labelledby="keybinding-label keybinding-value">
                  <span class="filter-select-prefix" id="keybinding-label">Keybindings</span>
                  <span class="filter-select-value" id="keybinding-value">Ace</span>
                  <span class="filter-select-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
                  </span>
                </button>
                <ul class="filter-select-menu" id="keybinding-menu" role="listbox" aria-label="Keybindings" hidden></ul>
              </div>
            </section>
          </details>
        `;

        const dispatchPreferences = () => {
            const preferences = this.preferences;
            saveEditorPreferences(preferences);
            this.dispatchEvent(new CustomEvent("ace-editor-preferences-change", {
                bubbles: true,
                composed: true,
                detail: preferences,
            }));
        };

        const keybindingSelect = createFilterSelect(
            shadow.querySelector("#keybinding-menu").closest(".filter-select"),
            { onChange: dispatchPreferences },
        );
        const themeSelect = createFilterSelect(
            shadow.querySelector("#theme-menu").closest(".filter-select"),
            { onChange: dispatchPreferences },
        );
        this.keybindingSelect = keybindingSelect;
        this.themeSelect = themeSelect;

        keybindingSelect.setOptions(aceKeybindings.map(({ id, label }) => ({ value: id, label })));
        themeSelect.setOptions(aceThemes.map(({ id, label }) => ({ value: id, label })));

        const savedPreferences = readEditorPreferences();
        const savedKeybinding = aceKeybindings.some(({ id }) => id === savedPreferences.keybinding)
            ? savedPreferences.keybinding
            : "default";
        const savedTheme = aceThemes.some(({ id }) => id === savedPreferences.editorTheme)
            ? savedPreferences.editorTheme
            : "site";
        keybindingSelect.setValue(savedKeybinding);
        themeSelect.setValue(savedTheme);

        const details = shadow.querySelector("details");
        const summary = shadow.querySelector("summary");
        details.addEventListener("toggle", () => {
            summary.setAttribute("aria-expanded", String(details.open));
            if (!details.open) {
                keybindingSelect.close();
                themeSelect.close();
            }
        });
        shadow.addEventListener("keydown", (event) => {
            if (event.defaultPrevented) return;
            if (event.key !== "Escape" || !details.open) return;
            event.preventDefault();
            details.open = false;
            summary.focus();
        });

        this.outsideClickHandler = (event) => {
            if (!event.composedPath().includes(this)) details.open = false;
        };
        document.addEventListener("pointerdown", this.outsideClickHandler);
    }

    disconnectedCallback() {
        if (this.outsideClickHandler) {
            document.removeEventListener("pointerdown", this.outsideClickHandler);
        }
    }

    get preferences() {
        return {
            keybinding: this.keybindingSelect?.value ?? "default",
            editorTheme: this.themeSelect?.value ?? "site",
        };
    }
}

customElements.define("ace-editor-settings", AceEditorSettings);
