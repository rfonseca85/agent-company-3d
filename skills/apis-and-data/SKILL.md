---
name: apis-and-data
title: APIs and data
description: Designs and changes servers and databases without breaking what already works.
---

1. Describe the contract first: path, input, output, errors and who may call it.
2. Validate every input on the server. Check permission on each record, not only the login.
3. Change the database in steps that live alongside the previous version: create, fill, switch the reads, and only then delete.
4. Every operation that can be repeated (a payment, a send) needs a key that prevents doing it twice.
5. Lists have a limit and pages. Queries use an index; check the plan on large tables.
6. Set a timeout and what happens when the other service goes down.

Never delete data or run a change in production. Deliver the command and explain its effect.
