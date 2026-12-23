import { getProblemDirectoryUrl } from "../assets/js/problem-catalog.js";
import { createFilterSelect } from "../assets/js/filter-select.js";
import {
    getAceKeybinding,
    getAceTheme,
} from "../assets/js/ace-editor-preferences.js";
import "../assets/js/ace-editor-settings.js";
import { languages, loadExecutor } from "../playground/executors/index.js";

const problemId = new URLSearchParams(window.location.search).get("id");
const siteBase = new URL("../", import.meta.url);
const titleElement = document.querySelector("#problem-title");
const statusElement = document.querySelector("#problem-status");
const errorElement = document.querySelector("#problem-error");
const workspaceElement = document.querySelector("#problem-workspace");
const statementElement = document.querySelector("#problem-statement");
const cluesContent = document.querySelector("#problem-clues-content");
const languageSelect = createFilterSelect(
    document.querySelector("#problem-language-menu").closest(".filter-select"),
    { onChange: (languageId) => selectLanguage(languageId) },
);
const editorSettings = document.querySelector("#problem-editor-settings");
const runtimeStatus = document.querySelector("#runtime-status");
const editorContainer = document.querySelector("#problem-editor");
const runTestsButton = document.querySelector("#run-tests");
const validateButton = document.querySelector("#validate-solution");
const testStatus = document.querySelector("#test-status");
const testResults = document.querySelector("#test-results");
const validationResult = document.querySelector("#validation-result");
const viewTabs = document.querySelector("#problem-view-tabs");
const viewTabButtons = [...document.querySelectorAll("[data-problem-tab]")];
const splitterElement = document.querySelector("#problem-splitter");
const statementWidthStorageKey = "phronesis-problem-statement-width";

let problemDirectoryUrl;
let problemMetadata;
let languageConfig;
let selectedExecutor;
let editor;
let runtimeReady = false;
let actionRunning = false;
let languageLoadVersion = 0;
let editorResizeObserver;
let statementWidth = 35;
let resizePointerId;

function setStatementWidth(value, persist = false) {
    statementWidth = Math.max(25, Math.min(55, Number(value)));
    workspaceElement.style.setProperty("--problem-statement-fr", `${statementWidth}fr`);
    workspaceElement.style.setProperty("--problem-editor-fr", `${100 - statementWidth}fr`);
    splitterElement.setAttribute("aria-valuenow", String(Math.round(statementWidth)));

    if (persist) {
        try {
            localStorage.setItem(statementWidthStorageKey, String(statementWidth));
        } catch {
            // Keep resizing available when storage is disabled or full.
        }
    }
}

try {
    const savedWidth = Number(localStorage.getItem(statementWidthStorageKey));
    if (Number.isFinite(savedWidth) && savedWidth >= 25 && savedWidth <= 55) {
        statementWidth = savedWidth;
    }
} catch {
    // Use the default width when storage is unavailable.
}
setStatementWidth(statementWidth);

splitterElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || window.matchMedia("(max-width: 58rem)").matches) return;
    event.preventDefault();
    resizePointerId = event.pointerId;
    splitterElement.setPointerCapture(event.pointerId);
    document.body.classList.add("problem-resizing");
});

splitterElement.addEventListener("pointermove", (event) => {
    if (event.pointerId !== resizePointerId) return;
    const workspaceBounds = workspaceElement.getBoundingClientRect();
    const splitterBounds = splitterElement.getBoundingClientRect();
    const columnGap = parseFloat(getComputedStyle(workspaceElement).columnGap) || 0;
    const paneWidth = workspaceBounds.width - splitterBounds.width - columnGap * 2;
    const statementWidthPixels =
        event.clientX - workspaceBounds.left - columnGap - splitterBounds.width / 2;
    setStatementWidth((statementWidthPixels / paneWidth) * 100);
    if (editor) editor.resize();
});

function finishStatementResize(event) {
    if (event.pointerId !== resizePointerId) return;
    if (splitterElement.hasPointerCapture(event.pointerId)) {
        splitterElement.releasePointerCapture(event.pointerId);
    }
    resizePointerId = undefined;
    document.body.classList.remove("problem-resizing");
    setStatementWidth(statementWidth, true);
}

splitterElement.addEventListener("pointerup", finishStatementResize);
splitterElement.addEventListener("pointercancel", finishStatementResize);

