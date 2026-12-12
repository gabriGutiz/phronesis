const codeInput = document.querySelector("#code");
const runButton = document.querySelector("#run");
const output = document.querySelector("#output");
let worker;
let workerReady = false;
let pendingCode = null;
let startupTimeout;

function resetWorker(message) {
    clearTimeout(startupTimeout);
    worker?.terminate();
    worker = undefined;
    workerReady = false;
    pendingCode = null;
    output.textContent = message;
    runButton.disabled = false;
}

function runPendingCode() {
    if (!workerReady || pendingCode === null) {
        return;
    }

    output.textContent = "Running…";
    worker.postMessage(pendingCode);
    pendingCode = null;
}

function startWorker() {
    worker = new Worker(
        new URL("../assets/js/python-worker.js", import.meta.url),
        {
            type: "module",
        },
    );

    worker.onmessage = ({ data }) => {
        if (data.type === "status") {
            output.textContent = data.message;
            return;
        }

        if (data.type === "ready") {
            clearTimeout(startupTimeout);
            workerReady = true;
            if (pendingCode === null) {
                output.textContent = "Python runtime ready.";
                runButton.disabled = false;
            } else {
                runPendingCode();
            }
            return;
        }

        if (data.type === "load-error") {
            resetWorker(`Could not start Python:\n${data.error}`);
            return;
        }

        if (data.type === "result") {
            output.textContent = data.error ?? data.output;
            runButton.disabled = false;
        }
    };

    worker.onerror = (error) => {
        resetWorker(
            `Python worker error: ${error.message || "could not be loaded"}`,
        );
    };

    startupTimeout = setTimeout(() => {
        resetWorker(
            "Python took too long to start. Check the network and reload the page to try again.",
        );
    }, 60000);
}

runButton.addEventListener("click", () => {
    pendingCode = codeInput.value;
    runButton.disabled = true;

    if (workerReady) {
        runPendingCode();
        return;
    }

    output.textContent = "Loading Python runtime…";
    if (!worker) {
        startWorker();
    }
});

runButton.disabled = true;
output.textContent = "Loading Python runtime…";
startWorker();
