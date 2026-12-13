let worker;
let runtimePromise;
let runtimeReady = false;
let startupTimeout;
let statusCallback = () => {};
let pendingLoadReject;
let pendingRun;
let requestId = 0;

const startupTimeoutMs = 60000;

export const available = true;

function stopWorker() {
    clearTimeout(startupTimeout);
    worker?.terminate();
    worker = undefined;
    runtimePromise = undefined;
    runtimeReady = false;
    pendingLoadReject = undefined;
}

function failWorker(error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const rejectLoad = pendingLoadReject;
    pendingLoadReject = undefined;
    rejectLoad?.(failure);

    if (pendingRun) {
        pendingRun.reject(failure);
        pendingRun = undefined;
    }

    stopWorker();
}

export function loadRuntime({ onStatus = () => {} } = {}) {
    statusCallback = onStatus;

    if (runtimeReady) {
        return Promise.resolve();
    }

    if (runtimePromise) {
        return runtimePromise;
    }

    runtimePromise = new Promise((resolve, reject) => {
        pendingLoadReject = reject;

        try {
            worker = new Worker(
                new URL("../../assets/js/python3-worker.js", import.meta.url),
                { type: "module" },
            );
        } catch (error) {
            pendingLoadReject = undefined;
            reject(error);
            return;
        }

        startupTimeout = setTimeout(() => {
            failWorker(new Error("Python3 took too long to start. Check your connection and try again."));
        }, startupTimeoutMs);

        worker.onmessage = ({ data }) => {
            if (data.type === "status") {
                statusCallback(data.message);
                return;
            }

            if (data.type === "ready") {
                clearTimeout(startupTimeout);
                runtimeReady = true;
                pendingLoadReject = undefined;
                resolve();
                return;
            }

            if (data.type === "load-error") {
                failWorker(new Error(data.error));
                return;
            }

            if (data.type === "result" && pendingRun?.requestId === data.requestId) {
                const { resolve: resolveRun } = pendingRun;
                pendingRun = undefined;
                resolveRun({ output: data.output, error: data.error });
            }
        };

        worker.onerror = (event) => {
            failWorker(new Error(event.message || "The Python3 worker could not be loaded."));
        };
    }).catch((error) => {
        runtimePromise = undefined;
        throw error;
    });

    return runtimePromise;
}

export async function execute(code) {
    await loadRuntime();

    if (pendingRun) {
        throw new Error("A program is already running.");
    }

    const currentRequestId = ++requestId;
    return new Promise((resolve, reject) => {
        pendingRun = { requestId: currentRequestId, resolve, reject };
        worker.postMessage({ type: "run", requestId: currentRequestId, code });
    });
}