function activateProblemView(view, focusTab = false) {
    workspaceElement.dataset.activeView = view;
    for (const button of viewTabButtons) {
        const selected = button.dataset.problemTab === view;
        button.setAttribute("aria-selected", String(selected));
        button.tabIndex = selected ? 0 : -1;
        if (selected && focusTab) button.focus();
    }

    if (view === "editor" && editor) {
        requestAnimationFrame(() => editor.resize());
    }
}

for (const button of viewTabButtons) {
    button.addEventListener("click", () => activateProblemView(button.dataset.problemTab));
    button.addEventListener("keydown", (event) => {
        const currentIndex = viewTabButtons.indexOf(button);
        let nextIndex = currentIndex;
        if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % viewTabButtons.length;
        else if (event.key === "ArrowLeft") {
            nextIndex = (currentIndex - 1 + viewTabButtons.length) % viewTabButtons.length;
        } else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = viewTabButtons.length - 1;
        else return;

        event.preventDefault();
        activateProblemView(viewTabButtons[nextIndex].dataset.problemTab, true);
    });
}

activateProblemView("editor");

function normalizeDirectoryUrl(directoryPath) {
    if (directoryPath instanceof URL) {
        const url = new URL(directoryPath.href);
        if (!url.pathname.endsWith("/")) url.pathname += "/";
        return url;
    }

    if (typeof directoryPath !== "string" || !directoryPath.trim()) {
        throw new Error("The problem directory could not be resolved.");
    }

    const path = directoryPath.trim();
    const relativePath = path.replace(/^\/+/, "");
    const url = new URL(relativePath, siteBase);
    if (!url.pathname.endsWith("/")) url.pathname += "/";
    return url;
}

function resolveProblemFile(filePath) {
    if (typeof filePath !== "string" || !filePath.trim()) {
        throw new Error("A problem file path is missing from problem.json.");
    }

    // Metadata file paths are problem-directory-relative, even when written
    // with a leading slash.
    return new URL(filePath.trim().replace(/^\/+/, ""), problemDirectoryUrl);
}

async function fetchText(url, description) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${description} (HTTP ${response.status}).`);
    }
    return response.text();
}

async function fetchJson(url, description) {
    const text = await fetchText(url, description);
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(`${description} is not valid JSON.`);
    }
}

function appendInlineMarkdown(parent, text) {
    const tokenPattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let cursor = 0;

    for (const match of text.matchAll(tokenPattern)) {
        const token = match[0];
        const index = match.index;
        if (index > cursor) {
            parent.append(document.createTextNode(text.slice(cursor, index)));
        }

        let element;
        let content;
        if (token.startsWith("`")) {
            element = document.createElement("code");
            content = token.slice(1, -1);
        } else if (token.startsWith("**")) {
            element = document.createElement("strong");
            content = token.slice(2, -2);
        } else {
            element = document.createElement("em");
            content = token.slice(1, -1);
        }
        element.textContent = content;
        parent.append(element);
        cursor = index + token.length;
    }

    if (cursor < text.length) {
        parent.append(document.createTextNode(text.slice(cursor)));
    }
}

function renderMarkdown(markdown) {
    const fragment = document.createDocumentFragment();
    const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
    let index = 0;
    const isBlockStart = (line) =>
        /^\s*(#{1,6}\s|>\s?|[-*+]\s+|\d+\.\s+|```)/.test(line);

    while (index < lines.length) {
        const line = lines[index];
        if (!line.trim()) {
            index += 1;
            continue;
        }

        const fence = line.match(/^\s*```(.*)$/);
        if (fence) {
            index += 1;
            const codeLines = [];
            while (index < lines.length && !/^\s*```/.test(lines[index])) {
                codeLines.push(lines[index]);
                index += 1;
            }
            if (index < lines.length) index += 1;
            const pre = document.createElement("pre");
            const code = document.createElement("code");
            code.textContent = codeLines.join("\n");
            pre.append(code);
            fragment.append(pre);
            continue;
        }

        const heading = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (heading) {
            const text = heading[2];
            const headingElement = document.createElement(`h${heading[1].length}`);
            appendInlineMarkdown(headingElement, text);
            fragment.append(headingElement);
            index += 1;
            continue;
        }

        if (/^\s*>/.test(line)) {
            const quote = document.createElement("blockquote");
            while (index < lines.length && /^\s*>/.test(lines[index])) {
                const paragraph = document.createElement("p");
                appendInlineMarkdown(paragraph, lines[index].replace(/^\s*>\s?/, ""));
                quote.append(paragraph);
                index += 1;
            }
            fragment.append(quote);
            continue;
        }

        const unorderedItem = line.match(/^\s*[-*+]\s+(.+)$/);
        const orderedItem = line.match(/^\s*\d+\.\s+(.+)$/);
        if (unorderedItem || orderedItem) {
            const list = document.createElement(unorderedItem ? "ul" : "ol");
            const itemPattern = unorderedItem ? /^\s*[-*+]\s+(.+)$/ : /^\s*\d+\.\s+(.+)$/;
            while (index < lines.length) {
                const itemMatch = lines[index].match(itemPattern);
                if (!itemMatch) break;
                const item = document.createElement("li");
                appendInlineMarkdown(item, itemMatch[1]);
                list.append(item);
                index += 1;
            }
            fragment.append(list);
            continue;
        }

        const paragraphLines = [];
        while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
            paragraphLines.push(lines[index].trim());
            index += 1;
        }
        if (paragraphLines.length) {
            const paragraph = document.createElement("p");
            appendInlineMarkdown(paragraph, paragraphLines.join(" "));
            fragment.append(paragraph);
        }
    }

    return fragment;
}

