/* eslint-disable @typescript-eslint/max-params */
import type { ClassConstructor, OverrideConstructor } from "../typings/class-constructor.js";
import { isConstructor, isConstructors, isInstance } from "../utils/type-guards.js";
import { AutowiredLifetimes } from "../models/autowired-lifetimes.js";
import type { AutowiredOptions } from "../models/autowired-options.js";
import type { OverrideOptions } from "../models/override-options.js";

/*
 * Dependency Injection (DI) class for managing object creation and dependency resolution.
 * Provides methods for resolving dependencies, managing singletons, and overriding implementations.
 */
export class DI {

    public static defaultOptions: AutowiredOptions = {
        lifeTime: AutowiredLifetimes.Singleton
    };

    public autowired: (options?: AutowiredOptions) => PropertyDecorator;

    public reset: () => void;

    public resolve: <T extends object>(
        constructor: ClassConstructor<T>,
        options?: AutowiredOptions,
        caller?: object,
        propertyKey?: string | symbol
    ) => T;

    public singleton: <T extends object>(constructor: ClassConstructor<T>, options?: AutowiredOptions) => T;

    public instance: <T extends object>(constructor: ClassConstructor<T>, options?: AutowiredOptions) => T;

    public override: <T extends object>(
        from: OverrideConstructor<object>, // Must be T, but typescript have bug with private property from implement class
        to: ClassConstructor<T>,
        options?: AutowiredOptions
    ) => void;

    protected singletonsList: Map<ClassConstructor<object>, object> = new Map<ClassConstructor<object>, object>();

    protected overrideList: Map<OverrideConstructor<object>, OverrideOptions> = new Map<ClassConstructor<object>, OverrideOptions>();

    public constructor () {
        this.autowired = (options?: AutowiredOptions): PropertyDecorator => this.makeAutowired(options);
        this.reset = (): void => {
            this.makeReset();
        };

        this.resolve = <T extends object>(
            constructor: ClassConstructor<T>,
            options?: AutowiredOptions,
            caller?: object,
            propertyKey?: string | symbol

        ): T => this.makeResolve(constructor, options, caller, propertyKey);

        this.singleton = <T extends object>(
            constructor: ClassConstructor<T>,
            options?: AutowiredOptions
        ): T => this.makeResolve(constructor, { ...options, lifeTime: AutowiredLifetimes.Singleton });

        this.instance = <T extends object>(
            constructor: ClassConstructor<T>,
            options?: AutowiredOptions
        ): T => this.makeResolve(constructor, { ...options, lifeTime: AutowiredLifetimes.PerInstance });

        this.override = <T extends object>(
            from: OverrideConstructor<T>,
            to: ClassConstructor<T>,
            options?: AutowiredOptions
        ): void => {
            this.makeOverride(from, to, options);
        };
    }

    /**
     * Decorator @autowired is deprecated, and will by removed in next versions
     * @param options
     * @returns
     */
    protected makeAutowired (options?: AutowiredOptions): PropertyDecorator {
        // eslint-disable-next-line no-console
        console.warn("first-di: @autowired is deprecated, " +
            "new standard of ECMAScript decorators prohibits changing the classes, " +
            "use 'resolve' functions instead of @autowired");

        return (target: object, propertyKey: string | symbol): void => {
            const typeMetadata: unknown = Reflect.getMetadata("design:type", target, propertyKey);

            if (!isConstructor(typeMetadata)) {
                throw new Error(`first-di: type of "${String(propertyKey)}" is not detected by reflect-metadata`);
            }

            const { resolve } = this;

            Reflect.defineProperty(
                target,
                propertyKey,
                {
                    configurable: false,
                    enumerable: false,
                    get (this: object) {
                        return resolve(typeMetadata, options, this, propertyKey);
                    }
                }
            );
        };
    }

    // eslint-disable-next-line max-statements
    protected makeResolve<T extends object> (
        inConstructor: ClassConstructor<T>,
        inOptions?: AutowiredOptions,
        caller?: object,
        propertyKey?: string | symbol
    ): T {
        let constructor = inConstructor;
        let options = inOptions;

        const overrideOptions = this.overrideList.get(inConstructor);

        // `T` is not verifiable at runtime, it is guaranteed by the `override<T>()` signature
        if (overrideOptions && isConstructor<T>(overrideOptions.to)) {
            constructor = overrideOptions.to;
            options = overrideOptions.options ?? options;
        }

        const lifeTime = options?.lifeTime ?? AutowiredLifetimes.Singleton;
        // Cached values are created by `new constructor()` in makeInstance(), so instanceof narrows them to T
        if (lifeTime === AutowiredLifetimes.Singleton) {
            const singleton: unknown = this.singletonsList.get(constructor);

            if (isInstance(singleton, constructor)) {
                return singleton;
            }
        } else if (lifeTime === AutowiredLifetimes.PerOwned && Boolean(propertyKey)) {
            const owned: unknown = Reflect.get(constructor, this.getDiKey(propertyKey));

            if (isInstance(owned, constructor)) {
                return owned;
            }
        } else if (lifeTime === AutowiredLifetimes.PerInstance && caller && Boolean(propertyKey)) {
            const owned: unknown = Reflect.get(caller, this.getDiKey(propertyKey));

            if (isInstance(owned, constructor)) {
                return owned;
            }
        }

        return this.makeInstance(lifeTime, constructor, options, caller, propertyKey);
    }

    protected makeInstance<T extends object> (
        lifeTime: AutowiredLifetimes,
        constructor: ClassConstructor<T>,
        options?: AutowiredOptions,
        caller?: object,
        propertyKey?: string | symbol
    ): T {
        const paramsMetadata: unknown = Reflect.getMetadata("design:paramtypes", constructor);
        const params = isConstructors(paramsMetadata) ? paramsMetadata : [];

        // eslint-disable-next-line new-cap
        const object = new constructor(...params
            .map((paramConstructor: ClassConstructor<object>) => this.makeResolve(paramConstructor, options)));

        if (lifeTime === AutowiredLifetimes.Singleton) {
            this.singletonsList.set(constructor, object);
        } else if (lifeTime === AutowiredLifetimes.PerOwned) {
            Reflect.set(constructor, this.getDiKey(propertyKey), object);
        } else if (lifeTime === AutowiredLifetimes.PerInstance && caller) {
            Reflect.set(caller, this.getDiKey(propertyKey), object);
        }

        return object;
    }

    protected makeReset (): void {
        this.singletonsList = new Map<ClassConstructor<object>, object>();
        this.overrideList = new Map<ClassConstructor<object>, OverrideOptions>();
    }

    protected makeOverride<T extends object> (from: OverrideConstructor<T>, to: ClassConstructor<T>, options?: AutowiredOptions): void {
        this.overrideList.set(
            from,
            {
                to,
                options
            }
        );
    }


    protected getDiKey (propertyKey?: string | symbol): string {
        return `$_di_${String(propertyKey)}`; // Think about symbol
    }

}
