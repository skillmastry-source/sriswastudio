---
name: Workspace code generation version detection
description: Why generator output must target the workspace's actual runtime major versions explicitly.
---

Keep explicit target major versions in API generation settings when packages use pnpm catalog dependencies.

**Why:** After a generator update, automatic detection inferred Zod 4 and React Query 4 instead of the consuming packages' Zod 3 and React Query 5. That produced incompatible generated code even though the existing dependencies were installed correctly.

**How to apply:** When updating the generator, preserve explicit runtime-version targets rather than upgrading application libraries to match incorrectly inferred generated output.
