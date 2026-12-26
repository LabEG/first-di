/* eslint-disable max-classes-per-file */
import { afterEach, describe, it } from "node:test";
import { instance, override, reset, resolve, singleton } from "../src/index.js";
import { assert } from "chai";
import { rejects } from "node:assert/strict";

class Repository {

    public readonly source: string = "production";

}

class MockRepository extends Repository {

    public override readonly source = "mock";

}

class Service {

    public constructor (public readonly repository = resolve(Repository)) {}

}

class Store {

    public readonly service = resolve(Service);

}

describe("Standard mode without reflect-metadata", () => {
    afterEach(() => {
        reset();
    });

    it("resolves classes without loading the polyfill", () => {
        assert.isUndefined(Reflect.getMetadata);
        assert.strictEqual(resolve(Repository), singleton(Repository));
        assert.notStrictEqual(instance(Repository), instance(Repository));
    });

    it("reports how to load the polyfill when importing a decorated class", async () => {
        await rejects(
            import("./repositories/ProductionRepository.js"),
            /@reflection on ProductionRepository requires reflect-metadata.*npm install reflect-metadata.*import "reflect-metadata"/u
        );
    });

    it("resolves fields and default parameters using registered overrides", () => {
        override(Repository, MockRepository);

        const store = resolve(Store);

        assert.strictEqual(store.service, resolve(Service));
        assert.strictEqual(store.service.repository.source, "mock");
    });

    it("accepts a manually supplied dependency instead of the default", () => {
        const repository = new MockRepository();

        assert.strictEqual(new Service(repository).repository, repository);
        assert.strictEqual(resolve(Service).repository.source, "production");
    });
});
