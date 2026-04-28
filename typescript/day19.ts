// Interview Questions - Answers
// Day 19 (Medium) - Decorators

// Q: 1. What is a decorator?
// A: A function that modifies a class, method, accessor, property, or parameter at design time. Prefixed with `@`. Used for cross-cutting concerns: logging, validation, dependency injection, ORM, framework metadata.
// E: Two flavors: legacy (TypeScript 1.5+, used by Angular/Nest) and Stage-3 (TS 5.0+, JS standard). Different APIs — pick one.
// code:
// Stage-3 decorator (TS 5.0+)
function logged<T, A extends any[], R>(
  target: (this: T, ...args: A) => R,
  context: ClassMethodDecoratorContext
) {
  return function (this: T, ...args: A): R {
    console.log(`call ${String(context.name)}`, args);
    return target.apply(this, args);
  };
}

class Service {
  @logged
  process(x: number) { return x * 2; }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between legacy and Stage-3 decorators?
// A: Legacy decorators (`experimentalDecorators: true`) have one shape; Stage-3 have a new, standardized shape with a `context` arg. Stage-3 is the future; legacy persists in Angular/Nest ecosystems.
// E: For new projects, prefer Stage-3 (TS 5.0+). Don't mix them in one project.
// code:
// Legacy — needs experimentalDecorators
function legacy(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  // target: prototype, propertyKey: method name, descriptor: method descriptor
}

// Stage-3 — standard shape
function modern(target: Function, context: ClassMethodDecoratorContext) {
  // target: the method itself
  // context: { kind, name, addInitializer, ... }
}

// tsconfig
{
  // Legacy
  "experimentalDecorators": true,
  "emitDecoratorMetadata": true,
}
// vs Stage-3 (default in TS 5.0+, no flag needed)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you write a class decorator?
// A: A function that receives the class. Can return a new class to replace the original. Used for registration, mixins, or marking metadata.
// E: Modifying constructors via decorators is tricky — many frameworks just register the class for later use.
// code:
// Stage-3 class decorator
function singleton<T extends new (...args: any[]) => any>(
  target: T,
  context: ClassDecoratorContext
): T {
  let instance: InstanceType<T> | null = null;
  return new Proxy(target, {
    construct(t, args) {
      if (!instance) instance = new t(...args);
      return instance!;
    },
  }) as T;
}

@singleton
class Config {
  constructor(public value: string) {}
}

const a = new Config("a");
const b = new Config("b");
a === b;          // true — same instance
a.value;          // "a"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you write a method decorator?
// A: Function that wraps the method. Can replace it with a new function — useful for logging, caching, retry.
// E: Be careful with `this` — preserve the calling context. Use `function` not arrow if you need `this`.
// code:
function cache<T, A extends unknown[], R>(
  fn: (this: T, ...args: A) => R,
  ctx: ClassMethodDecoratorContext
) {
  const memo = new Map<string, R>();
  return function (this: T, ...args: A): R {
    const key = JSON.stringify(args);
    if (memo.has(key)) return memo.get(key)!;
    const result = fn.apply(this, args);
    memo.set(key, result);
    return result;
  };
}

class API {
  @cache
  fetchUser(id: number) {
    console.log("hitting db", id);
    return { id, name: "Alice" };
  }
}

const a = new API();
a.fetchUser(1);   // hits db
a.fetchUser(1);   // cached

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you write a property decorator?
// A: Stage-3 field decorator receives `(value, context)`. Returns an initializer function. Used for default values, validation, computed defaults.
// E: Decorators on properties run when the class is defined, not per-instance — be aware of timing.
// code:
function defaultTo<T>(value: T) {
  return function (
    target: undefined,
    context: ClassFieldDecoratorContext
  ) {
    return function (this: any, init: T) {
      return init === undefined ? value : init;
    };
  };
}

class Settings {
  @defaultTo("dark")
  theme!: string;