function renderClues(clues) {
    const entries = Array.isArray(clues) ? clues : typeof clues === "string" ? [clues] : [];
    const texts = entries
        .map((entry) => typeof entry === "string" ? entry : entry?.clue)
        .filter((clue) => typeof clue === "string" && clue.trim());

    if (texts.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.textContent = "No clues are available for this problem yet.";
        cluesContent.replaceChildren(emptyState);
        return;
    }

    const list = document.createElement("ul");
    for (const text of texts) {
        const item = document.createElement("li");
        item.textContent = text;
        list.append(item);
    }
    cluesContent.replaceChildren(list);
}

function setPageError(error) {
    workspaceElement.hidden = true;
    viewTabs.hidden = true;
    statusElement.textContent = "Problem could not be loaded.";
    statusElement.hidden = false;
    errorElement.textContent = error instanceof Error ? error.message : String(error);
    errorElement.hidden = false;
}

function initializeAce(code) {
    if (!window.ace) {
        throw new Error("Ace could not be loaded.");
    }

    const aceBase = new URL("../public/vendor/ace/", import.meta.url).href;
    window.ace.config.set("basePath", aceBase);
    window.ace.config.set("workerPath", aceBase);

    const instance = window.ace.edit(editorContainer);
    instance.session.setMode("ace/mode/python");
    instance.session.setUseWorker(false);
    const preferences = editorSettings.preferences ?? {};
    instance.setTheme(getAceTheme(preferences.editorTheme || "site"));
    instance.setKeyboardHandler(getAceKeybinding(preferences.keybinding || "default"));
    instance.setOptions({
        fontSize: "15px",
        highlightActiveLine: true,
        showGutter: true,
        showPrintMargin: false,
        tabSize: 4,
        useSoftTabs: true,
        wrap: false,
    });
    instance.setValue(code, -1);
    if ("ResizeObserver" in window) {
        editorResizeObserver = new ResizeObserver(() => instance.resize());
        editorResizeObserver.observe(editorContainer);
    } else {
        window.addEventListener("resize", () => instance.resize());
    }
    return instance;
}

function setActionButtonsDisabled(disabled) {
    runTestsButton.disabled = disabled || !runtimeReady;
    validateButton.disabled = disabled || !runtimeReady;
    languageSelect.setDisabled(disabled || !runtimeReady);
}

function displayValue(value) {
    if (typeof value === "string") return value;
    if (value === undefined) return "";
    return JSON.stringify(value, null, 2);
}

function appendJsonField(parent, labelText, value) {
    const field = document.createElement("div");
    const label = document.createElement("label");
    const paragraph = document.createElement("p");
    field.className = "problem-json-field";
    label.textContent = labelText;
    paragraph.textContent = displayValue(value);
    field.append(label, paragraph);
    parent.append(field);
}

function parseTestOutput(output, testIndex) {
    const text = typeof output === "string" ? output.trim() : "";
    if (!text) {
        throw new Error(`Test ${testIndex} did not print JSON output.`);
    }

    let result;
    try {
        result = JSON.parse(text);
    } catch {
        throw new Error(`Test ${testIndex} output was not valid JSON: ${text}`);
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new Error(`Test ${testIndex} must print a JSON object.`);
    }
    if (typeof result.passed !== "boolean") {
        throw new Error(`Test ${testIndex} JSON must include a boolean 'passed' field.`);
    }
    return result;
}

