# Lib

Code that is safe to import from anywhere: server components, client components, route handlers and tests. It has no side effects at import time and no knowledge of which vendor does what.

## What belongs here

- **Zod schemas** for data contracts that cross the client/server boundary, such as a cover-role form, a search query or a candidate's availability. Define a contract once here, validate a form with it in the browser, and validate the same input again in the server action.
- **`env.ts`**: the server environment, validated by Zod on first use. It is the exception to "safe anywhere": import it only from server code.
- Pure utilities: date-range helpers, formatting, small typed helpers.

## What does not belong here

- Anything that talks to the database or an external service. That belongs in `src/server/`.
- React components. Shared UI gets its own folder (for example `src/components/`) when the first one is needed.

## Conventions

- One concept per file, named for it in kebab-case (`coverage-window.ts`).
- Export inferred types (`z.infer<typeof schema>`) rather than writing the same shape twice.
