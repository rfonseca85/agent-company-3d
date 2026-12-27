---
name: swiftui
title: Screens with SwiftUI
description: Writes iPhone and iPad screens that follow Apple's practice and react well to change.
---

1. Look at the project's minimum iOS and Swift versions. Use only what exists there; guard the rest with `if #available`.
2. State: each piece of data has a single owner. `@State` for what belongs to the screen, an observable model for what is shared, `@Binding` to lend it.
3. Small views. The `body` only describes; calculation and networking stay out of it.
4. Asynchronous work in `.task`, which cancels by itself. What changes the screen runs on the `@MainActor`.
5. Lists with a stable identifier. Never use the position as the identifier.
6. Use the system's fonts, colors and controls to get larger text, dark mode and VoiceOver.
7. Leave a `#Preview` for each state: full, empty, loading and error.

If Xcode is available, build and run the tests before delivering. If it is not, say you did not build it.