function renderTestResult(result, testIndex) {
    const card = document.createElement("article");
    const heading = document.createElement("h3");
    const state = document.createElement("span");
    card.className = "problem-test-result";
    heading.textContent = `Test ${testIndex}`;

    if (typeof result.passed === "boolean") {
        state.className = "problem-test-state";
        state.dataset.passed = String(result.passed);
        state.textContent = result.passed ? "Passed" : "Failed";
        heading.append(state);
    }
    card.append(heading);

    if (Array.isArray(result.input)) {
        for (const input of result.input) {
            appendJsonField(
                card,
                input && input.name != null ? String(input.name) : "Input",
                input?.value,
            );
        }
    }
    if (Object.hasOwn(result, "output")) {
        appendJsonField(card, "Output", result.output);
    }
    testResults.append(card);
}

function renderTestError(error, testIndex) {
    const card = document.createElement("article");
    const heading = document.createElement("h3");
    const paragraph = document.createElement("p");
    card.className = "problem-test-result";
    heading.textContent = `Test ${testIndex} — error`;
    paragraph.className = "problem-test-error";
    paragraph.textContent = error instanceof Error ? error.message : String(error);
    card.append(heading, paragraph);
    testResults.append(card);
}

function injectUserCode(script, token, code) {
    if (typeof token !== "string" || !token) {
        throw new Error("The replaceToken is missing from problem.json.");
    }
    if (!script.includes(token)) {
        throw new Error("The configured replaceToken was not found in a script.");
    }
    return script.split(token).join(code);
}

async function executeScript(scriptPath) {
    const script = await fetchText(resolveProblemFile(scriptPath), "test script");
    const code = editor.getValue();
    const executableScript = injectUserCode(script, languageConfig.replaceToken, code);
    const execution = await selectedExecutor.execute(executableScript);
    if (execution.error) throw new Error(execution.error);
    return execution.output;
}

async function runTests() {
    const scripts = languageConfig.tests;
    if (!Array.isArray(scripts) || scripts.length === 0) {
        testStatus.textContent = "No tests are configured for this language.";
        return;
    }

    actionRunning = true;
    setActionButtonsDisabled(true);
    testResults.replaceChildren();
    validationResult.hidden = true;
    let failedCount = 0;
    testStatus.textContent = `Running ${scripts.length} test${scripts.length === 1 ? "" : "s"}…`;

    for (let index = 0; index < scripts.length; index += 1) {
        try {
            const output = await executeScript(scripts[index]);
            const result = parseTestOutput(output, index + 1);
            renderTestResult(result, index + 1);
            if (!result.passed) failedCount += 1;
        } catch (error) {
            failedCount += 1;
            renderTestError(error, index + 1);
        }
    }

    testStatus.textContent = failedCount
        ? `${failedCount} test${failedCount === 1 ? "" : "s"} did not pass.`
        : `Finished ${scripts.length} test${scripts.length === 1 ? "" : "s"}.`;
    actionRunning = false;
    setActionButtonsDisabled(false);
}

async function runValidation() {
    const scripts = languageConfig.problemValidation;
    if (!Array.isArray(scripts) || scripts.length === 0) {
        validationResult.textContent = "No validation scripts are configured for this language.";
        validationResult.hidden = false;
        return;
    }

    actionRunning = true;
    setActionButtonsDisabled(true);
    validationResult.hidden = false;
    validationResult.textContent = "Validating solution…";

    try {
        const results = [];
        for (const scriptPath of scripts) {
            const output = await executeScript(scriptPath);
            results.push(parseTestOutput(output, "validation"));
        }

        if (results.some((result) => typeof result.passed !== "boolean")) {
            throw new Error("Validation scripts must return a boolean 'passed' field.");
        }

        const passed = results.every((result) => result.passed);
        validationResult.dataset.passed = String(passed);
        validationResult.textContent = passed
            ? "Solution passed validation."
            : "Solution did not pass validation.";
    } catch (error) {
        delete validationResult.dataset.passed;
        validationResult.textContent = "Validation could not be completed. Please check your solution and try again.";
    } finally {
        actionRunning = false;
        setActionButtonsDisabled(false);
    }
}

