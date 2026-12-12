import { loadPyodide } from "/phronesis/public/vendor/pyodide/pyodide.mjs";

const pyodide = await loadPyodide({
    indexURL: "/phronesis/public/vendor/pyodide/",
});

self.onmessage = async ({ data: code }) => {
    let output = "";

    pyodide.setStdout({
        batched: (text) => {
            output += text + "\n";
        },
    });

    try {
        const result = await pyodide.runPythonAsync(code);

        if (result !== undefined && result !== null) {
            output += String(result);
        }

        self.postMessage({ output: output || "(No output)" });
    } catch (error) {
        self.postMessage({ error: String(error) });
    }
};
