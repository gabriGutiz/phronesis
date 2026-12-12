import { loadPyodide } from "../../public/vendor/pyodide/pyodide.mjs";

const pyodideBase = new URL("../../public/vendor/pyodide/", import.meta.url)
    .href;
let pyodide;
const queuedCode = [];

async function runPython({ code, requestId }) {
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

        self.postMessage({
            type: "result",
            requestId,
            output: output || "(No output)",
        });
    } catch (error) {
        self.postMessage({ type: "result", requestId, error: String(error) });
    }
}

self.onmessage = ({ data }) => {
    if (data.type !== "run") {
        return;
    }

    if (pyodide) {
        runPython(data);
    } else {
        queuedCode.push(data);
    }
};

self.postMessage({ type: "status", message: "Loading Python3 runtime…" });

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
