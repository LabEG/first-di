/**
 * Enables automatic constructor injection with TypeScript's legacy decorators.
 * Enable `experimentalDecorators` and `emitDecoratorMetadata`. Import `reflect-metadata` before decorated classes.
 * @throws If the metadata polyfill is not loaded when the class is defined.
 */
export const reflection = (...params: unknown[]): void => {
    if (typeof Reflect.metadata !== "function" || typeof Reflect.getMetadata !== "function") {
        const [target] = params;
        const className = typeof target === "function" && target.name ? target.name : "an anonymous class";

        throw new Error(
            `first-di: @reflection on ${className} requires reflect-metadata. ` +
            "Run `npm install reflect-metadata` and add `import \"reflect-metadata\";` before importing decorated classes."
        );
    }
};
