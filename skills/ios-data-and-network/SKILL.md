---
name: ios-data-and-network
title: Data, network and notifications on iOS
description: Connects the app to the server, stores data on the device and takes care of notifications.
---

1. Networking with `URLSession` and `Codable`. Treat no internet, slowness, an invalid response and an expired login as different cases.
2. Show what is already stored and update behind it. The app has to open without internet.
3. Store in the right place: preferences in `UserDefaults`, secrets in the Keychain, data in SwiftData or Core Data as the project does.
4. A change in the stored format needs a migration and a test with data from the old version.
5. Ask for permission (notifications, camera, location) only at the moment it makes sense, with a text that explains why.
6. Purchases with StoreKit: verify the transaction, unlock access from the current entitlement and offer restore.
