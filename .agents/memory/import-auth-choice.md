---
name: Imported store authentication choice
description: Preserve the existing external Clerk account when configuring this imported copy.
---

The user chose “Use my existing Clerk account” for this imported Replit copy. The Replit copy is only for customization; the live store stays on the Hostinger VPS.

**Why:** The user explicitly chose it rather than setting up separate sign-in.

**How to apply:** Preserve the external Clerk setup; do not provision a new tenant or request Clerk credentials for public UI customization. Only request matching development credentials when a task specifically needs sign-in or protected admin flows tested. Keep Replit development data separate from the live store unless the user explicitly asks otherwise.
