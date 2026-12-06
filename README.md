# First-DI

[![npm version](https://img.shields.io/npm/v/first-di.svg)](https://www.npmjs.com/package/first-di)
[![npm downloads](https://img.shields.io/npm/dm/first-di.svg)](https://www.npmjs.com/package/first-di)
[![license](https://img.shields.io/npm/l/first-di.svg)](https://github.com/LabEG/first-di/blob/master/LICENSE)
[![Build Status](https://github.com/LabEG/first-di/workflows/Test%20Pull%20Request/badge.svg)](https://github.com/LabEG/first-di/actions)
[![CodeQL](https://github.com/LabEG/first-di/workflows/CodeQL%20Advanced/badge.svg)](https://github.com/LabEG/first-di/security/code-scanning)

Lightweight and powerful dependency injection container for TypeScript applications

---

## Overview

**first-di** is a modern, type-safe dependency injection container designed specifically for TypeScript applications. It provides a clean and intuitive API for managing dependencies with minimal configuration and a single peer dependency (`reflect-metadata`).

### Key Features

- 🚀 **Lightweight** - No bundled dependencies, only the `reflect-metadata` polyfill
- 💡 **Two Operation Modes** - Optional DI for simplicity, Classic DI for advanced scenarios
- 🔄 **Multiple Lifecycles** - `Singleton`, `PerInstance`, `PerOwned`, and `PerAccess` patterns
- 🎯 **Type-Safe** - Full TypeScript support with decorator-based metadata
- 🔧 **Flexible Scoping** - Support for multiple isolated DI containers
- 🧪 **Test-Friendly** - Easy mocking and overriding for unit tests
- 📦 **Extensible** - Built on OOP/SOLID principles for easy customization

---

## Installation

For the latest stable version:

```bash
npm i first-di
```

## Quick Start

### Prerequisites

Install [reflect-metadata](https://www.npmjs.com/package/reflect-metadata) package and import it in your application entry point:

```bash
npm install reflect-metadata
```

Enable the following compiler options in `tsconfig.json`:

```json
{
    "compilerOptions": {
        ...
        "emitDecoratorMetadata": true,
        "experimentalDecorators": true,
        ...
    }
}

```

---

## Usage

### What is Dependency Injection?

**Dependency Injection (DI)** is a simple idea: a class should not create the objects it depends on by itself. Instead, they are provided ("injected") from outside. Compare:

```typescript
// Without DI — the class creates its dependencies on its own
class UserService {
    private readonly logger = new Logger(); // hardcoded, hard to replace
}
```

With **first-di**, you declare dependencies in the constructor, mark classes with the `@reflection` decorator, and the container creates and injects everything for you:

```typescript
import { resolve, reflection } from "first-di";

@reflection
class Logger {

    public log (message: string): void {
        console.log(message);
    }

}

@reflection
class UserService {

    public constructor (
        private readonly logger: Logger // dependency is declared, not created
    ) {}

    public greet (): void {
        this.logger.log("Hello from first-di!");
    }

}

const userService = resolve(UserService); // the container creates Logger and passes it to UserService
userService.greet(); // "Hello from first-di!"
```

You never write `new Logger()` — `resolve()` reads the constructor types, creates all dependencies and injects them automatically. If you need a different implementation (for example, a mock in tests), you can swap it in one line with `override()` — see the examples below.

### Optional DI Mode

The simplest approach - write classes and inject dependencies through constructors. All dependencies are automatically resolved when calling `resolve()`.

```typescript
import { strict as assert } from "node:assert";
import { resolve, override, reflection } from "first-di";

@reflection // TypeScript will generate reflection metadata
class ProdRepository { // Default implementation

    public async getData (): Promise<string> {
        return Promise.resolve("production");
    }

}

@reflection
class MockRepository implements ProdRepository { // Mock implementation with same interface

    public async getData (): Promise<string> {
        return Promise.resolve("mock");
    }

}

@reflection
class ProdService {

    public constructor (
        private readonly prodRepository: ProdRepository
    ) { }

    public async getData (): Promise<string> {
        return this.prodRepository.getData();
    }

}

@reflection
class ProdStore {

    public constructor (
        // Inject dependency
        private readonly prodService: ProdService
    ) {
        // Other logic here
    }

    public async getData (): Promise<string> {
        return this.prodService.getData();
    }

}

if (process.env.NODE_ENV === "test") { // Override in test environment
    override(ProdRepository, MockRepository);
}

const store = resolve(ProdStore); // Create instance by framework
const data = await store.getData();

if (process.env.NODE_ENV === "test") {
    assert.strictEqual(data, "mock");
} else {
    assert.strictEqual(data, "production");
}
```

### Classic DI Mode

For advanced scenarios, use abstract classes as contracts instead of interfaces. Abstract classes generate runtime metadata that TypeScript interfaces cannot provide.

```typescript
import { strict as assert } from "node:assert";
import { resolve, override, reflection } from "first-di";

abstract class AbstractRepository { // Abstract instead of interface

    public abstract getData (): Promise<string>;

}

@reflection
class ProdRepository implements AbstractRepository {

    public async getData (): Promise<string> {
        return Promise.resolve("production");
    }

}

@reflection
class MockRepository implements AbstractRepository {

    public async getData (): Promise<string> {
        return Promise.resolve("mock");
    }

}

abstract class AbstractService { // Abstract instead of interface

    public abstract getData (): Promise<string>;

}

@reflection
class ProdService implements AbstractService {

    private readonly prodRepository: AbstractRepository;

    public constructor (prodRepository: AbstractRepository) {
        this.prodRepository = prodRepository;
    }

    public async getData (): Promise<string> {
        return this.prodRepository.getData();
    }

}

@reflection
class ProdStore {

    public constructor (
        private readonly prodService: AbstractService
    ) {}

    public async getData (): Promise<string> {
        return this.prodService.getData();
    }

}

override(AbstractService, ProdService);

if (process.env.NODE_ENV === "test") {
    override(AbstractRepository, MockRepository);
} else {
    override(AbstractRepository, ProdRepository);
}

const store = resolve(ProdStore);
const data = await store.getData();

if (process.env.NODE_ENV === "test") {
    assert.strictEqual(data, "mock");
} else {
    assert.strictEqual(data, "production");
}
```

## Options

First DI has several points for customizing dependency options:

- **Global** - `DI.defaultOptions: AutowiredOptions`. Sets global default behavior, `Singleton` by default.
- **Override** - `override(fromClass, toClass, options?: AutowiredOptions)`. Sets behavior overridden dependency.
- **Resolve** - `resolve(class, options?: AutowiredOptions)`. Sets behaviors for resolve dependencies.

Options of `override()` replace options of `resolve()` for the overridden dependency, missing values are taken from `DI.defaultOptions`. Functions `singleton()` and `instance()` always use their own lifetime.

Options have the following properties:

- **lifeTime: AutowiredLifetimes** - Sets lifeTime of dependency.

    `Singleton` - One instance for all calls of `resolve()`.

    `PerInstance` - One instance for one owner. The owner is passed as `caller` and `propertyKey` arguments of `resolve()`: `resolve(ApiService, { lifeTime: AutowiredLifetimes.PerInstance }, this, "service")`. Without an owner a new instance is created on each call. Also called 'transient' or 'factory' in other containers.

    `PerOwned` - One instance for one resolved class and `propertyKey` argument of `resolve()`.

    `PerAccess` - A new instance on each call of `resolve()`.

## Scopes

Support multiple scopes

```typescript
import { DI } from "first-di";
import { ProductionService } from "../services/ProductionService";

const scopeA = new DI();
const scopeB = new DI();

const serviceScopeA = scopeA.resolve(ProductionService);
const dataA = await serviceScopeA.getData();

const serviceScopeB = scopeB.resolve(ProductionService);
const dataB = await serviceScopeB.getData();
```

The methods of a container must be called on their instance. To get standalone functions of a scope, use `toFunctions()`, it binds the methods to the container:

```typescript
const { resolve: resolveInScope, reset: resetInScope } = new DI().toFunctions();
```

The global functions `resolve`, `singleton`, `instance`, `override` and `reset` are made the same way from one shared container.

---

## API Reference

### Core Functions

- **`override(fromClass, toClass, options?)`** - Override dependency resolution with custom implementation
- **`resolve(class, options?)`** - Resolve dependency with specified or default options
- **`singleton(class)`** - Resolve as singleton instance
- **`instance(class)`** - Always create new instance
- **`reset()`** - Clear all singletons and overrides (preserves global options)

### Service Locator Pattern

The API functions can be used to implement the Service Locator pattern:

```typescript
import { singleton, instance, resolve, AutowiredLifetimes } from "first-di";

class ApiDemo {

    private readonly service3: ApiService3 = resolve(ApiService3, { lifeTime: AutowiredLifetimes.PerInstance });

    private readonly service4: ApiService4 = singleton(ApiService4);

    private readonly service5: ApiService5 = instance(ApiService5);

}
```

---

## Advanced Usage

### Extending the DI Container

Built on OOP and SOLID principles, every component can be extended or customized:

```typescript
import { DI } from "first-di";

class MyDI extends DI {
    // extended method
    public getAllSingletons(): IterableIterator<object> {
        return this.singletonsList.values();
    }
}
```

---

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before submitting pull requests.

## License

MIT © [Eugene Labutin](https://github.com/LabEG)
