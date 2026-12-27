---
name: ios-architecture
title: iOS app structure
description: Organizes the project so it can grow without becoming one giant file.
---

1. Follow the structure the project already uses. Only propose another with a concrete reason.
2. Organize by app feature (Login, Profile), not by type of file.
3. Separate screen, rules and data access. Pass in what each part needs, so it can be tested.
4. Use Swift concurrency: `async/await`, `actor` for shared data, `Sendable` types. Fix the warnings instead of silencing them.
5. Dependencies through Swift Package Manager, few and with a fixed version.
6. Passwords and keys in the Keychain. Nothing secret inside the app.
7. Check memory: closures that keep `self` and tasks that never end.
