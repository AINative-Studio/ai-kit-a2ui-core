# @ainative/ai-kit-a2ui-core

## 0.1.0-alpha.2

- Add `container`, `heading`, `table` and `chart` to the standard component types and registry
- Keep JSON Pointer paths to own properties, so a path can no longer reach or change a shared prototype
- Keep retrying a dropped connection until `maxReconnectAttempts`, where it used to stop after one failed attempt
- Ignore late events from a connection that was closed on purpose
