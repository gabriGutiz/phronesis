import { languages, loadExecutor } from "./executors/index.js";

const languageSelect = document.querySelector("#language");
const languageStatus = document.querySelector("#language-status");
const keybindingSelect = document.querySelector("#keybinding");
const themeSelect = document.querySelector("#editor-theme");
const editorContainer = document.querySelector("#code-editor");
const runButton = document.querySelector("#run");
const output = document.querySelector("#output");
const preferencesStorageKey = "phronesis-playground-preferences";

function readPreferences() {
    try {
        const preferences = JSON.parse(localStorage.getItem(preferencesStorageKey));
        return preferences && typeof preferences === "object" ? preferences : {};
    } catch {
        return {};
    }
}

function restoreSelectValue(select, value) {
    if (typeof value === "string" && [...select.options].some((option) => option.value === value)) {
        select.value = value;
    }
}

function savePreferences() {
    try {
        localStorage.setItem(preferencesStorageKey, JSON.stringify({
            language: languageSelect.value,
            keybinding: keybindingSelect.value,
            editorTheme: themeSelect.value,
            code: editor?.getValue() ?? "",
        }));
    } catch {
        // The current settings still work for this page if storage is unavailable.
    }
}

const savedPreferences = readPreferences();
restoreSelectValue(languageSelect, savedPreferences.language);
restoreSelectValue(keybindingSelect, savedPreferences.keybinding);
restoreSelectValue(themeSelect, savedPreferences.editorTheme);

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

const aceKeybindingById = {
    default: null,
    vscode: "ace/keyboard/vscode",
    vim: "ace/keyboard/vim",
    sublime: "ace/keyboard/sublime",
    emacs: "ace/keyboard/emacs",
};

function getSelectedAceTheme() {
    if (themeSelect.value === "site") {
        return document.documentElement.dataset.theme === "dark"
            ? "ace/theme/tomorrow_night"
            : "ace/theme/tomorrow";
    }

    return `ace/theme/${themeSelect.value}`;
}

function applyKeybinding() {
    editor.setKeyboardHandler(aceKeybindingById[keybindingSelect.value] ?? null);
}

function initializeAceEditor() {
    if (!window.ace) {
        return undefined;
    }

    const aceBase = new URL("../public/vendor/ace/", import.meta.url).href;
    window.ace.config.set("basePath", aceBase);
    window.ace.config.set("workerPath", aceBase);

    const editor = window.ace.edit(editorContainer);
    editor.setTheme(getSelectedAceTheme());
    editor.session.setMode("ace/mode/python");
    editor.session.setUseWorker(false);
    editor.setKeyboardHandler(aceKeybindingById[keybindingSelect.value] ?? null);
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

languageSelect.addEventListener("change", () => {
    savePreferences();
    selectLanguage();
});

themeSelect.addEventListener("change", () => {
    savePreferences();
    editor?.setTheme(getSelectedAceTheme());
});

keybindingSelect.addEventListener("change", () => {
    savePreferences();
    if (editor) {
        applyKeybinding();
    }
});

document.addEventListener("phronesis-theme-change", () => {
    if (themeSelect.value === "site") {
        editor?.setTheme(getSelectedAceTheme());
    }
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

selectLanguage();
