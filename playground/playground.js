import { createFilterSelect } from "../assets/js/filter-select.js";
import { languages, loadExecutor } from "./executors/index.js";
import {
    getAceKeybinding,
    getAceTheme,
    readEditorPreferences,
    saveEditorPreferences,
} from "../assets/js/ace-editor-preferences.js";

const languageStatus = document.querySelector("#language-status");
const editorSettings = document.querySelector("#editor-settings");
const editorContainer = document.querySelector("#code-editor");
const runButton = document.querySelector("#run");
const output = document.querySelector("#output");

function savePreferences() {
    saveEditorPreferences({
        language: languageSelect.value,
        code: editor?.getValue() ?? "",
    });
}

const savedPreferences = readEditorPreferences();
const savedLanguage =
    typeof savedPreferences.language === "string" &&
    languages.some(({ id }) => id === savedPreferences.language)
        ? savedPreferences.language
        : "python3";
const languageSelect = createFilterSelect(
    document.querySelector("#playground-language-menu").closest(".filter-select"),
    {
        onChange: () => {
            savePreferences();
            selectLanguage();
        },
    },
);
languageSelect.setOptions(languages.map(({ id, label }) => ({ value: id, label })));
languageSelect.setValue(savedLanguage);

const aceModeByLanguage = {
    cpp: "c_cpp",
    java: "java",
    python3: "python",
    python: "python",
    javascript: "javascript",
    typescript: "typescript",
    csharp: "csharp",
    c: "c_cpp",
    go: "golang",
    kotlin: "kotlin",
    swift: "swift",
    rust: "rust",
    ruby: "ruby",
    php: "php",
    dart: "dart",
    scala: "scala",
    elixir: "elixir",
    erlang: "erlang",
    racket: "scheme",
};

function initializeAceEditor() {
    if (!window.ace) {
        return undefined;
    }

    const aceBase = new URL("../public/vendor/ace/", import.meta.url).href;
    window.ace.config.set("basePath", aceBase);
    window.ace.config.set("workerPath", aceBase);

    const editor = window.ace.edit(editorContainer);
    const preferences = editorSettings.preferences ?? {};
    editor.setTheme(getAceTheme(preferences.editorTheme || "site"));
    editor.session.setMode("ace/mode/python");
    editor.session.setUseWorker(false);
    editor.setKeyboardHandler(getAceKeybinding(preferences.keybinding || "default"));
    editor.setOptions({
        fontSize: "15px",
        highlightActiveLine: true,
        showGutter: true,
        showPrintMargin: false,
        tabSize: 4,
        useSoftTabs: true,
        wrap: false,
    });
    const initialCode = typeof savedPreferences.code === "string"
        ? savedPreferences.code
        : 'print("Hello from Python")';
    editor.setValue(initialCode, -1);

    return editor;
}

const editor = initializeAceEditor();
let preferencesSaveTimer;
editor?.session.on("change", () => {
    clearTimeout(preferencesSaveTimer);
    preferencesSaveTimer = setTimeout(savePreferences, 300);
});
let selectionVersion = 0;
let selectedLanguage;
let selectedExecutor;
let runtimeReady = false;

async function selectLanguage() {
    if (!editor) {
        runButton.disabled = true;
        languageStatus.textContent = "Ace could not be loaded.";
        output.textContent = "The code editor is unavailable.";
        return;
    }

    const version = ++selectionVersion;
    const language = languages.find(({ id }) => id === languageSelect.value);

    selectedLanguage = language;
    selectedExecutor = undefined;
    runtimeReady = false;
    runButton.disabled = true;
    output.textContent = "Select Run to execute your code.";

    if (!language) {
        languageStatus.textContent = "Choose a language to continue.";
        return;
    }

    if (editor) {
        editor.session.setMode(`ace/mode/${aceModeByLanguage[language.id]}`);
    }

    languageStatus.textContent = `Preparing ${language.label}…`;

    try {
        const executor = await loadExecutor(language.id);
        if (version !== selectionVersion) {
            return;
        }

        if (!executor.available) {
            const message = `${language.label} is not available yet. Choose Python3 to run code.`;
            languageStatus.textContent = message;
            output.textContent = message;
            return;
        }

        selectedExecutor = executor;
        languageStatus.textContent = `Loading ${language.label} runtime…`;

        await executor.loadRuntime({
            onStatus: (message) => {
                if (version === selectionVersion) {
                    languageStatus.textContent = message;
                }
            },
        });

        if (version !== selectionVersion) {
            return;
        }

        runtimeReady = true;
        languageStatus.textContent = `${language.label} runtime ready.`;
        runButton.disabled = false;
    } catch (error) {
        if (version !== selectionVersion) {
            return;
        }

        selectedExecutor = undefined;
        languageStatus.textContent = `Could not load ${language.label}: ${error.message}`;
        output.textContent = error.message;
    }
}

editorSettings.addEventListener("ace-editor-preferences-change", (event) => {
    editor?.setTheme(getAceTheme(event.detail.editorTheme));
    editor?.setKeyboardHandler(getAceKeybinding(event.detail.keybinding));
});

document.addEventListener("phronesis-theme-change", () => {
    if (editorSettings.preferences?.editorTheme === "site") editor?.setTheme(getAceTheme("site"));
});

runButton.addEventListener("click", async () => {
    if (!editor || !selectedExecutor || !runtimeReady) {
        return;
    }

    const version = selectionVersion;
    runButton.disabled = true;
    languageStatus.textContent = `Running ${selectedLanguage.label}…`;
    output.textContent = "Running…";

    try {
        const result = await selectedExecutor.execute(editor.getValue());
        if (version !== selectionVersion) {
            return;
        }

        output.textContent = result.error ?? result.output ?? "(No output)";
        languageStatus.textContent = `${selectedLanguage.label} finished.`;
    } catch (error) {
        if (version !== selectionVersion) {
            return;
        }

        output.textContent = error.message;
        languageStatus.textContent = `${selectedLanguage.label} execution failed.`;
    } finally {
        if (version === selectionVersion) {
            runButton.disabled = !runtimeReady;
        }
    }
});

document.addEventListener(
    "keydown",
    (event) => {
        if (event.isComposing || event.repeat) return;
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === "Enter") {
            event.preventDefault();
            if (!runButton.disabled) runButton.click();
        }
    },
    true,
);

selectLanguage();
