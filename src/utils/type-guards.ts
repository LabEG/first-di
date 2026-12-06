import type { ClassConstructor } from "../typings/class-constructor.js";

/*
 * Type guards for values received from reflection APIs (Reflect.getMetadata, Reflect.get),
 * which are typed as `any` and must be narrowed before use.
 */

export const isConstructor = <T extends object = object>(value: unknown): value is ClassConstructor<T> => typeof value === "function";

export const isConstructors = (value: unknown): value is ClassConstructor<object>[] => Array.isArray(value) && value.every(isConstructor);

export const isInstance = <T extends object>(value: unknown, constructor: ClassConstructor<T>): value is T => value instanceof constructor;
