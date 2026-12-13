export const editorPreferencesStorageKey = "phronesis-playground-preferences";

export const aceKeybindings = [
    { id: "default", label: "Ace" },
    { id: "vscode", label: "VS Code" },
    { id: "vim", label: "Vim" },
    { id: "sublime", label: "Sublime" },
    { id: "emacs", label: "Emacs" },
];

export const aceThemes = [
    { id: "site", label: "Site" },
    { id: "tomorrow", label: "Tomorrow" },
    { id: "tomorrow_night", label: "Tomorrow Night" },
    { id: "tomorrow_night_blue", label: "Tomorrow Night Blue" },
    { id: "tomorrow_night_bright", label: "Tomorrow Night Bright" },
    { id: "tomorrow_night_eighties", label: "Tomorrow Night Eighties" },
    { id: "github", label: "GitHub" },
    { id: "github_dark", label: "GitHub Dark" },
    { id: "github_light_default", label: "GitHub Light" },
    { id: "dracula", label: "Dracula" },
    { id: "monokai", label: "Monokai" },
    { id: "solarized_light", label: "Solarized Light" },
    { id: "solarized_dark", label: "Solarized Dark" },
    { id: "twilight", label: "Twilight" },
    { id: "xcode", label: "Xcode" },
    { id: "chrome", label: "Chrome" },
    { id: "gruvbox", label: "Gruvbox" },
    { id: "gruvbox_dark_hard", label: "Gruvbox Dark" },
    { id: "gruvbox_light_hard", label: "Gruvbox Light" },
    { id: "nord_dark", label: "Nord Dark" },
    { id: "one_dark", label: "One Dark" },
    { id: "textmate", label: "TextMate" },
    { id: "cobalt", label: "Cobalt" },
    { id: "ambiance", label: "Ambiance" },
    { id: "eclipse", label: "Eclipse" },
    { id: "clouds", label: "Clouds" },
    { id: "chaos", label: "Chaos" },
];

const keybindingHandlers = {
    default: null,
    vscode: "ace/keyboard/vscode",
    vim: "ace/keyboard/vim",
    sublime: "ace/keyboard/sublime",
    emacs: "ace/keyboard/emacs",
};

export function populatePreferenceSelect(select, options) {
    select.replaceChildren(
        ...options.map(({ id, label }, index) => {
            const option = document.createElement("option");
            option.value = id;
            option.textContent = label;
            option.selected = index === 0;
            return option;
        }),
    );
}

export function readEditorPreferences() {
    try {
        const preferences = JSON.parse(localStorage.getItem(editorPreferencesStorageKey));
        return preferences && typeof preferences === "object" ? preferences : {};
    } catch {
        return {};
    }
}

export function saveEditorPreferences(updates) {
    try {
        localStorage.setItem(
            editorPreferencesStorageKey,
            JSON.stringify({ ...readEditorPreferences(), ...updates }),
        );
    } catch {
        // Current editor settings remain usable when storage is unavailable.
    }
}

export function getAceTheme(themeId, siteTheme = document.documentElement.dataset.theme) {
    if (!themeId || themeId === "site") {
        return siteTheme === "dark" ? "ace/theme/tomorrow_night" : "ace/theme/tomorrow";
    }

    return `ace/theme/${themeId}`;
}

export function getAceKeybinding(keybindingId) {
    return keybindingHandlers[keybindingId] ?? null;
}
