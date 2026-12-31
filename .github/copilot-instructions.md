# brickyard-frontend repository instructions

## Sources of truth

- Generate TypeScript with strict compiler settings; no implicit any
- Use zod for all runtime validation; infer TypeScript types from schemas
- Prefer const over let; never use var
- Use type guards and assertion functions for runtime type narrowing
- Generate barrel files (index.ts) for clean public APIs of modules
- Use absolute imports with TypeScript path mapping; avoid relative ../../../ imports
- Apply ESLint with @typescript-eslint/strict ruleset
- Use vitest for unit tests; it's faster than jest for TypeScript projects
