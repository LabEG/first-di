import type { ClassConstructor } from "../typings/class-constructor.js";

/*
 * Type guards for values received from reflection APIs (Reflect.getMetadata, Reflect.get),
 * which are typed as `any` and must be narrowed before use.
 */

/**
 * Checks that a value is a constructor function
 * @param value Value from reflection metadata
 * @returns True when the value is a function
 */
export const isConstructor = <T extends object = object>(value: unknown): value is ClassConstructor<T> => typeof value === "function";

/**
 * Checks that a value is an array of constructor functions
 * @param value Value from reflection metadata
 * @returns True when the value is an array of functions
 */
export const isConstructors = (value: unknown): value is ClassConstructor<object>[] => Array.isArray(value) && value.every(isConstructor);

/**
 * Checks that a value is an instance of the class
 * @param value Cached value
 * @param constructor Class of the instance
 * @returns True when the value is created by the constructor
 */
export const isInstance = <T extends object>(value: unknown, constructor: ClassConstructor<T>): value is T => value instanceof constructor;