async function loadLanguageOptions(codeByLanguage) {
    const options = [];
    const dropdownOptions = [];
    for (const languageId of Object.keys(codeByLanguage)) {
        let executor;
        try {
            executor = await loadExecutor(languageId);
        } catch {
            executor = undefined;
        }

        const language = languages.find((entry) => entry.id === languageId);
        const label = language?.label ?? languageId;
        const available = executor?.available === true;
        dropdownOptions.push({
            value: languageId,
            label: available ? label : `${label} (unavailable)`,
            disabled: !available,
        });
        if (available) options.push({ id: languageId, executor });
    }

    languageSelect.setOptions(dropdownOptions);
    return options;
}

async function selectLanguage(languageId) {
    const version = ++languageLoadVersion;
    runtimeReady = false;
    setActionButtonsDisabled(true);
    runtimeStatus.textContent = `Preparing ${languageId}…`;

    try {
        const config = problemMetadata.code[languageId];
        if (!config) throw new Error(`No configuration exists for ${languageId}.`);
        const executor = await loadExecutor(languageId);
        if (!executor.available) throw new Error(`${languageId} is not available yet.`);

        const starterCode = await fetchText(
            resolveProblemFile(config.startCode),
            `${languageId} starter code`,
        );
        if (version !== languageLoadVersion) return;

        languageConfig = config;
        selectedExecutor = executor;
        if (!editor) {
            editor = initializeAce(starterCode);
        } else {
            editor.setValue(starterCode, -1);
            editor.session.setMode("ace/mode/python");
        }

        await executor.loadRuntime({
            onStatus: (message) => {
                if (version === languageLoadVersion) runtimeStatus.textContent = message;
            },
        });
        if (version !== languageLoadVersion) return;

        runtimeReady = true;
        runtimeStatus.textContent = `${languages.find(({ id }) => id === languageId)?.label ?? languageId} ready.`;
        setActionButtonsDisabled(actionRunning);
    } catch (error) {
        if (version !== languageLoadVersion) return;
        runtimeStatus.textContent = `Could not prepare ${languageId}: ${error.message}`;
        setActionButtonsDisabled(true);
    }
}

async function initializeProblem() {
    if (!problemId) {
        throw new Error("No problem ID was provided in the URL.");
    }

    const directoryPath = await getProblemDirectoryUrl(problemId);
    problemDirectoryUrl = normalizeDirectoryUrl(directoryPath);
    const [metadata, markdown] = await Promise.all([
        fetchJson(new URL("problem.json", problemDirectoryUrl), "problem.json"),
        fetchText(new URL("PROBLEM.md", problemDirectoryUrl), "PROBLEM.md"),
    ]);

    if (!metadata || typeof metadata !== "object" || !metadata.code) {
        throw new Error("problem.json is missing its code configuration.");
    }
    problemMetadata = metadata;
    const title = metadata.name || "Problem";
    document.title = `${title} — Phronesis`;
    titleElement.textContent = title;
    statementElement.replaceChildren(renderMarkdown(markdown));
    renderClues(metadata.clues);
    workspaceElement.hidden = false;
    workspaceElement.setAttribute("aria-busy", "true");
    viewTabs.hidden = false;
    activateProblemView("editor");

    const availableLanguages = await loadLanguageOptions(metadata.code);
    if (availableLanguages.length === 0) {
        throw new Error("No configured language has an available runtime.");
    }

    const selected =
        availableLanguages.find(({ id }) => id === "python3") ?? availableLanguages[0];
    languageSelect.setValue(selected.id);
    languageSelect.setDisabled(false);
    statusElement.textContent = "";
    statusElement.hidden = true;
    workspaceElement.setAttribute("aria-busy", "false");
    await selectLanguage(selected.id);
}

runTestsButton.addEventListener("click", runTests);
validateButton.addEventListener("click", runValidation);

document.addEventListener(
    "keydown",
    (event) => {
        if (event.isComposing || event.repeat) return;
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === "Enter") {
            event.preventDefault();
            if (!runTestsButton.disabled) runTestsButton.click();
        }
    },
    true,
);

document.addEventListener("phronesis-theme-change", () => {
    if (editor && editorSettings.preferences?.editorTheme === "site") {
        editor.setTheme(getAceTheme("site"));
    }
});

editorSettings.addEventListener("ace-editor-preferences-change", (event) => {
    editor?.setKeyboardHandler(getAceKeybinding(event.detail.keybinding));
    editor?.setTheme(getAceTheme(event.detail.editorTheme));
});

initializeProblem().catch(setPageError);