  @defaultTo(3000)
  port!: number;
}

const s = new Settings();
// s.theme = "dark";  s.port = 3000

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `emitDecoratorMetadata`?
// A: Legacy compiler flag that emits design-time type metadata via `Reflect.metadata`. Used by Angular, Nest, TypeORM, class-transformer for runtime type introspection.
// E: Only works with legacy decorators. Adds runtime overhead. Stage-3 decorators have their own metadata API but require explicit annotation.
// code:
// tsconfig.json
{
  "experimentalDecorators": true,
  "emitDecoratorMetadata": true
}

import "reflect-metadata";

class Service {
  greet(name: string): string {
    return `Hi ${name}`;
  }
}

// Read metadata
const types = Reflect.getMetadata("design:paramtypes", Service.prototype, "greet");
// [String]

// Used by Nest for DI
@Injectable()
class UserService {
  constructor(private readonly db: DB) {}   // DB injected by metadata
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How are decorators used in NestJS / Angular?
// A: Heavy use for DI, route definitions, validation, and metadata. `@Injectable`, `@Controller("/path")`, `@Get`, `@Body`, `@UseGuards`. Decorators record metadata; the framework reflects on it at runtime.
// E: This is the "killer use case" for legacy decorators — until Stage-3 has equivalent metadata APIs widely adopted, frameworks lag behind.
// code:
// NestJS controller
@Controller("/users")
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @Get(":id")
  async getOne(@Param("id") id: number) {
    return this.userService.find(id);
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }
}

// Validation via class-validator
class CreateUserDto {
  @IsEmail()
  email: string;

  @MinLength(8)
  password: string;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you write a parameter decorator?
// A: Legacy: `(target, propertyKey, parameterIndex)`. Stage-3 doesn't have parameter decorators directly — the proposal was deferred. Most parameter-injection use cases are best done via DI containers reading metadata.
// E: For Nest-style "@Body" and "@Param", legacy decorators + reflect-metadata are still standard.
// code:
// Legacy parameter decorator
function Body(target: any, key: string, index: number) {
  // store metadata: this method's param at `index` is the body
  Reflect.defineMetadata("body:index", index, target, key);
}

class Controller {
  create(@Body() data: any) {}
}

// At runtime, framework reflects to find @Body and pass req.body
const idx = Reflect.getMetadata("body:index", Controller.prototype, "create");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are decorator factories?
// A: Functions that return a decorator. Used to configure decorators at the call site: `@Cache({ ttl: 60 })` instead of just `@Cache`.
// E: Standard pattern. Allows passing arguments to customize behavior.
// code:
// Factory
function Route(path: string) {
  return function (
    target: Function,
    context: ClassMethodDecoratorContext
  ) {
    Reflect.defineMetadata("route", path, target);
  };
}

class API {
  @Route("/users")
  list() {}

  @Route("/users/:id")
  get() {}
}

// Generic factory
function logEvery(n: number) {
  return function <T, A extends unknown[], R>(
    fn: (this: T, ...args: A) => R,
    context: ClassMethodDecoratorContext
  ) {
    let count = 0;
    return function (this: T, ...args: A): R {
      if (++count % n === 0) console.log(count);
      return fn.apply(this, args);
    };
  };
}

class S {
  @logEvery(10)
  hot() {}
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you NOT use decorators?
// A: When a regular HOF or wrapper would do — decorators add complexity. When you don't control the runtime support. When debuggability matters — wrapped methods can confuse stack traces.
// E: Decorators shine for declarative metadata (frameworks). For ad-hoc behavior, plain functions are clearer.
// code:
// Decorator — overkill
class S {
  @memoize
  compute(x: number) { return x * 2; }
}

// HOF — clearer for one-off
class S2 {
  compute = memoize((x: number) => x * 2);
}

// Or external
const computeMemo = memoize(compute);

// Frameworks make decorators valuable when:
// - Metadata is the point (DI, routing, validation)
// - The framework's tooling expects them
// - The transform is consistent across many classes
