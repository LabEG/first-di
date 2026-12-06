/*
 * Public API of the library: the DI container, the `reflection` decorator and functions of one shared container
 */
export * from "./classes/di.js";
export * from "./decorators/reflection.js";
export * from "./models/autowired-lifetimes.js";
export type * from "./typings/class-constructor.js";

import { DI } from "./classes/di.js";

/**
 * Functions of one shared DI container: `override`, `resolve`, `singleton`, `instance` and `reset`
 */
export const {
    override,
    resolve,
    singleton,
    instance,
    reset
} = new DI().toFunctions(); // Export as singleton
