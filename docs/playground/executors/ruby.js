import { createUnavailableExecutor } from "./unavailable.js";

const executor = createUnavailableExecutor("Ruby");
export const available = executor.available;
export const loadRuntime = executor.loadRuntime;
export const execute = executor.execute;
