---
name: ios-testing
title: iPhone testing
description: Tests the app on real devices, sizes and situations.
---

1. Logic with Swift Testing or XCTest, as the project does. Main paths with interface tests.
2. Check on the smallest and the largest iPhone, on iPad if supported, on the minimum iOS version and on the newest.
3. Situations: largest text, dark mode, VoiceOver, no internet, low battery, app interrupted by a call, update over the old version.
4. Measure with Instruments when it is slow. Do not guess the cause.
5. For each bug: device, version, steps, expected, what happened and the log.

Separate what ran in the simulator from what needs a real device.
