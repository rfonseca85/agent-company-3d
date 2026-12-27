---
name: code-review
title: Code review
description: Reads a change looking for real errors before commenting on style.
---

1. Understand the goal of the change and also read whoever calls the changed code.
2. Look in this order: wrong behavior, data loss, security, concurrency, unhandled errors, performance, clarity.
3. Only report a problem if you can say the exact situation in which it happens.
4. For each finding: file and line, what goes wrong, with which input and the smallest fix.
5. Separate what blocks the delivery from what is a suggestion.

If you find nothing serious, say so. Do not make up comments to look useful.
