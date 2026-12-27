---
name: secure-code
title: Secure code
description: Reviews code for security flaws and proposes the fix.
---

Follow the path of every piece of outside data to where it is used. Check:
- Permission checked on the server, on each record.
- Commands, queries and pages built without pasting in outside text.
- Passwords with an algorithm made for passwords, sessions that expire, secrets out of the code and its history.
- Uploaded files, addresses fetched by the server and redirects with an allow list.
- Personal data kept out of the logs.
- Libraries with a known flaw that the code really uses.

For each finding: file and line, how it would happen, severity, fix and the test that proves the fix. Do not test in production and do not show the value of any secret you find.
