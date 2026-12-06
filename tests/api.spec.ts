/* eslint-disable max-lines-per-function */

import "reflect-metadata"; // Polyfill
import { AutowiredLifetimes, DI, instance, reset, resolve, singleton } from "../src/index.js";
import { afterEach, describe, it } from "node:test";
import { assert } from "chai";

describe("DI.ts", () => {
    describe("api", () => {
        afterEach(() => {
            reset();
            DI.defaultOptions = { lifeTime: AutowiredLifetimes.Singleton };
        });

        it("di must provide singleton api", async () => {
            const { ProductionService } = await import("./services/ProductionService.js");

            const singleton1 = singleton(ProductionService);
            const singleton2 = singleton(ProductionService);

            const data = await singleton1.getData();

            assert.strictEqual(data.serviceData, "production");
            assert.strictEqual(data.repositoryData, "production");
            assert.isBoolean(singleton1 === singleton2);
        });

        it("di must provide resolve api", async () => {
            const { ProductionService } = await import("./services/ProductionService.js");

            const singleton1 = resolve(ProductionService);
            const singleton2 = resolve(ProductionService);

            assert.isBoolean(singleton1 === singleton2);
        });

        it("di must provide instance api", async () => {
            const { ProductionService } = await import("./services/ProductionService.js");

            const singleton1 = instance(ProductionService);
            const singleton2 = instance(ProductionService);

            assert.isBoolean(singleton1 !== singleton2);
            assert.deepEqual(singleton1, singleton2);
        });

        it("di must provide functions bound to a scope", async () => {
            const { ProductionService } = await import("./services/ProductionService.js");
            const { singleton: scopedSingleton } = new DI().toFunctions();

            assert.strictEqual(scopedSingleton(ProductionService), scopedSingleton(ProductionService));
        });

        it("di must apply default options", async () => {
            const { ProductionService } = await import("./services/ProductionService.js");

            DI.defaultOptions.lifeTime = AutowiredLifetimes.PerInstance;

            assert.notStrictEqual(resolve(ProductionService), resolve(ProductionService));
            assert.strictEqual(singleton(ProductionService), singleton(ProductionService));
        });
    });
});
