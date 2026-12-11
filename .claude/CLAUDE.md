# ai-kit-a2ui-core - Project Guide for AI Assistants

## Critical Rules

1. **No AI attribution in commits.** Never include "Claude", "Anthropic", "Generated with", or similar in commit messages, PR descriptions, or issue text. See `.claude/git-rules.md`.
2. **Tests before claims.** Run `pnpm test` (vitest) and `pnpm type-check` before saying something works. Don't claim coverage numbers without `pnpm test:coverage` output.
3. **This is the protocol.** This package defines the A2UI protocol itself (message types, JSON Pointer utilities, transport, registry) and is consumed by the framework-specific renderers (`ai-kit-a2ui` for React, `ai-kit-vue-a2ui`, `ai-kit-svelte-a2ui`, `ai-kit-nextjs-a2ui`). A breaking change here is a breaking change for all of them — check call sites in those repos before changing a public type or message shape.
4. **Exports map discipline.** Every entry in `package.json`'s `exports` map must have real `dist/` output before publishing — run `pnpm verify-exports` (wraps `scripts/verify-exports.mjs`) as part of `prepublishOnly`, don't skip it.
5. **CI is scoped to `test`/`build` only.** `lint`/`type-check` are intentionally excluded from CI — this package has pre-existing lint/type-check failures (stale `video-protocol` types, missing `json-repair`/`json-diagnostics` modules) that predate CI's introduction and need a dedicated cleanup pass. Don't assume CI passing means `pnpm lint`/`pnpm type-check` are clean.

## Project Structure

```
ai-kit-a2ui-core/
├── src/
│   ├── types/          # Protocol message types (A2UIMessage union,
│   │                   # CreateSurfaceMessage, UpdateDataModelMessage,
│   │                   # type guards like isUpdateDataModelMessage)
│   ├── transport/       # A2UITransport - the WebSocket client/event
│   │                   # emitter every renderer builds on
│   ├── json-pointer/    # RFC 6901 JSONPointer.resolve/set/remove
│   ├── registry/        # Component type registry
│   ├── validation/       # CEL expression compiler/validator
│   ├── renderer/, parser/, handlers/, actions/, i18n/, offline/,
│   │   integrations/, utils/ # Supporting protocol machinery
│   └── index.ts         # Root export - see package.json's `exports`
│                        # map for the full set of subpath exports
├── tests/                # Mirrors src/
├── scripts/
│   └── verify-exports.mjs # Guards against a published tarball missing
│                          # a declared exports-map path (core#71)
└── dist/                 # Build output (tsup), not checked in
```

## Common Tasks

### Running tests
```bash
pnpm test              # full suite (vitest)
pnpm test -- -t "name" # one test by name
pnpm test:coverage     # with coverage report
```

### Publishing a new version
This package uses changesets (`.github/workflows/release.yml`), not a manual `npm publish`:
1. `pnpm changeset` to describe the change.
2. Merging to `main` opens/updates a "Version Packages" PR via changesets.
3. Merging that PR triggers the publish.
4. Verify after: `npm pack <pkg>@<version>` into a scratch dir and inspect `dist/` directly, don't just trust the publish succeeding.

### Adding a new protocol message type
1. Add the interface in `src/types/protocol.ts`, add it to the `A2UIMessage` union, add an `isYourMessage()` type guard.
2. Export it from `src/types/index.ts`.
3. If a renderer needs to handle it, that's a separate change in the relevant renderer repo (`ai-kit-a2ui`, etc.) — this repo only defines the shape.

## Related Repos

- `ai-kit-a2ui` — React renderer (this package's main consumer)
- `ai-kit-nextjs-a2ui`, `ai-kit-vue-a2ui`, `ai-kit-svelte-a2ui` — renderers for other frameworks
