/* eslint-disable @typescript-eslint/max-params */
import type { ClassConstructor, OverrideConstructor } from "../typings/class-constructor.js";
import { isConstructor, isConstructors, isInstance } from "../utils/type-guards.js";
import { AutowiredLifetimes } from "../models/autowired-lifetimes.js";
import type { AutowiredOptions } from "../models/autowired-options.js";
import type { OverrideOptions } from "../models/override-options.js";

/**
 * Dependency injection container: it creates instances of classes with all of their dependencies,
 * caches them according to the lifetime and replaces classes with registered overrides.
 * @example
 * const service = new DI().resolve(Service);
 */
export class DI {

    /**
     * Default resolution options shared by all containers.
     */
    public static defaultOptions: AutowiredOptions = {
        lifeTime: AutowiredLifetimes.Singleton
    };

    /**
     * Instances with the Singleton lifetime, keyed by class
     */
    protected singletonsList = new Map<ClassConstructor<object>, object>();

    /**
     * Registered overrides, keyed by the replaced class
     */
    protected overrideList = new Map<OverrideConstructor<object>, OverrideOptions>();

    /**
     * Resolves a dependency: returns a cached instance or creates a new one with all of its dependencies.
     * A registered override replaces the class and its options replace the passed options.
     * @param constructor Class to resolve
     * @param options Options of the resolution, they are merged with `DI.defaultOptions`
     * @param caller Owner for PerInstance caching
     * @param propertyKey Cache key for PerInstance and PerOwned
     * @returns Instance of the class
     */
    // eslint-disable-next-line max-statements
    public resolve<T extends object> (
        constructor: ClassConstructor<T>,
        options?: AutowiredOptions,
        caller?: object,
        propertyKey?: string | symbol
    ): T {
        let effectiveConstructor = constructor;
        let effectiveOptions: AutowiredOptions = { ...DI.defaultOptions, ...options };

        const overrideOptions = this.overrideList.get(constructor);

        if (overrideOptions && isConstructor<T>(overrideOptions.to)) {
            effectiveConstructor = overrideOptions.to;
            effectiveOptions = { ...DI.defaultOptions, ...(overrideOptions.options ?? options) };
        }

        const { lifeTime } = effectiveOptions;
        // Cached values are created by `new constructor()` in makeInstance(), so instanceof narrows them to T
        if (lifeTime === AutowiredLifetimes.Singleton) {
            const singleton: unknown = this.singletonsList.get(effectiveConstructor);

            if (isInstance(singleton, effectiveConstructor)) {
                return singleton;
            }
        } else if (lifeTime === AutowiredLifetimes.PerOwned && Boolean(propertyKey)) {
            const owned: unknown = Reflect.get(effectiveConstructor, this.getDiKey(propertyKey));

            if (isInstance(owned, effectiveConstructor)) {
                return owned;
            }
        } else if (lifeTime === AutowiredLifetimes.PerInstance && caller && Boolean(propertyKey)) {
            const owned: unknown = Reflect.get(caller, this.getDiKey(propertyKey));

            if (isInstance(owned, effectiveConstructor)) {
                return owned;
            }
        }

        return this.makeInstance(lifeTime, effectiveConstructor, effectiveOptions, caller, propertyKey);
    }

    /**
     * Requests one instance per container unless an override specifies another lifetime.
     * @param constructor Class to resolve
     * @param options Resolution options. The supplied lifetime is ignored.
     * @returns Instance of the class
     */
    public singleton<T extends object> (constructor: ClassConstructor<T>, options?: AutowiredOptions): T {
        return this.resolve(constructor, { ...options, lifeTime: AutowiredLifetimes.Singleton });
    }

    /**
     * Requests a new instance on each call unless an override specifies another lifetime.
     * @param constructor Class to resolve
     * @param options Resolution options. The supplied lifetime is ignored.
     * @returns Instance of the class
     */
    public instance<T extends object> (constructor: ClassConstructor<T>, options?: AutowiredOptions): T {
        return this.resolve(constructor, { ...options, lifeTime: AutowiredLifetimes.PerInstance });
    }

    /**
     * Registers a replacement of a class when it is resolved as a dependency
     * @param from Class to replace, it can be an abstract class
     * @param to Class that is used instead of the replaced one
     * @param options Options of the resolution of the replaced dependency, they replace options passed to `resolve()`
     */
    public override<T extends object> (
        from: OverrideConstructor<object>,
        to: ClassConstructor<T>,
        options?: AutowiredOptions
    ): void {
        this.overrideList.set(from, { to, options });
    }

    /**
     * Removes all created singletons and registered overrides, `DI.defaultOptions` is kept
     */
    public reset (): void {
        this.singletonsList.clear();
        this.overrideList.clear();
    }

    /**
     * Makes standalone functions from the methods of the container, bound to it
     * @returns Functions `override`, `resolve`, `singleton`, `instance` and `reset`
     */
    public toFunctions (): Pick<DI, "override" | "resolve" | "singleton" | "instance" | "reset"> {
        return {
            override: this.override.bind(this),
            resolve: this.resolve.bind(this),
            singleton: this.singleton.bind(this),
            instance: this.instance.bind(this),
            reset: this.reset.bind(this)
        };
    }

    /**
     * Creates an instance of the class with resolved dependencies and caches it according to the lifetime
     * @param lifeTime Lifetime of the dependency
     * @param constructor Class to instantiate
     * @param options Options of the resolution, they are passed to the dependencies
     * @param caller Owner of the dependency
     * @param propertyKey Property for which the dependency is resolved
     * @returns Created instance
     */
    protected makeInstance<T extends object> (
        lifeTime: AutowiredLifetimes,
        constructor: ClassConstructor<T>,
        options?: AutowiredOptions,
        caller?: object,
        propertyKey?: string | symbol
    ): T {
        // The polyfill types declare getMetadata as required even when it is not loaded.
        const reflection: Partial<typeof Reflect> = Reflect;
        const metadata: unknown = reflection.getMetadata?.("design:paramtypes", constructor);
        const params = isConstructors(metadata) ? metadata.map((param) => this.resolve(param, options)) : [];

        // eslint-disable-next-line new-cap
        const object = new constructor(...params);

        if (lifeTime === AutowiredLifetimes.Singleton) {
            this.singletonsList.set(constructor, object);
        } else if (lifeTime === AutowiredLifetimes.PerOwned) {
            Reflect.set(constructor, this.getDiKey(propertyKey), object);
        } else if (lifeTime === AutowiredLifetimes.PerInstance && caller) {
            Reflect.set(caller, this.getDiKey(propertyKey), object);
        }

        return object;
    }

    /**
     * Makes the name of the hidden property for cached instances with the PerInstance and PerOwned lifetimes
     * @param propertyKey Property for which the dependency is resolved
     * @returns Name of the hidden property
     */
    protected getDiKey (propertyKey?: string | symbol): string {
        return `$_di_${String(propertyKey)}`;
    }

}
