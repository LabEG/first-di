# First-DI

[![npm version](https://img.shields.io/npm/v/first-di.svg)](https://www.npmjs.com/package/first-di)
[![npm downloads](https://img.shields.io/npm/dm/first-di.svg)](https://www.npmjs.com/package/first-di)
[![license](https://img.shields.io/npm/l/first-di.svg)](https://github.com/LabEG/first-di/blob/master/LICENSE)
[![Build Status](https://github.com/LabEG/first-di/workflows/Test%20Pull%20Request/badge.svg)](https://github.com/LabEG/first-di/actions)
[![CodeQL](https://github.com/LabEG/first-di/workflows/CodeQL%20Advanced/badge.svg)](https://github.com/LabEG/first-di/security/code-scanning)

**first-di** is a dependency injection container for TypeScript with no runtime or peer dependencies.

## Key Features

- **Lightweight** - Only legacy mode requires a separate `reflect-metadata` installation.
- **Two Operation Modes** - ECMAScript Standard Mode and TypeScript Legacy Mode (reflection via `emitDecoratorMetadata`).
- **Multiple Lifecycles** - `Singleton`, `PerInstance`, `PerOwned`, and `PerAccess`.
- **Type Inference** - `resolve(Service)` returns a `Service` in both modes.
- **Flexible Scoping** - Each `DI` container has its own singletons and overrides.
- **Test-Friendly** - Replace dependencies with mocks using `override()`.
- **Extensible** - Extend `DI` to customize container behavior.

## Installation

```bash
npm install first-di
```

## Quick Start

Choose how each class gets its dependencies. Both modes use the same container and can coexist in one application.

### ECMAScript Standard Mode

This mode uses standard ECMAScript features instead of TypeScript's legacy decorator metadata. Call `resolve()` explicitly. No decorators, polyfill or special compiler settings are required.

```typescript
import { resolve } from "first-di";

class Repository {
    getData() { return "production"; }
}

class Service {
    constructor(readonly repository = resolve(Repository)) {}
}

class Store {
    readonly service = resolve(Service);
}

const store = resolve(Store);
console.log(store.service.repository.getData()); // "production"

const service = new Service({ getData: () => "mock" });
console.log(service.repository.getData()); // "mock"
```

`Service` uses a default parameter, so a caller can pass a mock directly. `Store` resolves its own dependency in a field initializer (the Service Locator pattern).

TypeScript's standard ECMAScript decorators **do not emit constructor parameter types** (`design:paramtypes`). `Symbol.metadata` can store information supplied by decorators, but it does not infer types. Without constructor metadata, `resolve()` calls the constructor with no arguments. Parameters without defaults receive `undefined`.

### Legacy mode: TypeScript reflection via `emitDecoratorMetadata`

Use this mode to inject dependencies automatically from constructor types. Install the polyfill separately:

```bash
npm install reflect-metadata
```

Enable both options in `tsconfig.json`:

```json
{
    "compilerOptions": {
        "experimentalDecorators": true,
        "emitDecoratorMetadata": true
    }
}
```

Import `reflect-metadata` **before** importing decorated classes. Otherwise, `@reflection` throws when the class is defined. The decorator triggers TypeScript's metadata emission; the polyfill stores that metadata for `resolve()` to read.

```typescript
import "reflect-metadata";
import { reflection, resolve } from "first-di";

class Repository {
    getData() { return "production"; }
}

@reflection
class Service {
    constructor(readonly repository: Repository) {}
}

console.log(resolve(Service).repository.getData()); // "production"
```

Only classes that need automatic constructor injection require `@reflection`. The polyfill alone cannot generate missing type information.

## Overrides

Register replacements before resolving the classes that depend on them. `override()` does not update existing instances.

```typescript
import { override, resolve } from "first-di";

class Repository {
    getData() { return "production"; }
}

class MockRepository implements Repository {
    getData() { return "mock"; }
}

override(Repository, MockRepository);
console.log(resolve(Repository).getData()); // "mock"
```

In legacy mode, an abstract class can also serve as a constructor dependency. Unlike a TypeScript interface, it exists at runtime. Register a concrete implementation before resolving the service:

```typescript
import "reflect-metadata";
import { override, reflection, resolve } from "first-di";

abstract class Repository {
    abstract getData(): string;
}

class FileRepository implements Repository {
    getData() { return "file"; }
}

@reflection
class Service {
    constructor(readonly repository: Repository) {}
}

override(Repository, FileRepository);
console.log(resolve(Service).repository.getData()); // "file"
```

## Scopes

Each `DI` instance has its own singletons and overrides. The functions imported from `first-di` use one shared container. Use `toFunctions()` to bind calls to another container:

```typescript
import { DI } from "first-di";

const scope = new DI();
const { resolve } = scope.toFunctions();

class Repository {}

class Service {
    readonly repository = resolve(Repository);
}

console.log(resolve(Service).repository === scope.resolve(Repository)); // true
```

An explicit `resolve()` call always uses its bound container and its own options. Calling `scope.resolve(Service)` does not redirect an imported `resolve()` inside `Service`. Legacy constructor injection uses the parent resolution's container and options.

## API Reference

The following functions are also methods of `DI`:

| Function | Behavior |
| --- | --- |
| `resolve(Class, options?, caller?, propertyKey?)` | Returns a cached instance or creates one according to its lifetime. |
| `singleton(Class)` | Requests the `Singleton` lifetime. |
| `instance(Class)` | Requests `PerInstance` without an owner, normally creating a new instance. |
| `override(From, To, options?)` | Substitutes `To` for `From` in this container. |
| `reset()` | Clears this container's singletons and overrides. Does not change `DI.defaultOptions`. |

### Options

Set `lifeTime` to a member of `AutowiredLifetimes`. Options supplied to `override()` take precedence over the call's options, including the lifetime requested by `singleton()` or `instance()`. Otherwise, call options take precedence over `DI.defaultOptions`, which defaults to `Singleton`.

| Lifetime | Reuse |
| --- | --- |
| `Singleton` | One instance per resolved class per container. |
| `PerInstance` | Cached on `caller` by `propertyKey`. Without both, each call creates a new instance. |
| `PerOwned` | Cached on the resolved class by `propertyKey`, shared across containers. Without a key, each call creates a new instance. |
| `PerAccess` | A new instance on every call. |

`reset()` does not remove values cached on owners or classes.

```typescript
import { AutowiredLifetimes, resolve } from "first-di";

class Session {}

const owner = {};
const options = { lifeTime: AutowiredLifetimes.PerInstance };
const session = resolve(Session, options, owner, "session");
console.log(session === resolve(Session, options, owner, "session")); // true
```

### Extending the DI Container

Subclass `DI` to expose or customize container behavior:

```typescript
import { DI } from "first-di";

class MyDI extends DI {
    getAllSingletons(): IterableIterator<object> {
        return this.singletonsList.values();
    }
}
```

## Contributing

See the [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT © [Eugene Labutin](https://github.com/LabEG)
