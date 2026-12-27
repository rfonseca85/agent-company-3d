---
name: jetpack-compose
title: Screens with Compose
description: Writes Android screens that follow the platform's current practice.
---

1. Look at `minSdk`, `targetSdk` and the Kotlin and Compose versions in the project before writing.
2. Hoist state: the screen receives data and returns events. The `ViewModel` keeps a single state with `StateFlow`.
3. Collect with `collectAsStateWithLifecycle`. Effects in `LaunchedEffect` with the right key.
4. Lists with a stable `key`. Avoid heavy work while drawing.
5. Handle rotation, split screen, large screens, going back and the process being ended by the system.
6. Material 3 with the project's theme, light and dark. Touch targets of 48 dp or more.
7. Secrets out of the app. Permission only at the moment of use.

Run the build and the tests if the environment allows and say what you ran.
