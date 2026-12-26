import "reflect-metadata";
import { AutowiredLifetimes, DI, instance, override, reset, resolve, singleton } from "../src/index.js";
import { afterEach, describe, it } from "node:test";
import { ProductionService } from "./services/ProductionService.js";
import { assert } from "chai";

describe("DI API", () => {
    afterEach(() => {
        reset();
        DI.defaultOptions = { lifeTime: AutowiredLifetimes.Singleton };
    });

    it("reuses a singleton and injects its dependencies", async () => {
        const service = singleton(ProductionService);
        const data = await service.getData();

        assert.strictEqual(data.serviceData, "production");
        assert.strictEqual(data.repositoryData, "production");
        assert.strictEqual(service, singleton(ProductionService));
    });

    it("resolves a singleton by default", () => {
        assert.strictEqual(resolve(ProductionService), resolve(ProductionService));
    });

    it("creates a new instance on each instance() call", () => {
        assert.notStrictEqual(instance(ProductionService), instance(ProductionService));
    });

    it("binds functions to an isolated container", () => {
        const scope = new DI();
        const { singleton: scopedSingleton } = scope.toFunctions();

        assert.strictEqual(scopedSingleton(ProductionService), scope.resolve(ProductionService));
        assert.notStrictEqual(scopedSingleton(ProductionService), singleton(ProductionService));
    });

    it("uses the requested lifetime before the global default", () => {
        DI.defaultOptions.lifeTime = AutowiredLifetimes.PerInstance;

        assert.notStrictEqual(resolve(ProductionService), resolve(ProductionService));
        assert.strictEqual(singleton(ProductionService), singleton(ProductionService));
    });

    it("prioritizes override options and clears them on reset", () => {
        override(ProductionService, ProductionService, { lifeTime: AutowiredLifetimes.Singleton });
        const service = instance(ProductionService);

        assert.strictEqual(service, instance(ProductionService));
        reset();
        assert.notStrictEqual(service, singleton(ProductionService));
        assert.notStrictEqual(instance(ProductionService), instance(ProductionService));
    });
});
