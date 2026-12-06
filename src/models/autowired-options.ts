import type { AutowiredLifetimes } from "./autowired-lifetimes.js";

/**
 * Options of the resolution of a dependency.
 * They allow customization of the lifetime of the dependency.
 */
export interface AutowiredOptions {

    /**
     * Lifetime of the dependency, it defines how instances are created and cached
     */
    lifeTime: AutowiredLifetimes;
}
