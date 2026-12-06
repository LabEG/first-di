import type { AutowiredOptions } from "./autowired-options.js";
import type { ClassConstructor } from "../typings/class-constructor.js";

/**
 * Registered override of a dependency in the DI container.
 * It specifies the class that is used instead of the replaced one and optional options of the resolution.
 */
export interface OverrideOptions {

    /**
     * Class that is used instead of the replaced one
     */
    to: ClassConstructor<object>;

    /**
     * Options of the resolution of the replaced dependency, they replace options passed to `resolve()`
     */
    options?: AutowiredOptions;
}
