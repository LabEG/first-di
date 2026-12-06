/*
 * Type definitions for class constructors and override constructors.
 * Used for defining and managing dependency injection targets.
 */

/**
 * Constructor of a class that creates instances of `T` with any parameters
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ClassConstructor<T extends object> = (new (...params: any[]) => T); // Use ConstructorParameters<T>, but how???

/**
 * Constructor of a class that can be replaced by an override: a regular class or an abstract class
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
export type OverrideConstructor<T extends object> = ClassConstructor<T> | (Function & { prototype: T });
