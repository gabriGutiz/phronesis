export function createUnavailableExecutor(language) {
    const message = `${language} is not available yet. Choose Python3 to run code.`;

    return {
        available: false,
        async loadRuntime() {
            throw new Error(message);
        },
        async execute() {
            throw new Error(message);
        },
    };
}
