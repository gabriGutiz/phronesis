import { createUnavailableExecutor } from "./unavailable.js";

const executor = createUnavailableExecutor("Kotlin");
export const available = executor.available;
export const loadRuntime = executor.loadRuntime;
export const execute = executor.execute;
