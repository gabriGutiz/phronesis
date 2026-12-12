import { loadPyodide } from "../../public/vendor/pyodide/pyodide.mjs";

const pyodideBase = new URL("../../public/vendor/pyodide/", import.meta.url)
    .href;
let pyodide;
const queuedCode = [];

async function runPython(code) {
    let output = "";

    pyodide.setStdout({
        batched: (text) => {
            output += `${text}\n`;
        },
    });

    try {
        const result = await pyodide.runPythonAsync(code);

        if (result !== undefined && result !== null) {
            output += String(result);
        }

        self.postMessage({ type: "result", output: output || "(No output)" });
    } catch (error) {
        self.postMessage({ type: "result", error: String(error) });
    }
}

self.onmessage = ({ data: code }) => {
    if (pyodide) {
        runPython(code);
    } else {
        queuedCode.push(code);
    }
};

self.postMessage({ type: "status", message: "Loading Python runtime…" });

try {
    pyodide = await loadPyodide({ indexURL: pyodideBase });
    self.postMessage({ type: "ready" });

    while (queuedCode.length) {
        await runPython(queuedCode.shift());
    }
} catch (error) {
    self.postMessage({
        type: "load-error",
        error: error?.stack ?? String(error),
    });
}
