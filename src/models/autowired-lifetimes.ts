/**
 * Lifetime of a dependency, it defines how instances of the dependency are created and cached
 */
export enum AutowiredLifetimes {

    /**
     * One instance for all calls of `resolve()`
     */
    Singleton = 0,

    /**
     * One instance for one owner, the owner is passed to `resolve()` as `caller` and `propertyKey`
     */
    PerInstance = 1,

    /**
     * One instance for one resolved class and `propertyKey` of `resolve()`
     */
    PerOwned = 2,

    /**
     * A new instance on each call of `resolve()`
     */
    PerAccess = 3
}
