/* eslint-disable max-classes-per-file */
import "reflect-metadata";
import { afterEach, describe, it } from "node:test";
import { override, reflection, reset, resolve } from "../src/index.js";
import { assert } from "chai";

abstract class AbstractRepository {

    public abstract getData (): string;

}

class Repository implements AbstractRepository {

    public getData (): string {
        return "production";
    }

}

class MockRepository implements Repository {

    public getData (): string {
        return "mock";
    }

}

@reflection
class Service {

    public constructor (public readonly repository: Repository) {}

}

abstract class AbstractService {

    public abstract readonly repository: AbstractRepository;

}

@reflection
class FileService implements AbstractService {

    public constructor (public readonly repository: AbstractRepository) {}

}

describe("Legacy constructor injection", () => {
    afterEach(() => {
        reset();
    });

    it("injects the concrete class by default", () => {
        assert.strictEqual(resolve(Service).repository.getData(), "production");
    });

    it("replaces a concrete dependency before resolving the service", () => {
        override(Repository, MockRepository);

        assert.strictEqual(resolve(Service).repository.getData(), "mock");
    });

    it("resolves nested abstract dependencies through their registered implementations", () => {
        @reflection
        class Store {

            public constructor (public readonly service: AbstractService) {}

        }

        override(AbstractService, FileService);
        override(AbstractRepository, Repository);

        assert.strictEqual(resolve(Store).service.repository.getData(), "production");
    });

    it("combines automatic injection with explicit resolution", () => {
        class ExplicitService {

            public readonly repository = resolve(Repository);

        }

        @reflection
        class Store {

            public constructor (public readonly service: ExplicitService) {}

        }

        assert.strictEqual(resolve(Store).service.repository, resolve(Repository));
    });
});
